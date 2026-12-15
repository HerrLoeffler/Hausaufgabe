'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const {JSDOM}=require('jsdom');
const {paths,transform}=require('./build.cjs');
const artifacts=process.env.GRADECREW_ARTIFACTS||path.resolve(__dirname,'../../../../artifacts');
const {source,proof}=require(artifacts+'/lab-independent-acceptance-20261214/website-basis-5b58d399/resources.cjs');
const {files}=require(artifacts+'/staging-parity-20261209/lab-operation-20261214/oskar-rounds-0b9f576c/hosting/after.json');
function input(name){
 const route='/remy-labor/'+name,bytes=source(route);
 assert.ok(bytes);assert.equal(proof[route].gzip,files[route]);
 return paths.includes(route)?transform(route,bytes):bytes.toString();
}
function inline(name){
 const text=input(name).replace(/from '\.\/([^']+)'/g,(_,file)=>"from '"+inline(file)+"'");
 return 'data:text/javascript;base64,'+Buffer.from(text).toString('base64');
}
const tick=()=>new Promise(resolve=>setImmediate(resolve));
const ids=['bio-vertebrates','bio-mammal-traps','nt-tools','nt-physical-states','math-fractions','math-equations','math-lengths','de-gram','de-claims','en-past','en-short-answers','en-opposites','art-techniques','art-mixing','mus-lengths','mus-tempo'];
function fixture(n=16,overrides={}){
 const runId='laboff-'+'a'.repeat(40);
 return {runId,status:'running',variant:'fixture-baseline-v1',phase:'development',mode:'offline-fixture',attempts:n,visible:16,heldOut:4,checks:{comparisons:[],latest:[]},
 cases:ids.map((id,i)=>({id,subject:id.startsWith('de-')?'Deutsch':'Fach',status:i<n?'machine-pass':'pending',revision:i<n?'r'+i:null,judgments:[],
  publicTask:i<n?{id,quizId:'training:'+runId,version:'v',text:'Fiktive Aufgabe'}:null})),...overrides};
}
async function page(run=null,pending=null){
 const {mountLabRuns}=await import(inline('lab-runs.mjs'));
 const {mountLabNavigation}=await import(inline('lab-navigation.mjs'));
 const dom=new JSDOM(input('index.html'),{url:'https://staging.invalid/remy-labor/'});
 const doc=dom.window.document, get=s=>doc.querySelector(s),action=id=>get('[data-run-action="'+id+'"]');
 const storage=dom.window.localStorage,sent=[];
 storage.setItem('gradecrew:lab-view:admin','review');
 storage.setItem('gradecrew:lab-runs:admin',JSON.stringify({activeRunId:run?.runId,pending}));
 const nav=mountLabNavigation(get('#workspace'),{storage});nav.setOwner('admin');
 const app=mountLabRuns(get('#labRuns'),{storage,historyHost:get('#labRunHistory'),requestId:()=>'sample-id',
  modelProtocol:true,roundRecovery:true,
  call:async data=>{sent.push(data);if(data.action==='trainingLabStatus')return run;
   if(data.action==='trainingLabStep')return fixture(16);
   return {runs:[],items:[]};},
  renderTask:(host,task)=>{host.textContent=task.text;return {gradeable:false,destroy(){}}}
 });
 app.setOwner({uid:'admin',epoch:1});await tick();await tick();
 return {doc,get,action,app,nav,sent,dom};
}
test('exact source binding, unchanged service call sites, German archive label and touch targets',()=>{
 for(const route of paths){
  const text=source(route).toString(),patched=input(path.basename(route));
  assert.notEqual(patched,text);assert.throws(()=>transform(route,text+' '));
  if(route.endsWith('.mjs'))assert.deepEqual(patched.match(/action\s*:\s*['"]trainingLab\w+/g),text.match(/action\s*:\s*['"]trainingLab\w+/g));
 }
 assert.match(input('pilot.css'),/--gc-layout-minimum-touch-target/);
});
test('start with runs even after an old archive visit, still allow explicit archive and history navigation',async()=>{
 const p=await page();
 assert.equal(p.nav.current,'runs');
 assert.ok(p.action('create').closest('details').open);
 assert.ok(p.action('inspect').hidden);
 assert.ok(p.action('check').hidden);
 p.get('[data-lab-view=review]').click();assert.equal(p.nav.current,'review');
 p.get('[data-lab-view=history]').click();assert.equal(p.nav.current,'history');
 assert.ok(!p.sent.some(x=>/Create|Step|Judge/.test(x.action)));
});
test('16/16 with 4 held back offers a local review, safe back navigation and no writes',async()=>{
 const p=await page(fixture());
 assert.match(p.get('[data-run-status]').textContent,/16 von 16 technisch geprüft · 4 Transferfälle zurückgehalten/);
 assert.doesNotMatch(p.get('[data-run-status]').textContent,/Läuft|freigegeben/);
 assert.equal(p.action('inspect').hidden,false);
 assert.equal(p.action('check').hidden,true);
 for(const id of ['create','pause','cancel'])assert.equal(p.action(id).closest('details').open,false);
 assert.ok(p.get('[data-run-case="de-claims"]').textContent.includes('Behauptung, Begründung und Beispiel'));
 const before=p.sent.length;p.action('inspect').click();
 assert.match(p.doc.activeElement.textContent,/Wirbeltiergruppen/);
 assert.ok(p.get('[data-run-judge]'));
 p.action('back-to-cases').click();assert.equal(p.doc.activeElement.dataset.runCase,ids[0]);
 assert.equal(p.sent.length,before);
 p.action('inspect').click();p.action('inspect').click();
 assert.equal(p.get('[data-run-case][aria-current=true]').dataset.runCase,ids[1]);
 assert.equal(p.sent.length,before);
 p.app.setOwner(null);assert.equal(p.get('[data-run-detail-title]'),null);assert.ok(p.action('inspect').hidden);
});
test('one unprocessed task allows just one existing explicit step',async()=>{
 const p=await page(fixture(15));
 assert.ok(!p.action('check').hidden&&!p.action('check').disabled);assert.ok(p.action('inspect').hidden);
 assert.equal(p.sent.filter(x=>x.action==='trainingLabStep').length,0);
 p.action('check').click();await tick();
 const steps=p.sent.filter(x=>x.action==='trainingLabStep');
 assert.deepEqual(steps.map(x=>x.caseId),[ids[15]]);
 assert.ok(p.action('check').hidden&&!p.action('inspect').hidden);
});
test('critical case takes priority, filters do not reveal hidden tasks or inject markup',async()=>{
 const run=fixture();run.cases[8].critical=true;run.cases[8].subject='<img src=x>';
 const p=await page(run);p.action('inspect').click();
 assert.equal(p.get('[data-run-case][aria-current=true]').dataset.runCase,'de-claims');
 assert.equal(p.get('[data-run-detail-title] img'),null);
 const filter=p.get('.run-filter select');filter.value='blocked';filter.dispatchEvent(new p.dom.window.Event('change'));
 assert.equal(p.doc.querySelectorAll('[data-run-case]').length,1);
});
test('paused, cancelled, unresolved and paid runs do not masquerade as new free checks',async()=>{
 for(const [run,pending] of [[fixture(12,{status:'paused'})],[fixture(16,{status:'cancelled'})],[fixture(),{action:'trainingLabPause',runId:fixture().runId}],[fixture(16,{mode:'paid-model-pair-v1',executionAuthorized:false,model:'fixture',reservedMicros:0,spentMicros:0,providerStarts:0})]]){
  const p=await page(run,pending);
  assert.ok(p.action('check').hidden&&p.action('inspect').hidden);
  assert.ok(!p.sent.some(x=>/Create|Step|Judge/.test(x.action)));
  if(run.status==='paused')assert.ok(!p.action('resume').hidden);
  if(pending)assert.ok(!p.action('retry').hidden);
  if(run.mode==='paid-model-pair-v1')assert.match(p.get('[data-run-next]').textContent,/Keine aktuelle Freigabe/);
 }
});
