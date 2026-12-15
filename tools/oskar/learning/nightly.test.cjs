'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {run,createScheduled,dayAt}=require('./nightly.cjs');
const binding='a'.repeat(64),uid='admin-a';
const clone=v=>v===undefined?undefined:structuredClone(v);
function database(seed={}){
 const rows=new Map(Object.entries(seed));
 const doc=path=>({path});
 const snap=path=>({exists:rows.has(path),data:()=>clone(rows.get(path))});
 const db={projectId:'gradecrew-staging-2026',doc,rows,
  runTransaction:async work=>work({
   get:async ref=>snap(ref.path),
   create:(ref,value)=>{if(rows.has(ref.path))throw Error('exists');rows.set(ref.path,clone(value))},
   set:(ref,value)=>rows.set(ref.path,clone(value)),
   update:(ref,value)=>{if(!rows.has(ref.path))throw Error('missing');rows.set(ref.path,{...rows.get(ref.path),...clone(value)})}
  })};
 return db;
}
function fixture(){
 const base='aiRouting/oskar-rounds/admins/'+uid,roundId='round-1';
 const original={id:roundId,owner:uid,status:'done',labBinding:binding,lab:JSON.stringify({revision:7,origin:'c'.repeat(64),originals:[
  {title:'Original Echo',value:11},{title:'Original Waage',value:12}
 ],cards:[
  {source:'KI',plan:{title:'Echo',value:1},score:30,vote:'try'},
  {source:'Lokal',plan:{title:'Intern'},score:36,vote:'try'},
  {source:'KI',plan:{title:'Waage',value:2},score:31,vote:'develop'}
 ]})};
 const db=database({
  ['users/'+uid]:{role:'admin',status:'active'},
  [base]:{latest:roundId},
  [base+'/rounds/'+roundId]:original,
  [base+'/learning/memory']:{schema:'learn.1',binding,rules:[{id:'R1'}]}
 });
 return {db,base,roundId,original};
}
test('Berlin day follows local midnight and rejects invalid input',()=>{
 assert.equal(dayAt(new Date('2026-03-29T22:30:00Z')),'2026-03-30');
 assert.throws(()=>dayAt('nope'));
});
test('one daily run prefers immutable originals, passes stable origin, preserves round and stores pointer',async()=>{
 const {db,base,roundId,original}=fixture(),calls=[];
 const build=async(plans,memory,seed,origin)=>{
  calls.push({plans:clone(plans),memory:clone(memory),seed,origin});
  plans[0].title='mutated copy';
  return {cards:[{source:'Nacht',plan:{title:'Neu'},score:32,vote:'try'}],revision:1};
 };
 const now=new Date('2026-12-14T23:30:00Z'),first=await run({db,uid,binding,build,now});
 assert.deepEqual(first,{status:'done',day:'2026-12-15',modelCalls:0,costMicros:0,roundId,count:1});
 assert.deepEqual(calls,[{plans:[{title:'Original Echo',value:11},{title:'Original Waage',value:12}],
  memory:{schema:'learn.1',binding,rules:[{id:'R1'}]},seed:'round-1:2026-12-15',origin:'c'.repeat(64)}]);
 assert.deepEqual(db.rows.get(base+'/rounds/'+roundId),original);
 const sheet=db.rows.get(base+'/morning/2026-12-15');
 assert.equal(sheet.status,'done');assert.equal(JSON.parse(sheet.lab).cards[0].plan.title,'Neu');
 assert.deepEqual(db.rows.get(base+'/learning/morning'),{schema:'learn.1',owner:uid,binding,day:'2026-12-15',roundId,
  path:base+'/morning/2026-12-15',count:1,at:'2026-12-14T23:30:00.000Z'});
 const snapshot=clone([...db.rows]),second=await run({db,uid,binding,build:()=>{throw Error('must not run')},now});
 assert.equal(second.status,'already_done');assert.equal(calls.length,1);assert.deepEqual([...db.rows],snapshot);
});
test('same day never follows a later round and a failed build is not retried',async()=>{
 const {db,base}=fixture(),now=new Date('2026-12-15T08:00:00Z');
 assert.equal((await run({db,uid,binding,build:()=>{throw Error('bad')},now})).status,'failed');
 db.rows.set(base,{latest:'round-2'});
 db.rows.set(base+'/rounds/round-2',{id:'round-2',owner:uid,status:'done',lab:JSON.stringify({revision:1,
  origin:'d'.repeat(64),cards:[{source:'KI',plan:{title:'Later'}}]})});
 let called=0;
 const again=await run({db,uid,binding,build:()=>{called++;return {cards:[],revision:1}},now});
 assert.equal(again.status,'already_failed');assert.equal(again.roundId,'round-1');assert.equal(called,0);
});
test('project, role, binding, memory and done-round guards write nothing',async()=>{
 const build=()=>({cards:[],revision:1});
 for(const [reject,change] of [
  [true,({db})=>{db.projectId='production'}],
  [true,({db})=>db.rows.set('users/'+uid,{role:'teacher',status:'active'})],
  [true,({db,base})=>db.rows.set(base+'/learning/memory',{schema:'learn.1',binding:'b'.repeat(64)})],
  [false,({db,base})=>db.rows.set(base+'/rounds/round-1',{id:'round-1',owner:uid,status:'running',lab:'{}'})]
 ]){
  const f=fixture();change(f);const before=clone([...f.db.rows]);
  if(reject)await assert.rejects(run({db:f.db,uid,binding,build}));
  else assert.match((await run({db:f.db,uid,binding,build})).status,/memory_missing|no_done_round/);
  assert.deepEqual([...f.db.rows],before);
 }
});
test('falls back to private KI cards when originals are absent',async()=>{
 const {db,base}=fixture(),round=db.rows.get(base+'/rounds/round-1'),lab=JSON.parse(round.lab);
 delete lab.originals;round.lab=JSON.stringify(lab);db.rows.set(base+'/rounds/round-1',round);
 let received;
 const answer=await run({db,uid,binding,build:(plans,memory,seed,origin)=>{
  received={plans,memory,seed,origin};return {cards:[],revision:1};
 },now:new Date('2026-12-15T10:00:00Z')});
 assert.equal(answer.status,'done');
 assert.deepEqual(received.plans,[{title:'Echo',value:1},{title:'Waage',value:2}]);
 assert.equal(received.origin,'c'.repeat(64));
});
test('an absent memory can use an injected blank learn.1 fundus without storing it',async()=>{
 const {db,base}=fixture();db.rows.delete(base+'/learning/memory');let blanks=0,received;
 const answer=await run({db,uid,binding,blank:value=>{
  blanks++;return {schema:'learn.1',binding:value,revision:0,votes:[]};
 },build:(plans,memory)=>{received=memory;return {cards:[],revision:1}},now:new Date('2026-12-16T10:00:00Z')});
 assert.equal(answer.status,'done');assert.equal(blanks,1);
 assert.deepEqual(received,{schema:'learn.1',binding,revision:0,votes:[]});
 assert.equal(db.rows.has(base+'/learning/memory'),false);
});
test('labBinding and stable source origin are enforced before claiming a day',async()=>{
 for(const change of [
  round=>{round.labBinding='b'.repeat(64)},
  round=>{const lab=JSON.parse(round.lab);delete lab.origin;round.lab=JSON.stringify(lab)}
 ]){
  const {db,base}=fixture(),round=db.rows.get(base+'/rounds/round-1');change(round);
  db.rows.set(base+'/rounds/round-1',round);const before=clone([...db.rows]);
  await assert.rejects(run({db,uid,binding,build:()=>({cards:[],revision:1})}));
  assert.deepEqual([...db.rows],before);
 }
});
test('scheduler is opt-in, names an explicit owner and uses Berlin without retry',async()=>{
 let config,handler,scheduled=0;
 const onSchedule=(value,fn)=>{scheduled++;config=value;handler=fn;return {value,fn}};
 assert.throws(()=>createScheduled({onSchedule,getFirestore:()=>database(),ownerUid:'',binding,build:()=>({})}));
 assert.equal(scheduled,0);
 const f=fixture(),job=createScheduled({onSchedule,getFirestore:()=>f.db,ownerUid:uid,binding,
  build:()=>({cards:[],revision:1})});
 assert.equal(scheduled,1);assert.equal(job.fn,handler);
 assert.deepEqual(config,{schedule:'0 5 * * *',timeZone:'Europe/Berlin',region:'europe-west1',retryCount:0,maxInstances:1});
 assert.equal((await handler()).modelCalls,0);
});
test('implementation has no provider, network or billing route',()=>{
 const source=require('node:fs').readFileSync(require.resolve('./nightly.cjs'),'utf8');
 assert.doesNotMatch(source,/openai|fetch\(|https?:|priceUsage|reserveGeneration|routing-cost/i);
});
