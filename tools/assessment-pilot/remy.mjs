import {recipes,version,preference,makeDraft} from './pilot.mjs';
import {stage,hash,bind,once,importFeedback,firestore} from './storage.mjs';
import {configured} from './configuration.mjs';
import {gatewayCall} from './adapter.mjs';

export function matches(job){
 const x=job?.input;
 return Boolean(x&&job.generationMode==='generated'&&!job.sourceQuizId&&!job.materials?.length&&
   !x.generationMode&&!x.sourceTest&&!x.materials?.length&&x.materialMode!=='only'&&
   /^(Mathe|Mathematik)$/i.test(x.subject)&&/^7(?:\.? Klasse|\.)?$/.test(x.grade)&&
   /^Prozentrechnung$/i.test(x.topic)&&x.count===6&&x.points===15&&x.difficulty==='mittel'&&
   x.schoolType==='Mittelschule'&&x.region==='Bayern'&&!x.notes?.trim()&&!x.learningGoals?.length&&
   x.imageMode==='none'&&x.audioMode==='none'&&!x.solutionAudioQuestionCount&&!x.audioAnswerQuestionCount&&
   !x.imageQuestionCount&&!x.audioQuestionCount&&!x.imageAnswerQuestionCount&&
   Array.isArray(x.allowedTypes)&&x.allowedTypes.length===1&&x.allowedTypes[0]==='number');
}
export async function routeRemy({project,uid,job,jobId,db,validate,allow,consume,blocked=[],gateway=null,store=firestore(db)}){
 if(project!==stage||!uid||job?.ownerId!==uid||!matches(job)||allow!==true)return null;
 await consume(uid,'test');
 let history=[],missingFeedback=false;
 try{history=await importFeedback({db,store,project,uid})}
 catch{missingFeedback=true;
   const events=await store.atomic(hash(uid,version,'preferences'),p=>({value:p?.events||[]}));
   history=events.map(e=>({...e,teacher:uid,version}));
 }
 const key=hash(jobId,uid,version),seed=parseInt(key.slice(0,8),16)%64;
 const details={seed,validate,blocked,history,teacher:uid,available:[]};
 // First persist every safe position, before scheduling any outside work.
 const local=await makeDraft({...details,allowLocal:()=>true});
 const options={kind:'remy',id:jobId,uid,project,store,binding:hash(job.input,version),base:local};
 const result=await once({...options,run:async()=>{
   if(!gateway||!local.complete)return local;
   const call=gatewayCall({...gateway,operationId:key});
   const next=await makeDraft({...details,available:gateway.providers.map(p=>p.id),call,policy:gateway.policy,
     allowLocal:recipe=>gateway.localRecipes.includes(recipe)});
   return next.complete?next:local;
 }});
 const revoked=result.data.slots.some(s=>s.q&&blocked.includes(s.recipe+(s.origin==='Reserve'?'-reserve':'')));
 const draft=revoked?local:result.data;

 const rows=draft.slots.filter(s=>s.q).map(s=>({q:s.q,recipe:s.recipe+(s.origin==='Reserve'?'-reserve':'')}));
 const warnings=['Staging · Entwurf aus dem Aufgabenfundus. Bitte vor dem Einsatz fachlich prüfen.'];
 if(missingFeedback)warnings.push('Neue Rückmeldungen konnten nicht abgerufen werden. Gesicherte Präferenzen prüfen.');
 if(!draft.complete)warnings.push('Unvollständige Probe. Vor der Verwendung offene Aufgaben ergänzen.');
 for(const s of draft.slots)if(s.review)warnings.push(s.recipe+' · '+s.reason);
 if(result.phase!=='complete')warnings.push('Gesicherte Ausgangsfassung. Zweitprüfung offen.');
 if(!rows.length||validate(draft.test,{allowedTypes:['number']}).length)throw Error('Kein gültiger Entwurf');
 const used=rows.filter(x=>preference(history,uid,x.recipe).score>.5).length;
 return {response:{test:draft.test,meta:{model:draft.trace.length?'fundus+review':'fundus',
   promptVersion:version,usage:{},recipeSelection:{version,recipeIds:rows.map(x=>x.recipe),positivePatterns:used},
   qualityWarnings:warnings,qualityIssues:[],pedagogicalPool:{version,complete:draft.complete,source:'local'}}},
   bindQuiz:code=>bind({project,uid,store,code,rows})};
}
// The deployment hook is invoked only inside the already-authorized Remy worker.
export async function workerHook({db,job,jobId,uid,validate,consume},env=process.env){
 if(env.GCLOUD_PROJECT!==stage||!matches(job)||!uid||env.GC_REMY_POOL_UID_SHA256!==hash(uid))return null;
 const blocked=(env.GC_REMY_BLOCKED_RECIPES||'').split(',').map(s=>s.trim()).filter(Boolean);
 if(blocked.some(k=>!recipes.some(r=>k===r||k===r+'-reserve')))throw Error('Unbekannte Vorlagensperre');
 return routeRemy({blocked,project:stage,uid,job,jobId,db,validate,consume,allow:true,gateway:configured(db,env)});
}
