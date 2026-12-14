import test from 'node:test';import assert from 'node:assert/strict';
import {dayBoard,dayRows} from '../../docs/prototypes/firmenzentrale/day-model.mjs';
const now=Date.parse('2026-12-14T12:00:00Z');
function item(id,title,at,outcome='passed'){
 return {id,key:id,title,priority:9,next:'Fiktiver nächster Schritt',daily:{version:id,tests:[{id:'p-'+id,version:id,environment:'local',kind:'manual_local_test',outcome,testedAt:at,at,steps:'Fiktiv wiederholen'}]}};
}
test('overview filters and sorting use proof time and exactly the same case IDs',()=>{const a=item('a','Zulu','2026-12-14T08:00:00Z'),b=item('b','Alpha','2026-12-14T10:00:00Z'),c=item('c','Blocker','2026-12-14T11:00:00Z','failed');const board=dayBoard([a,b,c,a],null,now);assert.deepEqual(dayRows(board,'testable','newest').map(i=>i.id),['b','a']);assert.deepEqual(dayRows(board,'testable','oldest').map(i=>i.id),['a','b']);assert.deepEqual(dayRows(board,'all','title').map(i=>i.id),['b','c','a']);assert.equal(dayRows(board,'blocked','priority')[0].id,'c');assert.equal(board.items.length,3);assert.equal(board.items[0].next,'Fiktiver nächster Schritt');});
test('manual test has directly available version location steps and proof date',()=>{const row=dayBoard([item('v3','Fiktiv','2026-12-14T10:00:00Z')],null,now).items[0];assert.equal(row.locations[0].version,'v3');assert.equal(row.locations[0].kind,'local');assert.equal(row.locations[0].steps,'Fiktiv wiederholen');assert.equal(row.evidenceAt,'2026-12-14T10:00:00Z');});
