import {test} from 'node:test';
import assert from 'node:assert/strict';
import {solve} from './blind.mjs';
import {make} from './core.mjs';

// Enumerate actual distributions independently from the 64-plan evaluator.
// Duplicating one order makes the second copy contribute no new requirement.
function compare(t) {
  const best=solve(t)[0].cost;
  const single=t.loads.map(order=>solve({...t,loads:[order,order]})[0].cost);
  return {best,single,essential:single.every(price=>price<best)};
}
test('Kein Tagesoptimum genügt für beide Bestellungen',()=>{
  const weak=[];
  for(let i=0;i<22;i++) if(!compare(make(i)).essential) weak.push(i);
  assert.deepEqual(weak,[]);
});

import {archiveV1,grade,alternatives} from './core.mjs';
function response(task,plan) {
  return {version:task.version,mask:plan.pipes.reduce((m,p)=>m+(1<<p),0),flow:plan.flow};
}
test('Archiv reproduziert die 14 Schwachstellen. Alte Antworten bleiben getrennt bewertbar.',()=>{
  const weak=[];
  for(let i=0;i<22;i++){
    const old=archiveV1.make(i);
    const answer=response(old,solve(old)[0]);
    assert.equal(archiveV1.grade(i,{},answer).points,4);
    if(!compare(old).essential){
      weak.push(i);
      assert.throws(()=>grade(i,{},answer),/veraltete/);
      assert.throws(()=>make(i,{loads:old.loads}),/nur einen Tag/);
    } else assert.deepEqual(make(i),old);
  }
  assert.deepEqual(weak,[1,2,3,5,6,7,9,10,11,13,15,18,19,21]);
});
test('Alle Vorschläge sind verschieden, trennend, lösbar und ohne Rückgriff auf Vorbelegung',()=>{
  let total=0;
  for(let i=0;i<22;i++){
    const options=alternatives(i);
    const versions=new Set([make(i).version]);
    for(const loads of options){
      const task=make(i,{loads});
      assert.ok(!versions.has(task.version));
      versions.add(task.version);
      assert.ok(compare(task).essential);
      const plans=solve(task);
      const answer=response(task,plans[0]);
      assert.equal(grade(i,{loads},answer).points,4);
      for(const order of task.loads){
        const cheapest=solve({...task,loads:[order,order]})[0];
        // Even with the correct pair of distributions, a one-day plan cannot pass both.
        const mask=response(task,cheapest).mask;
        assert.ok(grade(i,{loads},{...answer,mask}).points<=1);
      }
      total++;
    }
  }
  assert.equal(alternatives(3).length,0);
  assert.equal(total,200);
});
