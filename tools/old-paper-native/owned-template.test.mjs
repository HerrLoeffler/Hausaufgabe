import test from 'node:test';
import assert from 'node:assert/strict';
import {eligiblePaperSource,prepareOwnedPaper,verifiedPair} from './owned-template.mjs';

const pair='3938fa0ffcd8521ce3f0770b7657c7511fccb3b718d74632a42bd65db06fce3c';
const owner='test-owner';
const template={id:'mock',questionCount:15,totalPoints:29,ownerId:owner};
test('no geometry-only guess for unknown files, even when counts agree',async()=>{
  const counts={fieldCounts:[18,6,4,7,4,4,4,4,3],fields:54,groups:9,pages:4};
  assert.equal(await verifiedPair('duplicate-layout','another-key',counts,2),null);
  assert.equal(await verifiedPair('unknown',null,counts,2),null);
  assert.equal(eligiblePaperSource('unknown',template,owner),false);
});
test('source restricted to ordinary unpublished drafts owned by the teacher',()=>{
  assert(eligiblePaperSource(pair,template,owner));
  assert(!eligiblePaperSource(pair,template,null));
  for (const delta of [{ownerId:'another'},{questionCount:13},{totalPoints:28.5},
    {shareEnabled:true},{published:true},{ended:true},{rightsHold:true},{isDeleted:true},
    {digitization:{}},{audioQuestionCount:1},{solutionAudioQuestionCount:1},{freeDreisatzV1:true}]){
    assert(!eligiblePaperSource(pair,{...template,...delta},owner));
  }
});
test('title, count and points do not establish an exact match',async()=>{
  const questions=Array.from({length:15},(_,i)=>({position:i+1,text:'Unbekannt '+i,points:i?2:1,type:'text',
    imageDataUrl:i<7?'example':null}));
  let called=false;
  await assert.rejects(prepareOwnedPaper({pair,quiz:template,uid:owner,questions,clean:()=>{called=true}}),/passt nicht/);
  assert(!called);
});
