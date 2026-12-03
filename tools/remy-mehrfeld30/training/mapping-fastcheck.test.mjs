import graph from './graph.cjs';
import review from '../review.cjs';
const {score,present}=review;
import assert from 'node:assert/strict';
import test from 'node:test';
import {cases,batches,assessBatch,fixture} from './mapping-fastcheck.mjs';
test('twenty independent case IDs in four provider payloads, with no correct-pair key in payloads',()=>{
 assert.equal(cases.length,20);
 assert.equal(new Set(cases.map(c=>c.id)).size,20);
 assert.equal(new Set(cases.map(c=>c.request)).size,20);
 const chunks=batches();
 assert.deepEqual(chunks.map(x=>x.inputs.length),[5,5,5,5]);
 assert.equal(new Set(chunks.map(x=>x.operationId)).size,4);
 for(const x of chunks.flatMap(x=>x.inputs)){
  assert.equal('pairs' in x,false);assert.equal('expectedKind' in x,false);
  if(x.id==='bio-vertebrates')assert.deepEqual(x.right,['Amphibien','Fische','Vögel']);
 }
});
test('correct fixture, wrong animal and forced mismatched format are distinguished',()=>{
 const first=batches()[0], supplied=first.inputs.map(i=>fixture(i.id));
 const ok=assessBatch(first,supplied);
 assert.equal(ok.filter(x=>x.state==='machine-pass').length,5);
 assert.equal(ok.find(x=>x.id==='bio-vertebrates').points,1.5);
 assert.equal(ok.some(x=>x.approved),false);
 supplied[0].pairs[0][1]='Säugetiere';
 assert.equal(assessBatch(first,supplied)[0].state,'blocked');
 const last=batches()[3], supplied2=last.inputs.map(i=>fixture(i.id));
 supplied2[1].kind='mapping';
 assert.equal(assessBatch(last,supplied2)[1].state,'blocked');
 assert.equal(assessBatch(last,last.inputs.map(i=>fixture(i.id))).filter(x=>x.state==='route-only').length,4);
});
test('missing, foreign and duplicate provider IDs fail without silently accepting or retrying',()=>{
 const batch=batches()[0], supplied=batch.inputs.map(i=>fixture(i.id));
 assert.throws(()=>assessBatch(batch,[...supplied,supplied[0]]),/duplicate/);
 assert.throws(()=>assessBatch(batch,[...supplied,{id:'unknown'}]),/foreign/);
 assert.equal(assessBatch(batch,supplied.slice(1))[0].state,'missing');
});

test('all sixteen authored mappings grade correctly through the existing lab path; keys stay private', ()=>{
 for(const c of cases.filter(x=>x.pairs)){
  const nodes=c.pairs.flatMap(([l,r],i)=>[{id:'source'+i,role:'source',label:l},{id:'target'+i,role:'target',label:r}]);
  const links=c.pairs.map((_,i)=>({from:'source'+i,to:'target'+i}));
  const q=graph.buildGraph({kind:'mapping',title:'Zuordnen',text:c.request,subject:c.subject,nodes,links},{id:c.id});
  const answers=graph.graphAnswer(q);
  const expected=c.pairs.length/2;
  assert.equal(score(q,answers),expected,c.id);
  assert.equal(score(q,[]),0,c.id);
  assert.equal(score(q,answers.slice(1)),expected-.5,c.id);
  assert.doesNotMatch(JSON.stringify(present('training:offline-check','training',q)),/"solution"|"edges"/,c.id);
 }
});
