import test from 'node:test';
import assert from 'node:assert/strict';
import {evidenceBoard, safeEvidenceLink} from '../../docs/prototypes/firmenzentrale/evidence-model.mjs';
const now=Date.parse('2026-12-14T12:00:00Z');
const source={id:'proof',title:'Nachweis',at:'2026-12-09',checkedAt:'2026-12-14',environment:'local',sha256:'a'.repeat(64),url:'./evidence/proof.txt',kind:'handoff'};
const item={id:'lab',title:'Labor',workKey:'lab-work',environment:'local',sourceIds:['proof'],works:'Lokaler Vertrag gemeldet.',blocker:'Browserprüfung fehlt.',next:'Fiktiven Fall öffnen.',test:{kind:'local',instructions:['Fiktiven Vorgang öffnen.']}};
const bundle={capturedAt:'2026-12-14',sources:[source],items:[item]};
test('a document report stays reported and cannot award an acceptance or release',()=>{
 const v=evidenceBoard(bundle,[{id:'bound',key:'lab-work'}],now).items[0];
 assert.equal(v.workId,'bound');assert.equal(v.proofLabel,'Aus Übergabe');assert.equal(v.accepted,false);assert.equal(v.testable,true);
});
test('a fresh read cannot rejuvenate an old artifact or keep its test invitation enabled',()=>{
 const v=evidenceBoard({...bundle,sources:[{...source,at:'2026-10-25'}]},[],now).items[0];
 assert.equal(v.stale,true);assert.equal(v.testable,false);assert.match(v.proofProblem,/älter|veraltet/i);
});
test('missing evidence, invalid dates and missing hashes fail visibly without losing the next step',()=>{
 for(const sources of [[],[{...source,at:'invalid'}],[{...source,sha256:''}]]){
  const v=evidenceBoard({...bundle,sources},[],now).items[0];assert.equal(v.testable,false);assert.ok(v.proofProblem);assert.equal(v.next,'Fiktiven Fall öffnen.');
 }
});
test('expired preview and environment mismatch cannot be advertised as testable',()=>{
 for(const delta of [{test:{kind:'preview',url:'https://example.test',expiresAt:'2026-11-25',instructions:['Öffnen']}},{environment:'production'}]){
  const v=evidenceBoard({...bundle,items:[{...item,...delta}]},[],now).items[0];assert.equal(v.testable,false);
 }
});
test('unsafe links are never clickable evidence; fixed same-origin extracts remain usable',()=>{
 assert.equal(safeEvidenceLink('javascript:alert(1)'),null);assert.equal(safeEvidenceLink('//evil.test/a'),null);assert.equal(safeEvidenceLink('./evidence/proof.txt'),'./evidence/proof.txt');assert.equal(safeEvidenceLink('https://github.com/HerrLoeffler/Hausaufgabe/pull/295'),'https://github.com/HerrLoeffler/Hausaufgabe/pull/295');
});
