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
