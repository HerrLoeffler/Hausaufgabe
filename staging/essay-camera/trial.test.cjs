'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {createHash}=require('node:crypto'),Module=require('node:module');
const root=path.resolve('private/integration'), quizId=process.env.TRIAL_CODE;
process.env.GCLOUD_PROJECT='gradecrew-staging-2026';
process.env.GRADECREW_SCAN_SYNTHETIC_QUIZZES='OLDPILOT';
const app=n=>require(root+'/scanEvidenceAction/lib/'+n);
const {executeScan}=app('scan-service'),trial=app('essay-trial.cjs');
const {bindConfirmedScans}=require('./private/deploy/submitAssessmentAttempt/lib/scan-submit');
const {tokenHash,buildAssessmentContract}=require('./private/deploy/startAssessmentAttempt/lib/assessment-core');
const sharp=require(root+'/node_modules/sharp');
const rubric=JSON.parse(fs.readFileSync(process.env.TEST_RUBRIC));
const sum=s=>createHash('sha256').update(s).digest('hex');
const now=Date.parse('2026-12-14T17:30:00Z');
// The fixture describes a dated trial. Keep the synthetic grant and both
// mocked handlers on the same clock, including on machines past its end.
let clock=now;
test.before(()=>test.mock.method(Date,'now',()=>clock));
test.after(()=>test.mock.restoreAll());
test.afterEach(()=>{clock=now;});
const title='Der Funt', story='Das wahr ein Fuchs.',text=title+'\n\n'+story;
const attemptId='a_'+'a'.repeat(28),attemptToken='t'.repeat(43),questionId='q1';
function setup(){
 const quiz={ownerId:'owner',published:true,startMode:'student',publishedAt:now-10};
 const sessionRunId='student_'+quiz.publishedAt;
 const q={id:questionId,position:0,type:'text',answerFormat:'essay',manualReview:true,text:'Schreibe eine Geschichte.',scanMode:'extend',points:27,essayRubric:structuredClone(rubric)};
 const {gradingKey}=buildAssessmentContract([q],'a'.repeat(48));
 const originalSnapshot=require('./private/deploy/startAssessmentAttempt/lib/teacher-review-snapshot').buildTeacherReviewSnapshot({quizId,attemptId,sessionRunId,questions:[q]});
 const grant={enabled:true,syntheticOnly:true,expiresAt:trial.deadline-1,quizId,ownerId:'owner',questionId,sourceHash:app('scan-access').sourceHash(q)};
 const base='quizzes/'+quizId;
 const map=new Map([[base,quiz],[base+'/questions/q1',q],['users/owner',{role:'admin',status:'active'}],
  [base+'/attempts/'+attemptId,{attemptId,quizId,sessionRunId,status:'running'}],
  ['assessmentPrivate/'+quizId+'_'+attemptId,{gradingKey,teacherReviewSnapshot:originalSnapshot,tokenHash:tokenHash(attemptToken)}],
  ['_wilmaPilotPrivate/essay-trial-'+quizId,grant]]);
 const store=new Map();
 const ref=p=>({path:p,id:p.split('/').at(-1),collection:k=>({doc:id=>ref(p+'/'+k+'/'+id)}),get parent(){return {parent:ref(p.split('/').slice(0,-2).join('/'))}}});
 const tx={get:async r=>({exists:map.has(r.path),data:()=>map.get(r.path)}),set:(r,v)=>map.set(r.path,v),create:(r,v)=>{assert(!map.has(r.path));map.set(r.path,v)},update:(r,v)=>{assert(map.has(r.path));map.set(r.path,{...map.get(r.path),...v})}};
 const db={doc:ref,runTransaction:fn=>fn(tx)};
 const bucket={file:p=>({save:async(bytes,opt)=>{assert.equal(opt.predefinedAcl,'private');store.set(p,bytes)},download:async()=>[store.get(p)]})};
 const call=(action,args={},owner=false)=>executeScan({auth:owner?{uid:'owner'}:null,data:{action,quizId,attemptId,questionId,attemptToken,...args}},{projectId:process.env.GCLOUD_PROJECT,db,bucket,timestamp:()=>now});
 let starts=0;const api=async(body,opt)=>{
  starts++;assert.equal(body.store,false);assert.equal(opt.maxRetries,0);assert(!JSON.stringify(body).includes(attemptToken));
  return {status:'completed',model:body.model,output_text:JSON.stringify({lines:[title,'',story].map(text=>({text,uncertain:false}))}),usage:{input_tokens:100,output_tokens:60}};
 };
 const mocks={'firebase-functions/v2/firestore':{onDocumentUpdated:(_,fn)=>fn,onDocumentDeleted:()=>null},'firebase-functions/params':{defineSecret:()=>null},
  'firebase-admin/firestore':{getFirestore:()=>db,Timestamp:{now:()=>now}},'firebase-admin/storage':{getStorage:()=>({bucket:()=>bucket})},
  './lib/openai-client':{getOpenAI:()=>({withOptions:options=>{assert.equal(options.baseURL,'https://eu.api.openai.com/v1');return {responses:{create:api}}}})}};
 const loader=Module._load,entry=root+'/recognizeScanPage/scan-recognition.js';let handler;
 try{Module._load=function(k,...a){return mocks[k]??loader.call(this,k,...a)};delete require.cache[require.resolve(entry)];handler=require(entry).recognizeScanPage}finally{Module._load=loader}
 const key=sum(JSON.stringify([quizId,attemptId,questionId]));
 const trigger=(id,before,after)=>{let r=ref('scanEvidence/'+key+'/captures/'+id);return handler({data:{before:{data:()=>({state:before})},after:{ref:r,data:()=>({...map.get(r.path),state:after})}}})};
 return {map,grant,q,call,trigger,starts:()=>starts,bind:(answer,revision)=>bindConfirmedScans({db,tx,quizId,attemptId,gradingKey,answers:{q1:answer},expectedScanConfirmations:{q1:{version:1,sourceRevision:1,revision}},quiz,originalSnapshot,sessionRunId,fail:(code,m)=>{throw Error(code+': '+m)}})};
}
async function prepare(){
 const f=setup();
 await f.call('configure',{expectedSourceHash:f.grant.sourceHash,enabled:true,confirm:true},true);
 const original=(await sharp(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1400"><rect width="1000" height="1400" fill="white"/><g font-size="54"><text x="90" y="130">'+title+'</text><text x="90" y="310">'+story+'</text></g></svg>')).jpeg().toBuffer()).toString('base64');
 const {captureId}=await f.call('add',{page:1,expectedRevision:0,original});
 await f.trigger(captureId,'pendingUpload','ready');
 const page=(await f.call('list')).pages[0];assert.equal(page.state,'prepared');
 return {...f,captureId,request:args=>f.call('recognize',{captureId,consent:true,...args}),recognize:()=>f.trigger(captureId,'prepared','ocrRequested')};
}
test('real image processing, handler, immutable first transcript, corrected receipt, submit and Wilma context',async()=>{
 const f=await prepare();
 await assert.rejects(f.request({consent:false}));await assert.rejects(f.request({attemptToken:'x'.repeat(43)}));
 await f.request();await f.recognize();await f.recognize();assert.equal(f.starts(),1);
 const first=async()=>(await f.call('list')).pages[0].firstTranscript.lines.map(l=>l.text).join('\n');
 assert.equal(await first(),text);
 const edited=text.replace('Fuchs','Dachs');
 const confirmed=await f.call('confirm',{expectedRevision:1,texts:[edited],addition:''});
 assert.equal(confirmed.text,edited);assert.equal(await first(),text);
 await assert.rejects(f.bind(text,confirmed.revision));
 const result=await f.bind(edited,confirmed.revision);
 assert.equal(result.answers.q1,edited);assert.deepEqual(result.scanBindings.q1.pageSources,['ocr']);
 const {prepareEssayContext}=await import('./private/deploy/reviewWilmaAnswers/lib/wilma/essay-criterion.mjs');
 const {resolveSubmissionEssaySource}=await import('./private/deploy/reviewWilmaAnswers/lib/wilma/scan-source.mjs');
 const submission={...result,attemptId};
 const resolve=()=>resolveSubmissionEssaySource({quizId,submissionId:attemptId,question:f.q,submission,read:async k=>f.map.get(k)});
 const ctx=prepareEssayContext(f.q,await resolve());
 assert.equal(ctx.text,edited);assert.equal(ctx.rubric.criteria.length,19);assert.equal(ctx.maximum,27);
 submission.answers.q1=text;await assert.rejects(resolve());submission.answers.q1=edited;
 const {validateEssayProposal,essayProviderTask}=await import('./private/deploy/reviewWilmaAnswers/lib/wilma/essay-criterion.mjs');
 const {createWilmaProvider}=await import('./private/deploy/reviewWilmaAnswers/lib/wilma/provider.mjs');
 const essay={criteria:ctx.rubric.criteria.map((c,i)=>({id:c.id,points:i===0?null:i===1?1:0,status:i===0?'unassessable':'assessed',comment:'Prüfmuster',evidence:i===1?[title]:[]})),issues:[{kind:'missing',criterionIds:[ctx.rubric.criteria[0].id],message:'Sauberkeit am Original prüfen.'}]};
 const task={maximum:27,task:f.q.text,answers:[{id:'a0',answer:edited}],essayCriterionContract:essayProviderTask(ctx)};
 const provider=createWilmaProvider({model:'gpt-5.6-luna',client:{responses:{create:async request=>{
   assert.equal(request.store,false);assert(!JSON.stringify(request).includes(attemptId));
   assert.equal(request.text.format.schema.properties.answers.items.properties.essay.type,'object');
   return {id:'resp_synthetic',status:'completed',output:[{content:[{type:'output_text',text:JSON.stringify({answers:[{id:'a0',essay}]})}]}],usage:{input_tokens:100,output_tokens:100}};
 }}}});
 const reply=await provider(task,{uid:'owner'});
 const validated=validateEssayProposal(reply.answers[0].essay,ctx);
 assert.equal(validated.essayAssessment.criteria.length,19);assert.equal(validated.points,null);
 assert.equal(validated.essayAssessment.criteria[0].status,'unassessable');
 assert.throws(()=>validateEssayProposal({...essay,criteria:essay.criteria.slice(1)},ctx));
 essay.criteria[1].evidence=['Erfundener Beleg'];assert.throws(()=>validateEssayProposal(essay,ctx));
});
for(const what of ['deadline','expired','revoked','new-question','closed','policy','owner','budget']){
 test('no external start for '+what,async()=>{
  const f=await prepare();await f.request();
  if(what==='deadline')clock=trial.deadline;
  if(what==='expired')f.grant.expiresAt=0;
  if(what==='revoked')f.grant.enabled=false;
  if(what==='new-question')f.q.text='Changed';
  if(what==='closed')f.map.get('quizzes/'+quizId).ended=true;
  if(what==='owner')f.map.get('users/owner').status='disabled';
  if(what==='policy')f.map.get('scanPolicies/'+quizId).enabled=false;
  if(what==='budget')f.map.set('_wilmaPilotPrivate/scan-test-'+quizId,{started:1,maxMicros:385000,captures:['x']});
  await f.recognize();assert.equal(f.starts(),0);
 });
}
test('project, prior trial and hard budget separation',()=>{
 assert(!trial.trial(quizId,'production'));assert(!trial.trial('OLDPILOT'));assert(trial.trial(quizId));
 let ledger;for(let i=1;i<=8;i++)ledger=trial.charge(ledger,{captureId:String(i)},{maxMicros:46595});
 assert.equal(ledger.maxMicros,372760);assert.equal(trial.charge(ledger,{captureId:'9'},{maxMicros:46595}),null);
});
