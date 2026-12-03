import {canonicalDecisionState,canonicalJson} from './wilma-decision-state.mjs';
import {reviewTask} from './wilma-task-contract.mjs';
import {reviewItem} from './wilma-export-review-state.mjs';
const parseGaps=text=>[...String(text||'').matchAll(/\[([^\]]+)\]/g)].map(m=>({answers:m[1].split('|').map(s=>s.trim())}));
const sha=async text=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))),n=>n.toString(16).padStart(2,'0')).join('');
const id=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,100}$/.test(v)&&!['__proto__','constructor','prototype'].includes(v);
const plain=v=>v&&typeof v.toMillis==='function'?v.toMillis():Array.isArray(v)?v.map(plain):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).filter(([,x])=>x!==undefined).map(([k,x])=>[k,plain(x)])):v;
const only=(value,keys)=>Object.fromEntries(keys.filter(k=>value?.[k]!==undefined).map(k=>[k,structuredClone(plain(value[k]))]));
const fail=message=>{throw Error(message);};
// Read-only consumer of reviewWilmaAnswers/action:context. Never sends answers,
// writes grades, reads authoring questions or treats client context as authority.
export function createWilmaSchoolExport({getContext,request,now=Date.now}){
 return async data=>{
  const ctx=getContext(),actor=ctx.actor,epoch=ctx.epoch,quiz=ctx.quiz;
  if(!id(actor)||quiz?.ownerId!==actor)fail('Nur eigene Tests sind zugelassen.');
  if(data?.action!=='export'||!id(data.quizId)||data.quizId!==quiz.id||!Array.isArray(data.submissionIds)||!data.submissionIds.length||data.submissionIds.length>40||!data.submissionIds.every(id)||new Set(data.submissionIds).size!==data.submissionIds.length)fail('Ungültige Exportauswahl.');
  const isCurrent=()=>{const c=getContext();return c.actor===actor&&c.epoch===epoch&&c.quiz?.id===quiz.id&&c.quiz?.ownerId===actor;};
  const selected=data.submissionIds.map(sid=>{const rows=ctx.submissions.filter(s=>s.id===sid);if(rows.length!==1)fail('Abgabe fehlt oder ist doppelt.');return {submission:structuredClone(plain(rows[0])),canonicalState:canonicalDecisionState(rows[0])};});
  const r=await request({action:'context',quizId:quiz.id,submissionIds:data.submissionIds});
  if(!isCurrent())fail('Konto oder Test wurde gewechselt.');
  if(r?.source!=='private-original-snapshot'||r.providerStarts!==0||!Array.isArray(r.contexts)||r.contexts.length!==selected.length||new Set(r.contexts.map(c=>c.submissionId)).size!==selected.length)fail('Geschützter Originalnachweis fehlt.');
  const records=[],states={};
  for(const {submission:s,canonicalState} of selected){
   const context=r.contexts.find(c=>c.submissionId===s.id),questions=r.sets?.[context?.revision];
   if(s.teacherReviewSnapshotVersion!==1||s.attemptId!==s.id||!context||context.errorCode||!context.revision||!Array.isArray(questions)||!questions.length||questions.length>100||new Set(questions.map(q=>q.id)).size!==questions.length||questions.some(q=>!id(q.id))||context.revision!==await sha(JSON.stringify(questions))||context.state!==await sha(canonicalState))fail('Original oder Bewertungsstand fehlt oder wurde geändert. Bitte aktualisieren.');
   if(s.status!=='graded'||s.recoveryReviewRequired||!s.reviewedAt||s.reviewedBy!==actor||!s.submittedAt)fail('Bewertung ist noch nicht endgültig bestätigt.');
   for(const q of questions){
    const g=s.grading?.[q.id],task=reviewTask(q,s.answers?.[q.id]),item=reviewItem(q,s,parseGaps),rawPoints=g?.awardedPoints??g?.autoPoints;
    if(q.reviewMediaUnavailable||Object.keys(q.reviewMediaBinding||{}).length||task.state!=='ready'||!Object.hasOwn(s.answers||{},q.id)||!g||item.requiresReview||g.needsReview!==false||task.teacherReviewRequired&&g.reviewState!=='confirmed'||g.reviewState!=='confirmed'&&(g.reviewSuggestion!=null||g.aiSuggestion!=null)||g.reviewIssue||!Number.isFinite(rawPoints)||rawPoints<0||rawPoints>q.points||g.maxPoints!==q.points)fail('Originalantwort, Medium oder bestätigte Teilbewertung fehlt. Bitte prüfen.');
   }
   if(Object.keys(s.grading||{}).some(k=>!questions.some(q=>q.id===k))||Object.keys(s.answers||{}).some(k=>!questions.some(q=>q.id===k)))fail('Aufgaben und Antworten gehören nicht vollständig zur Originalrevision.');
   const total=questions.reduce((n,q)=>n+(s.grading[q.id].awardedPoints??s.grading[q.id].autoPoints),0),maximum=questions.reduce((n,q)=>n+q.points,0),scale=s.gradeScaleSnapshot?.thresholds;
   if(!Number.isFinite(s.totalPoints)||!Number.isFinite(s.maxPoints)||s.maxPoints<=0||s.totalPoints<0||s.totalPoints>s.maxPoints||Math.abs(total-s.totalPoints)>0.001||Math.abs(maximum-s.maxPoints)>0.001||s.percent!==Math.round(total/maximum*100)||!Array.isArray(scale)||scale.length!==6||scale.some((v,i)=>!Number.isFinite(v)||v<0||v>100||i>0&&v>scale[i-1])||scale[5]!==0||!Number.isInteger(s.grade)||s.grade!==Math.min(6,scale.findIndex(v=>s.percent>=v)+1||6))fail('Punkte, Note oder Notenschlüssel sind nicht vollständig bestätigt.');
   const token=await sha(canonicalJson({state:context.state,original:context.revision,actor,epoch}));
   if(data.expectedStates&&data.expectedStates[s.id]!==token)fail('Bewertung, Konto oder Originalrevision wurde inzwischen geändert.');
   states[s.id]=token;
   const clean=only(s,['id','studentName','answers','totalPoints','maxPoints','percent','grade','status','gradeScaleSnapshot','submittedAt','startedAtServerMillis','secureAssessmentVersion','elapsedSeconds','wilmaDecisionRevision']);
   clean.grading=Object.fromEntries(questions.map(q=>[q.id,only(s.grading[q.id],['awardedPoints','autoPoints','maxPoints','needsReview','reviewState','correct'])]));
   clean.submittedAtMillis=plain(s.submittedAt);clean.startedAtServerMillis=s.startedAtServerMillis??null;
   records.push({schema:'gradecrew.school-work-export',schemaVersion:1,exportedAtMillis:now(),stateHash:context.state,quiz:only(quiz,['id','title','subject']),submission:clean,questions:questions.map(({id,...data})=>({id,data:structuredClone(data),source:'submission-snapshot'})),events:[],gaps:[],provenance:{source:r.source,originalRevision:context.revision,decisionState:context.state,historyIncluded:false}});
  }
  if(!isCurrent())fail('Konto oder Test wurde gewechselt.');
  if(JSON.stringify(records).length>20_000_000)fail('Exportauswahl zu groß.');
  return {records,states};
 };
}
