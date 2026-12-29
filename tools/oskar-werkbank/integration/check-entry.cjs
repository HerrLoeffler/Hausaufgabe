'use strict';
// Exercise the assembled callable's own dispatch. Firebase and legacy dependencies
// are synthetic, local and read-only. No application or provider is initialized.
const assert=require('node:assert/strict');
const path=require('node:path');
const Module=require('node:module');
const entry=path.resolve(process.argv[2]);
const stage='gradecrew-staging-2026', uid='offline-author';
process.env.GCLOUD_PROJECT=stage;
class HttpsError extends Error {
  constructor(code,msg){super(msg);this.code=code}
}
const docs={
  ['users/'+uid]:{status:'active',role:'teacher'},
  ['remyMehrfeld30Access/'+uid]:{enabled:true},
  'aiRouting/remy-labor-autopilot-v1':{uid,version:1,status:'complete',phase:'end'}
};
const read=doc=>({data:()=>docs[doc]});
const db={
  projectId:stage,doc:p=>p,getAll:async(...refs)=>refs.map(read),
  collection:key=>({doc:id=>({path:key+'/'+id})}),
  runTransaction:async(fn,opts)=>{assert.deepEqual(opts,{readOnly:true});return fn({get:read})}
};
const stubs={
  'firebase-admin/app':{initializeApp:()=>({options:{projectId:stage}})},
  'firebase-admin/firestore':{getFirestore:()=>db},
  'firebase-functions/v2/https':{HttpsError,onCall:(_options,handler)=>handler},
  'firebase-functions/params':{defineSecret:()=>({value:()=>assert.fail('kein Anbieterzugang')})},
  '../../functions/lib/visual-task':{}, './training/scoring.cjs':{},
  './seed.json':[], './round-two.cjs':{}, './recipe-three.cjs':{examples:[],build:()=>{}},
  './generate-three.cjs':{generate:()=>assert.fail('keine Erzeugung')},
  './rhythm.cjs':{rhythmExamples:[],buildRhythm:()=>{}},
  './pitch.cjs':{pitchExamples:[],buildPitch:()=>{}}, './mix.cjs':{mixedDeck:[]},
  './training/runner.cjs':{},'./archive-rate.cjs':{},'./training/wish-route-pilot.cjs':{}
};
// Exercise the real legacy and restricted-access predicates. Only their unused
// grading dependencies and the service SDKs are simulated in this fixture.
function load(file){
  const mod=new Module(file,module);
  mod.filename=file;
  mod.require=name=>Object.hasOwn(stubs,name)?stubs[name]:Module.prototype.require.call(mod,name);
  mod._compile(require('node:fs').readFileSync(file,'utf8'),file);
  return mod;
}
stubs['./review.cjs']=load(path.join(path.dirname(entry),'review.cjs')).exports;
const base=load(entry);
const call=(request,user=uid)=>base.exports.remyMehrfeld30Review({auth:{uid:user},data:{action:'oskarWerkbank',request}});
(async()=>{
  await assert.rejects(call({op:'list'},''),{code:'unauthenticated'});
  await assert.rejects(call({op:'list'},'other'),{code:'permission-denied'});
  for(const role of ['student','admin']) {
    docs['users/'+uid].role=role;
    await assert.rejects(call({op:'list'}),{code:'permission-denied'});
  }
  docs['users/'+uid].role='teacher';
  docs['remyMehrfeld30Access/'+uid].enabled=false;
  docs['remyMehrfeld30LabAccess/'+uid]={enabled:true,ownerId:uid,
    scope:'GC-EXTENDED-QUESTION-TYPES-01',expiresAt:'2099-01-01T00:00:00Z'};
  const access=await base.exports.remyMehrfeld30Review({auth:{uid},data:{action:'trainingLabAccess'}});
  assert.equal(access.labOnly,true);
  await assert.rejects(call({op:'list'}),{code:'permission-denied'});
  docs['remyMehrfeld30Access/'+uid].enabled=true;
  await assert.rejects(call({op:'generateRecipe'}),{code:'invalid-argument'});
  const list=await call({op:'list'});
  assert.equal(list.length,10);
  const c=await call({op:'open',id:'plural',seed:18});
  assert.equal(c.data.words[1],'Mädchen');
  const r=await call({op:'score',id:c.id,seed:c.seed,revision:c.revision,answer:{pick:2,subject:'die Mädchen',form:'haben'}});
  assert.equal(r.points,2);
  assert.equal((await call({op:'check'})).reports.filter(x=>x.passed===20).length,10);
  console.log('Mounted route passed: synthetic access, list, open, score, check.');
})().catch(err=>{console.error(err.message);process.exitCode=1});
