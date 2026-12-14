import test from 'node:test';
import assert from 'node:assert/strict';
import {triage} from '../assessment-pilot/wilma.mjs';

const rows=[{id:'a',first:1,second:1,attention:'agree'},
 {id:'b',first:1,second:1.5,attention:'different'},
 {id:'c',first:2,second:1,attention:'priority'},
 {id:'d',first:null,second:1,attention:'open'}];
test('Wilma highlights missing evidence before large gaps without reordering rubric',()=>{
 const old=structuredClone(rows),result=triage(rows,false);
 assert.deepEqual(result.order,['d','c','b']);
 assert.equal(result.label,'1 Belegprüfung offen · 2 Abweichungen');
 assert.deepEqual(old,rows);
 assert.equal(JSON.stringify(result).includes('first'),false);
});
test('half-point crossing a grade boundary is urgent even without full point delta',()=>{
 const result=triage(rows.slice(0,2),true);
 assert.deepEqual(result.order,['b']);
 assert.match(result.label,/Notengrenze/);
 assert.equal(result.urgent,true);
 assert.equal(triage([rows[1]],false).urgent,false);
 assert.equal(triage(rows.slice(0,1),false).urgent,false);
 assert.deepEqual(triage(rows.slice(0,1),false).order,[]);
});
