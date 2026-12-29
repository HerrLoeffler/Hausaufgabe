'use strict';
// Private, offline integration. Original reader and patched Team module, SDK calls only to the fixture below.
const vm=require('node:vm');
const fs=require('node:fs');
const {webcrypto,createHash}=require('node:crypto');
const {gzipSync}=require('node:zlib');
const assert=require('node:assert/strict');
const {JSDOM}=require(process.env.JSDOM_PATH);
const fixture=JSON.parse(fs.readFileSync(0,'utf8'));
assert.equal(createHash('sha256').update(gzipSync(fixture.access,{level:9})).digest('hex'),fixture.accessHash);
const project='gradecrew-staging-2026';
process.env.GCLOUD_PROJECT=project;
Date.now=()=>Date.UTC(2026,11,28,21,0,0);
const {mission,binding}=require(process.argv[2]+'/mission.cjs');
assert.equal(fixture.mission,mission);
assert.equal(fixture.binding,binding);
const {service}=require(process.argv[2]+'/../cloud.cjs');
const uid='fixture-teacher';
function doc(path){return {path,collection:name=>({doc:id=>doc(path+'/'+name+'/'+id)})}}
const samples={
 experiment:{x:'Zulauf',y:'Abfluss',measure:'Liter',baseline:40,xA:3,yA:-2,xB:2,yB:-2},
 delay:{station:'Wasserstation',unit:'ml',step:10,lag:3,boost:2}
};
const review=route=>({state:'verify',solved:true,release:false,technical:{passed:20,total:20},recipe:samples[route]});
async function status(allowed,override={},experiment=null,completed=null,route='experiment',drafts=new Map()){
 const docs={
  ['users/'+uid]:{role:'teacher',status:'active'},
  ['remyMehrfeld30Access/'+uid]:{ownerId:uid,enabled:true},
  'aiRouting/remy-labor-autopilot-v1':{uid,active:true,enabled:true,status:'complete',version:1,phase:'end'},
  'aiRouting/oskar-mission-0b9f576c':allowed?{uid,active:true,mission,binding,project,
    limitEur:30000000,maxUsd:24000000,rateMicros:1250000,prior:83788,from:Date.now()-4000,until:Date.now()+10000,...override}:undefined
 };
 if(completed)docs['remyMehrfeld30Reviewers/'+uid+'/oskarDiscovery/auftrag-0b9f576c-v2/rounds/'+completed]={
   id:completed,index:8,mission,missionBinding:binding,status:'done',reserved:0,inFlight:false,
   result:{developer:{route,recipe:samples[route]}},ideas:[{review:review(route)}]
 };
 const personal='remyMehrfeld30Reviewers/'+uid+'/oskarDiscovery/auftrag-0b9f576c-v2/rounds/'+completed+'/drafts/personal';
 const tx={
  get:async ref=>({exists:!!docs[ref.path]||drafts.has(ref.path),data:()=>structuredClone(docs[ref.path]||drafts.get(ref.path))}),
  set:(ref,value)=>{
   assert.equal(ref.path,personal);assert.equal(value.release,false);
   assert.equal(value.version,(drafts.get(ref.path)?.version||0)+1);
   assert.equal(value.technical.passed,20);assert.equal(value.technical.total,20);
   drafts.set(ref.path,structuredClone(value));
  }
 };
 const db={projectId:project,doc,runTransaction:fn=>fn(tx)};
 const owner=doc('remyMehrfeld30Reviewers/'+uid);
 return service({db,uid,owner})(experiment?JSON.parse(JSON.stringify(experiment)):{op:'oskarDiscoverStatus',mission});
}
const settle=()=>new Promise(resolve=>setImmediate(resolve));

