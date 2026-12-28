'use strict';
// Private, offline integration. Original reader and patched Team module, SDK calls only to the fixture below.
const vm=require('node:vm');
const fs=require('node:fs');
const {webcrypto}=require('node:crypto');
const assert=require('node:assert/strict');
const {JSDOM}=require(process.env.JSDOM_PATH);
const fixture=JSON.parse(fs.readFileSync(0,'utf8'));
const project='gradecrew-staging-2026';
process.env.GCLOUD_PROJECT=project;
Date.now=()=>Date.UTC(2026,11,28,21,0,0);
const {mission,binding}=require(process.argv[2]+'/mission.cjs');
const {handle}=require(process.argv[2]+'/auftrag-dienst.cjs');
const uid='fixture-teacher';
function doc(path){return {path,collection:name=>({doc:id=>doc(path+'/'+name+'/'+id)})}}
const recipe={x:'Zulauf',y:'Abfluss',measure:'Liter',baseline:40,xA:3,yA:-2,xB:2,yB:-2};
const review={state:'verify',solved:true,release:false,technical:{passed:20,total:20},recipe};
async function status(allowed,override={},experiment=null,completed=null){
 const docs={
  ['users/'+uid]:{role:'teacher',status:'active'},
  ['remyMehrfeld30Access/'+uid]:{ownerId:uid,enabled:true},
  'aiRouting/remy-labor-autopilot-v1':{uid,active:true,enabled:true,status:'complete',version:1,phase:'end'},
  'aiRouting/oskar-mission-0b9f576c':allowed?{uid,active:true,mission,binding,project,
    limitEur:30000000,maxUsd:24000000,prior:83788,from:Date.now()-4000,until:Date.now()+10000,...override}:undefined
 };
 if(completed)docs['remyMehrfeld30Reviewers/'+uid+'/oskarDiscovery/auftrag-0b9f576c-v2/rounds/'+completed]={
   id:completed,index:8,mission,missionBinding:binding,status:'done',reserved:0,inFlight:false,
   result:{developer:{route:'experiment',recipe}},ideas:[{review}]
 };
 const tx={get:async ref=>({exists:!!docs[ref.path],data:()=>docs[ref.path]})};
 const db={projectId:project,doc,runTransaction:fn=>fn(tx)};
 const owner=doc('remyMehrfeld30Reviewers/'+uid);
 const ledger={open:async()=>({info:{free:2000000}})};
 return handle(experiment?JSON.parse(JSON.stringify(experiment)):{op:'oskarDiscoverStatus',mission},{db,uid,owner,ledger});
}
const settle=()=>new Promise(resolve=>setImmediate(resolve));

