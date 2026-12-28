import test from 'node:test';
import assert from 'node:assert/strict';
import {models} from './probe.mjs';
const [de,t,limit,cards,bulbs] = models;
const json = v => JSON.parse(JSON.stringify(v));
const all = m => Array.from({length:20},(_,i)=>m.make(i));

for (const model of models) test(model.id+' · 20 Aufgaben, vier Leistungen und ungültige Antworten', () => {
  const cases = all(model);
  assert.equal(new Set(cases.map(c=>JSON.stringify(c.data))).size,20);
  for(const item of cases) {
    const {solution,alternative,wrong,partial,data} = json(item);
    assert.notDeepEqual(solution,alternative);
    assert.deepEqual([solution,alternative,wrong,partial].map(a=>model.gradeAnswer(data,a)),[2,2,0,1]);
    for(const bad of [null,undefined,NaN,true,{},'','2',[],[{}], [null,{}], {points:2}, {...solution,points:2}]) {
      assert.equal(model.gradeAnswer(data,bad),0);
    }
    assert.ok(!Object.keys(data).some(k=>/solution|answer|points|index|correct/i.test(k)));
    assert.deepEqual(item.data,data);
  }
});

test('Pluralprobe · keine Verwechslung von Verwandtschaft und Plural',()=>{
  const {data} = de.make(1);
  assert.equal(de.gradeAnswer(data,{pick:2,subject:'Die Väter',form:'wollen'}),2);
  assert.equal(de.gradeAnswer(data,{pick:2,subject:'die Eltern',form:'wollen'}),1);
  assert.equal(de.gradeAnswer(data,{pick:4,subject:'die Eltern',form:'backen'}),0);
  assert.equal(de.gradeAnswer(data,{pick:2,subject:'die Va\u0308ter',form:' wollen  '}),2);
  assert.doesNotMatch(JSON.stringify(data),/Väter|wollen/);
  const c = de.make(0);
  assert.equal(de.gradeAnswer(c.data,{pick:1,subject:'die Kinder',form:'haben'}),2);
  assert.equal(de.gradeAnswer(c.data,{pick:4,subject:'die Kinder',form:'haben'}),1);
});

test('Temperatur · Zwischenwert und Ergebnis bei beiden Reihenfolgen',()=>{
  for (const {data:d} of all(t)) for(const first of [0,1]){
    let mid=d.start+d.changes[first], end=mid+d.changes[1-first];
    assert.ok(d.start*end<0);
    assert.equal(t.gradeAnswer(d,{first,mid,end}),2);
    assert.equal(t.gradeAnswer(d,{first,mid,end:null}),1);
    assert.equal(t.gradeAnswer(d,{first,mid:null,end}),1);
    assert.equal(t.gradeAnswer(d,{first,mid:String(mid),end}),0);
  }
});

test('Regeln · jede gültige Zahl zählt genau einmal, beide Richtungen und Grenzen',()=>{
  for(const {data:d} of all(limit)) {
    const [a,b]=d.limits;
    for(let n=0;n<=d.max;n++) for (const rule of ['A','B']) {
      const row={value:n,rule};
      let valid=rule==='A'? n>=a && n<b : n>=b && n<a;
      assert.equal(limit.gradeAnswer(d,[row,row]),Number(valid));
    }
  }
});

test('Karten · jede regelgerechte Anordnung und genau die vorgegebene Kartenanzahl',()=>{
  for(const {data:d} of all(cards)) {
    for(let i=0;i<2**d.count;i++) {
      const row=Array.from({length:d.count},(_,j)=>(i>>j)&1);
      const total=row.reduce((acc,b)=>acc+(b?d.high:d.low),0);
      assert.equal(cards.gradeAnswer(d,{row,subtotal:null}),Number(total===d.total));
    }
    assert.equal(cards.gradeAnswer(d,{row:Array(d.count+1).fill(1),subtotal:null}),0);
  }
});

test('Schaltplan · unabhängiges Durchspielen beider Tastendrücke',()=>{
  for(const {data:d} of all(bulbs)) {
    const lit=new Set(d.start), twice=[], seen=new Set();
    for (const button of d.buttons) for (const n of button) {
      if(seen.has(n)) twice.push(n);
      seen.add(n);
      if(!lit.delete(n)) lit.add(n);
    }
    assert.equal(bulbs.gradeAnswer(d,{lit:[...lit],twice}),2);
    assert.equal(bulbs.gradeAnswer(d,{lit:[...lit],twice:[twice[0],twice[0]]}),0);
  }
});

test('Ein richtiges Gegenbeispiel bleibt bei offener zweiter Eingabe erhalten',()=>{
  const {data,solution} = limit.make(3);
  assert.equal(limit.gradeAnswer(data,[solution[0],{value:0,rule:''}]),1);
  assert.equal(limit.gradeAnswer(data,[solution[0],{value:1,rule:'X'}]),0);
});

