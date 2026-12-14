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
    calls.push(r);return {service_tier:'default',model:r.model,status:'completed',output_text:JSON.stringify(mock(r)),usage:{input_tokens:1873,output_tokens:234}}
   }});
  assert(!result.error,result.error);return result.state
 }
 return {db,invoke,calls,add,read}
}
const critique=d=>({answers:D.blind(d).map(t=>t.key),scores:[4,5,4,5],veto:false,tactic:'Belege abgleichen',use:'Vergleiche Aussagen mit unabhängigen Belegen.',limit:'Keine bloße Erinnerung abfragen.',transfer:'Aussagen aus verschiedenen Quellen überprüfen.',revision:'Die zweite Aussage präzisieren.'});
const input={allowedTypes:['single','text'],subject:'Deutsch',grade:'7. Klasse',topic:'Widersprüche in Zeitungsberichten',learningGoals:['Belege auswählen']};
async function prepare(f){
 const {invoke}=f;
 let state=await invoke('generateTen',{brief:'',confirm:true},'a',()=>({ideas:D.examples().plans.map(({note,...p})=>p),neu:'Tonspuren auf einer Zeitleiste anordnen.'}));
 for(const index of [0,5,4]){
  state=await invoke('tryIdeas',{id:state.discovery.id,index,count:10});
  const d=state.discovery;
  state=await invoke('learnTen',{id:d.id,confirm:true},'a',()=>critique(d));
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
 await press('Zurückziehen');assert(!(await invoke('state')).oskar.cards.some(x=>x.live));
 await press('‹ Entdecken');
 const pupil=await admin('t');assert(pupil.d.querySelector('.pp-sheet'));assert(!pupil.d.querySelector('.osk-bar'));
 assert.deepEqual(errors,[])
});
