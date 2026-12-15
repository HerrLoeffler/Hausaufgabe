'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const {randomUUID}=require('node:crypto');
const root=path.join(process.env.ROOT,'artifacts/oskar-20261214/atlas/studio/admin/build');
const {handle,binding}=require(root+'/test-source/tools/remy-mehrfeld30/training/studio-service.cjs');
const G=require(root+'/studio-core.cjs');
const D=G.discovery,C=G.creative;
const Remy=require(root+'/overlay/worker/lib/oskar/remy.cjs');
const base='taskLearningAdminCycles/a/studio/board',limits='taskLearningAdminLimits/a/studio/allowance';
const stamp=()=>new Date(Date.now()+3600000).toISOString();
function fixture(){
 const m=new Map(),add=(k,v)=>m.set(k,structuredClone(v)),read=k=>structuredClone(m.get(k));
 const db={doc:path=>({path}),runTransaction:async fn=>{
  const writes=[];
  const tx={get:async r=>{assert.equal(writes.length,0);return {exists:m.has(r.path),data:()=>read(r.path)}},
  set:(r,v)=>writes.push(()=>add(r.path,v)),update:(r,v)=>writes.push(()=>add(r.path,{...read(r.path),...v})),create:(r,v)=>{assert(!m.has(r.path));writes.push(()=>add(r.path,v))}};
  const out=await fn(tx);writes.forEach(f=>f());return out
 }};
 add('users/a',{status:'active',role:'admin'});
 add('users/t',{status:'active',role:'teacher'});
 add(limits,{owner:'a',purpose:'studio-manual-v1',state:'active',limit:300000,starts:0,spent:0,reserved:0,maxStarts:10,until:stamp(),binding});
 add('taskLearningAdminLimits/t/studio/reviewer',{purpose:'studio-review-v1',owner:'a',active:true,until:stamp(),binding,uid:'t'});
 const calls=[];
 async function invoke(op,fields={},uid='a',mock=()=>{throw Error('Unerwarteter KI-Aufruf')}){
  const rev=read(base)?.revision||0;
  const result=await handle({db,uid,data:{action:'trainingStudio',op,requestId:randomUUID(),rev,...fields},
   get:async()=>new Response('intentionally choose from alternative algebraic strategies',{headers:{'content-type':'text/html'}}),
   transport:async r=>{
    calls.push(r);return {id:'resp_fixture_'+calls.length,service_tier:'default',model:r.model,status:'completed',output_text:JSON.stringify(mock(r)),usage:{input_tokens:1873,output_tokens:234}}
   }});
  assert(!result.error,result.error);return result.state
 }
 return {db,invoke,calls,add,read}
}
const critique=d=>({answers:D.blind(d).map(t=>t.key),scores:[4,5,4,5],veto:false,tactic:'Belege abgleichen',use:'Vergleiche Aussagen mit unabhängigen Belegen.',limit:'Keine bloße Erinnerung abfragen.',transfer:'Aussagen aus verschiedenen Quellen überprüfen.',revision:'Die zweite Aussage präzisieren.'});
const input={allowedTypes:['single','text'],subject:'Deutsch',grade:'7. Klasse',topic:'Widersprüche in Zeitungsberichten',learningGoals:['Belege auswählen']};
async function prepare(f,indices=[0,5,4],assess=critique){
 const {invoke}=f;
 let state=await invoke('generateTen',{brief:'',confirm:true},'a',()=>({ideas:D.examples().plans.map(({note,...p})=>p),neu:'Tonspuren auf einer Zeitleiste anordnen.'}));
 for(const index of indices){
  state=await invoke('tryIdeas',{id:state.discovery.id,index,count:10});
  const d=state.discovery;
  state=await invoke('learnTen',{id:d.id,confirm:true},'a',()=>assess(d));
  await assert.rejects(()=>invoke('confirmFit',{id:d.id,confirm:true}));
  for(let i=0;i<5;i++){
   const t=await invoke('state',{},'t');assert(!t.oskar&&!t.patterns&&!t.discovery);
   const p=t.pupil,b=d.batch[i];
   await invoke('pupilSubmit',{token:p.token,number:p.number,answers:C.sample(b.plan,b.i).key.map(String),issue:''},'t');
   if((await invoke('state')).oskar.current.trial)break
  }
  state=await invoke('confirmFit',{id:d.id,confirm:true});
 }
 return state
}
test('Echte Servicewege mit Testtransport · Spielprobe → getrenntes Konto → Freigabe → neuer Remy-Auftrag → Widerruf',async()=>{
 process.env.GCLOUD_PROJECT='gradecrew-staging-2026';
 const f=fixture(),{invoke,db,read,add}=f;
 const a=await prepare(f),card=a.oskar.cards.find(c=>c.type==='Methode');
 assert.equal(card.passed,3);assert(card.ready);assert(!card.live);
 const req={key:card.key,confirm:true};
 await assert.rejects(()=>invoke('release',req,'t'));
 assert.equal(await Remy.load(db,'a',input,binding),null);
 await invoke('release',req);
 const match=await Remy.load(db,'a',input,binding);
 assert.match(match.guide,/Belege abgleichen/);
 assert(!/Testzugang|taskLearning|uid|answers/.test(match.guide));
 for(const extra of [{allowedTypes:['number']},{subject:'Biologie'},{grade:'3'},{materialMode:'only'},{generationMode:'variant'},{topic:'Adjektive',learningGoals:[]},{notes:'Keine Belege!'}])assert.equal(await Remy.load(db,'a',{...input,...extra},binding),null);
 assert.equal(await Remy.load(db,'t',input,binding),null);
 add('taskLearningAdminLimits/t/studio/author',{purpose:'oskar-author-v1',active:true,binding,uid:'t',owner:'a',until:stamp()});
 assert.equal((await Remy.load(db,'t',input,binding)).key,card.key);
 assert.equal(await Remy.load(db,'t',input,'alt'),null);
 process.env.GCLOUD_PROJECT='other';assert.equal(await Remy.load(db,'a',input,binding),null);
 process.env.GCLOUD_PROJECT='gradecrew-staging-2026';
 const response={questions:[{type:'text',text:'Finde zwei Belege.'}],oskarPosition:1};
 Remy.capture(match,response);
 assert(!('oskarPosition' in response));
 assert.deepEqual(Remy.receipt(match,[{type:'text',text:'Ganz andere Frage'}]).positions,[]);
 for(let i=0;i<2;i++)await Remy.record(db,match,'new-job',[{type:'text',text:'Finde zwei Belege.'}]);
 const usage=(await invoke('state')).oskar.usage;
 assert.equal(usage.count,1);assert.deepEqual(usage.positions,[1]);
 const p=(await invoke('state',{},'t')).pupil;
 await invoke('pupilSubmit',{token:p.token,number:p.number,incomplete:true,answers:p.answers,issue:'Bedienung'},'t');
 assert.equal(await Remy.load(db,'a',input,binding),null);
 assert.equal(read(limits).starts,4);assert.equal(read(limits).reserved,0);
 assert.equal((await invoke('state')).oskar.cards.find(c=>c.key===card.key).level,'Überarbeiten');
});
test('Quelle → überprüfbare Hypothese → neuartiger nächster Auftrag, keine Rohtexte',async()=>{
 const {invoke,calls}=fixture();
 await assert.rejects(()=>invoke('investigate',{confirm:true}));
 assert.equal(calls.length,0);
 await invoke('refresh');
 const x=await invoke('investigate',{confirm:true},'a',()=>({tool:{first:{kind:'witness',lens:'Direkt'},second:{kind:'fair',lens:'Gegenprobe'},mode:'Vorhersage festhalten'},source:'WWC Algebra',hypothesis:'Mit zwei Wegen wird die Wahl beobachtbar.',counter:'Der erste Weg ist immer richtig.',cause:'Eine Wahlmöglichkeit fehlt.',experiment:'Gegenprobe mit zwei verschiedenen Wegen.'}));
 assert.equal(x.oskar.studies[0].prototype.parts.length,2);
 assert(!JSON.stringify(x.oskar.studies[0].prototype).includes('"key"'));
 assert(x.oskar.studies[0].url.startsWith('https://ies.ed.gov'));
 await invoke('generateTen',{brief:'',confirm:true},'a',()=>({ideas:D.examples().plans.map(({note,...p})=>p),neu:'Tonspuren auf einer Zeitleiste anordnen.'}));
 assert.match(calls[1].input[1].content,/Mit zwei Wegen/);
 assert(!calls[1].input[1].content.includes('https:'));
});
const Night=require('./night.cjs');
function nightFixture(){
 const f=fixture(),{db,read,add}=f;
 const cap='taskLearningAdminLimits/a/studio/night',ref=base+'/oskar/night';
 const state=()=>JSON.parse(read(ref)?.body||'{}');
 const a={db,binding,G,project:'gradecrew-staging-2026',owner:'a',now:new Date(),parse:JSON.parse,
  refresh:async()=>[{name:'WWC Algebra',url:'https://ies.ed.gov/ncee/wwc/practiceguide/20',checked:stamp(),state:'current',methods:['Algebra']}],
  runner:{getLiterature:async()=>{throw Error("offline")},...require(root+'/test-source/tools/remy-mehrfeld30/training/runner.cjs'),sendReserved:async req=>{
    const n=state();
    let x={source:'WWC Algebra',hypothesis:'Mit zwei Wegen wird die Wahl beobachtbar.',counter:'Der erste Weg ist immer richtig.',cause:'Eine Wahlmöglichkeit fehlt.',experiment:'Gegenprobe mit zwei verschiedenen Wegen.'};
    if(n.phase===2)x={ideas:D.examples().plans.map(({note,...p})=>({...p,lens:D.stages[n.round%3]})),neu:'Tonspuren auf einer Zeitleiste anordnen.'};
    if(n.phase===3)x=critique(Night.blind(G,n.tests[n.review]));
    return {service_tier:'default',model:req.model,status:'completed',output_text:JSON.stringify(x),usage:{input_tokens:1873,output_tokens:234}}
  }}};
 a.parse=ans=>JSON.parse(ans.output_text);
 const permit=()=>add(cap,{owner:'a',purpose:'oskar-night-v1',active:true,limit:2000000,starts:0,spent:0,reserved:0,maxStarts:40,until:stamp(),binding});
 return {...f,a,state,cap,permit}
}
test('Nachtlauf: 100 geliefert, 70 Dubletten, 20 Serien mit zehn Varianten, fünf verschiedene Vorschläge, keine Freigabe',async()=>{
 const {a,state,invoke,read,cap,permit}=nightFixture();
 assert.equal(await Night.tick(a),'idle');permit();
 for(let i=0;i<32;i++)assert.equal(await Night.tick(a),'done','Schritt '+i);
 const n=state();
 assert.equal(n.received,100);assert.equal(n.ideas.length,30);assert.equal(n.tests.length,20);
 assert(n.tests.every(row=>row.n===10&&row.report.ok));
 assert.equal(n.review,20);assert.equal(n.top.length,5);assert.equal(new Set(n.top.map(r=>r.p.kind)).size,5);
 assert.equal(read(cap).starts,31);assert.equal(read(cap).reserved,0);
 assert.equal(await Night.tick(a),'idle');
 const dash=await invoke('state');assert.equal(dash.oskar.cards.length,0);assert(dash.oskar.night.study);
 assert(!(await invoke('state',{},'t')).oskar);
 const next=await invoke('morning',{day:n.day,index:0,vote:'try'});
 assert.equal(next.discovery.plans[0].title,n.top[0].p.title);
 await assert.rejects(()=>invoke('morning',{day:n.day,index:0,vote:'try'}));
 await invoke('morning',{day:n.day,index:1,vote:'reject'});
 assert((await invoke('state')).oskar.recent.some(r=>r.reason==='Zurückgestellt'))
});
test('Nachtlauf: keine Übernahme des manuellen Budgets, unklarer Beleg bleibt gesperrt',async()=>{
 const {a,state,read,cap,permit}=nightFixture();permit();
 assert.equal(await Night.tick({...a,project:'not-stage'}),'off');
 await Night.tick(a);a.runner.sendReserved=async()=>{throw Error('offline')};
 assert.equal(await Night.tick(a),'held');
 assert.equal(await Night.tick(a),'idle');assert(state().pending);
 assert(read(cap).reserved>0);assert.equal(read(cap).starts,1);assert.equal(read(limits).spent,0);
});
test('Montierter Worker · Auswahl bis zur konkreten strukturierten Provideranfrage und Rückfluss der persönlichen Lehrerentscheidung',async()=>{
 process.env.GCLOUD_PROJECT='gradecrew-staging-2026';
 const f=fixture(),{db,invoke,add}=f,doc=await prepare(f);
 const card=doc.oskar.cards.find(c=>c.type==='Methode');
 const source=require('node:fs').readFileSync(root+'/overlay/worker/index.js','utf8');
 const fn=source.slice(source.indexOf('async function generateTestForUser('),source.indexOf('exports.generateTest = onCall('));
 const empty=()=>'',stop=Error('Provider boundary reached'),sent=[],captures=[];
 const ctx={require:require('node:module').createRequire(root+'/overlay/worker/index.js'),console:{info(){},warn(){}},randomUUID,
   getFirestore:()=>db,cleanInput:x=>x,freeDreisatzRequested:()=>false,sanitizeMaterials:()=>[],consumeQuota:async()=>{},
   preparePedagogicalPool:()=>({}),loadQualityMemory:async()=>({}),learningPrompt:empty,teacherQualityGuide:empty,
   recipePlan:{prepare:()=>({profiles:[],slots:[]}),planPrompt:empty},teachingIntent:{assertRecipeCompatible:()=>false},
   testUserPrompt:q=>q.topic,buildSystemPrompt:empty,variantPrompt:empty,deleteUploadedMaterials:async()=>{},
   ...require(root+'/original/lib/schemas.js'),reportAiError:e=>e,
   generateTestInBatches:async(...a)=>{
    const generated=await require(root+'/original/lib/test-batches.js').generateTestInBatches(...a);
    captures.push(generated.data);throw stop
   },
   structuredResponse:async req=>{
    sent.push(req);
    return {data:{questions:[{type:'text',text:'Finde zwei Belege.'}],...(req.schema.properties.oskarPosition?{oskarPosition:1}:{})},usage:{input_tokens:123}}
   }
 };
 const gen=require('node:vm').runInNewContext(fn+'\ngenerateTestForUser',ctx);
 const creation=async()=>{
  const extra={};
  await assert.rejects(()=>gen('a',{...input,count:1,points:3},undefined,'',extra),e=>e===stop);
  return extra.selected
 };
 assert(!await creation());assert(!sent[0].schema.properties.oskarPosition);
 await invoke('release',{key:card.key,confirm:true});
 const sel=await creation();
 assert(sent[1].schema.required.includes('oskarPosition'));assert(!captures[1].oskarPosition);
 assert.match(sent[1].userPrompt,/Belege abgleichen/);
 assert.equal(sel.match.pos,1);
 await Remy.record(db,sel,'fictional',captures[1].questions,'a','ARTIFICIAL');
 const memory={learning:{sources:[{id:'one',scope:'personal'}]}};
 const vote={questionSnapshot:captures[1].questions[0],category:'ai_question',userId:'a',testCode:'ARTIFICIAL',questionId:'q001'};
 add('feedback/one',{...vote,verdict:'good'});
 assert(await Remy.load(db,'a',input,binding,memory));
 assert.equal((await invoke('state')).oskar.usage.good,1);
 add('feedback/one',{...vote,verdict:'bad'});
 assert(!await Remy.load(db,'a',input,binding,memory));assert(!await creation());
 assert.equal((await invoke('state')).oskar.usage.bad,1);
 assert(!sent[2].userPrompt.includes('Belege abgleichen'))
});
test('Literaturrecherche überträgt ausschließlich redaktionelle Suchbegriffe und speichert begrenzte Titelfunde',async()=>{
 const {lookup}=require('./literature.cjs');
 const found=await lookup({rows:[{kind:'fair',issue:'Fachfehler',title:'Private Eingabe'}]},async(url,params)=>{
  assert(!url.includes('Private'));assert.equal(params.redirect,'error');
  const paper={DOI:'10.1234/abcd',title:['Educational research in schools'],published:{'date-parts':[[2020]]}};
  return Response.json({message:{items:[paper,paper,{...paper,DOI:'http://outside'}]}})
 });
 assert.equal(found.length,1);assert.equal(found[0].metadataOnly,true);assert.equal(found[0].url,'https://doi.org/10.1234/abcd');
});
test('Werkstatt · Kombination aus getrennten Fächern und Ansichten, kein ausführbarer Modellcode',()=>{
 const P=require('./prototype.cjs');
 const tool={mode:'Vergleichen und überarbeiten',first:{kind:'witness',lens:'Direkt'},second:{kind:'habitat',lens:'Gegenprobe'}};
 assert.equal(P.compile(G,tool).parts.length,2);
 assert.throws(()=>P.compile(G,{...tool,second:tool.first}));
 assert.throws(()=>P.compile(G,{...tool,mode:'unbekannt'}));
});
test('Adminoberfläche öffnet den Fundus und übergibt eine geprüfte Methode mit Rücknahme. Testkonto bleibt getrennt.',async t=>{
 const {JSDOM,VirtualConsole}=require('jsdom');
 const f=fixture();await prepare(f);
 const {invoke,db}=f,errors=[];
 const admin=async uid=>{
  const vc=new VirtualConsole().on('jsdomError',e=>errors.push(e.message));
  const html=(await handle({db,uid,data:{action:'trainingStudio',op:'open'}})).html;
  function parent(){}
  const dom=new JSDOM(html,{url:'about:blank',runScripts:'dangerously',virtualConsole:vc,beforeParse(w){Object.defineProperty(w,'parent',{value:parent})}});
  const w=dom.window,d=w.document,tick=()=>new Promise(r=>setImmediate(r));w.confirm=()=>true;
  t.after(()=>w.close());
  const channel={async postMessage({ticket,msg}){
   try{const payload=await handle({db,uid,data:{...msg,action:'trainingStudio'}});channel.onmessage({data:{ticket,payload}})}
   catch(e){errors.push(e.message);channel.onmessage({data:{ticket,error:e.message}})}
  }};
  w.dispatchEvent(new w.MessageEvent('message',{source:parent,data:'studio-connect-v1',ports:[channel]}));await tick();
  const press=async label=>{const x=[...d.querySelectorAll('#lab button')].find(x=>x.textContent===label);assert(x&&!x.disabled,label);x.click();await tick();await tick()};
  return {d,press}
 };
 const {d,press}=await admin('a');
 await press('Mein Fundus');
 assert(d.querySelector('.osk-board'));
 assert.match(d.querySelector('.osk-list').textContent,/Bereit zur Integration/);
 await press('Für Remy freigeben');assert((await invoke('state')).oskar.cards.some(x=>x.live));
 const starts=f.read(limits).starts,rev=f.read(base).revision;
 const ask=d.querySelector('.osk-request input');
 assert(ask);
 const subject=d.querySelector('.osk-request select');
 subject.value='Deutsch';subject.dispatchEvent(new d.defaultView.Event('change'));
 ask.value='Zeitungsbericht mit zwei widersprüchlichen Aussagen belegen';await press('Auswahl prüfen');
 assert.match(d.querySelector('.osk-result').textContent,/Belege abgleichen/);
 ask.value='Nur Wortarten bestimmen';await press('Auswahl prüfen');
 assert.doesNotMatch(d.querySelector('.osk-result').textContent,/Belege abgleichen/);
 assert.equal(f.read(limits).starts,starts);
 assert.equal(f.read(base).revision,rev);
 await press('Zurückziehen');assert(!(await invoke('state')).oskar.cards.some(x=>x.live));
 assert(!d.querySelector('.osk-request input'));
 await press('‹ Entdecken');
 const pupil=await admin('t');assert(pupil.d.querySelector('.pp-sheet'));assert(!pupil.d.querySelector('.osk-bar'));
 assert.deepEqual(errors,[])
});
test('Neue Prozentprobe · vom getrennten Testkonto bis zur speicherbaren, geprüften Aufgabe, danach Entzug',async()=>{
 process.env.GCLOUD_PROJECT='gradecrew-staging-2026';
 const f=fixture(),{db,invoke}=f,requests=[],charges=[];
 const state=await prepare(f,[1,9,0],d=>({...critique(d),tactic:'Fehler aufspüren',
  use:'Fehler in der Bezugsgröße finden und korrigieren.',limit:'Keine bloße Wissensabfrage.',transfer:'Einen vorgeschlagenen Lösungsweg verbessern.'}));
 const card=state.oskar.cards.find(c=>c.type==='Methode');
 assert(card.ready&&!card.live);
 const req={key:card.key,confirm:true};
 const file=root+'/overlay/worker/index.js',src=require('node:fs').readFileSync(file,'utf8');
 const lib=name=>require(root+'/original/lib/'+name);
 const workerRequire=require('node:module').createRequire(file);
 const take=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i);return src.slice(i,j)};
 const source=[take('function cleanSourceTest(','async function loadQualityMemory('),
  take('async function reviewDraft(','exports.getAiStatus ='),
  take('async function generateTestForUser(','exports.generateTest = onCall('),'generateTestForUser'].join('\n');
 const q={subject:'Mathematik',grade:'7',topic:'Prozentrechnung mit Rabatt',count:6,points:20,allowedTypes:['visual','text','single'],imageMode:'none',audioMode:'none'};
 const draft=()=>require('./example.cjs')(q);
 const service={responses:{create:async request=>{
  const format=request.text.format,body=request.input[1].content[0].text;requests.push({name:format.name,body});
  let result;
  if(format.name==='testify_test_v2'){
   result=draft(); if(format.schema.properties.oskarPosition)result.oskarPosition=2;
  }else if(format.name==='testify_quality_review_v3')result={issues:[]};
  else if(format.name==='testify_recipe_blind_solution_v1'){
   const [probe]=JSON.parse(body);
   assert.equal(probe.index,0); assert(!('solution' in probe.task));
   // Worked out separately: 100 % = 80 €, 1 % = 0.80 €, 25 % = 20 €.
   result={answers:[{index:0,solvable:true,detail:'',answerJson:JSON.stringify({r3c3:'1',r5c4:'20',r2c2:'÷100',r2c6:'÷100',r4c2:'×25',r4c6:'×25'})}]}
  }else throw Error('Unerwartete Reparatur '+format.name+' '+body.slice(-480));
  return {id:'resp_synthetic_'+requests.length,model:'fixture',usage:{input_tokens:300,output_tokens:280,total_tokens:580},status:'completed',output_text:JSON.stringify(result)}
 }}};
 const ctx={require:n=>n.startsWith('./lib/oskar/')?workerRequire(n):lib(n.slice(6)),
  ...lib('constants'),...lib('prompts'),...lib('quality'),...lib('test-variant'),...lib('schemas'),...lib('test-batches'),
  ...lib('structured-response'),...lib('repair-test'),...lib('validation'),...lib('materials'),...lib('feedback-learning'),
  recipePlan:lib('recipe-plan'),recipeQuality:lib('recipe-quality'),teachingIntent:lib('teaching-intent'),
  getOpenAI:()=>service,getFirestore:()=>db,randomUUID,freeDreisatzRequested:lib('free-dreisatz-candidate.cjs').requested,
  HttpsError:require('firebase-functions/v2/https').HttpsError,console:{info(){},warn(){}},
  preparePedagogicalPool:()=>({meta:{}}),loadQualityMemory:async()=>({negativeQuestions:[],stats:{},recipeEvidence:{}}),
  deleteUploadedMaterials:async()=>{},consumeQuota:async()=>{},recordUsage:async(_uid,_kind,_usage,meta)=>charges.push(meta),reportAiError:e=>e};
 const run=require('node:vm').runInNewContext(source,ctx);
 const afterReady=take('    if(oskarContext?.selected||oskarContext?.probe)','    console.info("KI-Hintergrundauftrag fertig:"');
 let job=0;
 const create=async()=>{
  const details={},response=await run('a',q,undefined,'',details);
  assert.equal(details.probe?.planned,6,'Der Worker muss den Zählhinweis bis zum fertigen Entwurf mitführen.');
  await require('node:vm').runInNewContext('(async()=>{'+afterReady+'})()',{
   require:workerRequire,oskarContext:details,db,jobId:'percent-'+ ++job,questions:response.test.questions,
   uid:'a',quiz:{code:'SYNTHETIC'},readyPatch:{qualityIssues:response.meta.qualityIssues}
  });
  const qs=response.test.questions;
  assert.equal(qs.length,6);assert.equal(qs.reduce((sum,x)=>sum+x.points,0),20);
  assert.equal(qs.filter(x=>x.type==='visual').length,1);assert.equal(response.meta.qualityReviewPasses,1);
  assert(!JSON.stringify(qs).includes('oskarPosition'));
  const stored=await Promise.all(qs.map((x,i)=>lib('ai-job').storedAiQuestion(x,i,{model:'fixture',promptVersion:'fixture'})));
  return {stored,sel:details.selected}
 };
 assert.equal((await create()).sel,undefined);
 assert.deepEqual((await invoke('state')).oskar.plan.beobachtung,{serial:1,name:'Dreisatz',total:6,planned:6,detected:1});
 await invoke('release',req);
 const {stored,sel}=await create();
 assert.match(sel.reason,/Prozent/);assert.equal(sel.provider.model,'fixture');
 assert.deepEqual(Remy.receipt(sel,stored).positions,[2]);
 const usage=(await invoke('state')).oskar.usage;
 assert.equal(usage.retained,1);assert.equal(usage.withReceipt,1);
 await invoke('withdraw',req);
 assert.equal((await create()).sel,undefined);
 const generated=requests.filter(r=>r.name==='testify_test_v2');
 assert.deepEqual(generated.map(r=>r.body.includes('Fehler aufspüren')),[false,true,false]);
 assert.equal(requests.filter(r=>r.name==='testify_recipe_blind_solution_v1').length,3);
 assert.equal(charges.length,3);assert(charges.every(c=>!c.failed&&!c.qualityWarnings.length));
});
test('Manuelle Gegenproben sind unveröffentlichte Fälle jenseits der 10/20 sichtbaren Varianten, auch beim elften Modell',()=>{
 const plans=[...D.examples().plans,{...C.seed('data'),lens:'Gegenprobe'}];
 for(const p of plans)for(const n of [10,20]){
  const d={id:'synthetic',selected:0,plans:[p],...D.batch(p,n)};
  const seen=new Set(d.batch.map(b=>JSON.stringify(C.sample(b.plan,b.i).student)));
  const checks=D.blind(d);
  assert.equal(checks.length,2);
  assert.notDeepEqual(checks[0].key,checks[1].key);
  assert(checks.every(c=>!seen.has(JSON.stringify(c.student))),p.kind+' '+n);
  assert.deepEqual(D.blind(structuredClone(d)),checks)
 }
});
test('Zwei getrennt erprobte Denkhandlungen erhalten zusammen einen eigenen Nachweis',async()=>{
 process.env.GCLOUD_PROJECT='gradecrew-staging-2026';
 const f=fixture(),{db,invoke,calls}=f;
 const a=await prepare(f,[0,5,4],d=>({...critique(d),followUp:'Fehler aufspüren'}));
 const method=a.oskar.cards.find(c=>c.type==='Methode');
 assert.equal(method.name,'Belege abgleichen → Fehler aufspüren');
 assert(method.ready&&!method.live);
 const req=calls[1];
 assert(req.text.format.schema.required.includes('followUp'));
 assert(!req.input[1].content.includes('"urteil"'));
 await invoke('release',{key:method.key,confirm:true});
 const sel=await Remy.load(db,'a',input,binding);
 assert.match(sel.guide,/Denkfehler/);
 const first={type:'text',text:'Finde zwei Belege für diese Aussage.'};
 const pair={type:'text',text:'Wähle die passende Quelle aus und korrigiere den Fehler in der Behauptung.'};
 for(const [q,expected] of [[first,[]],[pair,[1]]]){
  Remy.capture(sel,{oskarPosition:1,questions:[q]});
  assert.deepEqual(Remy.receipt(sel,[q]).positions,expected)
 }
});
test('Laborbeleg trennt verarbeitete Antworten, Fehlversuche und die Kennung vom Anbieter',async()=>{
 const {invoke,db,read}=fixture();
 const transport=async request=>({id:'resp_privateExample',service_tier:'default',model:request.model,status:'completed',output_text:'{}',usage:{input_tokens:1000,output_tokens:8}});
 const result=await handle({db,uid:'a',data:{action:'trainingStudio',op:'generateTen',rev:0,brief:'',requestId:randomUUID(),confirm:true},transport});
 assert.equal(result.state.oskar.last.status,'rejected');
 assert.equal(result.state.oskar.last.receipt.responseHash.length,64);
 assert(!JSON.stringify(result.state).includes('resp_privateExample'));
 assert.equal((await invoke('state')).oskar.activity.rejected,1);
 assert.equal(read(limits).starts,1);assert.equal(read(limits).reserved,0);
});
test('Doppelter Plan → Forschungsfrage → zwei Fächer → neuer Auftrag mit nachvollziehbarer Herkunft',async()=>{
 process.env.GCLOUD_PROJECT='gradecrew-staging-2026';
 const f=fixture(),{db,invoke,read,add,calls}=f,O=require('./evidence.cjs');
 add(base+'/oskar/progress',{binding,ownerId:'a',body:JSON.stringify(O.empty())});
 const q={subject:'Mathematik',grade:'7',topic:'Prozentrechnung',count:6,points:20,allowedTypes:['visual','text','single'],imageMode:'none',audioMode:'none'};
 const recipe=require(root+'/original/lib/recipe-plan');
 const ctx={plan:recipe.prepare(q)};
 assert.equal(await Remy.load(db,'a',q,binding,{},ctx),null);
 assert(ctx.probe);
 const draft=require('./example.cjs')().questions;
 draft[0].authoringRecipe={id:'dreisatz-direct'};
 for(let i=0;i<2;i++)await Remy.record(db,null,'example-job',draft,'a','PRIVATE',[],ctx.probe);
 const before=await invoke('state');
 const focus=before.oskar.plan.beobachtung;
 assert.deepEqual(focus,{serial:1,name:'Dreisatz',total:6,planned:6,detected:1});
 assert(!read(base+'/oskar/progress').body.includes('Fahrrad'));
 assert.equal(read(base+'/oskar/usage'),undefined);assert.equal(calls.length,0);
 const pupil=await invoke('state',{},'t');assert(!pupil.oskar);
 await invoke('refresh');
 const study=await invoke('investigate',{confirm:true},'a',()=>({
  tool:{first:{kind:'mix',lens:'Fehlersuche'},second:{kind:'witness',lens:'Gegenprobe'},mode:'Vorhersage festhalten'},
  source:'WWC Algebra',hypothesis:'Eine falsche Wahl des Bezugswertes begründen lassen.',counter:'Der Rechenweg lässt sich erraten.',cause:'Der Plan wiederholte dieselbe Tabelle.',experiment:'Eine falsche Schlussfolgerung im Bericht verbessern.'}));
 const body=JSON.parse(calls[0].input[1].content);
 assert.deepEqual(body.beobachtung,focus);
 assert(!JSON.stringify(body).includes('Fahrrad'));assert(!JSON.stringify(body).includes('PRIVATE'));
 assert.deepEqual(study.oskar.studies[0].observation,focus);
 const proof=study.oskar.studies[0].receipt.requestHash;
 assert.equal(study.oskar.plan.beobachtung,null);
 const prepared=await prepare(f,[1,9,0],d=>({...critique(d),tactic:'Fehler aufspüren',use:'Fehler im Rechenweg erkennen und korrigieren.'}));
 assert.match(calls[1].input[1].content,/Bezugswertes/);
 const card=prepared.oskar.cards.find(c=>c.type==='Methode');
 await invoke('release',{key:card.key,confirm:true});
 const second={...q,topic:'Prozentrechnung mit Rabatt'};
 const next={plan:recipe.prepare(second)};
 const selected=await Remy.load(db,'a',second,binding,{},next);
 assert.equal(selected.studyHash,proof);
 assert.equal(new Set(Object.values(selected.origin)).size,3);
 assert(Object.values(selected.origin).every(h=>/^[a-f0-9]{64}$/.test(h)));
 assert(!selected.guide.includes(proof));
 Remy.capture(selected,{oskarPosition:2,questions:draft});
 await Remy.record(db,selected,'new-example-job',draft,'a','PRIVATE2',[],next.probe);
 const after=await invoke('state');assert.equal(after.oskar.usage.studyHash,proof);
 assert.deepEqual(after.oskar.usage.positions,[2]);
 assert.equal(after.oskar.plan.beobachtung,null,'Derselbe korrigierte Plan allein soll die Forschung nicht erneut auslösen.');
});
test('Fiktiver HTTP-Endpunkt · SDK, Zehnerauftrag, Inhaltsprüfung und Antwortkennung einschließlich Einmalabrechnung',async()=>{
 const {db,read}=fixture(),OpenAI=require('openai');
 const {sendReserved}=require(root+'/test-source/tools/remy-mehrfeld30/training/runner.cjs');
 const calls=[];
 const client=new OpenAI({apiKey:'test-only',baseURL:'https://fixture.invalid/v1',maxRetries:0,fetch:async(url,params)=>{
  const req=JSON.parse(params.body);calls.push({url:String(url),method:params.method,req});
  const data={ideas:D.examples().plans.map(({note,...p})=>p),neu:'Tonspuren auf einer Zeitleiste anordnen.'};
  return Response.json({id:'resp_sdk_fixture',model:req.model,status:'completed',object:'response',service_tier:'default',
   output:[{role:'assistant',type:'message',content:[{type:'output_text',text:JSON.stringify(data),annotations:[]}]}],
   usage:{input_tokens:1850,output_tokens:213,total_tokens:2063}})
 }});
 const data={action:'trainingStudio',op:'generateTen',rev:0,brief:'',requestId:randomUUID(),confirm:true};
 const send=()=>handle({db,uid:'a',data,transport:req=>sendReserved(req,null,client)});
 const first=await send();await send();
 assert.equal(calls.length,1);assert.equal(calls[0].url,'https://fixture.invalid/v1/responses');
 assert.equal(calls[0].method,'POST');assert.equal(calls[0].req.store,false);
 assert.equal(calls[0].req.text.format.type,'json_schema');assert.equal(calls[0].req.text.format.strict,true);
 assert.equal(first.state.discovery.plans.length,10);
 assert.equal(first.state.oskar.activity.identified,1);
 assert.equal(first.state.oskar.last.receipt.responseHash,require('./evidence.cjs').hash('resp_sdk_fixture'));
 assert.equal(read(limits).starts,1);assert.equal(read(limits).spent,first.state.oskar.last.receipt.cost);
 assert(!JSON.stringify(first.state.oskar).includes('resp_sdk_fixture'))
});
test('Unklare Verbindung · der reservierte Auftrag bleibt einmalig und blockiert einen neuen Start',async()=>{
 const {db,read}=fixture(),OpenAI=require('openai');
 const {sendReserved}=require(root+'/test-source/tools/remy-mehrfeld30/training/runner.cjs');
 let sent=0;
 const client=new OpenAI({apiKey:'test-only',baseURL:'https://fixture.invalid/v1',maxRetries:0,fetch:async()=>{sent++;throw Error('offline')}});
 const data={action:'trainingStudio',op:'generateTen',rev:0,brief:'',requestId:randomUUID(),confirm:true};
 const send=d=>handle({db,uid:'a',data:d,transport:r=>sendReserved(r,null,client)});
 const first=await send(data);assert.match(first.error,/Beleg unklar/);
 assert(read(limits).reserved>0);assert.equal(read(limits).spent,0);
 const replay=await send(data);assert(replay.state.pending.uncertain);
 await assert.rejects(()=>send({...data,rev:replay.state.rev,requestId:randomUUID()}));
 assert.equal(sent,1);assert.equal(read(limits).starts,1)
});
test('Kein positiver Gegenbeleg ohne eigene Antwortkennung der unabhängigen Prüfung',async()=>{
 const {db,invoke}=fixture();
 const deck=await invoke('generateTen',{brief:'',confirm:true},'a',()=>({ideas:D.examples().plans.map(({note,...p})=>p),neu:'Tonspuren auf einer Zeitleiste anordnen.'}));
 const state=await invoke('tryIdeas',{id:deck.discovery.id,index:0,count:10});
 const item=state.discovery;
 const result=await handle({db,uid:'a',data:{action:'trainingStudio',op:'learnTen',id:item.id,confirm:true,requestId:randomUUID(),rev:state.rev},
  transport:async r=>({service_tier:'default',model:r.model,status:'completed',output_text:JSON.stringify(critique(item)),usage:{input_tokens:1800,output_tokens:210}})});
 assert(result.state.discovery.report.ok);
 assert.equal(result.state.oskar.current.blind,false);
 assert.match(result.state.oskar.current.issue,/Antwortkennung/);
 assert.equal(result.state.oskar.last.receipt.responseHash,null);
});