// Optional DOM rehearsal. The project already provides jsdom in its UI test runtime.
// Set JSDOM_PATH to the installed package's absolute directory to include it.
test('100 Bedienproben im DOM mit neu geöffneter Eingabe', {skip:!process.env.JSDOM_PATH}, async()=>{
  const {createRequire}=await import('node:module');
  const {JSDOM}=createRequire(import.meta.url)(process.env.JSDOM_PATH);
  const {mounts}=await import('./probe-ui.mjs');
  const dom=new JSDOM('<main></main>');
  const root=dom.window.document.querySelector('main');
  const query=selector=>Array.from(root.querySelectorAll(selector));
  const set=(input,text)=>{
    input.value=String(text);
    input.dispatchEvent(new dom.window.Event('input',{bubbles:true}));
  };
  const old=globalThis.document;
  try {
    globalThis.document=dom.window.document;
    for(const model of models) for(const {data,solution:s} of all(model)){
      let a;
      mounts[model.id](root,data,result=>{a=result},null);
      assert.equal(a,undefined);
      if(model===de) {
        assert.equal(query('input').length,0);
        const first=query('button').find(b=>b.textContent===data.words[s.pick]);
        first.click();
        assert.equal(query('input').length,0);
        query('.gp-next')[0].click();
        const [subject,form]=query('input');
        assert.equal(subject.value+form.value,'');
        set(subject,s.subject); set(form,s.form);
      } else if(model===t) {
        query('button')[s.first].click();
        const [mid,end]=query('input');
        set(mid,s.mid);set(end,s.end);
      } else if(model===limit) {
        s.forEach(({value,rule},i)=>{
          set(query('input')[i],value);
          query('button')[2*i+Number(rule==='B')].click();
        });
      } else if(model===cards) {
        s.row.forEach((bit,i)=>{if(bit) query('button')[i].click()});
        set(query('input')[0],s.subtotal);
      } else {
        for(const n of s.lit) query('button')[n-1].click();
        for(const n of s.twice) query('button')[6+n-1].click();
      }
      assert.equal(model.gradeAnswer(data,a),2,model.id);
      const before=query('input,button').map(el=>[el.value,el.textContent,el.getAttribute('aria-pressed')]);
      mounts[model.id](root,json(data),()=>assert.fail('restoring must not submit'),json(a));
      const after=query('input,button').map(el=>[el.value,el.textContent,el.getAttribute('aria-pressed')]);
      assert.deepEqual(after,before);
    }
  } finally {
    dom.window.close();
    if(old===undefined) delete globalThis.document; else globalThis.document=old;
  }
});

test('Watt · zehn Sätze aus der Staging-Reihe verwenden eigene serverseitige Beispielkennungen',()=>{
  const examples=all(de);
  assert.equal(new Set(examples.map(c=>c.data.exampleId)).size,20);
  const subjects=['Krabben','Möwen','Kinder','Fischer','Boote','Robben','Jungen','Segelboote','Mädchen','Delfine'];
  for(const [i,noun] of subjects.entries()) {
    const {data}=examples[10+i];
    const a={pick:2,subject:'Die '+noun,form:[1,5,7,9].includes(i)?'sind':'haben'};
    assert.equal(data.exampleId,'watt-'+String(i+1).padStart(2,'0'));
    assert.equal(de.gradeAnswer(data,a),2);
    assert.equal(de.gradeAnswer({...data,words:[...data.words,'heute']},a),2);
    assert.equal(de.gradeAnswer({...data,exampleId:'unbekannt'},a),0);
    assert.equal(de.gradeAnswer(data,{...a,exampleId:data.exampleId}),0);
    assert.equal(de.gradeAnswer(data,{...a,subject:data.words.slice(0,2).join(' ')}),1);
    assert.equal(de.gradeAnswer(data,{...a,form:data.words[2]}),1);
  }
  assert.equal(examples[18].data.words.join(' '),'Das Mädchen hat eine Muschel in den Eimer gelegt');
});

test('Pluralprobe · alternative Formen gelten nur beim zugehörigen Subjekt und passendem Verb',()=>{
  for (const [seed,subject,other,form] of [
    [16,'die Jungs','die Jungen','haben'],
    [19,'die Delphine','die Delfine','sind']
  ]) {
    const {data}=de.make(seed);
    for(const word of [subject,other,subject.toUpperCase()]) {
      assert.equal(de.gradeAnswer(data,{pick:2,subject:word,form}),2);
      assert.equal(de.gradeAnswer(data,{pick:2,subject:word,form:'hat'}),1);
    }
    assert.equal(de.gradeAnswer(de.make(10).data,{pick:2,subject,form:'haben'}),1);
    assert.ok(!JSON.stringify(data).includes(subject.split(' ')[1]));
  }
});
