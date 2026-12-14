import {prepareReviewMedia} from './media.mjs';
import {createRequire} from 'node:module';
const {readTeacherReviewSnapshot}=createRequire(import.meta.url)('./assessment-snapshot.cjs');
import {reviewTypes,reviewTask} from './task-contract.mjs';
import {createHash} from 'node:crypto';
import {createReviewService,ReviewError} from './core.mjs';
import {quoteReview,reserveBalance,settleBalance,normalizeLegacyAllowance,normalizeLiveAllowance,LIVE_MONTHLY_MICROS,MODEL} from './budget.mjs';
import {questionSnapshot} from './source.mjs';
import {fundusKey,fundusEvidence,readEvidence,mergeEvidence} from './fundus.mjs';
import {createDecisionService,decisionState} from './decision.mjs';
import {reviewDetails,safeReviewDetails,safeRequestId} from './failure.mjs';
const fail=(status,message,details)=>{throw new ReviewError(status,message,details);};
const digest=value=>createHash('sha256').update(value).digest('hex');
export function createTeacherWilmaRuntime({projectId,schoolMode=true,db,requireTeacher,requireAccountWrite,consumeQuota,provider,resultStore,now=Date.now,aiRequestCap=7,monthlyBudget=false,model=MODEL}) {
 if(!['gradecrew-staging-2026','hausaufgabe-staging'].includes(projectId))throw Error('Wilma: Projekt nicht zugelassen.');
 const live=projectId==='hausaufgabe-staging',limitMicros=live?LIVE_MONTHLY_MICROS:20000000;
 if(!Number.isInteger(aiRequestCap)||aiRequestCap<1||aiRequestCap>100)throw Error('Wilma: Ungültiges Pilotbudget.');
 return async request=>{
  const {uid}=await requireTeacher(request);
  const data=request.data;
  if(!data||!['review','decision','learn','context'].includes(data.action)||Buffer.byteLength(JSON.stringify(data))>2500000)fail(400,'Ungültige Bewertungsanfrage.');
  if(data.retry!==undefined&&(data.action!=='review'||data.retry!==true||data.allowPaid===false||!Number.isSafeInteger(data.expectedFailureAt)||data.expectedFailureAt<=0))fail(400,'Ungültige Bewertungsanfrage.');
  // The client must never turn review, retries or training back on.
  if(schoolMode && data.action==='review')fail(409,'Im Schulmodus ist die KI-Vorkorrektur deaktiviert. Bitte selbst bewerten.');
  if(schoolMode && data.action==='learn')return {learned:0};
  const privateDoc=(section,id)=>db.doc(`users/${uid}/aiRuntime/${section}/operations/${id}`);
  const checkedProfile=async tx=>{await requireAccountWrite(tx,db,uid);const snap=await tx.get(db.doc('users/'+uid));return snap.exists?snap.data():null;};
  const validSourceId=value=>typeof value==='string'&&/^[A-Za-z0-9_-]{1,100}$/.test(value)&&!['__proto__','constructor','prototype'].includes(value);
  const questionsFor=async(quizId,sid,sub,read,fallback)=>{
   if(sub?.teacherReviewSnapshotVersion!==1)return fallback();
   if(!validSourceId(sub.attemptId)||sub.attemptId!==sid)fail(409,'Originalabgabe nicht sicher zugeordnet.');
   const priv=await read('assessmentPrivate/'+quizId+'_'+sub.attemptId);
   try{return readTeacherReviewSnapshot(priv?.teacherReviewSnapshot,{quizId,attemptId:sub.attemptId,sessionRunId:sub.sessionRunId});}
   catch{fail(409,'Ursprüngliche Aufgabenfassung fehlt oder ist nicht sicher zugeordnet. Keine Bewertung gestartet.');}
  };
  if(data.action==='context'){
   if(!validSourceId(data.quizId)||!Array.isArray(data.submissionIds)||!data.submissionIds.length||data.submissionIds.length>50||new Set(data.submissionIds).size!==data.submissionIds.length||!data.submissionIds.every(validSourceId))fail(400,'Ungültige Kontextanfrage.');
   return db.runTransaction(async tx=>{
    await checkedProfile(tx);
    const read=async path=>{const snap=await tx.get(db.doc(path));return snap.exists?snap.data():null;};
    const quiz=await read('quizzes/'+data.quizId);if(!quiz||quiz.ownerId!==uid||quiz.isDeleted||quiz.rightsHold)fail(403,'Nur eigene Tests sind zugelassen.');
    const contexts=[],sets={};let bytes=0;
    for(const sid of data.submissionIds){const sub=await read('quizzes/'+data.quizId+'/submissions/'+sid);if(!sub){contexts.push({submissionId:sid,errorCode:'original_context_unavailable'});continue;}let questions;try{questions=await questionsFor(data.quizId,sid,sub,read,async()=>null);}catch(error){if(!(error instanceof ReviewError)||error.httpStatus!==409)throw error;contexts.push({submissionId:sid,state:decisionState(sub),errorCode:'original_context_unavailable'});continue;}const revision=questions?digest(JSON.stringify(questions)):null;
     if(revision&&!sets[revision]){bytes+=Buffer.byteLength(JSON.stringify(questions));if(bytes>800000)fail(400,'Kontextpaket zu groß. Bitte weniger Abgaben gemeinsam laden.');sets[revision]=questions;}
     contexts.push({submissionId:sid,state:decisionState(sub),revision});}
    return {contexts,sets,source:'private-original-snapshot',providerStarts:0};
   });
  }
  if(data.action==='learn'){
   if(!monthlyBudget||![data.quizId,data.submissionId].every(v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,100}$/.test(v)))fail(400,'Ungültige Fundusanfrage.');
   return db.runTransaction(async tx=>{
    await checkedProfile(tx);
    const quiz=(await tx.get(db.doc('quizzes/'+data.quizId))).data();
    if(!quiz||quiz.ownerId!==uid||quiz.isDeleted||quiz.rightsHold)fail(403,'Nur eigene Tests sind zugelassen.');
    const submission=(await tx.get(db.doc('quizzes/'+data.quizId+'/submissions/'+data.submissionId))).data();
    if(!submission||submission.status!=='graded'||submission.reviewedBy!==uid||!submission.reviewedAt||JSON.stringify(submission.answers)!==JSON.stringify(data.expectedAnswers))fail(409,'Bestätigte Abgabe wurde verändert. Bitte aktualisieren.');
    const read=async path=>{const snap=await tx.get(db.doc(path));return snap.exists?snap.data():null;};
    const questions=await questionsFor(data.quizId,data.submissionId,submission,read,async()=>(await tx.get(db.collection('quizzes/'+data.quizId+'/questions'))).docs.map(doc=>({id:doc.id,...doc.data()})));
    const entries=[];
    for(const q of questions){
     if(!reviewTypes.includes(q.type))continue;
     if(data.expectedQuestionStates?.[q.id]!==questionSnapshot(q))fail(409,'Bewertungsraster wurde geändert. Bitte aktualisieren.');
     const evidence=fundusEvidence({quizId:data.quizId,questionId:q.id,quiz,q,submission,submissionId:data.submissionId,now:now()});
     if(evidence){const ref=privateDoc('wilma-fundus',evidence.key);const old=(await tx.get(ref)).data();entries.push({ref,evidence,old});}
    }
    for(const {ref,evidence,old} of entries)tx.set(ref,mergeEvidence(evidence,old));
    return {learned:entries.length};
   });
  }
  if(data.action==='decision'){
   const decide=createDecisionService({projectId,now,transact:fn=>db.runTransaction(async tx=>fn({
    getQuiz:async id=>{const snap=await tx.get(db.doc('quizzes/'+id));return snap.exists?snap.data():null;},
    getProfile:async()=>checkedProfile(tx),
    getSubmission:async(quiz,sid)=>{const snap=await tx.get(db.doc(`quizzes/${quiz}/submissions/${sid}`));return snap.exists?snap.data():null;},
    getQuestions:async(quiz,sid)=>{const read=async path=>{const snap=await tx.get(db.doc(path));return snap.exists?snap.data():null;};const sub=await read(`quizzes/${quiz}/submissions/${sid}`);return questionsFor(quiz,sid,sub,read,async()=>{const snap=await tx.get(db.collection(`quizzes/${quiz}/questions`));return snap.docs.map(doc=>({id:doc.id,...doc.data()}));});},
    getOperation:async id=>{const snap=await tx.get(privateDoc('wilma-decisions',id));return snap.exists?snap.data():null;},
    ...(monthlyBudget&&!schoolMode?{prepareFundus:async evidence=>{const ref=privateDoc('wilma-fundus',evidence.key);const old=(await tx.get(ref)).data();tx.set(ref,mergeEvidence(evidence,old));}}:{}),
    writeSubmission:(quiz,sid,patch)=>tx.update(db.doc(`quizzes/${quiz}/submissions/${sid}`),patch),
    createOperation:(id,operation)=>tx.create(privateDoc('wilma-decisions',id),operation)
   }))});
   return decide({uid,data});
  }
  await db.runTransaction(tx=>checkedProfile(tx));
  const load=async path=>{const snap=await db.doc(path).get();return snap.exists?snap.data():null;};
  const originalQuestion=async(quiz,qid,sid,read=load)=>{const sub=await read(`quizzes/${quiz}/submissions/${sid}`);const qs=await questionsFor(quiz,sid,sub,read,async()=>null);if(!qs)return read(`quizzes/${quiz}/questions/${qid}`);const original=qs.find(q=>q.id===qid)||null;
    if(original?.reviewMediaBinding?.imageDataUrl&&!original.imageDataUrl){const current=await read(`quizzes/${quiz}/questions/${qid}`);if(typeof current?.imageDataUrl==='string'&&digest(JSON.stringify(current.imageDataUrl))===original.reviewMediaBinding.imageDataUrl)Object.defineProperty(original,'reviewResolvedImage',{value:current.imageDataUrl,enumerable:false});}
    return original;};
  const cachePath=fingerprint=>`aiGeneratedCache/${digest(uid).slice(0,24)}/wilma-${fingerprint}.json`;
  const budget=db.doc('_wilmaPilotPrivate/'+(projectId==='hausaufgabe-staging'?'live-v1':'budget-v1'));
  let activeReservation=null;
  const failureStamp=job=>[job?.updatedAt,job?.createdAt].find(value=>Number.isSafeInteger(value)&&value>0);
  // Completed operations reach reservation only after their missing/invalid receipt was checked.
  const retryable=job=>['unknown','failed','completed'].includes(job?.phase)&&job.costSettled===true&&(job.attemptCount||1)<2&&!!failureStamp(job);
  const matchesRetry=job=>data.retry===true&&retryable(job)&&data.expectedFailureAt===failureStamp(job);
  const settle=async(fingerprint,usage)=>{
   if(!monthlyBudget||!activeReservation||!usage)return;
   await db.runTransaction(async tx=>{
    await checkedProfile(tx);const ref=privateDoc('wilma-reviews',fingerprint),job=(await tx.get(ref)).data();
    if(!job?.costReservation||job.costSettled)return;
    const monthly=db.doc('_wilmaPilotPrivate/month-'+job.costReservation.month);const ledger=(await tx.get(monthly)).data();
    const next=settleBalance(ledger,job.costReservation,usage);tx.set(monthly,{...next,updatedAt:now()});tx.update(ref,{costSettled:true,usage:{input_tokens:usage.input_tokens,output_tokens:usage.output_tokens}});
   });
  };
  const review=createReviewService({projectId,prepareMedia:q=>prepareReviewMedia(q,{projectId}),allowCustomCriteria:!monthlyBudget,
   assertResultAccess:()=>db.runTransaction(async tx=>{
    await checkedProfile(tx);
    const quiz=(await tx.get(db.doc('quizzes/'+data.quizId))).data();
    if(!quiz||quiz.ownerId!==uid||quiz.isDeleted||quiz.rightsHold)fail(403,'Dieser Test ist nicht verfügbar.');
    const question=await originalQuestion(data.quizId,data.questionId,data.answerIds[0],async path=>{const snap=await tx.get(db.doc(path));return snap.exists?snap.data():null;});
    if(!question||questionSnapshot(question)!==data.expectedQuestion)fail(409,'Die Aufgabenfassung wurde geändert. Bitte Ergebnisse aktualisieren.');
    for(const sid of data.answerIds){const submission=(await tx.get(db.doc(`quizzes/${data.quizId}/submissions/${sid}`))).data();if(!submission||JSON.stringify(submission.answers?.[data.questionId]??'')!==JSON.stringify(data.expectedAnswers[sid]??''))fail(409,'Antwort wurde geändert. Bitte Ergebnisse aktualisieren.');}
   }),
   loadQuiz:quiz=>load('quizzes/'+quiz),loadQuestion:(quiz,q,sid)=>originalQuestion(quiz,q,sid||data.answerIds[0]),loadSubmission:(quiz,sid)=>load(`quizzes/${quiz}/submissions/${sid}`),
   readFundus:async args=>{
    if(!monthlyBudget||typeof args.criteria==='string'&&args.criteria.trim())return null;
    const evidence=await load(privateDoc('wilma-fundus',fundusKey(args)).path);
    if(!evidence)return null;
    const submission=await load('quizzes/'+args.quizId+'/submissions/'+evidence.submissionId);
    const sourceQuestion=await originalQuestion(args.quizId,args.questionId,evidence.submissionId);
    if(!sourceQuestion||questionSnapshot(sourceQuestion)!==questionSnapshot(args.q))return null;
    return readEvidence(evidence,{...args,submission,now:now()});
   },
   readCache:async(fingerprint,{validate})=>{
    const job=await load(privateDoc('wilma-reviews',fingerprint).path);
    if(!job){if(data.retry===true)fail(409,'Der frühere Prüflauf fehlt. Bitte Status aktualisieren.');return null;}
    const path=cachePath(fingerprint);
    if(job.uid!==uid||job.cachePath&&job.cachePath!==path)fail(409,'Gespeicherter KI-Beleg konnte nicht sicher zugeordnet werden.',reviewDetails('receipt_invalid'));
    let cached,invalid=false;
    try{cached=await resultStore.read(path);}catch(error){if(error instanceof SyntaxError)invalid=true;else fail(503,'Gespeicherter Vorschlag ist gerade nicht erreichbar. Keine neue Berechnung gestartet.',reviewDetails('result_store_unavailable'));}
    if(cached){try{validate(cached);}catch{invalid=true;cached=null;}}
    // A valid blob can outlive a failed metadata write; the core still verifies every row and snapshot.
    if(cached)return cached;
    if(job.phase==='started'&&Number.isFinite(job.createdAt)&&now()-job.createdAt<200000)fail(409,'Die KI-Prüfung läuft noch. Status aktualisieren; keine zweite Berechnung.',reviewDetails('review_in_progress','running'));
    if(matchesRetry(job))return null;
    const details={...(invalid?reviewDetails('receipt_invalid'):job.phase==='completed'?reviewDetails('receipt_expired'):safeReviewDetails(job.diagnostic)||reviewDetails('result_unknown')),retryAllowed:retryable(job),...(failureStamp(job)?{failedAt:failureStamp(job)}:{})};
    if(job.phase==='completed'&&data.retry!==true)fail(409,'Der gespeicherte Vorschlag fehlt oder ist nicht verwendbar.',details);
    fail(data.retry===true?409:503,'Prüflauf bereits gestartet; Ergebnis nicht sicher verfügbar. Kein automatischer Neuversuch; bitte selbst prüfen.',details);
   },
   reserve:async(fingerprint,task)=>{
    if(data.allowPaid===false)fail(429,'Keine bestätigte Bewertung im Fundus oder Prüfbelegcache. Keine API gestartet.',reviewDetails('cache_miss','not_started'));
    const quote=monthlyBudget?quoteReview(task,model,now()):null;
    await consumeQuota(uid,'assistant');
    await db.runTransaction(async tx=>{
     await checkedProfile(tx);
     const ref=privateDoc('wilma-reviews',fingerprint),job=await tx.get(ref),counter=await tx.get(budget);
     if(job.exists&&!matchesRetry(job.data())||!job.exists&&data.retry===true)fail(409,'Dieser Prüflauf wurde bereits gestartet. Bitte Ergebnis aktualisieren; kein automatischer Neuversuch.');
     let monthly,next;
     if(quote){monthly=db.doc('_wilmaPilotPrivate/month-'+quote.month);const old=(await tx.get(monthly)).data();const ledger=live?normalizeLiveAllowance(old,quote.month,counter.data()):normalizeLegacyAllowance(old,quote.month);next=reserveBalance(ledger,quote,limitMicros);if(live)next.accountedRequests=(counter.data()?.started||0)+1;}
     if(!monthlyBudget&&(counter.data()?.started||0)>=aiRequestCap)fail(429,'Das begrenzte Wilma-Testkontingent ist aufgebraucht. Manuelles Bewerten bleibt möglich.');
     const previous=job.exists?job.data():null;
     const history=previous?[...(previous.history||[]),Object.fromEntries(['phase','createdAt','updatedAt','requestId','diagnostic','costReservation','costSettled','usage'].filter(key=>previous[key]!==undefined).map(key=>[key,previous[key]]))]:[];
     const operation={uid,phase:'started',createdAt:now(),updatedAt:now(),fingerprint,attemptCount:previous?(previous.attemptCount||1)+1:1,history,requestId:null,...(quote?{costReservation:quote,costSettled:false}:{})};
     if(previous)tx.set(ref,operation);else tx.create(ref,operation);
     if(quote)tx.set(monthly,{...next,currency:'EUR',limitMicros,pricingVersion:quote.version,updatedAt:now()});
     tx.set(budget,{...counter.data(),started:(counter.data()?.started||0)+1,updatedAt:now()});
    });
    activeReservation={fingerprint,quote};
   },
   finish:async(fingerprint,info)=>{
    const ref=privateDoc('wilma-reviews',fingerprint),path=cachePath(fingerprint);
    const check=async tx=>{await checkedProfile(tx);const job=await tx.get(ref);if(!job.exists||job.data().uid!==uid)fail(409,'Prüfbeleg fehlt.');return job.data();};
    if(info.phase==='completed'){
     await db.runTransaction(check);
     try{await resultStore.write(path,info.receipt);}catch(error){error.wilmaResultStoreFailure=true;throw error;}
    }
    try{await db.runTransaction(async tx=>{const old=await check(tx);if(old.phase==='completed'&&info.phase!=='completed')return;tx.update(ref,{phase:info.phase,requestId:safeRequestId(info.requestId)||old.requestId||null,updatedAt:now(),...(info.phase==='completed'?{cachePath:path}:safeReviewDetails(info.diagnostic)?{diagnostic:safeReviewDetails(info.diagnostic)}:{})});});}
    catch(error){if([4,10,13,14,'deadline-exceeded','aborted','internal','unavailable'].includes(error?.code))error.wilmaResultStoreFailure=true;throw error;}
    // Keep any valid private blob after metadata failure; existing cache retention still applies.
   },
   provider:async task=>{
    try{const result=await provider(task,{uid});if(monthlyBudget&&activeReservation)await settle(activeReservation.fingerprint,result.usage).catch(()=>{});return result;}
    catch(error){if(monthlyBudget&&activeReservation&&error.usage)await settle(activeReservation.fingerprint,error.usage).catch(()=>{});throw error;}
   }
  });
  return review({uid,data});
 };
}
