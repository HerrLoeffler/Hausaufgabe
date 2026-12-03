import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {canonicalDecisionState} from '../wilma-decision-state.mjs';
import {createWilmaSchoolExport} from '../school-export-context.mjs';
const hash=v=>createHash('sha256').update(v).digest('hex');
export function contextFixture(){
 const questions=[{id:'q',position:0,type:'text',text:'Ursprüngliche Frage',reviewCriteria:'Begründung',points:2}];
 const sub={id:'s',attemptId:'s',sessionRunId:'run',teacherReviewSnapshotVersion:1,studentName:'Fiktiv Null',answers:{q:''},grading:{q:{awardedPoints:0,maxPoints:2,needsReview:false,reviewState:'confirmed'}},status:'graded',totalPoints:0,maxPoints:2,percent:0,grade:6,gradeScaleSnapshot:{thresholds:[91,77,57,39,25,0]},submittedAt:Date.UTC(2026,11,3,9),reviewedAt:Date.UTC(2026,11,3,9,1),reviewedBy:'owner'};
 const ctx={actor:'owner',epoch:1,quiz:{id:'Q',ownerId:'owner',title:'Fiktive Arbeit'},submissions:[sub]};let calls=0;
 const f={ctx,sub,questions,get calls(){return calls;},mutateReceipt:r=>r};
 f.request=async data=>{calls++;assert.equal(data.action,'context');assert.ok(data.submissionIds.every(id=>ctx.submissions.some(s=>s.id===id)));const revision=hash(JSON.stringify(questions));return f.mutateReceipt({source:'private-original-snapshot',providerStarts:0,contexts:data.submissionIds.map(id=>({submissionId:id,state:hash(canonicalDecisionState(ctx.submissions.find(s=>s.id===id))),revision})),sets:{[revision]:structuredClone(questions)}});};
 f.run=createWilmaSchoolExport({getContext:()=>ctx,request:d=>f.request(d),now:()=>Date.UTC(2026,11,3,9,5)});return f;
}
