import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {execute} from './kern.mjs';
import {standalone} from './pack.mjs';
import {models as space} from './raum.mjs';
import {models as proof} from './probe.mjs';

test('10 Modelle, 200 getrennte öffentliche Aufgaben und private Korrekturen',()=>{
 const list=execute({op:'list'}); assert.equal(list.length,10);
 const reports=execute({op:'check'}).reports;
 for(const {id} of list){
  const model=[...space,...proof].find(m=>m.id===id);
  const review=reports.find(r=>r.id===id);assert.equal(review.passed,20);
  for(let seed=0;seed<20;seed++){
   const open=execute({op:'open',id,seed});
   assert.deepEqual(Object.keys(open).sort(),['data','id','prompt','revision','seed','source']);
   const ref=model.make(seed);
   assert.deepEqual(open.data,ref.data);
   const request={op:'score',id,seed,revision:open.revision};
   for(const [name,value] of [['solution',2],['alternative',2],['partial',1],['wrong',0]]){
    const r=execute({...request,answer:ref[name]});
    if(id==='reise' && name==='wrong'){
      assert.ok(r.manual);assert.equal(r.points,null);
    }else assert.equal(r.points,value);
   }
   assert.throws(()=>execute({...request,answer:ref.solution,revision:'alt'}));
   assert.throws(()=>execute({...request,answer:ref.wrong,points:2}));
  }
 }
});
test('Unbekannte Aufträge, fremde Daten und übergroße Antworten zurückweisen',()=>{
 for(const bad of [{op:'list',auth:true},{op:'publish'},null,{op:'open',id:'__proto__',seed:0},
  {op:'open',id:'weg',seed:20},{op:'open',id:'weg',seed:-1},{op:'open',id:'weg',seed:'1'}])assert.throws(()=>execute(bad));
 const open=execute({op:'open',id:'weg',seed:0});
 assert.throws(()=>execute({op:'score',id:'weg',seed:0,revision:open.revision,answer:'ä'.repeat(2049)}));
 open.data.start[0]=100;
 assert.notEqual(execute({op:'open',id:'weg',seed:0}).data.start[0],100);
});
const wait=()=>new Promise(resolve=>setImmediate(resolve));
const env=process.env.JSDOM_PATH;
const domtest=(title,fn)=>test(title,{skip:env?false:'JSDOM_PATH für lokale DOM-Prüfung setzen'},async t=>{
 const {JSDOM,VirtualConsole}=createRequire(import.meta.url)(env);
 const errors=[];
 function launch(saved){
   const vc=new VirtualConsole();vc.on('jsdomError',e=>errors.push(e.message));
   const page=new JSDOM(standalone(),{url:'https://private.invalid/',runScripts:'dangerously',virtualConsole:vc,beforeParse(w){
     w.TextEncoder=TextEncoder;
     w.HTMLDialogElement.prototype.showModal=function(){this.open=true};
     w.HTMLDialogElement.prototype.close=function(){this.open=false};
     if(saved)w.localStorage.setItem('oskar.privat.01',saved);
   }});
   t.after(()=>page.window.close());
   const w=page.window, d=w.document;
   const el=id=>d.getElementById(id);
   const edit=(field,value)=>{field.value=value;field.dispatchEvent(new w.Event('input',{bubbles:true}))};
   return {w,d,el,edit};
 }
 await fn(launch);assert.deepEqual(errors,[]);
});
domtest('Bedienung der 200 Varianten, Bericht, kein Netz',async launch=>{
 const {d,el}=launch();await wait();
 assert.equal(d.querySelectorAll('script[src],link[href],iframe').length,0);
 assert.equal(el('list').children.length,10);
 for(const b of el('list').children){
  b.click();await wait();
  const seen=new Set();
  for(let i=0;i<20;i++){
   seen.add(el('counter').textContent);assert.ok(el('prompt').textContent);
   assert.ok(el('play').querySelector('button,input'));assert.equal(el('result').hidden,true);
   el('next').click();await wait();
  }
  assert.equal(seen.size,20);
 }
 el('review').click();await wait();
 assert.match(el('reportStatus').textContent,/200 von 200/);
});
domtest('Krabbe, Wechsel der Antwort, Teilpunkte, Neuversuch und Grenzwerte',async launch=>{
 const {d,el,edit}=launch();await wait();
 const choose=()=>{[...el('play').querySelectorAll('button')].find(x=>x.textContent==='hat').click();d.querySelector('.gp-next').click()};
 choose();el('check').click();await wait();assert.match(el('result').textContent,/1 von 2/);
 const [noun,verb]=el('play').querySelectorAll('input');
 edit(noun,'Die Krabben');edit(verb,'haben');
 el('check').click();await wait();assert.match(el('result').textContent,/2 von 2/);
 el('reset').click();assert.ok(el('result').hidden);assert.ok(el('check').disabled);
 choose();el('play').querySelector('button').click();assert.ok(el('check').disabled);
 d.querySelector('nav [data-id=uhr]').click();await wait();
 edit(el('play').querySelector('input[type=number]'),'200');
 el('check').click();await wait();assert.match(el('result').textContent,/keine Punkte/);
});
domtest('Beschluss und Änderung laden, Bewertung veralteter Musterlösung verhindern',async launch=>{
 const {d,w,el}=launch();await wait();
 el('choices').firstChild.click();el('edit').click();
 d.querySelector('textarea').value='Eigene Fassung';
 d.querySelector('#body button').click();
 assert.equal(el('prompt').textContent,'Eigene Fassung');
 assert.equal(el('choices').firstChild.getAttribute('aria-pressed'),'false');
 el('choices').lastChild.click();
 const {el:second,d:doc}=launch(w.localStorage.getItem('oskar.privat.01'));await wait();
 assert.equal(second('prompt').textContent,'Eigene Fassung');
 assert.equal(second('choices').lastChild.getAttribute('aria-pressed'),'true');
 second('play').querySelector('button').click();doc.querySelector('.gp-next').click();
 second('check').click();await wait();assert.match(second('result').textContent,/geändert/);
 second('edit').click();[...doc.querySelectorAll('#body button')].find(x=>x.textContent==='Original laden').click();
 assert.notEqual(second('prompt').textContent,'Eigene Fassung');assert.equal(second('choices').lastChild.getAttribute('aria-pressed'),'false');
});

