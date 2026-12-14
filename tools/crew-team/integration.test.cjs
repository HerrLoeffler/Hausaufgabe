'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {randomUUID}=require('node:crypto');
const {digest}=require('../../ai-gateway/lib/routing-policy.js');
const {actor,database,policyFor}=require('./test-support.cjs');
const {answer}=require('./fixtures.cjs');
const {build,stage}=require('./roles.cjs');
const {assemble}=require('./assemble.cjs');
const root=process.env.TMP_CREW;
const integration=root?test:test.skip;
function enable(t,spec){
 const p=fs.mkdtempSync(path.join(root,'trust-')),auth=policyFor(spec);
 fs.writeFileSync(p+'/public.pem',auth.publicKey.export({format:'pem',type:'spki'}));
 fs.writeFileSync(p+'/contract.json',JSON.stringify(auth.envelope));
 const env={GCLOUD_PROJECT:stage,GC_CREW_TEAM:'synthetic-only',GC_CREW_ACTOR_HASH:digest(actor),GC_CREW_ROLES:'oskar,remy,emmi',
  GC_ROUTING_PUBLIC_KEY_FILE:p+'/public.pem',GC_CREW_POLICY_FILE:p+'/contract.json'};
 const old={...process.env};Object.assign(process.env,env);
 t.after(()=>{for(const key of Object.keys(env)){if(old[key]===undefined)delete process.env[key];else process.env[key]=old[key]}});
}
let dest;
if(root){
 dest=fs.mkdtempSync(path.join(root,'integration-'))+'/build';
 assemble(process.env.CREW_LAB||root+'/lab3',process.env.CREW_WORKER||root+'/worker3',dest);
}
integration('Oskar uses manual studio admission, no blind judge reuse, stores one charged batch for the owner',async t=>{
 const lib=dest+'/oskar/tools/remy-mehrfeld30/training/';
 const {binding,handle}=require(lib+'studio-service.cjs');
 const G=require(lib+'studio-core.cjs'),{research}=require(lib+'research.cjs'),{empty}=require(lib+'evidence.cjs');
 const {db,rows,operations}=database(),c='taskLearningAdminLimits/'+actor+'/studio/allowance';
 rows.set('users/'+actor,{status:'active',role:'admin'});
 rows.set(c,{owner:actor,purpose:'studio-manual-v1',state:'active',limit:500000,spent:0,reserved:0,starts:0,maxStarts:3,until:new Date(Date.now()+300000).toISOString(),binding});
 const data={action:'trainingStudio',op:'generateTen',rev:0,brief:'',requestId:randomUUID(),confirm:true};
 const req=research(G,G.memory.defaults(),empty(),data);
 const spec=build({role:'oskar',op:data.op,project:stage},req);
 enable(t,spec);
 let calls=0;
 const client={responses:{create:async(body,opts)=>{
  calls++;assert.equal(rows.get(c).reserved,300000);assert.equal(opts.maxRetries,0);
  assert.deepEqual(body,spec.body);
  return answer(true,{ideas:G.discovery.examples().plans.map(({note,...p})=>p),neu:'Tonspuren auf einer Zeitleiste anordnen.'});
 }}};
 const invoke=(d,uid=actor)=>handle({db,uid,data:d,teamClient:client,transport:()=>{throw Error('wrong path')}});
 await assert.rejects(invoke({...data,confirm:false}));
 await assert.rejects(invoke(data,'another-user'));
 const a=await invoke(data);
 assert.equal(a.state?.discovery?.plans.length,10,JSON.stringify(a.error));
 assert.equal(a.state.oskar.last.receipt.team.delegated,true);
 await invoke(data);assert.equal(calls,1);
 assert.equal(rows.get(c).starts,1);assert.equal(rows.get(c).spent,3600);assert.equal(rows.get(c).reserved,0);
 assert.equal(operations().length,1);
 assert.equal(operations()[0].actualMicros,3600);
 assert.equal(JSON.stringify(a).includes('interne Prüfung'),false);
});
integration('worker and whole-test hooks are scoped to first draft and revision, all later validators intact',()=>{
 const file=n=>fs.readFileSync(dest+'/remy/'+n,'utf8');
 const worker=file('index.js'),main=file('main.js');
 assert.ok(worker.indexOf('poolResult?.response')<worker.indexOf('await generateTestForUser(uid, { ...job.input'));
 assert.equal(worker.split('crew.remy(').length,2);
 assert.equal(main.split('crew.emmi(').length,2);
 for(const fn of ['validateAndRepairTest','reviewAndRepairTest','recipeQuality.checkBlind','poolResult.bindQuiz'])assert.ok(worker.includes(fn));
 assert.ok(main.includes('finalizeWholeTestRevision(clean, data)'));
 assert.ok(!main.slice(0,main.indexOf('const reviseWholeTest')).includes('crew.emmi'));
});
module.exports={enable};
function createEnv(){
 const local=require('node:module').createRequire(dest+'/remy/index.js');
 const lib=k=>local('./lib/'+k);
 const {db,operations}=database(),calls=[],usage=[];
 const noop=()=>'',env={db,operations,calls,usage};
 const ctx={require:local,process,console:{info(){},warn(){}},randomUUID,
   ...lib('constants'),...lib('whole-test-revision'),...lib('schemas'),...lib('validation'),...lib('prompts'),...lib('quality'),
   ...lib('structured-response'),...lib('test-batches'),...lib('repair-test'),
   HttpsError:require('firebase-functions/v2/https').HttpsError,assistantOpts:{},onCall:(_,fn)=>fn,requireAiUser:async()=>({uid:actor}),
   cleanInput:x=>x,sanitizeMaterials:()=>[],getFirestore:()=>db,consumeQuota:async()=>{},
   recordUsage:async(_a,_op,_u,details)=>usage.push(details),recordLearningUseSafe:()=>{},loadFeedbackLearningSafe:async()=>({}),
   freeDreisatzRequested:()=>false,preparePedagogicalPool:()=>({meta:{}}),loadQualityMemory:async()=>({negativeQuestions:[]}),
   learningPrompt:noop,teacherQualityGuide:noop,qualityMemoryPrompt:noop,variantPrompt:noop,
   recipePlan:lib('recipe-plan'),recipeQuality:lib('recipe-quality'),teachingIntent:lib('teaching-intent'),
   deleteUploadedMaterials:async()=>{},reportAiError:e=>e,
   reviewDraft:async()=>{env.reviews=(env.reviews||0)+1;return {data:{issues:[]},usage:{input_tokens:10,output_tokens:5,total_tokens:15}}},
   getOpenAI:()=>({responses:{create:async(body,opts)=>{
     calls.push({body,opts});
     if(body.multi_agent)return answer(true,env.reply);
     return {...answer(false,env.reply),model:body.model,output_text:JSON.stringify(env.reply)};
   }}})
 };
 const worker=fs.readFileSync(dest+'/remy/index.js','utf8'),main=fs.readFileSync(dest+'/remy/main.js','utf8');
 const block=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)));
 const fn=block(worker,'async function structuredResponse(','function teacherQualityGuide(')+
   block(worker,'async function generateTestForUser(','exports.generateTest = onCall(')+
   block(main,'const reviseWholeTest = onCall','module.exports =')+'\n;({generateTestForUser,reviseWholeTest})';
 return Object.assign(env,require('node:vm').runInNewContext(fn,ctx));
}
function question(i){
 return {type:'number',text:['Wie viel sind 20 Prozent von 50 Euro?','Bestimme den Grundwert bei einem Anteil von 25 Euro und 25 Prozent.',
   'Eine Jacke kostet 60 Euro. Was kostet sie nach zehn Prozent Rabatt?','Ein Buch wird von 10 Euro um 20 Prozent teurer. Berechne den neuen Preis.'][i],
   numericAnswer:[10,100,54,12][i],points:1,tolerance:0,unit:'Euro',mediaIntent:{kind:'none'},audioIntent:{kind:'none'}};
}
integration('Remy runs the original batch and quality validator with one signed team draft',async t=>{
 const app=createEnv();
 const input={subject:'Mathematik',topic:'Preise',grade:'7',schoolType:'Mittelschule',region:'Bayern',count:3,points:3,
  learningGoals:['Anteil bestimmen','Rabatt berechnen'],allowedTypes:['number'],audioMode:'none',imageMode:'none',difficulty:'mittel',materialMode:'inspiration'};
 app.reply={title:'Einkauf',subject:'Mathematik',grade:'7',questions:[0,1,2].map(question)};
 const run=()=>app.generateTestForUser(actor,input);
 const single=await run();
 assert.equal(single.test.questions.length,3);
 const spec=build(require('./adapters.cjs').remy(input,0,false,false,stage),app.calls[0].body);
 enable(t,spec);
 const team=await run();
 assert.equal(app.calls.length,2);
 assert.equal(app.calls[1].body.multi_agent.enabled,true);
 assert.equal(app.reviews,2);
 assert.equal(team.meta.model,'gpt-6.2-sol');
 assert.equal(team.test.questions.reduce((n,q)=>n+q.points,0),3);
 assert.equal(app.operations().length,1);
 await assert.rejects(run(),/ALREADY_CLAIMED/);
 assert.equal(app.calls.length,2);
});
integration('Emmi keeps locked originals and source points after receiving a complete team draft',async t=>{
 const app=createEnv(),questions=[0,1,2,3].map(question);
 questions[0].locked=true;
 const data={instruction:'Formuliere die Aufträge der gesamten Probe einheitlich.',test:{subject:'Mathematik',grade:'7',title:'Preise',questions}};
 const edits=questions.map(q=>({...q,text:q.text+' Prüfe dein Ergebnis.',points:9}));
 app.reply={...data.test,questions:edits};
 const run=()=>app.reviseWholeTest({data});
 await run();
 const spec=build({role:'emmi',op:'revise',project:stage,editable:3,whole:true,hasMedia:false},app.calls[0].body);
 enable(t,spec);
 const team=await run();
 assert.equal(app.calls[1].body.multi_agent.enabled,true);
 assert.equal(team.test.questions[0].text,questions[0].text);
 assert.equal(team.test.questions[2].text,edits[2].text);
 assert.equal(team.test.questions.reduce((n,q)=>n+q.points,0),4);
 assert.equal(team.meta.model,'gpt-6.2-sol');
 assert.equal(app.operations().length,1);
});
