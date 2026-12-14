import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {fixture,q} from './runtime-fixture.mjs';
import {decisionState} from './decision.mjs';
import {decisionQuestionSnapshot} from './decision-state.mjs';

const auth={uid:'owner'};
function school(){
 const f=fixture();
 Object.assign(f.deps,{projectId:'gradecrew-staging-2026',monthlyBudget:true,schoolMode:true});
 return f;
}
test('school refuses automatic, explicit and repeat AI before reads, quota and reservation',async()=>{
 for(const extra of [{},{allowPaid:true,schoolMode:false},{allowPaid:false},{retry:true,expectedFailureAt:123}]){
  const f=school();
  await assert.rejects(f.handler()({auth,data:{...f.review,...extra}}),e=>e.httpStatus===409&&/Schulmodus/.test(e.message));
  assert.deepEqual([f.calls,f.quotas,f.reads,f.writes.length,f.results.size],[0,0,0,0,0]);
 }
});
test('school allows original context and manual grading without learning from a child',async()=>{
 const f=school(), run=f.handler();
 const ctx=await run({auth,data:{action:'context',quizId:'quiz',submissionIds:['s1']}});
 assert.equal(ctx.providerStarts,0);
 const path='quizzes/quiz/submissions/s1';
 await run({auth,data:{action:'decision',quizId:'quiz',submissionId:'s1',questionId:'q1',
  operationId:'manual_school_decision_001',expectedState:decisionState(f.docs.get(path)),
  expectedQuestions:{q1:createHash('sha256').update(decisionQuestionSnapshot(q)).digest('hex')},
  decision:{status:'confirmed',points:1.5}}});
 assert.equal(f.docs.get(path).grading.q1.awardedPoints,1.5);
 assert.equal(f.writes.some(p=>p.includes('wilma-fundus')),false);
 const before=f.writes.length;
 const result=await run({auth,data:{action:'learn',quizId:'quiz',submissionId:'s1'}});
 assert.equal(result.learned,0);
 assert.equal(f.writes.length,before);
 assert.equal(f.calls,0);
});
