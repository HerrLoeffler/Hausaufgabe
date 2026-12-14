// Local acceptance check. Pass a newly assembled, private test directory.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {runInNewContext} from 'node:vm';

const root=resolve(process.argv[2]);
const require=createRequire(import.meta.url);
const scan=join(root,'scan/lib');
const {executeScan}=require(join(scan,'scan-service.js'));
const {confirm}=require(join(scan,'scan-contract.js'));
const data={action:'recognize',consent:true};
await assert.rejects(executeScan({data},{projectId:'gradecrew-staging-2026'}),/Schulmodus/);
const page={captureId:'sample',state:'ocrNotEnabled'};
const state={pages:['sample'],revision:1};
const manual=confirm(state,{texts:['Hier steht ein Beispielsatz.'],expectedRevision:1},[page],'correct');
assert.equal(manual.pages[0].source,'manual');
assert.throws(()=>confirm(state,{texts:['Beispiel'],expectedRevision:1},[page],'view'));
const code=await readFile(join(root,'ocr/scan-recognition.js'),'utf8');
assert.doesNotMatch(code,/openai|transcribe|responses\.create|defineSecret/i);
const handlers={};
runInNewContext(code,{exports:handlers, require:id=>{
 if(id==='firebase-functions/v2/firestore')return {onDocumentUpdated:(_,fn)=>fn,onDocumentDeleted:(_,fn)=>fn};
 if(id==='./lib/scan-scope')return {STAGING:'gradecrew-staging-2026'};
 if(['firebase-admin/firestore','firebase-admin/storage'].includes(id))return {};
 throw Error('Unexpected dependency '+id);
}});
assert.equal(typeof handlers.deleteScanEvidenceForQuiz,'function');
await handlers.recognizeScanPage({data:{before:{data:()=>({state:'prepared'})},after:{data:()=>({state:'ocrRequested'})}}});
const runtime=join(root,'wilma/lib/wilma');
const mod=name=>import(pathToFileURL(join(runtime,name+'.mjs')));
const {fixture,q}=await mod('runtime-fixture');
const {decisionState}=await mod('decision');
const {decisionQuestionSnapshot}=await mod('decision-state');
const {createTeacherWilmaRuntime}=await mod('runtime');
const f=fixture(), auth={uid:'owner'}, run=createTeacherWilmaRuntime({...f.deps,monthlyBudget:true,projectId:'gradecrew-staging-2026'});
for(const action of ['review','hint-memory','shared-criterion']){
 await assert.rejects(run({auth,data:{...f.review,allowPaid:true,action}}),/Schulmodus/);
}
assert.equal((await run({auth,data:{action:'learn'}})).learned,0);
assert.equal(f.reads,0);
const path='quizzes/quiz/submissions/s1';
const request={action:'decision',quizId:'quiz',submissionId:'s1',questionId:'q1',operationId:'school_manual_001',
 expectedState:decisionState(f.docs.get(path)),expectedQuestions:{q1:createHash('sha256').update(decisionQuestionSnapshot(q)).digest('hex')},
 decision:{status:'confirmed',points:1.5}};
await assert.rejects(run({auth,data:{...request,decision:{...request.decision,teacherHint:{shareConsent:true}}}}),/Schulmodus/);
await run({auth,data:request});
assert.equal(f.docs.get(path).grading.q1.awardedPoints,1.5);
assert.equal(f.writes.some(p=>/fundus|hint|shared/.test(p)),false);
assert.deepEqual([f.calls,f.quotas],[0,0]);
console.log('PASS: manual transcript, OCR disabled, manual grade, no shared learning or provider call.');
