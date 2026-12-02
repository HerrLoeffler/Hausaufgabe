"use strict";
const {onCall,HttpsError}=require("firebase-functions/v2/https");
const {onSchedule}=require("firebase-functions/v2/scheduler");
const {defineSecret}=require("firebase-functions/params");
const {getFirestore,FieldValue}=require("firebase-admin/firestore");
const {randomUUID}=require("node:crypto");
const {REGION}=require("./lib/constants");
const {requireAiUser}=require("./lib/access");
const {requireAccountWrite}=require("./lib/account-state");
const {STAGE,enabled,dayKey,accountKey,parseOffer,safeTest,reserveSlot,vote,createCall,hangupCall,KNOWLEDGE_VERSION}=require("./lib/coco-voice");
const secret=defineSecret("OPENAI_API_KEY");
const opts={region:REGION,secrets:[secret],timeoutSeconds:40,memory:"256MiB",maxInstances:2};
const project=()=>process.env.GCLOUD_PROJECT||process.env.GOOGLE_CLOUD_PROJECT||"";
const isEnabled=uid=>enabled(project(),uid,process.env.COCO_VOICE_PILOT_UIDS);
const drafts=db=>db.collection("cocoVoicePilotAccounts");
const stateRef=(db,uid)=>drafts(db).doc(accountKey(uid));
const statRef=(db,name)=>db.collection("cocoVoicePilotStats").doc(name);
function requireStage(){
 if(project()!==STAGE)throw new HttpsError("failed-precondition","Der Sprachpilot läuft nur in der Testumgebung.");
}
async function endSession(db,ref,requestId){
 const previous=await db.runTransaction(async tx=>{
  const state=(await tx.get(ref)).data();
  if(!state||state.sessionId!==requestId||!state.callId||!["connected","closing"].includes(state.state))return null;
  tx.update(ref,{state:"closing"});return state;
 });
 if(!previous)return;
 await hangupCall(fetch,secret.value(),previous.callId);
 await db.runTransaction(async tx=>{
  const current=(await tx.get(ref)).data();
  if(current?.sessionId===requestId)tx.update(ref,{state:"closed",callId:FieldValue.delete(),deadline:FieldValue.delete()});
 });
}
const cocoVoicePilot=onCall(opts,async request=>{
 requireStage();
 const {uid}=await requireAiUser(request);
 const data=request.data||{};
 if(data.accountId!==uid)throw new HttpsError("permission-denied","Das Konto wurde gewechselt.");
 if(data.operation==="status")return {enabled:isEnabled(uid)};
 const db=getFirestore(),ref=stateRef(db,uid);
 if(data.operation==="close"){
  if(typeof data.sessionId!=="string"||data.sessionId.length>36)throw new HttpsError("invalid-argument","Ungültiges Gespräch.");
  try{await endSession(db,ref,data.sessionId);}
  catch{throw new HttpsError("unavailable","Das Gespräch wird bei der nächsten Bereinigung erneut geprüft.");}
  return {ok:true};
 }
 if(!isEnabled(uid))throw new HttpsError("permission-denied","Das Konto ist nicht für den Pilot freigeschaltet.");
 if(data.operation==="feedback"){
  const aggregate=statRef(db,KNOWLEDGE_VERSION);
  try{
   return await db.runTransaction(async tx=>{
    await requireAccountWrite(tx,db,uid);
    const state=(await tx.get(ref)).data()||{};
    const change=vote(state,data.sessionId,data.rating,data.topic);
    tx.update(ref,{voted:true});
    tx.set(aggregate,Object.fromEntries(Object.keys(change).map(name=>[name,FieldValue.increment(1)])),{merge:true});
    return {ok:true};
   });
  }catch{throw new HttpsError("failed-precondition","Rückmeldung nicht möglich oder bereits gespeichert.");}
 }
 if(data.operation!=="open")throw new HttpsError("invalid-argument","Unbekannte Sprachaktion.");
 let sdp;
 try{sdp=parseOffer(data.sdp);}catch{throw new HttpsError("invalid-argument","Das Mikrofon-Angebot war ungültig.");}
 let current=null;
 if(typeof data.quizId==="string"&&/^[a-zA-Z0-9_-]{4,40}$/.test(data.quizId)){
  const q=(await db.collection("quizzes").doc(data.quizId).get()).data();current=safeTest(q,uid);
 }
 const now=Date.now(),id=randomUUID(),day=dayKey(now),limits=statRef(db,"daily");
 let reservation;
 await db.runTransaction(async tx=>{
  await requireAccountWrite(tx,db,uid);
  const old=(await tx.get(ref)).data()||{},daily=(await tx.get(limits)).data()||{};
  try{reservation=reserveSlot(old,daily,now,day,id);}
  catch(err){throw new HttpsError("resource-exhausted",err.message);}
  tx.set(ref,reservation.session);
  tx.set(limits,reservation.daily);
 });
 let call;
 try{
  call=await createCall(fetch,secret.value(),uid,sdp,current);
  await db.runTransaction(async tx=>{
   const state=(await tx.get(ref)).data();
   if(state?.sessionId!==id||state.state!=="opening")throw Error("Sitzung nicht mehr aktiv.");
   tx.update(ref,{callId:call.callId,state:"connected"});
  });
  return {sessionId:id,sdp:call.sdp,deadline:reservation.session.deadline,knowledgeVersion:KNOWLEDGE_VERSION};
 }catch(err){
  if(call)await hangupCall(fetch,secret.value(),call.callId).catch(()=>{});
  await db.runTransaction(async tx=>{
   const state=(await tx.get(ref)).data();
   if(state?.sessionId===id&&state.state==="opening")tx.update(ref,{state:"uncertain",...(call?{callId:call.callId,state:"closing"}:{})});
  }).catch(()=>{});
  // Known capability errors are actionable without recording provider bodies, SDP or secrets.
  if([401,403,404].includes(err?.status))throw new HttpsError("failed-precondition","Der vorhandene Staging-Zugang konnte das Realtime-Modell nicht öffnen.");
  throw new HttpsError("unavailable","Coco konnte kein Sprachgespräch starten. Es wurde kein automatischer Wiederholungsversuch gestartet.");
 }
});
const cleanupCocoVoicePilot=onSchedule({...opts,schedule:"* * * * *"},async ()=>{
 if(project()!==STAGE)return;
 const db=getFirestore();
 const expired=await drafts(db).where("deadline","<=",Date.now()).limit(25).get();
 const results=await Promise.allSettled(expired.docs.map(async doc=>{
  const state=doc.data();
  if(state.callId)return endSession(db,doc.ref,state.sessionId);
  await db.runTransaction(async tx=>{
   const current=(await tx.get(doc.ref)).data();
   if(current?.sessionId===state.sessionId&&!current.callId&&current.deadline<=Date.now())
    tx.update(doc.ref,{state:"expired",deadline:FieldValue.delete()});
  });
 }));
 if(results.some(result=>result.status==="rejected"))console.warn("Coco-Sprachpilot: einzelne abgelaufene Gespräche sind noch offen.");
});
module.exports={cocoVoicePilot,cleanupCocoVoicePilot};
