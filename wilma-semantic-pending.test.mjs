import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewItem as clientItem} from './wilma-answer-review.mjs';
import {reviewItem as serverItem,applyAnswerDecision} from './functions/lib/wilma/scoring.mjs';
const question={id:'q',type:'text',text:'Nenne das englische Wort für Haustür.',points:1,acceptedAnswers:['front door','main door'],manualReview:false};
const base=answer=>({id:'s',status:'graded',answers:{q:answer},grading:{q:{correct:false,autoPoints:0,awardedPoints:0,maxPoints:1,needsReview:false}},totalPoints:0,maxPoints:1});
for(const [scope,reviewItem] of [['client',clientItem],['server',serverItem]]){
 for(const answer of ['front Tür','front','entrance door','unrelated answer'])test(scope+': nonempty unmatched text is pending, never a green definitive zero: '+answer,()=>{
  const item=reviewItem(question,base(answer),()=>[]);assert.equal(item.requiresReview,true);assert.equal(item.status,'open');assert.equal(item.semanticPending,true);assert.equal(item.awarded,0);
 });
 test(scope+': blank text offers free zero and remains teacher-required',()=>{for(const a of ['', '   ']){const sub=base(a);sub.grading.q.needsReview=true;const item=reviewItem(question,sub,()=>[]);assert.equal(item.requiresReview,true);assert.equal(item.suggested,0);assert.equal(item.needsAttention,true);}});
 test(scope+': new reference match remains a teacher-required proposal',()=>{const s=base('main door');s.grading.q={...s.grading.q,correct:true,autoPoints:1,awardedPoints:1,needsReview:true};assert.equal(reviewItem(question,s,()=>[]).requiresReview,true);assert.equal(reviewItem(question,s,()=>[]).suggested,1);});
 test(scope+': teacher confirmation of zero or partial points is not reopened',()=>{for(const points of [0,.5,1]){const s=base('front Tür');s.grading.q={...s.grading.q,reviewState:'confirmed',awardedPoints:points};assert.equal(reviewItem(question,s,()=>[]).requiresReview,false);}});
 test(scope+': deferred or missing rubric stays visibly pending',()=>{const s=base('front');s.grading.q.reviewState='deferred';assert.equal(reviewItem({...question,acceptedAnswers:[]},s,()=>[]).requiresReview,true);});
}
test('confirming one answer cannot finalize another unmatched text as zero',()=>{
 const q2={...question,id:'q2'},s=base('front Tür');s.answers.q2='front';s.grading.q2={...s.grading.q};
 const patch=applyAnswerDecision({question,questions:[question,q2],submission:s,parseGaps:()=>[],decision:{status:'confirmed',points:.5},gradeFromPercent:()=>5,scale:{thresholds:[91,77,57,39,25,0]}});
 assert.equal(patch.grade,null);assert.equal(patch.status,'review');assert.equal(patch.grading.q2.needsReview,true);assert.equal(patch.grading.q.awardedPoints,.5);
});
for(const [scope,reviewItem] of [['client',clientItem],['server',serverItem]])test(scope+': historical closed rule text stays preserved without altering awarded score',()=>{const s=base(' MAIN DOOR ');s.grading.q={autoPoints:1,awardedPoints:1,maxPoints:1,needsReview:false};const item=reviewItem(question,s,()=>[]);assert.equal(item.requiresReview,false);assert.equal(item.semanticPending,false);assert.equal(item.awarded,1);});
for(const [scope,reviewItem] of [['client',clientItem],['server',serverItem]])test(scope+': open is pending and distinct from an explicit teacher deferral',()=>{const s=base('front Tür');s.grading.q.reviewState='open';const item=reviewItem(question,s,()=>[]);assert.equal(item.requiresReview,true);assert.equal(item.deferred,false);assert.equal(item.status,'open');});
