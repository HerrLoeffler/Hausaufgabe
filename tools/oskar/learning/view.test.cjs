'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {JSDOM}=require('jsdom');
const source=fs.readFileSync(path.join(__dirname,'view.js'),'utf8');

function fixture(overrides={}){
  const page=new JSDOM('<!doctype html><body><div id="status"></div><main id="body"></main></body>',{url:'https://gradecrew-staging-2026.web.app/workspace.html'});
  const win=page.window,body=win.document.getElementById('body'),status=win.document.getElementById('status');
  const sent=[],confirms=[];let busy=false,dialog=null;
  const add=(parent,tag,text='')=>{const el=win.document.createElement(tag);if(text)el.textContent=text;parent.append(el);return el};
  const button=(parent,label,fn,primary=false)=>{const el=add(parent,'button',label);el.type='button';el.dataset.primary=String(primary);el.onclick=fn;return el};
  win.confirm=text=>{confirms.push(text);return true};
  const calls=overrides.calls||[];
  const call=async msg=>{sent.push(msg);if(!calls.length)throw Error('no reply');return structuredClone(calls.shift())};
  const install=Function('win','body','status','add','button','openStudio','oskarScope','valid','access','call','getBusy','setLocalBusy',
    `let busy=getBusy(),dialog=null;const setBusy=v=>{busy=v;setLocalBusy(v)};${source};return {load,request,render};`);
  let localBusy=false;
  const api=install(win,body,status,add,button,()=>sent.push({op:'open'}),'scope',()=>true,async()=>{},call,()=>false,v=>{localBusy=v});
  return {page,win,body,status,sent,confirms,api,busy:()=>localBusy,find:text=>[...body.querySelectorAll('button')].find(x=>x.textContent===text)};
}
function card(id,changes={}){return {id,title:'Echo im Takt',scene:'Verschiebe den Rhythmus um drei Felder.',reason:'Prüft zyklisches Denken.',field:'Musik',tactic:'Vorhersagen',kind:'rhythm',source:'Variation',view:'Zeitleiste',lens:'Gegenprobe',verdict:'recommended',version:1,vote:'',why:'Drei unabhängige Gegenproben bestanden.',canRelease:false,live:false,score:{total:22,criteria:[{name:'Fachlich korrekt',score:3,reason:'Lösung unabhängig geprüft.'},{name:'Trial-and-Error',score:2,reason:'Antwort wird vor Feedback festgelegt.'}],blocked:[],open:['Tablet noch prüfen'],variants:20,blind:3,lenses:['Direkt','Gegenprobe'],summary:'Starkes Muster mit einer offenen Geräteprüfung.'},transfer:{from:'Musik',to:'Informatik',question:'Welche Befehlsfolge erzeugt das Echo?',material:'Vier Befehle auf einer Zeitleiste.',answer:'Positionen 6, 7 und 8.',method:'Muster verschieben',limit:'Bisher nur in zwei Fächern geprüft.'},...changes}}
function data(changes={}){const c=card('a');return {role:'admin',version:4,busy:false,latest:'r',priorUnresolved:false,memory:{accepted:2,rejected:1,refined:3,active:1,next:'Methode in Mathematik prüfen.',lessons:['Vorhersage vor Feedback verhindert Raten.']},round:{id:'r',previous:null,at:'2026-12-15T00:00:00Z',status:'done',plans:[{title:c.title,scene:c.scene,reason:c.reason}],cost:12000,input:300,output:400,lab:{explored:100,count:20,variants:20,blind:3,top:['a'],cards:[c],revision:2}},...changes}}

test('new paid round starts exactly one free learning check and renders the result',async()=>{
  const generated=data();delete generated.round.lab;
  const checked=data();
  const x=fixture({calls:[generated,checked]});
  await x.api.request({op:'roundStart',requestId:'new',version:3,confirm:true,oskarScope:'scope'});
  assert.deepEqual(x.sent.map(x=>x.op),['roundStart','roundCheck']);
  assert.equal(x.sent[1].roundId,'r');
  assert.match(x.body.textContent,/Oskars Auswahl/);
  assert.equal(x.busy(),false);
});

test('old completed round offers free check without starting it automatically',()=>{
  const d=data();delete d.round.lab;
  const x=fixture();x.api.render(d,false);
  assert.ok(x.find('Kostenlos prüfen'));
  assert.equal(x.sent.length,0);
  assert.match(x.body.textContent,/KI-Runde wird nicht wiederholt|noch nicht/);
});

test('top five cards stay compact and decisions preserve round revision',async()=>{
  const cards=Array.from({length:7},(_,i)=>card(String(i),{title:'Idee '+(i+1),verdict:i===5?'blocked':'recommended'}));
  const d=data();d.round.lab.cards=cards;d.round.lab.top=cards.map(x=>x.id);d.round.lab.revision=9;
  const x=fixture({calls:[d]});x.api.render(d,false);
  assert.equal(x.body.querySelectorAll('article').length,5);
  assert.match(x.body.textContent,/Weitere Ideen · 2/);
  x.find('In den Fundus übernehmen').click();await new Promise(r=>setImmediate(r));
  assert.deepEqual(x.sent[0],{op:'roundVote',roundId:'r',revision:9,idea:'0',vote:'accept'});
});

test('scorecard, student task, hidden teacher solution, Remy hint and memory are visible',()=>{
  const x=fixture();x.api.render(data(),false);
  const text=x.body.textContent;
  for(const expected of ['100 Entwürfe erkundet','20 Ideen geprüft','20 Varianten insgesamt','Variation · Musik · Zeitleiste · Gegenprobe','Scorecard · 22 Punkte','Fachlich korrekt','Als Schüler ausprobieren','Lehrerlösung anzeigen','Remy verwendet diese Idee noch nicht','Labor-Gedächtnis','im Fundus übernommen','getrennt für Remy freigegeben','Nächster Versuch','Was Oskar gelernt hat'])assert.match(text,new RegExp(expected));
  assert.equal(x.body.querySelectorAll('details details').length>0,true);
});

test('blocked idea has no accept, third version has no revise, accepted card releases separately',()=>{
  const blocked=card('b',{verdict:'blocked',version:3,score:{...card('x').score,blocked:['Lösung sichtbar']}});
  const accepted=card('a',{vote:'accept',canRelease:true});
  const d=data();d.round.lab.cards=[blocked,accepted];d.round.lab.top=['b','a'];
  const x=fixture();x.api.render(d,false);
  assert.equal([...x.body.querySelectorAll('article')][0].textContent.includes('In den Fundus übernehmen'),false);
  assert.equal([...x.body.querySelectorAll('article')][0].textContent.includes('Nach zwei Überarbeitungen gesperrt'),true);
  assert.ok(x.find('Für Remy freigeben'));
});

test('open and state remain read-only and history plus unresolved costs survive',()=>{
  const d=data({priorUnresolved:true});d.round.previous='old';d.latest='new';d.round.cost=null;
  const x=fixture();x.api.render(d,false);
  x.find('Kreativlabor öffnen · kostenfrei').click();
  assert.deepEqual(x.sent,[{op:'open'}]);
  assert.match(x.body.textContent,/Vorherige Runde/);
  assert.match(x.body.textContent,/Neueste Runde/);
  assert.match(x.body.textContent,/Kosten ungeklärt/);
  assert.match(x.body.textContent,/Früherer Einmalversuch/);
});