async function probe({connected=true,labOnly=false,expired=false,allowed=true,switched=false,legacy=true,
                     approve=false,grantMismatch=false,route='experiment',reopen=false}={}){
 const window=new JSDOM('<div id="slot"></div>',{url:'https://'+project+'.web.app/remy-labor/studio/#team'}).window;
 try{
  const log=[],slot=window.document.querySelector('#slot');
  const saved=webcrypto.randomUUID(),drafts=new Map();
  let prompts=0,steps=0,previous=null;
  const auth={currentUser:connected?{uid:'fixture-teacher'}:null};
  const context=vm.createContext({
    document:window.document,window,crypto:webcrypto,TextEncoder,localStorage:window.localStorage,location:window.location,AbortController:window.AbortController,
    setTimeout:(fn,delay)=>{assert.ok([950,25000].includes(delay));return setImmediate(fn)},clearTimeout:clearImmediate,
    addEventListener:window.addEventListener.bind(window),confirm:()=>{prompts++;return approve}
  });
  const denied=()=>{throw Object.assign(Error('Synthetische Ablehnung'),{code:'functions/permission-denied'})};
  async function remote(p){
   if(p.action==='trainingLabAccess')return {enabled:true,legacyEnabled:!labOnly,labOnly,expiresAt:expired?'2000-01-01T00:00:00Z':null};
   if(p.action==='list')return {tasks:[]};
   if(p.action==='trainingStudio'&&p.op==='access')return {role:'tester'};
   assert.equal(p.action,'generateRecipe');assert.equal(p.hybrid,1);
   log.push(p);
   const idle={id:null,status:'idle',enabled:true,inFlight:false,limitMicros:2000000,spentMicros:0,reservedMicros:0,
     roles:Array.from({length:8},(_,i)=>({label:'Rolle '+i,status:'waiting'})),history:[],ideas:[],stepToken:'1'.repeat(64)};
   if(p.op==='oskarDiscoverExperiment'){
    assert.equal(p.mission,mission);return status(allowed,{},p,reopen?saved:previous,route,drafts);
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
   if(p.op==='oskarDiscoverReceipt'){
    assert.equal(reopen,true);assert.equal(p.id,saved);
    return {...row,id:saved,status:'done',ideas:[{title:'Versuch',reviews:[],review:review(route)}]};
   }
   assert.equal(p.binding,binding);assert.equal(p.op,'oskarDiscoverStart');assert.equal(p.confirm,true);
   assert.equal(p.predecessor,previous);assert.notEqual(p.id,previous);previous=p.id;steps++;
   const kind=steps<3?'repair':'stop';
   return {...row,id:p.id,status:'done',enabled:steps<3,orderBudget:{free:4000000,held:0},
     nextTarget:steps<3?{id:'p',source:'Fiktiv',goal:'Gegenprobe'}:null,stepToken:String(steps+1).repeat(64),
     finished:reopen?[{id:route,status:'verify',round:saved}]:[],
     ideas:[{title:'Prüfung',goal:'Leistung',action:'Erproben',change:'Prüfen',reviews:[],gap:'Offen',
       review:steps===3&&!reopen?review(route):{technical:{passed:20},solved:true,state:kind,problem:{message:'Prüfauftrag '+steps}}}]};
  }
  const modules={
   'firebase-app.js':{initializeApp:x=>x},
   'firebase-auth.js':{getAuth:()=>auth,onAuthStateChanged:(_,fn)=>void fn()},
   'firebase-functions.js':{getFunctions:(_,region)=>{assert.equal(region,'europe-west1');return {}},
    httpsCallable:(_,name)=>{assert.equal(name,'remyMehrfeld30Review');return async p=>({data:await remote(p)})}},
   'firebase-config.js':{firebaseConfig:{projectId:project}},
   'lab-access.mjs':await load(fixture.access)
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
  if(!connected||labOnly||expired){assert.equal(info,null);assert.equal(log.length,0);return}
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
   if(reopen){
    get('example').click();await settle();
    assert.equal(log.at(-1).op,'oskarDiscoverReceipt');
    assert.equal(log.at(-1).id,saved);
    assert.ok(!get('start'));assert.ok(!get('resume'));assert.equal(prompts,1);
   }
   const detail=[...slot.querySelectorAll('details')].find(x=>x.querySelector('summary')?.textContent==='Versuch ausprobieren');
   assert.ok(detail,'Geprüfte Fassung ist nicht spielbar');
   const field=key=>detail.querySelector('[data-lab="'+key+'"]');
   const play=key=>field(key).click();
   const enter=(node,value)=>{node.value=String(value);node.dispatchEvent(new window.Event('input'))};
   detail.open=true;detail.dispatchEvent(new window.Event('toggle'));await settle();
   const delay=route==='delay';
   async function solve(version){
    const changed=version===1;
    assert.ok(detail.textContent.includes('Lehrkraft · Fassung '+version));
    if(delay){
     assert.match(detail.textContent,/Wasserstation/);
     enter(field('stop'),changed?210:220);enter(field('forecast'),250);play('measure');await settle();
     assert.match(detail.textContent,/250/);enter(field('transfer'),changed?280:300);
    }else{
     assert.match(detail.textContent,/Zulauf/);
     play('x2');play('measure');await settle();
     const numbers=[...detail.querySelectorAll('.ox-observation b')].map(e=>Number(e.textContent));
     assert.deepEqual(numbers,changed?[53,52,53]:[43,42,43]);
     play('exclude1');enter(detail.querySelector('input'),changed?49:39);
    }
    play('score');await settle();assert.match(detail.textContent,/3 von 3 Punkten/);
    assert.equal(log.at(-1).probe.version,version);
   }
   await solve(0);
   assert.deepEqual(log.filter(x=>x.op==='oskarDiscoverExperiment').map(x=>x.probe.op),['open','measure','score']);
   const original=log.at(-1);
   assert.equal(drafts.size,0);
   play('edit');await settle();
   if(reopen){
    const input=detail.querySelector('input[data-field="baseline"]');
    assert.equal(input.value,'40');enter(input,50);play('save');
   }else{
    play('wishMode');enter(field('wish'),delay?'Erhöhe den Nachlauf':'Setze den Startwert auf 50');play('applyWish');
   }
   await settle();
   const latest=()=>drafts.values().next().value;
   assert.equal(drafts.size,1);assert.equal(latest().version,1);assert.equal(latest().history.length,1);
   assert.deepEqual(latest().base,samples[route]);
   assert.deepEqual(latest().recipe,{...samples[route],...delay?{lag:4}:{baseline:50}});
   assert.ok(!JSON.stringify(latest()).includes('wish'));
   await assert.rejects(info.team('oskarDiscoverExperiment',original));
   const regraded=await info.team('oskarDiscoverExperiment',{...original,probe:{...original.probe,version:1}});
   assert.equal(regraded.payload.points,delay?0:2);
   await solve(1);
   const revision=log.at(-1);
   play('edit');await settle();play('undo');await settle();
   assert.equal(latest().version,2);assert.equal(latest().history.length,0);
   assert.deepEqual(latest().recipe,samples[route]);
   for(const stale of [original,revision])await assert.rejects(info.team('oskarDiscoverExperiment',stale));
   await solve(2);
   assert.equal(drafts.size,1);assert.equal(prompts,1);
   const request={mission,binding,id:reopen?saved:previous,probe:{op:'open',seed:0,actions:[]}};
   for(const invalid of [{binding:'f'.repeat(64)},{id:webcrypto.randomUUID()}])
    await assert.rejects(info.team('oskarDiscoverExperiment',{...request,...invalid}));
   await assert.rejects(status(false,{}, {...request,op:'oskarDiscoverExperiment'},request.id,route));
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
 for(const mismatch of [{active:false},{uid:'other'},{binding:'1'.repeat(64)},{limitEur:31000000},{until:Date.now()-1},
    {rateMicros:1240000},{rateMicros:null},{prior:0}])await assert.rejects(status(true,mismatch));
 for(const mode of [{connected:false},{labOnly:true},{expired:true},{allowed:false},{switched:true},{grantMismatch:true},{},
   {approve:true},{legacy:false,approve:true},{approve:true,route:'delay'},{approve:true,reopen:true}])await probe(mode);
 console.log('Elf synthetische SDK-/DOM-Wege einschließlich Laborzugang, Kontowechsel, Abbruch, Reparaturfolge, Archiv und zwei serverseitig bewerteten Proben in Fassungen 0, 1 und 2 bestanden.');
})().catch(err=>{console.error(err.name,String(err.message).slice(0,200),err.stack?.match(/check-ui\.cjs:\d+:\d+/)?.[0]);process.exitCode=1});
