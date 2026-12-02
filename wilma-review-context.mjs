import {canonicalDecisionState} from './wilma-decision-state.mjs';
import {questionSnapshot} from './wilma-review-source.mjs';
const hex=async text=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))),n=>n.toString(16).padStart(2,'0')).join('');
export const stripReviewContext=sub=>{const{reviewQuestions,reviewContextUnavailable,...stored}=sub;return stored;};
export const reviewQuestionsFor=(submission,current)=>Array.isArray(submission?.reviewQuestions)?submission.reviewQuestions:current;
export async function applyReviewContexts(current,submissions,receipt){
 if(receipt?.source!=='private-original-snapshot'||receipt.providerStarts!==0||!Array.isArray(receipt.contexts))throw Error('Ursprüngliche Aufgabenfassung konnte nicht sicher geladen werden.');
 const contexts=new Map(receipt.contexts.map(c=>[c.submissionId,c]));if(contexts.size!==receipt.contexts.length)throw Error('Doppelte Aufgabenfassung.');
 const merged=[...current],seen=new Set(current.map(q=>q.id)),next=[];
 for(const sub of submissions){
  if(sub.teacherReviewSnapshotVersion!==1){next.push(sub);continue;}
  const raw=contexts.get(sub.id),ctx=raw?{...raw,questions:raw.questions||receipt.sets?.[raw.revision]}:null;
  if(!ctx||ctx.state!==await hex(canonicalDecisionState(sub))||!Array.isArray(ctx.questions)||!ctx.questions.length||ctx.questions.length>100||new Set(ctx.questions.map(q=>q.id)).size!==ctx.questions.length)throw Error('Abgabe oder ursprüngliche Aufgabenfassung wurde verändert. Bitte aktualisieren.');
  for(const q of ctx.questions){if(typeof q.id!=='string'||typeof q.text!=='string')throw Error('Ursprüngliche Aufgabe fehlt.');if(!seen.has(q.id)){merged.push({...q,reviewLabel:'Aufgabe '+q.position+' · frühere Fassung'});seen.add(q.id);}}
  next.push({...sub,reviewQuestions:structuredClone(ctx.questions),reviewContextUnavailable:false});
 }
 return {questions:merged,submissions:next};
}
export function hasOriginalVariant(question,submission){const original=reviewQuestionsFor(submission,[]).find(q=>q.id===question.id);return !!original&&questionSnapshot(original)!==questionSnapshot(question);}
// A context lookup never starts a provider. Split only an explicit size rejection;
// permission/network failures are not retried and cannot discard other valid sets.
export async function loadReviewContexts(current,submissions,{quizId,request,isCurrent=()=>true}){
 const receipts=new Map();
 async function batch(rows){
  if(!isCurrent())throw Error('Konto oder Test wurde gewechselt.');
  try{const r=await request({action:'context',quizId,submissionIds:rows.map(s=>s.id)});if(!isCurrent())throw Error('Konto oder Test wurde gewechselt.');if(r?.source!=='private-original-snapshot'||r.providerStarts!==0)throw Error('Kontextquelle fehlt.');for(const sub of rows)receipts.set(sub.id,r);}
  catch(error){if(!isCurrent())throw error;if(rows.length>1&&String(error?.message||'').includes('Kontextpaket zu groß')){const mid=Math.ceil(rows.length/2);await batch(rows.slice(0,mid));await batch(rows.slice(mid));}}
 }
 const originals=submissions.filter(s=>s.teacherReviewSnapshotVersion===1);
 for(let offset=0;offset<originals.length;offset+=5)await batch(originals.slice(offset,offset+5));
 let questions=[...current];const next=[];
 for(const sub of submissions){if(sub.teacherReviewSnapshotVersion!==1){next.push(sub);continue;}try{const resolved=await applyReviewContexts(questions,[sub],receipts.get(sub.id));questions=resolved.questions;next.push(resolved.submissions[0]);}catch{next.push({...sub,reviewQuestions:undefined,reviewContextUnavailable:true});}}
 if(!isCurrent())throw Error('Konto oder Test wurde gewechselt.');return{questions,submissions:next};
}
