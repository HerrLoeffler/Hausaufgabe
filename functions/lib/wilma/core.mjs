import {reviewTypes,reviewTask,reviewTypeFields} from './task-contract.mjs';
import {createHash} from 'node:crypto';
import {validateWilmaReceipt} from './receipt.mjs';
import {questionSnapshot,requiresOriginalMedia,reviewMediaContext} from './source.mjs';
import {reviewDetails,safeRequestId} from './failure.mjs';
const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const norm=value=>String(value??'').normalize('NFKC').trim().toLocaleLowerCase('de-DE').replace(/\s+/g,' ');
function permutation(order,n){return Array.isArray(order)&&order.length===n&&order.every(i=>typeof i==='number'&&Number.isInteger(i)||typeof i==='string'&&/^(0|[1-9][0-9]*)$/.test(i))&&new Set(order.map(Number)).size===n&&order.every(i=>Number(i)>=0&&Number(i)<n);}
function orderingReferences(q){return [q.items.map((_,i)=>i),...(q.acceptedOrders||[]).map(o=>Array.isArray(o)?o:o?.indices)].map(order=>order.map(Number));}
function validOrdering(q,answer){return Array.isArray(q.items)&&q.items.length>=2&&q.items.length<=40&&q.items.every(s=>typeof s==='string'&&s.trim()&&s.length<=1000)&&JSON.stringify(q.items).length<=6000&&Array.isArray(q.acceptedOrders||[])&&(q.acceptedOrders||[]).length<=12&&(q.acceptedOrders||[]).every(o=>permutation(Array.isArray(o)?o:o?.indices,q.items.length))&&permutation(answer,q.items.length);}
export class ReviewError extends Error{constructor(code,message,details){super(message);this.httpStatus=code;if(details)this.details=details;}}
function fail(code,message,details){throw new ReviewError(code,message,details);}
function id(value){if(typeof value!=='string'||! /^[A-Za-z0-9_-]{1,100}$/.test(value))fail(400,'Ungültige Testkennung.');return value;}
export function createReviewService({projectId,loadQuiz,loadQuestion,loadSubmission,reserve,finish,provider,readCache=async()=>null,readFundus=async()=>null,assertResultAccess=async()=>{},allowCustomCriteria=true,prepareMedia=async q=>reviewMediaContext(q)}){
 if(!['gradecrew-staging-2026','hausaufgabe-staging'].includes(projectId))throw new Error('Wilma ist für dieses Cloudprojekt nicht zugelassen.');
 const memory=new Map();
 return async({uid,data})=>{
  if(!uid)fail(401,'Bitte anmelden.');
  if(!data||typeof data!=='object')fail(400,'Ungültige Anfrage.');
  const quizId=id(data.quizId),questionId=id(data.questionId),ids=data.answerIds;
  if(!Array.isArray(ids)||!ids.length||ids.length>10||new Set(ids).size!==ids.length)fail(400,'Bitte 1 bis 10 unterschiedliche Antworten wählen.');
  ids.forEach(id);
  const quiz=await loadQuiz(quizId);
  if(!quiz||quiz.ownerId!==uid)fail(403,'Nur eigene Tests sind zugelassen.');
  if(quiz.isDeleted||quiz.rightsHold)fail(403,'Dieser Test ist nicht verfügbar.');
  const q=await loadQuestion(quizId,questionId,ids[0]);
  if(!q||!reviewTypes.includes(q.type)||typeof q.text!=='string'||q.text.length>6000)fail(400,'Diese Aufgabe wird in der Vorschau nicht unterstützt.');
  const snapshot=questionSnapshot(q);
  if(typeof data.expectedQuestion!=='string'||data.expectedQuestion!==snapshot)fail(409,'Die Aufgabenfassung wurde geändert. Bitte Ergebnisse aktualisieren.');
  const maximum=Number(q.points);
  if(!Number.isFinite(maximum)||maximum<=0||maximum>100||maximum*2%1)fail(400,'Punkterahmen nicht unterstützt.');
  if(!data.expectedAnswers||typeof data.expectedAnswers!=='object')fail(400,'Antwortabgleich fehlt.');
  if(data.criteria!==undefined&&(typeof data.criteria!=='string'||data.criteria.length>2000))fail(400,'Bewertungsraster ist zu lang.');
  if(!allowCustomCriteria&&typeof data.criteria==='string'&&data.criteria.trim())fail(400,'Bitte das Raster zuerst in der Aufgabe speichern.');
  const rubric=[data.criteria,q.reviewCriteria,q.acceptedAnswers].find(value=>typeof value==='string'?!!value.trim():Array.isArray(value)&&value.some(x=>String(x).trim()))||[];
  const accepted=[...q.text.matchAll(/\[([^\]]+)\]/g)].map(match=>match[1].split('|'));
  const direct=[],records=[],source=[];
  for(const [index,sid] of ids.entries()){
   const sub=await loadSubmission(quizId,sid);
   if(!sub)fail(409,'Eine Abgabe ist nicht mehr verfügbar.');
   const original=await loadQuestion(quizId,questionId,sid);
   if(!original||questionSnapshot(original)!==snapshot)fail(409,'Antworten gehören zu unterschiedlichen Aufgabenfassungen. Bitte getrennt prüfen.');
   const rawAnswer=sub.answers?.[questionId];
   const contract=reviewTask(q,rawAnswer);
   const answer=rawAnswer??'';
   if(JSON.stringify(answer)!==JSON.stringify(data.expectedAnswers[sid]??''))fail(409,'Antwort wurde geändert. Bitte Ergebnisse aktualisieren.');
   if(contract.state!=='ready'){source.push({id:sid,answer});direct.push({id:sid,...contract.proposal});continue;}
   if(JSON.stringify(answer).length>16000)fail(400,'Eine Antwort ist zu lang für den Pilot.');
   source.push({id:sid,answer});
   if(sub.grading?.[questionId]?.reviewIssue==='incomplete-transfer'){direct.push({id:sid,points:null,status:'ungradable',reason:'Originalmaterial oder Übertragung prüfen.'});continue;}
   if(q.type==='ordering'&&Array.isArray(answer)&&answer.length===0){direct.push({id:sid,points:0,status:'clear',origin:'accepted-rule',reason:'Leer abgegeben · bitte bestätigen.'});continue;}
   if(q.type==='ordering'&&!validOrdering(q,answer)){direct.push({id:sid,points:null,status:'ungradable',reason:'Satzbausteine oder Reihenfolge nicht vollständig zugeordnet. Bitte Original prüfen.'});continue;}
   if(q.type==='text'&&!norm(answer)){direct.push({id:sid,points:0,status:'clear',reason:'Leer abgegeben.'});continue;}
   if(q.type==='gapfill'&&accepted.length){
    const values=Array.isArray(answer)?answer:[];
    const unknown=accepted.some((options,i)=>norm(values[i])&&!options.map(norm).includes(norm(values[i])));
    if(!unknown){const points=Math.round(accepted.filter((options,i)=>norm(values[i])&&options.map(norm).includes(norm(values[i]))).length/accepted.length*maximum*10)/10;
     if(points*2%1===0){direct.push({id:sid,points,status:'clear',reason:'Bekannte Begriffe; leere Lücken zählen 0 Punkte.'});continue;}}
   }
   const learned=await readFundus({quizId,questionId,quiz,q,answer,criteria:data.criteria});
   if(learned){direct.push({...learned,id:sid});continue;}
   if(!['text','gapfill','ordering'].includes(q.type)&&contract.proposal){direct.push({id:sid,...contract.proposal});continue;}
   if(q.type==='text'&&Array.isArray(q.acceptedAnswers)&&q.acceptedAnswers.some(value=>norm(value)===norm(answer))){direct.push({id:sid,points:maximum,status:'clear',origin:'accepted-rule',reason:'Entspricht der hinterlegten Lösung · bitte bestätigen.'});continue;}
   records.push({id:'a'+index,sourceId:sid,answer});
  }
  const task={task:q.text,maximum,rubric:q.type==='gapfill'?{criteria:rubric,acceptedGaps:accepted}:rubric,answers:records.map(({id,answer})=>({id,answer}))};
  const fingerprint=digest({version:"wilma-live-20261028-v1",uid,quizId,questionId,snapshot,task,source});
  const revision=digest({question:q,source,rubric});
  if(!records.length)return {answers:direct,revision,questionSnapshot:snapshot,source:'wilma-ai',requestId:null};
  const freshDirect=receipt=>({...receipt,answers:[...receipt.answers.filter(row=>!direct.some(current=>current.id===row.id)),...direct],cached:true});
  if(memory.has(fingerprint))return freshDirect(memory.get(fingerprint));
  const validateCached=cached=>{
   validateWilmaReceipt(cached,{answerIds:ids,maxPoints:maximum});
   if(cached.questionSnapshot!==snapshot)throw Error('Mismatched cached question');
  };
  const cached=await readCache(fingerprint,{validate:validateCached});
  if(cached){
   try{validateCached(cached);}catch{fail(409,'Gespeicherter Vorschlag ist nicht sicher zugeordnet. Bitte selbst prüfen.',reviewDetails('receipt_invalid'));}
   return freshDirect(cached);
  }
  const preparedMedia=await prepareMedia(q),mediaContext={image:preparedMedia.image,transcript:preparedMedia.transcript,audioContext:preparedMedia.audioContext,missingReason:preparedMedia.missingReason};
  if(mediaContext.missingReason)return {answers:[...direct,...records.map(r=>({id:r.sourceId,points:null,status:'ungradable',reason:mediaContext.missingReason}))],revision,questionSnapshot:snapshot,source:'wilma-ai',requestId:null};
  // Fingerprint uses the established task above; provider rubric contains criteria only.
  const criteria=data.criteria?.trim()?data.criteria:q.reviewCriteria||[];
  const providerTask={...task,...(mediaContext.image||mediaContext.transcript?{mediaContext}:{}),...(!['text','gapfill','ordering'].includes(q.type)?{taskContext:Object.fromEntries(Object.entries(q).filter(([k])=>['type','text','points','reviewCriteria','acceptedAnswers',...(reviewTypeFields[q.type]||[])].includes(k)))}:{}),...(q.type==='ordering'?{ordering:{items:q.items.map((text,index)=>({index,text})),referenceOrders:orderingReferences(q),policy:'Use the original item indices including repeated tokens. Judge the explicit task: a required target order is binding; otherwise consider grammatically valid alternatives. Do not invent partial-credit rules.'},answers:records.map(({id,answer})=>({id,answer,orderedItems:answer.map(index=>({index:Number(index),text:q.items[Number(index)]}))}))}:{}),rubric:criteria,criteria,referenceAnswers:q.acceptedAnswers||[],...(q.type==='gapfill'?{referenceGaps:accepted}:{}),answerPolicy:'Reference answers are examples unless task or criteria explicitly require one fixed answer. Assess meaning and all submitted parts; do not invent missing context.'};
  await reserve(fingerprint,providerTask);
  let result,receipt,stage='provider';
  try{
   result=await provider(providerTask);stage='receipt';
   const clean=validateWilmaReceipt({source:'wilma-ai',answers:result.answers},{answerIds:records.map(row=>row.id),maxPoints:maximum});
   const mapping=new Map(records.map(row=>[row.id,row.sourceId]));
   const answers=clean.answers.map(row=>({...row,id:mapping.get(row.id),reason:row.reason.slice(0,180),status:!(typeof providerTask.criteria==='string'?providerTask.criteria.trim():providerTask.criteria.length)&&q.type!=='gapfill'&&row.status==='clear'?'uncertain':row.status}));
   receipt={answers:[...answers,...direct],revision,questionSnapshot:snapshot,source:'wilma-ai',requestId:result.requestId,model:result.model,cached:false};
   stage='result_store';
   await finish(fingerprint,{phase:'completed',requestId:result.requestId||null,receipt});
   memory.set(fingerprint,receipt);
   return receipt;
  }catch(error){
   const diagnostic=reviewDetails(stage==='receipt'?'receipt_invalid':stage==='result_store'?'result_store_failed':error?.reasonCode||'provider_unavailable');
   await finish(fingerprint,{phase:'unknown',requestId:safeRequestId(result?.requestId||error?.requestId),diagnostic}).catch(()=>{});
   // A validated proposal remains usable in this tab even if persistence fails.
   // No grade is changed; reload must use the existing cache or remain manual.
   if(receipt&&error?.wilmaResultStoreFailure===true){await assertResultAccess();const volatile={...receipt,persistence:'volatile',warning:diagnostic.reasonCode};memory.set(fingerprint,volatile);return volatile;}
   if(receipt)throw error;
   fail(503,'Wilma konnte nicht sicher prüfen. Kein automatischer Neuversuch; vorhandene Punkte bleiben erhalten.',diagnostic);
  }
 };
}
