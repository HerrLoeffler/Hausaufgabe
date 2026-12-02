'use strict';
const {createHash}=require('node:crypto');
const FIELDS=['id','position','type','text','points','manualReview','reviewCriteria','acceptedAnswers','options','correctBoolean','numericAnswer','tolerance','unit','gapColors','pairs','items','acceptedOrders','groups','passage','targetWords','markGroups','visualTask','trainingPolicy','trainingRelation','fields','paths','branchRoot','recipe','display','solution','audio','audioOnly','audioPresentation','audioAnswerMode','audioScript','listeningText','audioInstruction','imageUrl','imageGeneration','imageSha256','audioUrl','audioStoragePath','imageDataUrl','audioDataUrl','media','mediaIntent','audioIntent','imageAlt','imageRole'];
const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
const digest=v=>createHash('sha256').update(JSON.stringify(canonical(v))).digest('hex');
function buildTeacherReviewSnapshot({quizId,attemptId,sessionRunId,questions}){
 if(!Array.isArray(questions)||!questions.length||questions.length>100||new Set(questions.map(q=>q.id)).size!==questions.length)throw Error('Ursprünglicher Aufgabenbestand ist unklar.');
 const snapshots=questions.map(q=>{const binding={},omitted=[];
  const copy=(v,path='')=>{
   if(typeof v==='string'&&/^data:(?:image|audio)\//.test(v)){binding[path]=digest(v);omitted.push(path);return undefined;}
   if(path==='visualTask'&&typeof v==='string'){try{return JSON.stringify(copy(JSON.parse(v),path));}catch{return v;}}
   if(Array.isArray(v))return v.map((x,i)=>copy(x,path+'.'+i)??null);
   if(v&&typeof v==='object')return Object.fromEntries(Object.entries(v).filter(([,x])=>x!==undefined).flatMap(([k,x])=>{
    const child=path?path+'.'+k:k;
    if(['imageDataUrl','audioDataUrl','solutionAudioDataUrl'].includes(k)&&typeof x==='string'&&x){binding[child]=digest(x);omitted.push(child);return [];}
    const value=copy(x,child);return value===undefined?[]:[[k,value]];
   }));
   return v;
  };
  const out=copy(Object.fromEntries(FIELDS.filter(k=>q[k]!==undefined).map(k=>[k,q[k]])));
  if(omitted.length){out.reviewMediaBinding=binding;out.reviewMediaUnavailable=true;}
  return out;
 });
 const result={version:1,quizId,attemptId,sessionRunId:sessionRunId??null,revision:digest(snapshots),questions:snapshots};
 if(Buffer.byteLength(JSON.stringify(result))>500000)throw Error('Die ursprüngliche Aufgabenfassung ist zu groß für die sichere Bewertungsablage.');
 return result;
}
function readTeacherReviewSnapshot(snapshot,{quizId,attemptId,sessionRunId}){
 if(!snapshot||snapshot.version!==1||snapshot.quizId!==quizId||snapshot.attemptId!==attemptId||snapshot.sessionRunId!==(sessionRunId??null)||!Array.isArray(snapshot.questions)||!snapshot.questions.length||snapshot.questions.length>100||new Set(snapshot.questions.map(q=>q.id)).size!==snapshot.questions.length||snapshot.revision!==digest(snapshot.questions))throw Error('Die ursprüngliche Aufgabenfassung ist nicht sicher zugeordnet.');
 return structuredClone(snapshot.questions);
}
function hasFreeText(question){
 if(question?.type==='text')return true;
 if(question?.type==='diagram')return Array.isArray(question.fields)&&question.fields.some(f=>f.mode==='text');
 if(question?.type==='visual'){try{const task=typeof question.visualTask==='string'?JSON.parse(question.visualTask):question.visualTask;if(task?.format==='correction')return task.spec?.answerMode==='text';if(task?.format==='table')return Array.isArray(task.solution?.cells)&&task.solution.cells.some(c=>(c.answerMode||task.spec?.answerMode)==='text');}catch{}}
 return false;
}
module.exports={buildTeacherReviewSnapshot,readTeacherReviewSnapshot,hasFreeText};