async function probe({connected=true,allowed=true,switched=false,legacy=true,approve=false,grantMismatch=false}={}){
 const window=new JSDOM('<div id="slot"></div>',{url:'https://'+project+'.web.app/remy-labor/studio/#team'}).window;
 try{
  const log=[],slot=window.document.querySelector('#slot');
  let prompts=0,steps=0,previous=null;
  const auth={currentUser:connected?{uid:'fixture-teacher'}:null};
  const context=vm.createContext({
    document:window.document,window,crypto:webcrypto,TextEncoder,localStorage:window.localStorage,location:window.location,AbortController:window.AbortController,
    setTimeout:(fn,delay)=>{assert.equal(delay,950);return setImmediate(fn)},clearTimeout:clearImmediate,
    addEventListener:window.addEventListener.bind(window),confirm:()=>{prompts++;return approve}
  });
  const denied=()=>{throw Object.assign(Error('Synthetische Ablehnung'),{code:'functions/permission-denied'})};
  async function remote(p){
   if(p.action==='list')return {tasks:[]};
   if(p.action==='trainingStudio'&&p.op==='access')return {role:'tester'};
   assert.equal(p.action,'generateRecipe');assert.equal(p.hybrid,1);
   log.push(p);
   const idle={id:null,status:'idle',enabled:true,inFlight:false,limitMicros:2000000,spentMicros:0,reservedMicros:0,
     roles:Array.from({length:8},(_,i)=>({label:'Rolle '+i,status:'waiting'})),history:[],ideas:[],stepToken:'1'.repeat(64)};
   if(p.op==='oskarDiscoverExperiment'){
    assert.equal(p.mission,mission);return status(allowed,{},p,previous);
   }
   if(!p.mission){
    if(!legacy)return denied();assert.equal(p.op,'oskarDiscoverStatus');return idle;
   }
   assert.equal(p.mission,mission);
   if(p.op==='oskarDiscoverStatus'){
    const s=await status(allowed);
    assert.equal(s.roles.length,8);
    return grantMismatch?{...s,missionBinding:''}:s;
   }
   const row={...idle,mission,missionBinding:binding};
   assert.equal(p.binding,binding);assert.equal(p.op,'oskarDiscoverStart');assert.equal(p.confirm,true);
   assert.equal(p.predecessor,previous);assert.notEqual(p.id,previous);previous=p.id;steps++;
   const kind=steps<3?'repair':'stop';
   return {...row,id:p.id,status:'done',enabled:steps<3,orderBudget:{free:4000000,held:0},
     nextTarget:steps<3?{id:'p',source:'Fiktiv',goal:'Gegenprobe'}:null,stepToken:String(steps+1).repeat(64),
     ideas:[{title:'Prüfung',goal:'Leistung',action:'Erproben',change:'Prüfen',reviews:[],gap:'Offen',
       review:steps===3?review:{technical:{passed:20},solved:true,state:kind,problem:{message:'Prüfauftrag '+steps}}}]};
  }
  const modules={
   'firebase-app.js':{initializeApp:x=>x},
   'firebase-auth.js':{getAuth:()=>auth,onAuthStateChanged:(_,fn)=>void fn()},
   'firebase-functions.js':{getFunctions:(_,region)=>{assert.equal(region,'europe-west1');return {}},
    httpsCallable:(_,name)=>{assert.equal(name,'remyMehrfeld30Review');return async p=>({data:await remote(p)})}},
   'firebase-config.js':{firebaseConfig:{projectId:project}},
   'lab-access.mjs':{readLabAccess:async()=>({enabled:true,legacyEnabled:true,expiresAt:null})}
  };
  async function load(code){
   const mod=new vm.SourceTextModule(code,{context});
   await mod.link(name=>{
    const val=modules[name.split('/').at(-1)];
    assert.ok(val,'Unbekannte Abhängigkeit');
    return new vm.SyntheticModule(Object.keys(val),function(){for(const [k,v] of Object.entries(val))this.setExport(k,v)},{context});
   });
   await mod.evaluate();return mod.namespace;
  }
  const reader=await load(fixture.reader),team=await load(fixture.page);
  const info=await new Promise(resolve=>reader.connect({ready:(_,port)=>resolve(port),error:()=>resolve(null),reset(){},loading(){}}));
  if(!connected){assert.equal(info,null);assert.equal(log.length,0);return}
  await assert.rejects(info.team('oskarDiscoverExperiment',{}));
  await assert.rejects(info.team('oskarDiscoverExperiment',{mission:'anderer Auftrag'}));
  await assert.rejects(info.team('oskarDiscoverOther',{mission}));
  assert.equal(log.length,0);
  const view=team.mountTeam(slot,{api:info.team,e:s=>String(s??''),canAdapt:()=>false});
  const get=key=>slot.querySelector('[data-team="'+key+'"]');
  await settle();
  assert.ok(get('mode'),'Kein Zugang zur Teamansicht');
  if(switched)auth.currentUser={uid:'fremd'};
  get('mode').click();await settle();
  assert.equal(log.length,switched?1:2);
  if(!allowed||switched||grantMismatch){assert.ok(!get('start'));assert.equal(prompts,0);view.destroy();return}
  assert.ok(get('start'));assert.equal(steps,0);
  get('start').click();for(let i=0;i<8;i++)await settle();
  assert.equal(prompts,1);assert.equal(steps,approve?3:0);
  assert.equal(view.busy(),false);if(approve)assert.ok(!get('start'));
  if(approve){
   const detail=[...slot.querySelectorAll('details')].find(x=>x.querySelector('summary')?.textContent==='Versuch ausprobieren');
   assert.ok(detail,'Geprüfte Fassung ist nicht spielbar');
   const play=key=>detail.querySelector('[data-lab="'+key+'"]').click();
   detail.open=true;detail.dispatchEvent(new window.Event('toggle'));await settle();
   assert.match(detail.textContent,/Zulauf/);
   play('x2');play('measure');await settle();
   assert.deepEqual([...detail.querySelectorAll('.ox-observation b')].map(e=>Number(e.textContent)),[43,42,43]);
   play('exclude1');
   const input=detail.querySelector('input');input.value='39';input.dispatchEvent(new window.Event('input'));
   play('score');await settle();assert.match(detail.textContent,/3 von 3 Punkten/);
   assert.deepEqual(log.filter(x=>x.op==='oskarDiscoverExperiment').map(x=>x.probe.op),['open','measure','score']);
   const request={mission,binding,id:previous,probe:{op:'open',seed:0,actions:[]}};
   for(const invalid of [{binding:'f'.repeat(64)},{id:webcrypto.randomUUID()}])
    await assert.rejects(info.team('oskarDiscoverExperiment',{...request,...invalid}));
   await assert.rejects(status(false,{}, {...request,op:'oskarDiscoverExperiment'},previous));
   assert.equal(steps,3);
  }else assert.equal(log.some(x=>x.op==='oskarDiscoverExperiment'),false);
  view.destroy();
 }finally{window.close()}
}
(async()=>{
 const first=await status(true);
 assert.equal(first.status,'idle');assert.equal(first.enabled,true);
 assert.match(first.missionBinding,/^[a-f0-9]{64}$/);assert.equal(first.roles.length,8);
 await assert.rejects(status(false));
 for(const mismatch of [{active:false},{uid:'other'},{binding:'1'.repeat(64)},{limitEur:31000000},{until:Date.now()-1}])await assert.rejects(status(true,mismatch));
 for(const mode of [{connected:false},{allowed:false},{switched:true},{grantMismatch:true},{},{approve:true},{legacy:false,approve:true}])await probe(mode);
 console.log('Sieben synthetische SDK-/DOM-Wege einschließlich Kontowechsel, Abbruch, Reparaturfolge und serverseitig bewerteter Probe bestanden.');
})().catch(err=>{console.error(err.name,String(err.message).slice(0,200));process.exitCode=1});

