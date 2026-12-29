import test from 'node:test';
import assert from 'node:assert/strict';
import {solve} from './blind.mjs';
import {make,grade} from './core.mjs';
import {mount} from './view.mjs';

// Minimal UI event simulation. Does not emulate layout, touch, focus or browser storage.
function surface() {
  const elements=[];
  const doc={createElement(tag){
    const el={tag,style:{},append(){},setAttribute(k,v){this[k]=v}};
    elements.push(el);
    return el;
  }};
  const root={ownerDocument:doc,append(){},replaceChildren(){elements.length=0}};
  const all=tag=>elements.filter(e=>e.tag===tag);
  return {root,all};
}
function student(all){
  const pipes=all('button').slice(0,6).map(b=>b.textContent.match(/\d+/g).map(Number));
  const loads=all('legend').map(({textContent:t})=>[
    'ABC'.indexOf(t.split(' · ')[2][0]),Number(t.match(/(\d+) l/)[1])]);
  return solve({limits:pipes.map(r=>r[0]),prices:pipes.map(r=>r[1]),loads})[0];
}
test('22 sichtbare Aufgaben, Rücknahme, Wiederaufnahme und Speicherfehler (Simulation)',()=>{
  for(let i=0;i<22;i++){
    const {root,all}=surface();
    const task=make(i);
    let saved,fail=false;
    const save=a=>{
      if(fail) throw Error();
      saved=JSON.stringify(a);
    };
    mount(root,task,save);
    const plan=student(all);
    for(const j of plan.pipes) all('button')[j].onclick();
    const before=saved;
    all('button')[0].onclick();
    all('button').at(-1).onclick();
    assert.equal(saved,before);
    for(const [j,x] of plan.flow.entries()){
      const field=all('select')[j];
      field.value=String(x);
      field.onchange();
      if(j===2) mount(root,task,save,JSON.parse(saved));
    }
    assert.equal(grade(i,{},JSON.parse(saved)).points,4);
    fail=true;
    const prior=saved;
    all('button')[0].onclick();
    assert.equal(saved,prior);
    assert.match(all('p').at(-1).textContent,/fehlgeschlagen/);
    assert.throws(()=>mount(root,make((i+1)%22),save,JSON.parse(saved)));
  }
});

import {mountOrders} from './editor.mjs';
import {orders,archiveV1} from './core.mjs';

test('Bestellungen bearbeiten, ungeeignete Mengen, Offlinefehler, andere Zahlen und Rücknahme (Simulation)',async()=>{
  const {root,all}=surface();
  const saved=[];
  let fail=false;
  const session=orders(2,{},async(version,recipe)=>{
    if(fail) throw Error();
    saved.push({version,recipe});
  });
  const first=session.read();
  mountOrders(root,first,session.commit);
  const [apply,other,back]=all('button');
  const message=()=>all('p')[0].textContent;
  const write=loads=>loads.forEach(([,n],i)=>all('input')[i].value=String(n));
  const read=()=>all('input').map(f=>Number(f.value));
  assert.deepEqual(read(),[11,10]);
  write(archiveV1.make(2).loads);
  await apply.onclick();
  assert.match(message(),/nur einen Tag/);
  assert.deepEqual(read(),[11,10]);
  assert.equal(saved.length,0);
  assert.equal(back.disabled,true);
  fail=true;
  await other.onclick();
  assert.match(message(),/fehlgeschlagen/);
  assert.deepEqual(session.read(),first);
  fail=false;
  write(first.options.at(-1));
  await apply.onclick();
  assert.equal(saved.length,1);
  assert.deepEqual(make(2,saved[0].recipe),session.read().task);
  const changed=session.read();
  await other.onclick();
  assert.notEqual(changed.task.version,session.read().task.version);
  assert.notEqual(first.task.version,session.read().task.version);
  fail=true;
  await back.onclick();
  assert.match(message(),/fehlgeschlagen/);
  fail=false;
  await back.onclick();
  assert.deepEqual(session.read(),changed);
  await back.onclick();
  assert.deepEqual(session.read(),first);
  assert.equal(back.disabled,true);
  assert.equal(saved.length,4);
  const only=orders(3,{},()=>assert.fail('kein Schreibvorgang erwartet'));
  mountOrders(root,only.read(),only.commit);
  await all('button')[1].onclick();
  assert.match(message(),/keine weitere/);
});
test('Parallele und veraltete Bearbeitungen schreibt die Sitzung nicht',async()=>{
  let finish;
  const session=orders(0,{},()=>new Promise(resolve=>{finish=resolve}));
  const {task,options}=session.read();
  const p=session.commit(task.version,options[0]);
  await assert.rejects(session.commit(task.version,options[1]),/gerade gespeichert/);
  assert.deepEqual(session.read().task,task);
  finish();
  await p;
  await assert.rejects(session.commit(task.version,options[1]),/erneut öffnen/);
  assert.deepEqual(session.read().task.loads,options[0]);
});
test('Zwei nach dem Umbau angelegte Fremdfälle mit Extremwerten aus den sichtbaren Feldern (Simulation)',()=>{
  const checks=[
    {limits:[1,7,7,1,2,2],prices:[9,1,1,9,3,4],loads:[[0,7],[1,8]]},
    {limits:[7,7,3,1,5,4],prices:[1,1,3,8,2,5],loads:[[-1,14],[0,6]]}
  ];
  for(const [i,recipe] of checks.entries()){
    const {root,all}=surface();
    let saved;
    mount(root,make(0,recipe),value=>saved=value);
    const plan=student(all);
    assert.equal(plan.cost,[25,7][i]);
    for(const j of plan.pipes) all('button')[j].onclick();
    for(const [k,value] of plan.flow.entries()){
      const input=all('select')[k];
      input.value=String(value);
      input.onchange();
    }
    assert.equal(grade(0,recipe,saved).points,4);
  }
});
