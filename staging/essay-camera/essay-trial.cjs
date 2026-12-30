'use strict';
// A separate, operator-provisioned grant. Never expands the old two-sample pilot.
const {createHash}=require('node:crypto');
const {assessmentRunId}=require('./assessment-run-id');
const {scanWindow}=require('./scan-window-legacy');
const {readTeacherReviewSnapshot}=require('./teacher-review-snapshot');
const {sourceHash,permitted}=require('./scan-access');
const {STAGING}=require('./scan-scope');
const hash=s=>createHash('sha256').update(s).digest('hex');
const trialDigest='TRIAL_DIGEST';
const deadline=Date.parse('2026-12-21T22:59:59Z');
const trial=(id,project=process.env.GCLOUD_PROJECT||process.env.GOOGLE_CLOUD_PROJECT)=>
  project===STAGING&&typeof id==='string'&&/^[A-Z0-9]{8}$/.test(id)&&hash(id)===trialDigest;
const deny=()=>{throw Object.assign(Error('Dieser Scan ist für den Aufsatztest nicht freigegeben.'),{code:'failed-precondition'})};
const check=v=>{if(!v)deny()};
async function authorize({db,tx,page,phase,now=Date.now()}){
  const {quizId,attemptId,questionId,captureId,original}=page;
  check(trial(quizId)&&now<deadline&&['prepare','request','reserve','send','finish'].includes(phase));
  check([attemptId,questionId].every(s=>typeof s==='string'&&/^[A-Za-z0-9_-]{1,120}$/.test(s)));
  check(Number.isInteger(page.page)&&page.page>=1&&page.page<=8&&!page.sourceDocument);
  const key=hash(JSON.stringify([quizId,attemptId,questionId]));
  check(/^[0-9a-f]{64}$/.test(original?.sha256)&&hash(page.page+':'+original.sha256)===captureId&&
    page.sourcePath==='privateScanEvidence/'+quizId+'/'+key+'/'+captureId);
  const read=async p=>(await tx.get(db.doc(p))).data();
  const base='quizzes/'+quizId,root='scanEvidence/'+key;
  const [quiz,attempt,priv,q,policy,work,current,grant]=await Promise.all([
    base,base+'/attempts/'+attemptId,'assessmentPrivate/'+quizId+'_'+attemptId,base+'/questions/'+questionId,
    'scanPolicies/'+quizId,root,root+'/captures/'+captureId,'_wilmaPilotPrivate/essay-trial-'+quizId
  ].map(read));
  check(quiz?.ownerId&&grant?.enabled===true&&grant.syntheticOnly===true&&grant.quizId===quizId&&
    grant.ownerId===quiz.ownerId&&grant.questionId===questionId&&grant.expiresAt<=deadline&&grant.expiresAt>now);
  const [owner,removed]=await Promise.all([read('users/'+quiz.ownerId),read('accountDeletions/'+quiz.ownerId)]);
  check(!removed&&owner&&['admin','teacher'].includes(owner.role)&&(owner.status||'active')==='active');
  check(attempt?.quizId===quizId&&attempt.attemptId===attemptId&&attempt.status==='running'&&!attempt.classroom&&
    !attempt.teacherPaper&&assessmentRunId(quiz,quizId,deny)===attempt.sessionRunId&&await scanWindow({attempt,quiz,now}));
  const questions=readTeacherReviewSnapshot(priv?.teacherReviewSnapshot,{quizId,attemptId,sessionRunId:attempt.sessionRunId});
  const question=questions[0];
  check(questions.length===1&&question.id===questionId&&question.answerFormat==='essay'&&question.type==='text'&&
    question.points===27&&question.essayRubric?.criteria?.length===19&&question.scanMode==='extend'&&
    sourceHash(question)===grant.sourceHash&&sourceHash({...q,id:questionId})===grant.sourceHash&&
    permitted(policy,{quizId,ownerId:quiz.ownerId,question,projectId:STAGING}));
  check(work?.pages?.[page.page-1]===captureId&&work.quizId===quizId&&work.attemptId===attemptId&&work.questionId===questionId&&
    current?.captureId===captureId&&current.original?.sha256===original.sha256&&current.sourcePath===page.sourcePath&&
    current.quizId===quizId&&current.attemptId===attemptId&&current.questionId===questionId&&current.page===page.page);
  const state={prepare:'ready',request:'prepared',reserve:'ocrRequested',send:'recognizing',finish:'recognizing'}[phase];
  check(current.state===state&&!current.firstTranscript);
  if(phase!=='prepare')check(/^[0-9a-f]{64}$/.test(page.correctedHash)&&current.correctedHash===page.correctedHash);
  if(['reserve','send','finish'].includes(phase))check(current.consent?.scope==='this_page_only'&&current.consent?.synthetic===true&&
    current.consent.original===original.sha256&&current.consent.derivative===current.correctedHash&&
    current.consent.revision===work.revision&&current.consent.sourceHash===grant.sourceHash);
  return {grant,revision:work.revision};
}
function charge(count,page,quote){
  const prior=count??{started:0,maxMicros:0,captures:[]};
  check(Array.isArray(prior.captures)&&prior.captures.length===prior.started&&Number.isSafeInteger(prior.maxMicros)&&prior.maxMicros>=0);
  check(Number.isSafeInteger(quote.maxMicros)&&quote.maxMicros>0);
  if(prior.started>=8||prior.maxMicros+quote.maxMicros>400000||prior.captures.includes(page.captureId))return null;
  return {started:prior.started+1,maxMicros:prior.maxMicros+quote.maxMicros,captures:[...prior.captures,page.captureId]};
}
module.exports={trial,authorize,charge,deadline};
