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
function enable(t,spec,edit){
 const p=fs.mkdtempSync(path.join(root,'trust-')),auth=policyFor(spec,edit);
 fs.writeFileSync(p+'/public.pem',auth.publicKey.export({format:'pem',type:'spki'}));
 fs.writeFileSync(p+'/contract.json',JSON.stringify(auth.envelope));
 const env={GCLOUD_PROJECT:stage,GC_CREW_TEAM:'synthetic-only',GC_CREW_ACTOR_HASH:digest(actor),GC_CREW_ROLES:'oskar,remy,emmi',
  GC_ROUTING_PUBLIC_KEY_FILE:p+'/public.pem',GC_CREW_POLICY_FILE:p+'/contract.json'};
 const old={...process.env};Object.assign(process.env,env);
 t.after(()=>{for(const key of Object.keys(env)){if(old[key]===undefined)delete process.env[key];else process.env[key]=old[key]}});
}
let dest,labDir;
if(root){
 dest=fs.mkdtempSync(path.join(root,'integration-'))+'/build';
 assemble(process.env.CREW_LAB||root+'/lab3',process.env.CREW_WORKER||root+'/worker3',dest);
 labDir=process.env.CREW_RELEASE_LAB||dest+'/oskar';
}
integration('Oskar uses manual studio admission, no blind judge reuse, stores one charged batch for the owner',async t=>{
 const lib=labDir+'/tools/remy-mehrfeld30/training/';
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
  calls++;assert.equal(rows.get(c).reserved,480000);assert.equal(opts.maxRetries,0);
  assert.deepEqual(body,spec.body);
  return answer(true,{ideas:G.discovery.examples().plans.map(({note,...p})=>p),neu:'Tonspuren auf einer Zeitleiste anordnen.'});
 }}};
 const invoke=(d,uid=actor)=>handle({db,uid,data:d,teamClient:client,transport:()=>{throw Error('wrong path')}});
 await assert.rejects(invoke({...data,confirm:false}));
 await assert.rejects(invoke(data,'another-user'));
 const a=await invoke(data);
 assert.equal(a.state?.discovery?.plans.length,10,JSON.stringify(a.error));
 assert.equal(a.state.oskar.last.receipt.team.delegated,true);
 if('responseHash' in a.state.oskar.last.receipt){
  assert.match(a.state.oskar.last.receipt.responseHash,/^[a-f0-9]{64}$/);
  assert.equal(a.state.oskar.activity.identified,1);
 }
 assert.equal(JSON.stringify(a).includes('resp_test'),false);
 await invoke(data);assert.equal(calls,1);
 assert.equal(rows.get(c).starts,1);assert.equal(rows.get(c).spent,14400);assert.equal(rows.get(c).reserved,0);
 assert.equal(operations().length,1);
 assert.equal(operations()[0].actualMicros,14400);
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
     if(body.multi_agent)return answer(true,env.reply,body.model);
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
function oskarBudget(t,edit){
 const lib=labDir+'/tools/remy-mehrfeld30/training/';
 const {binding,handle}=require(lib+'studio-service.cjs');
 const G=require(lib+'studio-core.cjs'),{research}=require(lib+'research.cjs'),{empty}=require(lib+'evidence.cjs');
 const {db,rows,operations}=database(),c='taskLearningAdminLimits/'+actor+'/studio/allowance';
 const account={owner:actor,purpose:'studio-manual-v1',state:'active',limit:500000,spent:7900,reserved:0,starts:2,maxStarts:3,until:new Date(Date.now()+300000).toISOString(),binding};
 const data={action:'trainingStudio',op:'generateTen',rev:0,brief:'',requestId:randomUUID(),confirm:true};
 rows.set('users/'+actor,{status:'active',role:'admin'});rows.set(c,structuredClone(account));
 const req=research(G,G.memory.defaults(),empty(),data);
 const spec=build({role:'oskar',op:data.op,project:stage},req);
 enable(t,spec,edit);
 let calls=0,other=0;
 const client={responses:{create:async()=>{calls++;return answer(true,{ideas:G.discovery.examples().plans.map(({note,...p})=>p),neu:'Tonspuren auf einer Zeitleiste anordnen.'})}}};
 const run=(patch={},api=client)=>handle({db,uid:actor,data:{...data,...patch},teamClient:api,transport:()=>{other++;throw Error('wrong path')}});
 const starts=()=>({calls,other});
 return {rows,operations,c,run,starts,account,db,spec};
}
integration('Oskar uses no local attempt when shared daily or monthly budget refuses',async t=>{
 for(const field of ['dailyMicros','monthlyMicros','dailyCalls']){
  const x=oskarBudget(t,(p,a)=>a.budgets.evaluation[field]=0);
  await assert.rejects(x.run(),/BUDGET_EXHAUSTED/);
  assert.deepEqual(x.rows.get(x.c),x.account);
  assert.equal(x.operations().length,0);
  assert.equal(x.rows.size,2);
  assert.deepEqual(x.starts(),{calls:0,other:0});
 }
});
integration('a changed Oskar brief cannot silently switch the approved team run to paid legacy',async t=>{
 const x=oskarBudget(t);
 await assert.rejects(x.run({brief:'Anderes Thema als im bestätigten synthetischen Test.'}),/CREW_SCOPE/);
 assert.equal(x.rows.size,2);
 assert.deepEqual(x.rows.get(x.c),x.account);
 assert.deepEqual(x.starts(),{calls:0,other:0});
});
integration('repeated delivery, operator retry and rejected prechecks never open a second Oskar charge',async t=>{
 const x=oskarBudget(t);
 x.rows.set(x.c,{...x.account,reserved:1});
 await assert.rejects(x.run());
 assert.equal(x.operations().length,0);
 x.rows.set(x.c,structuredClone(x.account));
 const [first,again]=await Promise.all([x.run(),x.run()]);
 assert.ok(first&&again);
 assert.deepEqual(x.starts(),{calls:1,other:0});
 assert.equal(x.operations().length,1);
 const op=x.operations()[0];
 assert.equal(x.rows.get(x.c).spent,7900+op.actualMicros);
 assert.equal(x.rows.get(x.c).starts,3);
 assert.equal(x.rows.get(op.dailyPath).heldMicros,op.actualMicros);
 assert.equal(x.rows.get(op.monthlyPath).heldMicros,op.actualMicros);
 assert.equal(x.rows.get(op.dailyPath).calls,1);
 assert.equal(op.state,'settled');
 assert.equal(x.rows.get(x.c).reserved,0);
});
integration('the signed Oskar operation cannot be reissued after switching the UI request id',async t=>{
 const x=oskarBudget(t),params=Object.fromEntries(x.rows);
 await x.run();
 const clean=database();
 for(const [k,v] of Object.entries(params))clean.rows.set(k,v);
 for(const [k,v] of x.rows)if(k.startsWith('aiRouting/'))clean.rows.set(k,v);
 // A second clean lab view with the exact same, already settled central operation.
 const handle=require(labDir+'/tools/remy-mehrfeld30/training/studio-service.cjs').handle;
 const data={action:'trainingStudio',op:'generateTen',rev:0,brief:'',requestId:randomUUID(),confirm:true};
 await assert.rejects(handle({db:clean.db,uid:actor,data,teamClient:{}}),/ALREADY_CLAIMED/);
 assert.deepEqual(clean.rows.get(x.c),x.account);
 assert.equal(clean.operations().length,1);
 assert.equal([...clean.rows.keys()].some(k=>k.includes('/studio/board')),false);
});
integration('unconfirmed provider cost still locks the original claim with no retries',async t=>{
 const x=oskarBudget(t);
 let attempts=0;
 const result=await x.run({},{responses:{create:async()=>{attempts++;throw Error('ambiguous')}}});
 assert.match(result.error,/unklar/);await x.run();
 assert.equal(attempts,1);
 assert.equal(x.rows.get(x.c).reserved,480000);
 assert.equal(x.operations().length,1);
 assert.equal(x.operations()[0].costKnown,false);
 assert.equal(x.rows.get(x.c).starts,3);
 assert.equal(x.rows.get(x.c).spent,7900);
 assert.deepEqual(x.starts(),{calls:0,other:0});
});
integration('Mein Fundus distinguishes a confirmed assistant answer from a root-only answer',async t=>{
 const {JSDOM,VirtualConsole}=require('jsdom');
 const lib=labDir+'/tools/remy-mehrfeld30/training/';
 const {handle}=require(lib+'studio-service.cjs');
 const G=require(lib+'studio-core.cjs');
 for(const delegated of [true,false]){
  const x=oskarBudget(t);
  const api={responses:{create:async()=>{
   const r=answer(true,{ideas:G.discovery.examples().plans.map(({note,...p})=>p),neu:'Tonspuren auf einer Zeitleiste anordnen.'});
   if(!delegated)r.output=r.output.filter(o=>o.agent?.agent_name==='/root');
   return r;
  }}};
  const v=await x.run({},api);
  assert.equal(v.state.oskar.last.receipt.team.finished,Number(delegated));
  const read=msg=>handle({db:x.db,uid:actor,data:{...msg,action:'trainingStudio'}});
  const html=(await read({op:'open'})).html;
  const parent={},errors=[],vc=new VirtualConsole().on('jsdomError',e=>errors.push(e.message));
  const dom=new JSDOM(html,{url:'about:blank',runScripts:'dangerously',virtualConsole:vc,
   beforeParse(w){Object.defineProperty(w,'parent',{value:parent})}});
  const w=dom.window,d=w.document,tick=()=>new Promise(resolve=>setImmediate(resolve));
  t.after(()=>w.close());
  const channel={async postMessage({ticket,msg}){
   try{
    assert.equal(msg.op,'state');
    channel.onmessage({data:{ticket,payload:await read(msg)}});
   }catch(e){errors.push(e.message)}
  }};
  w.dispatchEvent(new w.MessageEvent('message',{source:parent,data:'studio-connect-v1',ports:[channel]}));
  await tick();
  const tab=[...d.querySelectorAll('#lab button')].find(x=>x.textContent==='Mein Fundus');
  assert.ok(tab,errors.join(', '));tab.click();await tick();
  const board=d.querySelector('.osk-board').textContent;
  assert.ok(board.includes(delegated?'Oskars Team · 1 bestätigte Teilantwort':'Keine bestätigte Teilantwort.'));
  assert.equal(board.includes('Oskars Team ·'),delegated);
  assert.doesNotMatch(board,/resp_test|interne Prüfung/);
  assert.deepEqual(errors,[]);
  assert.equal(x.operations().length,1);
 }
});
const releaseTest=process.env.CREW_RELEASE_LAB&&root?test:test.skip;
releaseTest('read-only operator check reuses the active budget and distinguishes an existing or uncertain operation',async t=>{
 const {inspectOskar}=require('./inspect-oskar.cjs');
 const x=oskarBudget(t);
 const db={...x.db,projectId:stage,runTransaction:(fn,opts)=>{
  assert.deepEqual(opts,{readOnly:true});
  return x.db.runTransaction(tx=>fn({get:tx.get}));
 }};
 const check=()=>inspectOskar({db,uid:actor,labDir});
 x.rows.set(x.c,{...x.account,spent:0,starts:0});
 const before=structuredClone(x.rows);
 assert.deepEqual(await check(),{result:'checks_passed',reservedByCheck:0,run:false});
 assert.deepEqual(x.rows,before);
 assert.deepEqual(x.starts(),{calls:0,other:0});
 await x.run();
 const saved=structuredClone(x.rows);
 assert.equal((await check()).result,'already_recorded');
 assert.deepEqual(x.rows,saved);
 for(const [k,v] of x.rows)if(k.startsWith('aiRouting/operations/items/'))x.rows.set(k,{...v,costKnown:false});
 assert.equal((await check()).result,'reconcile');
 assert.deepEqual(x.starts(),{calls:1,other:0});
});
releaseTest('operator check separates technical setup, spent allowance, period limit, and wrong project',async t=>{
 const {inspectOskar}=require('./inspect-oskar.cjs');
 const x=oskarBudget(t,(p,a)=>a.budgets.evaluation.dailyMicros=0);
 const db={...x.db,projectId:stage};
 const check=async patch=>(await inspectOskar({db,uid:actor,labDir,...patch})).result;
 assert.equal(await check({db:{}}),'wrong_project');
 assert.equal(await check({env:{GCLOUD_PROJECT:stage}}),'configuration');
 x.rows.set(x.c,{...x.account,spent:0,starts:0});
 assert.equal(await check(),'period_limit');
 x.rows.set(x.c,{...x.account,limit:310000,spent:0,starts:0});
 assert.equal(await check(),'lab_limit');
 x.rows.set(x.c,{...x.account,reserved:100});
 assert.equal(await check(),'reconcile');
 x.rows.delete(x.c);
 assert.equal(await check(),'lab_configuration');
 assert.equal(x.operations().length,0);
 assert.deepEqual(x.starts(),{calls:0,other:0});
});
integration('switching Oskar to Astra cannot give the signed Sol trial a second attempt',async t=>{
 const x=oskarBudget(t);
 const old=digest([stage,x.spec.profileId,{...x.spec.body,model:'gpt-6.2-sol'}]);
 assert.notEqual(old,x.spec.scope);
 const prior=digest(['crew-v1',actor,x.spec.profileId+'-'+old.slice(0,20),old]);
 x.rows.set('aiRouting/operations/items/'+digest(prior),{fingerprint:old,state:'reserved'});
 const before=structuredClone(x.rows);
 await assert.rejects(x.run(),/OPERATION_ID_CONFLICT/);
 assert.deepEqual(x.rows,before);
 assert.deepEqual(x.starts(),{calls:0,other:0});
});
const workspaceTest=process.env.CREW_WORKSPACE&&process.env.CREW_RELEASE_LAB&&root?test:test.skip;
workspaceTest('linked GradeCrew administration uses the assembled service, a single synthetic call and the verified receipt',async t=>{
 const {JSDOM}=require('jsdom'),{webcrypto,createHash}=require('node:crypto');
 const {inspectOskar}=require('./inspect-oskar.cjs');
 const {handle,binding}=require(labDir+'/tools/remy-mehrfeld30/training/studio-service.cjs');
 const G=require(labDir+'/tools/remy-mehrfeld30/training/studio-core.cjs');
 const folder=process.env.CREW_WORKSPACE;
 const manifest=JSON.parse(fs.readFileSync(folder+'/workspace-release.json','utf8'));
 const source=fs.readFileSync(folder+'/hosting/lab-entry.mjs','utf8');
 assert.equal(createHash('sha256').update(source).digest('hex'),manifest.changes['/lab-entry.mjs'].raw);
 assert.equal(manifest.binding,binding);assert.equal(manifest.model,'gpt-6.3-astra');
 const x=oskarBudget(t);
 const db={...x.db,projectId:stage};
 assert.equal(manifest.scope,x.spec.scope);
 const inspect=async()=>(await inspectOskar({db,uid:actor,labDir})).result;
 assert.equal(await inspect(),'review_history');
 x.rows.set(x.c,{...x.account,starts:0,spent:0,maxStarts:1});
 assert.equal(await inspect(),'checks_passed');
 const {window:w}=new JSDOM('<button id="adminTopBtn"></button><div id="adminView"><div id="adminPanelOverview"></div></div><div id="host"></div>',
   {url:'https://gradecrew-staging-2026.web.app/workspace.html'});
 const d=w.document;Object.defineProperty(w,'crypto',{value:webcrypto});
 const requests=[],calls=[];
 const teamClient={responses:{create:async(body,opts)=>{
  calls.push(body);assert.deepEqual(body,x.spec.body);assert.equal(opts.maxRetries,0);
  return answer(true,{ideas:G.discovery.examples().plans.map(({note,...p})=>p),neu:'Tonspuren auf einer Zeitleiste anordnen.'});
 }}};
 const connect=async uid=>async msg=>{
  requests.push(msg.op);
  return handle({db,uid,data:{...msg,action:'trainingStudio'},teamClient,transport:()=>{throw Error('wrong path')}});
 };
 // Replace only the Firebase transport in a private module copy. No external imports.
 const local=source.replace(/async function oskarConnect\(uid\) \{[\s\S]*?\n\}/,'const oskarConnect=connect;');
 assert.doesNotMatch(local,/import\(/);
 const install=new Function('connect',local.replace('export function installLabEntry','function installLabEntry')+'\nreturn installLabEntry;')(connect);
 const ui=install({document:d,host:d.getElementById('host'),getScope:()=>({uid:actor,epoch:1}),canLeave:()=>true,navigate(){}});
 t.after(()=>{ui.destroy();w.close()});
 const el=()=>d.querySelector('#oskarWorkspace');
 const find=name=>[...el().querySelectorAll('button')].find(b=>b.textContent===name);
 const idle=async()=>{for(let i=0;i<100&&el()?.getAttribute('aria-busy')==='true';i++)await new Promise(r=>setTimeout(r,5))};
 await idle();assert.deepEqual(requests,['access','state']);assert.equal(calls.length,0);
 const start=find('10 Ideen mit KI erstellen');assert.ok(start,el().textContent);
 start.click();start.click();await idle();
 assert.equal(calls.length,1,el().textContent);
 assert.equal(requests.filter(op=>op==='generateTen').length,1);
 assert.equal(x.operations().length,1);
 assert.match(el().textContent,/10 von 10/);
 assert.match(el().textContent,/gpt-6\.3-astra/);
 assert.match(el().textContent,/Oskar mit zusätzlichem KI-Agenten/);
 assert.ok(el().textContent.includes(manifest.scope.slice(0,12)));
 assert.equal(find('10 Ideen mit KI erstellen'),undefined);
 find('Stand prüfen').click();await idle();
 assert.equal(calls.length,1);assert.equal(await inspect(),'already_recorded');
 assert.doesNotMatch(el().textContent,/resp_test|interne Prüfung/);
});
