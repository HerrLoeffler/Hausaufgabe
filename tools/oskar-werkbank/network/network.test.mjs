import test from 'node:test';
import assert from 'node:assert/strict';
import {make,grade} from './core.mjs';
import {solve} from './blind.mjs';

const response=(t,s)=>({version:t.version,mask:s.pipes.reduce((m,i)=>m+2**i,0),flow:s.flow});
for (const [label,indices] of [['Serie',Array.from({length:20},(_,i)=>i)],['Reserve',[20,21]]]) {
  test(label+' · unabhängige Verteilungen, Leerabgaben, Sperren, Gleichstände und Zufall',()=>{
    let random=484;
    const pick=n=>((random=(Math.imul(random,1664525)+1013904223)>>>0)%n);
    for(const i of indices){
      const t=make(i);
      const plans=solve(t);
      const best=plans.filter(s=>s.cost===plans[0].cost);
      assert.ok(best.length>=2);
      for(const s of best) assert.equal(grade(i,{},response(t,s)).points,4);
      const answer=response(t,best[0]);
      const mark=patch=>grade(i,{},JSON.parse(JSON.stringify({...answer,...patch})));
      assert.equal(mark({mask:0,flow:Array(6).fill(null)}).points,0);
      assert.equal(mark({mask:0}).points,0);
      assert.equal(mark({mask:63}).points,2);
      const wrong=answer.flow.slice();
      wrong[t.loads[0][0]]=1;
      assert.equal(mark({flow:wrong}).points,1);
      const incomplete=answer.flow.slice();
      incomplete[t.loads[0][0]]=null;
      assert.equal(mark({flow:incomplete}).points,1);
      for(let j=0;j<100;j++)
        assert.ok(mark({mask:pick(64),flow:Array.from({length:6},()=>pick(11))}).points<4);
    }
  });
}
test('Zwei gleich günstige Ausbauten, kein fester Lösungsschlüssel',()=>{
  const t=make(0);
  const plans=solve(t);
  const masks=new Set(plans.filter(p=>p.cost===plans[0].cost).map(p=>response(t,p).mask));
  assert.ok(masks.size>=2);
});
test('Preisänderung, Rücknahme, unlösbare Vorgabe und manipulierte Antwort',()=>{
  const t=make(0);
  const answer=response(t,solve(t)[0]);
  const edits={prices:t.prices.map((_,i)=>answer.mask&(1<<i)?9:1)};
  const changed=make(0,edits);
  assert.throws(()=>grade(0,edits,answer));
  assert.equal(grade(0,edits,{...answer,version:changed.version}).points,3);
  assert.equal(grade(0,edits,response(changed,solve(changed)[0])).points,4);
  assert.throws(()=>make(0,{loads:[[0,30],[2,11]]}));
  assert.throws(()=>make(0,{loads:[[0,1],[2,11]]}));
  assert.throws(()=>make(0,{prices:[0]}));
  for(const patch of [{points:4},{flow:Array(6)},{mask:64},{mask:-1},{mask:1.5},{flow:['0',1,2,3,4,5]}])
    assert.throws(()=>grade(0,{}, {...answer,...patch}));
  assert.equal(grade(0,{},answer).points,4);
});