test('Zweitlösungen erhalten kein Muster, abweichende Wertung erzeugt einen gezielten Reparaturauftrag',async()=>{
 const {monitor}=await import('./aufsicht.mjs');
 const {review}=await import('./ziel.mjs');
 const current=review([...space,...proof]);
 assert.ok(current.reports.every(x=>x.solved===20));
 const model=space.find(x=>x.id==='schnitt');
 const issue=monitor([model],[],input=>{
  assert.deepEqual(Object.keys(input).sort(),['data','id','prompt']);
  const {percent,larger}=input.data;
  if(percent===20&&larger==='A')return [7,5];
  const half=percent/5;
  return larger==='A'?[half+1,half-1]:[half-1,half+1];
 });
 assert.equal(issue.reports[0].solved,19);
 assert.equal(issue.reports[0].passed,19);
 assert.equal(issue.actions[0].kind,'repair');
 assert.deepEqual(issue.actions[0].seeds,[0]);
 assert.match(issue.actions[0].reason,/Gegenprobe/);
});
domtest('Zehn andere Varianten ohne weitere Buchung und anonymes Fehlermerkmal beim Export',async launch=>{
 const {el,w}=launch();await wait();
 el('choices').children[1].click();
 const links=el('follow').querySelectorAll('button');
 assert.equal(links.length,10);
 assert.equal(new Set([...links].map(b=>b.textContent)).size,10);
 assert.ok([...links].every(b=>b.textContent!=='11'));
 links[0].click();await wait();assert.equal(el('counter').textContent,'12 / 20');
 el('choices').children[2].click();el('follow').querySelectorAll('button')[4].click();
 let download;
 w.URL.createObjectURL=file=>{download=file;return 'blob:local'};
 w.HTMLAnchorElement.prototype.click=()=>{};
 el('save').click();
 const reader=new w.FileReader();
 const json=await new Promise(resolve=>{reader.onload=()=>resolve(JSON.parse(reader.result));reader.readAsText(download)});
 assert.equal(json.decisions.length,2);
 assert.equal(json.decisions[1].reason,'Punkte unfair');
 assert.deepEqual(Object.keys(json.decisions[1]).sort(),['id','variant','choice','edited','revision','reason'].sort());
});
