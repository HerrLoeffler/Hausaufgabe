import {createHash,randomUUID} from 'node:crypto';
import {recipes,version} from './pilot.mjs';

export const stage='gradecrew-staging-2026';
export const hash=(...args)=>createHash('sha256').update(JSON.stringify(args)).digest('hex');
export function requireStage(project,uid){
 if(project!==stage||typeof uid!=='string'||!uid.trim()||uid.length>128)throw Error('stage account required');
}
export function firestore(db){
 return {
  atomic:(key,mutate)=>db.runTransaction(async tx=>{
    const ref=db.doc('gcAssessmentStage/'+key);
    const snap=await tx.get(ref);
    const change=mutate(snap.exists?snap.data():null);
    if(change.next)tx.set(ref,change.next);
    return change.value;
  })
 };
}
// Idempotent private checkpoints. The transaction callback never dispatches external work.
export async function once({store,project,uid,kind,id,binding,base,run}){
 requireStage(project,uid);
 if(!['remy','wilma'].includes(kind)||typeof id!=='string'||!id||id.length>256)throw Error('invalid operation');
 const key=hash(project,uid,kind,id),nonce=randomUUID(),started=Date.now();
 const cached=await store.atomic(key,prior=>{
  if(prior){
   if(prior.binding!==binding)throw Error('revision changed');
   return {value:prior};
  }
  return {next:{kind,binding,nonce,started,phase:'saved',data:base},value:null};
 });
 if(cached)return {phase:cached.phase,data:cached.data,replay:true};
 let data=base,phase='manual';
 try{data=await run();phase='complete'}catch{ /* no automatic retry after uncertain provider outcome */ }
 return store.atomic(key,prior=>{
   if(prior?.nonce!==nonce||prior.binding!==binding||prior.phase!=='saved')throw Error('checkpoint changed');
   return {next:{...prior,phase,data},value:{phase,data,replay:false}};
 });
}
export const fingerprint=q=>hash(q.type,q.text,q.points,q.numericAnswer,q.unit,q.tolerance);
const idOK=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,128}$/.test(x);
export async function bind({store,project,uid,code,rows}){
 requireStage(project,uid);
 if(!idOK(code)||!rows.length||rows.length>6)throw Error('invalid binding');
 const slots=rows.map(({recipe,q})=>{
   if(!recipes.some(r=>r===recipe||r+'-reserve'===recipe)||q.type!=='number')throw Error('recipe');
   return {recipe,stamp:fingerprint(q)};
 });
 const key=hash(uid,version,'quiz',code),stamp=hash(slots);
 await store.atomic(key,old=>{
   if(old&&old.stamp!==stamp)throw Error('bound to another revision');
   return {next:old||{version,stamp,slots}};
 });
}
// Source is the existing server-owned feedback collection. Only the user's own
// reviewed template IDs are retained, never the text or comment.
export async function importFeedback({db,store,project,uid}){
 requireStage(project,uid);
 const key=hash(uid,version,'preferences');
 const snap=await db.collection('feedback').where('category','==','ai_question').where('userId','==',uid)
   .orderBy('createdAt','desc').limit(100).select('userId','testCode','questionId','verdict','draftOnly','reviewOutcome','createdAt','questionSnapshot').get();
 const seen=new Set(),updates=[],bindings=new Map();
 for(const doc of snap.docs){
   const f=doc.data(),code=f.testCode,qid=f.questionId;
   if(f.userId!==uid||!idOK(code)||!/^q00[1-6]$/.test(qid)||f.draftOnly||!['good','bad'].includes(f.verdict))continue;
   const draft=hash(code,qid);
   if(seen.has(draft))continue;
   seen.add(draft);
   if(!bindings.has(code))bindings.set(code,await store.atomic(hash(uid,version,'quiz',code),old=>({value:old})));
   const slot=bindings.get(code)?.slots[Number(qid.slice(1))-1];
   if(!slot)continue;
   const at=f.createdAt?.toMillis?.();
   if(!Number.isSafeInteger(at))continue;
   const [quiz,question]=await Promise.all([db.doc('quizzes/'+code).get(),db.doc('quizzes/'+code+'/questions/'+qid).get()]);
   const q=question.data(),v=f.questionSnapshot;
   const valid=quiz.data()?.ownerId===uid&&q&&v&&slot.stamp===fingerprint(q)&&v.text===q.text&&v.type===q.type&&
     v.points===q.points&&(v.numericAnswer==null||v.numericAnswer===q.numericAnswer)&&f.reviewOutcome!=='false_positive';
   updates.push({draft,at,recipe:slot.recipe,verdict:valid?f.verdict:'withdrawn'});
 }
 const history=await store.atomic(key,old=>{
    const latest=new Map((old?.events||[]).map(e=>[e.draft,e]));
    for(const u of updates)if((latest.get(u.draft)?.at??0)<=u.at)latest.set(u.draft,u);
    const events=[...latest.values()].sort((a,b)=>b.at-a.at).slice(0,500);
    return {next:updates.length?{version,events}:null,value:events};
 });
 return history.filter(e=>e.verdict!=='withdrawn').map(e=>({...e,teacher:uid,version}));
}
