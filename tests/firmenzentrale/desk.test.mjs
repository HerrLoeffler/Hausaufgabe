import test from 'node:test';
import assert from 'node:assert/strict';
import {overview,workflowGroups,report,readPublic} from '../../docs/prototypes/firmenzentrale/desk-model.mjs';
import {readFileSync} from 'node:fs';
const cases=JSON.parse(readFileSync(new URL('../../docs/prototypes/firmenzentrale/desk-cases.json',import.meta.url))).map(t=>({...t,id:t.key}));
const now=Date.parse('2026-12-14T16:00:00Z');
const state={operations:{items:cases}};
test('six workflow failures form one issue, not six incidents or an outage',()=>{
 const b=overview(state,now);assert.equal(b.signals.length,1);assert.equal(b.signals[0].g.count,6);assert.equal(b.signals[0].level,'hold');assert.match(report(b,now),/Modell und Preis/);
});
test('a later success clears a run warning, a different branch cannot',()=>{
 const g=overview(state,now).signals[0].g;
 const fail=[1,g.title,'main','failure','2026-12-01',g.path];
 const ok=[2,g.title,'main','success','2026-12-02',g.path];
 assert.equal(workflowGroups([fail,ok])[0].failed,false);
 assert.equal(workflowGroups([fail,[...ok.slice(0,2),'other',...ok.slice(3)]]).length,2);
});
test('urgent, stale and due are distinct and only a matching acknowledgement counts',()=>{
 const t={...cases[2],desk:{incident:{at:'2026-12-13',message:'test'},seen:'manual:1',due:'2026-12-10'},decision:{state:'open',question:'Test?'}};
 const b=overview({operations:{items:[t,t]}},now);assert.equal(b.rows.length,1);assert.equal(b.issues.length,1);assert.equal(b.signals[0].seen,false);assert.equal(b.rows[0].overdue,true);assert.equal(b.rows[0].done,false);
});
test('a partial refresh cannot become an empty green status',async()=>{
 await assert.rejects(readPublic(async()=>({})));
 const calls=[];const data=await readPublic(async path=>{calls.push(path);return path.startsWith('pulls')?[]:{workflow_runs:[]}},now);
 assert.equal(calls.length,2);assert.equal(data.seenAt,'2026-12-14T16:00:00.000Z');
});
