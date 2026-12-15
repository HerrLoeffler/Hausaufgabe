'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {webcrypto}=require('node:crypto'),{JSDOM}=require('jsdom');
const {joinEntry}=require('./workspace-build.cjs');
const {WORKSPACE_HTML,CREW,SERVICE,RELEASE}=process.env;
const integration=WORKSPACE_HTML && CREW && SERVICE && RELEASE && process.env.COMPOSITION ? test : test.skip;
const source=fs.readFileSync(path.join(__dirname,'workspace.mjs'),'utf8');
test('Workspace has no page navigation, credential setup or example substitution',()=>{
  assert.doesNotMatch(source,/initializeApp|apiKey|location\.assign|\.examples\(|innerHTML|\.html['"]/);
  assert.match(source,/getFunctions\(app,'europe-west1'\),'remyMehrfeld30Review'/);
});
function temp(t){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'oskar-admin-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  return dir;
}
async function fixture(t,opts={}) {
  const root=temp(t);
  const dir=process.env.COMPOSITION;
  const plan=require('./staging-check.cjs').auditBundle(dir);
  const receipt=JSON.parse(fs.readFileSync((process.env.SITE||process.env.CURRENT)+'/hosting/after.json'));
  assert.equal(plan.unchanged,Object.keys(receipt.files).length-2);
  assert.equal(plan.base,receipt.name);
  assert.deepEqual(Object.keys(plan.changes),['/lab-entry.mjs','/remy-labor/pilot.mjs']);
  const moduleSource=fs.readFileSync(dir+'/hosting/lab-entry.mjs','utf8');
  assert.equal(moduleSource,joinEntry(fs.readFileSync(process.env.APP+'/lab-entry.mjs','utf8'),plan.binding,plan.scope));
  const top=SERVICE+'/tools/',lib=top+'remy-mehrfeld30/training/';
  const {binding,handle}=require(lib+'studio-service.cjs');
  const {stage,build:request}=require(top+'crew-team/roles.cjs');
  const {digest}=require(SERVICE+'/ai-gateway/lib/routing-policy.js');
  const {actor,database,policyFor}=require(CREW+'/test-support.cjs');
  const {answer}=require(CREW+'/fixtures.cjs');
  const G=require(lib+'studio-core.cjs'),{research}=require(lib+'research.cjs'),{empty}=require(lib+'evidence.cjs');
  assert.equal(plan.binding,binding);
  const mem=G.memory.defaults();
  const expected=()=>request({project:stage,role:'oskar',op:'generateTen'},
    research(G,mem,empty(),{action:'trainingStudio',op:'generateTen',rev:0,brief:'',confirm:true}));
  const spec=expected();
  assert.equal(spec.scope,plan.scope);
  mem.sources=[{name:'WWC Algebra',scope:'Algebra',added:[],methods:['Zuordnen'],state:'current'}];
  assert.notEqual(expected().scope,plan.scope,'refresh would invalidate the first approved request');
  const policy=policyFor(spec);
  fs.writeFileSync(root+'/public.pem',policy.publicKey.export({format:'pem',type:'spki'}));
  fs.writeFileSync(root+'/contract.json',JSON.stringify(policy.envelope));
  const env={GCLOUD_PROJECT:stage,GC_CREW_TEAM:'synthetic-only',GC_CREW_ACTOR_HASH:digest(actor),GC_CREW_ROLES:'oskar',
    GC_ROUTING_PUBLIC_KEY_FILE:root+'/public.pem',GC_CREW_POLICY_FILE:root+'/contract.json'};
  const old={...process.env};Object.assign(process.env,env,opts.env||{});
  t.after(()=>{for(const k of Object.keys(env)) {if(old[k]===undefined)delete process.env[k];else process.env[k]=old[k];}});
  const {db,rows,operations}=database(),c='taskLearningAdminLimits/'+actor+'/studio/allowance';
  rows.set('users/'+actor,{status:'active',role:'admin'});
  rows.set(c,{owner:actor,purpose:'studio-manual-v1',state:'active',limit:500000,spent:0,reserved:0,starts:0,
    maxStarts:1,until:new Date(Date.now()+300000).toISOString(),binding,...opts.cap});
  const calls=[],sent=[],imports=[],messages=[];
  const teamClient={responses:{create:async(body,config)=>{
    sent.push({body,config,reserved:rows.get(c).reserved});
    if(opts.timeout) throw Error('unconfirmed');
    const data={ideas:G.discovery.examples().plans.map(({note,...idea})=>idea),neu:'Tonspuren auf einer Zeitleiste anordnen.'};
    if(opts.invalid) data.ideas=[];
    if(opts.partial) data.ideas[1]=null;
    const out=answer(true,data,plan.model);
    if(opts.withoutId) delete out.id;
    return out;
  }}};
  const fallback=[];
  let invoke=msg=>handle({db,uid:actor,data:msg,teamClient,transport:()=>{fallback.push(true);throw Error('wrong route');}});
  const wire=[];
  if(opts.sdk) {
    // Execute the actual Firebase onCall handler and the original OpenAI client.
    // Replace storage and outbound HTTP only. Never read or require a real secret in this suite.
    const entry=top+'remy-mehrfeld30/server.cjs';
    const from=require('node:module').createRequire(entry);
    const file=fs.readFileSync(entry,'utf8');
    assert.equal(require('node:crypto').createHash('sha256').update(file).digest('hex'),
      JSON.parse(fs.readFileSync(RELEASE+'/manifest.json')).services.remyMehrfeld30Review.changes['tools/remy-mehrfeld30/server.cjs']);
    const functions={};
    db.getAll=(...refs)=>Promise.all(refs.map(ref=>ref.get()));
    const modules={
      'firebase-admin/app':{initializeApp:()=>({options:{projectId:stage}})},
      'firebase-admin/firestore':{getFirestore:()=>db},
      'firebase-functions/params':{defineSecret:name=>({name,value:()=> 'simulation-only'})}
    };
    t.mock.method(globalThis,'fetch',async(url,params)=>{
      const headers=new Headers(params.headers);
      const body=JSON.parse(params.body);
      wire.push({url:String(url),method:params.method,beta:headers.get('OpenAI-Beta'),body});
      if(opts.unavailable) return Response.json({error:{message:'unavailable'}},{status:503});
      return Response.json({...await teamClient.responses.create(body,{maxRetries:0}),object:'response'});
    });
    Function('exports','require',file)(functions,id=>modules[id]??from(id));
    const callable=functions.remyMehrfeld30Review;
    await assert.rejects(callable.run({data:{action:'trainingStudio',op:'access'}}),e=>e.code==='unauthenticated');
    invoke=msg=>callable.run({auth:{uid:actor},data:msg});
  }
  const page=new JSDOM(fs.readFileSync(WORKSPACE_HTML),{url:opts.site || 'https://'+stage+'.web.app/workspace.html'});
  const w=page.window,doc=w.document,el=id=>doc.getElementById(id);
  Object.defineProperty(w.crypto,'subtle',{value:webcrypto.subtle});
  w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};
  let connected;
  w.MessageChannel=class{
    constructor(){this.port1=connected={postMessage:m=>messages.push(m),close(){this.closed=true;}};this.port2={};}
  };
  const app={options:{projectId:opts.project||stage}},auth={currentUser:{uid:actor}};
  const sdk={
    getApp:()=>app,getAuth:a=>{assert.equal(a,app);return auth;},
    getFunctions:(a,region)=>{assert.equal(a,app);assert.equal(region,'europe-west1');return a;},
    httpsCallable:(a,name,{timeout})=>async msg=>{
      assert.equal(a,app);assert.equal(name,'remyMehrfeld30Review');assert.equal(timeout,85000);
      assert.equal(msg.action,'trainingStudio');
      calls.push(msg);
      const data=await invoke(msg);
      if (msg.op==='access' && opts.override) Object.assign(data,opts.override);
      if (msg.op==='generateTen' && opts.drop) throw Error('reply lost');
      return {data};
    }
  };
  // Replace only module resolution. Exercise the emitted entry, callable name, SDK wiring and service unchanged.
  const install=Function('sdkImport',moduleSource.replace('export function installLabEntry','function installLabEntry')
    .replaceAll("import('https://www.gstatic.com/","sdkImport('https://www.gstatic.com/")+'\nreturn installLabEntry;')
    (async url=>{imports.push(url);return sdk;});
  let scope={uid:actor,epoch:1};
  const args={document:doc,host:el('newQuizBtn').parentElement,getScope:()=>scope,canLeave:async()=>true,navigate:()=>{throw Error('unexpected navigation');}};
  let entry=install(args);
  t.after(()=>{entry.destroy();w.close();});
  const rootEl=()=>el('oskarWorkspace');
  const find=name=>Array.from(rootEl()?.querySelectorAll('button')||[]).find(b=>b.textContent===name);
  const wait=async()=>{
    for(let i=0;i<200;i++){
      await new Promise(resolve=>setTimeout(resolve,2));
      if(rootEl()?.getAttribute('aria-busy')==='false') return;
    }
    assert.fail('inactive workspace '+rootEl()?.textContent?.slice(0,100));
  };
  const show=()=>{el('adminTopBtn').classList.remove('hidden');el('adminView').classList.remove('hidden');};
  assert.equal(rootEl(),null);
  assert.equal(calls.length,0);
  show();
  if (opts.site) await new Promise(r=>setTimeout(r,5)); else await wait();
  const start=()=>find('10 Ideen mit KI erstellen');
  return {rootEl,start,el,w,find,calls,sent,imports,spec,messages,wire,db,actor,invoke,fallback,port:()=>connected,plan,operations,wait,rows,c,doc,
    switch:()=>{scope=null;auth.currentUser=null;entry.refresh();},
    reload:async()=>{entry.destroy();entry=install(args);await wait();}};
}
integration('Existing administration → callable → one authorized SDK request → real discovery validation → saved variants',async t=>{
  const x=await fixture(t);
  assert.deepEqual(x.calls.map(d=>d.op),['access','state']);
  assert.equal(x.sent.length,0);
  assert.ok(x.start(),x.rootEl().textContent);
  const button=x.start();
  button.click();button.click();await x.wait();
  assert.deepEqual(x.calls.map(d=>d.op),['access','state','access','state','generateTen']);
  assert.equal(x.sent.length,1);
  assert.equal(x.sent[0].config.maxRetries,0);
  assert.deepEqual(x.sent[0].body,x.spec.body);
  assert.ok(x.sent[0].reserved>0);
  assert.equal(x.rows.get(x.c).reserved,0);
  assert.equal(x.operations().length,1);
  assert.match(x.rootEl().textContent,/10 von 10 KI-Ideen/);
  assert.ok(x.rootEl().textContent.includes(x.plan.model));
  assert.doesNotMatch(x.rootEl().textContent,/resp_test/);
  assert.equal(x.start(),undefined);
  assert.equal(x.rootEl().querySelectorAll('select').length,10);
  const reason=x.rootEl().querySelector('select');
  reason.selectedIndex=1;reason.dispatchEvent(new x.w.Event('change'));await x.wait();
  assert.match(x.rootEl().textContent,/zurückgestellt/);
  x.find('20 Varianten').click();await x.wait();
  await x.reload();
  assert.match(x.rootEl().textContent,/· 20 Varianten/);
  assert.equal(x.sent.length,1);
  assert.equal(x.start(),undefined);
  assert.equal(x.el('adminPanelOverview').firstElementChild,x.rootEl());
  assert.equal(x.doc.querySelectorAll('[data-lab-entry]').length,1);
  assert.ok(x.imports.every(u=>/^https:\/\/www\.gstatic\.com\/firebasejs\/12\.4\.0\/firebase-(app|auth|functions)\.js$/.test(u)));
});
integration('Account change removes the panel, including the open editor and its message port',async t=>{
  const x=await fixture(t);
  x.start().click();await x.wait();
  x.find('Im Kreativlabor weiterarbeiten').click();await x.wait();
  const frame=x.doc.querySelector('dialog[open] iframe');
  assert.ok(frame);
  assert.match(frame.srcdoc,/studio-connect-v1/);
  assert.doesNotMatch(frame.getAttribute('sandbox'),/allow-same-origin/);
  if(!x.port()) frame.onload();
  const port=x.port();
  const msg={ticket:'one',msg:{op:'state',action:'other'}};
  await port.onmessage({data:msg});
  assert.equal(x.messages.length,1);
  await port.onmessage({data:{ticket:'two',msg:{op:'open'}}});
  assert.equal(x.messages.length,1);
  x.switch();
  assert.equal(x.rootEl(),null);
  assert.equal(x.doc.querySelector('dialog[open] iframe'),null);
  assert.equal(port.closed,true);
  await port.onmessage({data:msg});
  assert.equal(x.messages.length,1);
});
integration('Lost reply after successful commit recovers read-only across reload',async t=>{
  const x=await fixture(t,{drop:true});
  x.start().click();await x.wait();
  assert.match(x.rootEl().textContent,/Keine bestätigte Rückmeldung/);
  await x.reload();
  assert.match(x.rootEl().textContent,/10 von 10 KI-Ideen/);
  assert.equal(x.sent.length,1);
  assert.equal(x.start(),undefined);
});
integration('Unknown provider outcome survives reload with reservation and no repeat',async t=>{
  const x=await fixture(t,{timeout:true});
  x.start().click();await x.wait();await x.reload();
  assert.match(x.rootEl().textContent,/Abrechnung ungeklärt/);
  assert.ok(x.rows.get(x.c).reserved>0);
  assert.equal(x.sent.length,1);
  assert.equal(x.start(),undefined);
});
integration('Rejected output and absent provider identification are never presented as confirmed ideas',async t=>{
  for (const options of [{invalid:true},{withoutId:true}]) {
    const x=await fixture(t,options);
    x.start().click();await x.wait();
    assert.doesNotMatch(x.rootEl().textContent,/KI-Ideen sind spielbar/);
    assert.equal(x.start(),undefined);
    assert.equal(x.sent.length,1);
  }
});
integration('Production, wrong project, wrong version, reviewer, reservation, exhausted limit and stale tab cannot start',async t=>{
  for (const opt of [{site:'https://gradecrew.de/workspace.html'},{project:'other'},{override:{role:'tester'}},
      {override:{binding:'old'}},{cap:{reserved:1}},{cap:{starts:1}}]){
    const x=await fixture(t,opt);
    assert.ok(!x.start());
    assert.equal(x.sent.length,0);
    if(opt.site || opt.project)assert.equal(x.calls.length,0);
  }
  const x=await fixture(t);
  x.rows.get(x.c).starts=1;
  x.start().click();await x.wait();
  assert.ok(!x.start());
  assert.equal(x.sent.length,0);
});
integration('Admin click runs the actual onCall export and OpenAI SDK until the HTTP boundary',async t=>{
  const x=await fixture(t,{sdk:true});
  assert.equal(x.wire.length,0);
  x.start().click();await x.wait();
  assert.equal(x.wire.length,1);
  const event=x.wire[0];
  assert.equal(event.url,'https://api.openai.com/v1/responses');
  assert.equal(event.method,'POST');
  assert.equal(event.beta,'responses_multi_agent=v1');
  assert.deepEqual(event.body,x.spec.body);
  assert.equal(event.body.model,x.plan.model);
  assert.deepEqual(event.body.multi_agent,{enabled:true,max_concurrent_subagents:3});
  assert.equal(event.body.store,false);
  assert.equal(event.body.text.format.strict,true);
  assert.ok(!JSON.stringify(event.body).includes('test-teacher'));
  assert.match(x.rootEl().textContent,/10 von 10 KI-Ideen/);
  assert.match(x.rootEl().textContent,/zusätzlichem KI-Agenten/);
  x.find('10 Varianten').click();await x.wait();
  assert.match(x.rootEl().textContent,/· 10 Varianten/);
  assert.equal(x.wire.length,1);
});
integration('HTTP 503 from the SDK sends just once and never uses local examples',async t=>{
  const x=await fixture(t,{sdk:true,unavailable:true});
  x.start().click();await x.wait();await x.reload();
  assert.equal(x.wire.length,1);
  assert.equal(x.start(),undefined);
  assert.match(x.rootEl().textContent,/Abrechnung ungeklärt/);
  assert.doesNotMatch(x.rootEl().textContent,/KI-Ideen sind spielbar|Beispiele/);
});
integration('Operator check joins one committed selection to its exact event, counter, provider ID and operation, without writes',async t=>{
  const x=await fixture(t,{sdk:true});
  const {checkReceipt}=require('./receipt-check.cjs');
  const db={projectId:'gradecrew-staging-2026',doc:x.db.doc,runTransaction:(fn,options)=>{
    assert.deepEqual(options,{readOnly:true});
    return x.db.runTransaction(tx=>fn({get:tx.get}));
  }};
  const check=providerId=>checkReceipt({db,uid:x.actor,labDir:SERVICE,providerId});
  assert.equal((await check()).status,'no_matching_operation');
  x.start().click();await x.wait();
  const saved=structuredClone(x.rows);
  const proof=await check();
  assert.equal(proof.status,'internal_match');
  assert.equal(proof.ideas,10);
  assert.equal(proof.tokens,600);
  assert.equal(proof.delegated,true);
  assert.equal((await check('resp_different')).matched,false);
  assert.equal((await check('resp_test')).status,'provider_id_match');
  assert.doesNotMatch(JSON.stringify(proof),/test-teacher|resp_test|token_id/);
  assert.deepEqual(x.rows,saved);
  x.rows.get(x.c).spent++;
  assert.equal((await check()).status,'check_studio');
  x.rows.get(x.c).spent--;
  const event=Array.from(x.rows.keys()).find(k=>k.includes('/events/'));
  x.rows.get(event).receipt.input++;
  assert.equal((await check()).status,'inconsistent_receipts');
  assert.equal(x.wire.length,1);
});
integration('A series keeps the first model receipt across reloads, a missing or circular parent never counts',async t=>{
  const x=await fixture(t,{sdk:true});
  const {checkReceipt}=require('./receipt-check.cjs');
  const db={projectId:'gradecrew-staging-2026',doc:x.db.doc,runTransaction:fn=>x.db.runTransaction(tx=>fn({get:tx.get}))};
  const check=()=>checkReceipt({db,uid:x.actor,labDir:SERVICE,providerId:'resp_test'});
  x.start().click();await x.wait();
  const first=await check();
  assert.equal(first.status,'provider_id_match');
  x.find('20 Varianten').click();await x.wait();await x.reload();
  const series=await check();
  assert.equal(series.status,'provider_id_match');
  assert.equal(series.answerHash,first.answerHash);
  const eventKey=[...x.rows.keys()].find(k=>k.includes('/events/')&&x.rows.get(k).op==='tryIdeas');
  const e=x.rows.get(eventKey);
  const original=e.sourceId;
  e.sourceId=eventKey.split('/').at(-1);
  assert.equal((await check()).matched,false);
  e.sourceId='00000000-0000-0000-0000-000000000000';
  assert.equal((await check()).matched,false);
  e.sourceId=original;
  const before=JSON.parse(e.record);
  before.receipt.responseHash='0'.repeat(64);
  e.record=JSON.stringify(before);
  assert.equal((await check()).matched,false);
  assert.equal(x.wire.length,1);
});
const acceptance=process.env.COMPOSITION && SERVICE && WORKSPACE_HTML && CREW && RELEASE?test:test.skip;
acceptance('One read-only reconciliation ties hosting and the two service archives to the paid operation even after a rollback',async t=>{
  const {auditBundle,reconcile}=require('./staging-check.cjs');
  const dir=process.env.COMPOSITION;
  const x=await fixture(t);
  const plan=auditBundle(dir);
  const revisions={};
  for(const [name,service] of Object.entries(plan.services)){
    const project='gradecrew-staging-2026',revision=name.toLowerCase()+'-sample',sha256=service.archive;
    const size=fs.statSync(path.join(dir,name+'.private.zip')).size;
    revisions[name]={n:name,project,summary:{project,n:name,revision,traffic:[[revision,100]],sha256,size,generation:'g',
      ready:true,state:'ACTIVE',ok:true,sameSource:true},effective:{sameEntireZip:true,generation:'g',sha256,bytes:size}};
  }
  const db={projectId:'gradecrew-staging-2026',doc:x.db.doc,runTransaction:fn=>x.db.runTransaction(tx=>fn({get:tx.get}))};
  const account={db,uid:x.actor,labDir:SERVICE,providerId:'resp_test'};
  const files={
    '/workspace.html':WORKSPACE_HTML,'/app.js':(plan.appSha256?(process.env.SITE||process.env.CURRENT):process.env.STAGE)+'/candidate/app.js',
    '/lab-entry.mjs':dir+'/hosting/lab-entry.mjs','/remy-labor/pilot.mjs':dir+'/hosting/remy-labor/pilot.mjs'
  };
  const queries=[];
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    const u=new URL(url);
    queries.push([u.origin,u.pathname,options.method,options.credentials,options.redirect]);
    return new Response(fs.readFileSync(files[u.pathname]));
  });
  const read=()=>reconcile({dir,revisions,account});
  const initial=await read();
  assert.equal(initial.status,'check_operation');
  assert.equal(initial.receipt.status,'no_matching_operation');
  assert.equal(x.sent.length,0);
  assert.equal(initial.execute,false);
  x.start().click();await x.wait();
  x.find('10 Varianten').click();await x.wait();
  const saved=structuredClone(x.rows);
  const completed=await read();
  assert.equal(completed.status,'provider_id_match');
  assert.equal(completed.receipt.ideas,10);
  assert.doesNotMatch(JSON.stringify(completed),/resp_test|test-teacher/);
  revisions.processAiTestJob.summary.traffic[0][1]=75;
  assert.equal((await read()).status,'check_services');
  files['/lab-entry.mjs']=process.env.APP+'/lab-entry.mjs';
  const after=await read();
  assert.equal(after.status,'check_hosting');
  assert.equal(after.assets['/lab-entry.mjs'],'previous');
  assert.equal(after.receipt.matched,true);
  assert.equal(after.execute,false);
  assert.equal(queries.length,16);
  if (plan.appSha256) {
    files['/lab-entry.mjs']=dir+'/hosting/lab-entry.mjs';
    files['/app.js']=process.env.STAGE+'/candidate/app.js';
    const old=await read();
    assert.equal(old.assets['/app.js'],'different');
    assert.equal(old.status,'check_hosting');
    assert.equal(old.receipt.matched,true);
    assert.equal(x.sent.length,1);
  }
  for(const [origin,name,method,credentials,redirect] of queries){
    assert.equal(origin,'https://gradecrew-staging-2026.web.app');
    assert.ok(Object.hasOwn(files,name));
    assert.deepEqual([method,credentials,redirect],['GET','omit','error']);
  }
  assert.equal(x.sent.length,1);
  assert.deepEqual(x.rows,saved);
  assert.equal((await reconcile({dir:temp(t),revisions,account})).status,'package_mismatch');
  assert.equal(queries.length,plan.appSha256?20:16);
});
integration('An inactive, mismatched or invalid Astra route cannot use the older paid provider',async t=>{
  for (const env of [{GC_CREW_TEAM:''},{GC_CREW_ACTOR_HASH:'someone-else'},{GC_CREW_ROLES:'remy'},{GC_CREW_POLICY_FILE:'/missing-policy'}]){
    const x=await fixture(t,{env});
    assert.equal(x.start(),undefined);
    assert.match(x.rootEl().textContent,/Astra ist für diesen Auftrag noch nicht eingerichtet/);
    const before=structuredClone(x.rows);
    await assert.rejects(x.invoke({action:'trainingStudio',op:'generateTen',rev:0,confirm:true,brief:'',requestId:x.w.crypto.randomUUID()}));
    assert.deepEqual(x.rows,before);
    assert.equal(x.sent.length+x.fallback.length,0);
  }
});
integration('A revoked route between the status read and the actual start is checked a second time on the server',async t=>{
  const x=await fixture(t);
  assert.ok(x.start());
  assert.equal(x.operations().length,0);
  const before=structuredClone(x.rows);
  const req={action:'trainingStudio',op:'generateTen',rev:0,confirm:true,brief:'',requestId:x.w.crypto.randomUUID(),oskarScope:x.spec.scope};
  await assert.rejects(x.invoke({...req,oskarScope:'0'.repeat(64)}));
  process.env.GC_CREW_TEAM='';
  await assert.rejects(x.invoke(req));
  x.start().click();await x.wait();
  assert.equal(x.start(),undefined);
  assert.match(x.rootEl().textContent,/noch nicht eingerichtet/);
  assert.equal(x.sent.length+x.fallback.length,0);
  assert.deepEqual(x.rows,before);
});
integration('Private preflight uses the delivered server check, reads only and detects the prior attempt',async t=>{
  const x=await fixture(t);
  const {inspectFirst}=require('./inspect.cjs');
  const db={projectId:'gradecrew-staging-2026',doc:x.db.doc,collection:x.db.collection,
    runTransaction:(work,options)=>{
      assert.equal(options?.readOnly,true);
      return x.db.runTransaction(tx=>work({get:tx.get}));
    }};
  const check=()=>inspectFirst({dir:process.env.COMPOSITION,uid:x.actor,labDir:SERVICE,db});
  const snapshot=structuredClone(x.rows);
  assert.deepEqual(await check(),{result:'checks_passed',modelCalls:0,reservedByCheck:0,run:false});
  assert.deepEqual(x.rows,snapshot);
  assert.equal(x.sent.length,0);
  x.start().click();await x.wait();
  assert.equal((await check()).result,'review_history');
  assert.equal(x.sent.length,1);
});
integration('Normal build and the two-asset update contain the same protected admin module and binding',t=>{
  const dir=process.env.COMPOSITION;
  const plan=require('./staging-check.cjs').auditBundle(dir);
  const out=temp(t);
  require('node:child_process').execFileSync(process.execPath,[path.join(__dirname,'../build-staging.mjs'),out,'staging']);
  const normal=fs.readFileSync(out+'/public/oskar-admin.mjs','utf8');
  assert.ok(normal.includes(plan.binding) && normal.includes(plan.scope));
  assert.ok(fs.readFileSync(dir+'/hosting/lab-entry.mjs','utf8').endsWith(normal.replace('\nexport {installOskar};\n','')));
  const sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
  for(const [name,expected] of Object.entries(plan.services.remyMehrfeld30Review.changes)){
    assert.equal(sha(fs.readFileSync(path.join(SERVICE,name))),expected,name);
  }
  assert.equal(sha(fs.readFileSync((process.env.SITE||process.env.CURRENT)+'/hosting/after.json')),plan.hostingInput);
});
integration('A later worksheet change survives Oskar installation and rollback. Mixed releases stop.',()=>{
  const {compare}=require('./hosting-plan.cjs');
  const dir=process.env.COMPOSITION;
  const baseline=fs.readFileSync(process.env.SITE+'/hosting/after.json');
  const current=JSON.parse(baseline);
  current.files['/worksheet-preview.mjs']='a'.repeat(64);
  const status=()=>compare({dir,baseline,current:JSON.stringify(current)});
  const before=status();
  assert.deepEqual(before.preserved,['/worksheet-preview.mjs']);
  assert.equal(before.unrelated,857);
  assert.equal(before.execute,false);
  assert.equal(before.modelCalls,0);
  const updates=Object.keys(before.patch);
  assert.deepEqual(updates,['/lab-entry.mjs','/remy-labor/pilot.mjs']);
  current.files[updates[0]]=before.patch[updates[0]].replace;
  assert.throws(status,/Incomplete release/);
  current.files[updates[1]]=before.patch[updates[1]].replace;
  assert.deepEqual(status().patch,{});
  for(const key of updates){
    assert.equal(current.files[key],before.rollback[key].expected);
    current.files[key]=before.rollback[key].replace;
  }
  assert.deepEqual(status().patch,before.patch);
  assert.equal(current.files['/worksheet-preview.mjs'],'a'.repeat(64));
  current.files['/app.js']='a'.repeat(64);
  assert.throws(status,/Reconcile \/app/);
  current.name='projects/production/sites/production/versions/123456780000abcd';
  assert.throws(status,/Wrong hosting/);
});
