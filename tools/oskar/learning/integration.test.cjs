'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const L=require('./learning.cjs'),N=require('./nightly.cjs'),I=require('./integrate.cjs');
const {fixture,plan}=require('./fixture.cjs');
const original=fs.readFileSync(process.env.OSKAR_ROUNDS||path.resolve(__dirname,'../../../artifacts/oskar-project-0b9f576c/rounds/rounds.cjs'),'utf8');
const patched=I.rounds(original);
const {hash}=require('./evidence.cjs');
const binding='8'.repeat(64),stage='gradecrew-staging-2026',scope='4'.repeat(64);
function create(){
 const G=fixture(),m=new Map(),copy=v=>v==null?v:JSON.parse(JSON.stringify(v));
 const base='aiRouting/oskar-rounds/admins/a',root='aiRouting/oskar-rounds';
 m.set('users/a',{role:'admin',status:'active'});m.set('users/t',{role:'teacher',status:'active'});
 const db={projectId:stage,doc:path=>({path}),runTransaction:async fn=>{
  const writes=[],tx={get:async r=>{assert.equal(writes.length,0);return {exists:m.has(r.path),data:()=>copy(m.get(r.path))}},
   create:(r,v)=>{assert.ok(!m.has(r.path));writes.push(()=>m.set(r.path,copy(v)))},
   update:(r,v)=>{assert.ok(m.has(r.path));writes.push(()=>m.set(r.path,{...m.get(r.path),...copy(v)}))},
   set:(r,v)=>writes.push(()=>m.set(r.path,copy(v)))};
  const v=await fn(tx);writes.forEach(f=>f());return v
 }};
 const calls=[];
 const modules={'./learning.cjs':L,'./research.cjs':{research:()=>({}),novel:(g,s,l,x)=>x},
  './evidence.cjs':{empty:()=>({})},'../../crew-team/runtime.cjs':{firstOskar:()=>({amount:600000,spec:{body:{model:'synthetic'}}})},
  '../../crew-team/responses.cjs':{decode:(s,r)=>({data:JSON.parse(r.output[0].content[0].text)}),
   send:async()=>{calls.push('paid');return {id:'resp_'+calls.length,status:'completed',model:'synthetic',service_tier:'default',
    usage:{input_tokens:10,output_tokens:20,total_tokens:30},output:[{type:'message',role:'assistant',content:[{type:'output_text',text:JSON.stringify({ideas:[plan]})}]}]}}},
  '../../../ai-gateway/lib/routing-cost.js':{priceUsage:()=>1000}};
 const deps={GC:G,M:{defaults:()=>({})},D:{accept:(s,d,x)=>{s.discovery={plans:x.ideas}}},binding,hash,
  Oskar:{responseHash:r=>hash(r.id)},matchesOskar:()=>true,firstOskarScope:scope,id:x=>typeof x==='string'&&/^[a-z0-9-]+$/.test(x),
  projectPath:'aiRouting/previous',active:(u,r)=>u?.status==='active'&&u.role===r,requireOk:(ok,m)=>{if(!ok)throw Error(m||'Ungültig')},
  process:{env:{GCLOUD_PROJECT:stage}},Buffer,AbortSignal:{timeout:()=>null},require:k=>{if(!modules[k])throw Error('Unerwartete Abhängigkeit '+k);return modules[k]}};
 const fn=Function(...Object.keys(deps),patched+';return rounds')(...Object.values(deps));
 const call=(op,fields={},uid='a')=>fn({db,uid,d:{op,...fields},teamClient:{}});
 const start={confirm:true,oskarScope:scope,version:0,requestId:'synthetic-1'};
 return {db,call,start,m,base,root,calls,G}
}
test('Autoprüfung nach der Antwort, Doppelstart, alter Stand und Rollenwechsel',async()=>{
 const {call,start,m,base,root,calls}=create();
 await assert.rejects(call('roundStart',start,'t'));
 const d=await call('roundStart',start);
 assert.equal(d.round.status,'done');assert.ok(d.round.lab.top.length);
 assert.equal(d.round.lab.variants,60);assert.equal(d.round.lab.blind,6);
 assert.equal(d.round.plans[0].steps,undefined);
 assert.ok(!JSON.stringify(d).includes('responseHash'));
 await call('roundStart',start);await call('roundStart',{...start,requestId:'synthetic-2'});
 assert.equal(calls.length,1);assert.equal(m.get(root).spentMicros,1000);assert.equal(m.get(root).heldMicros,0);
 const old=m.get(base+'/rounds/'+d.round.id);delete old.lab;delete old.labBinding;
 const refreshed=await call('roundCheck',{roundId:d.round.id});
 assert.ok(refreshed.round.lab.top.length);assert.equal(calls.length,1);
 const vote={roundId:d.round.id,idea:'top',vote:'accept',revision:refreshed.round.lab.revision};
 const accepted=await call('roundVote',vote);assert.ok(accepted.memory.accepted);
 await assert.rejects(call('roundVote',vote));await assert.rejects(call('roundVote',vote,'t'));
 await assert.rejects(call('roundCheck',{roundId:d.round.id,plans:[plan]}));
 m.set('users/a',{role:'admin',status:'disabled'});await assert.rejects(call('roundState'));
 assert.equal(calls.length,1);assert.equal(m.get(root).spentMicros,1000)
});
test('Morgenauswahl und deren Feedback bleiben getrennt von der ursprünglichen Runde',async()=>{
 const {call,start,m,base,root,calls,db,G}=create();
 const d=await call('roundStart',start),key=base+'/rounds/'+d.round.id,initial=m.get(key).lab;
 const run=()=>N.run({db,uid:'a',binding,now:new Date('2026-12-15T05:30:00Z'),build:(...args)=>L.morning(G,...args),blank:L.blank});
 assert.equal((await run()).status,'done');assert.equal((await run()).status,'already_done');
 const report=await call('roundMorning'),lab=report.round.lab;
 assert.equal(report.round.day,'2026-12-15');
 const updated=await call('roundVote',{roundId:d.round.id,day:report.round.day,revision:lab.revision,idea:lab.top[0],vote:'reject'});
 assert.equal(updated.memory.rejected,1);assert.equal(m.get(key).lab,initial);
 assert.equal(calls.length,1);assert.equal(m.get(root).spentMicros,1000);
 await assert.rejects(call('roundVote',{roundId:d.round.id,day:'../',revision:lab.revision,idea:'top',vote:'accept'}))
});
test('Kein stiller Neuversand bei beschädigtem Beleg',async()=>{
 const {call,start,m,base,calls}=create();
 const d=await call('roundStart',start),key=base+'/rounds/'+d.round.id;
 delete m.get(key).lab;m.get(key+'/response/final').body='{}';
 await assert.rejects(call('roundCheck',{roundId:d.round.id}));assert.equal(calls.length,1)
});

test('Build links all four modules, injects only one admin view and refuses an unknown source',()=>{
 const input="const modules=['./studio-core.cjs','./old.cjs']; const ops=['roundState','roundStart','roundRecover'];\n"+original;
 const modified=I.service(input,original);
 assert.ok(modified.includes("'./learning.cjs'"));assert.ok(modified.includes("'roundVote'"));
 assert.ok(modified.includes("'roundMorning'"));assert.throws(()=>I.service(modified,original));
 const shell="function installOskar(){\n    async function load(ev){ /* roundStart roundRecover */ }\n    function closeStudio(){}\n}";
 const ui=fs.readFileSync(path.join(__dirname,'view.js'),'utf8'),mounted=I.workspace(shell,ui);
 assert.ok(mounted.includes('roundVote'));assert.ok(mounted.includes('closeStudio'));Function(mounted);
 assert.throws(()=>I.workspace('anderer Einstieg',ui))
});
test('Bestätigte Methode erreicht den echten Planner nur im passenden Fach und auf passenden Plätzen',async()=>{
 const {G,m,db,call,start,base}=create(),R=require('./remy.cjs');
 const old=process.env.GCLOUD_PROJECT;process.env.GCLOUD_PROJECT=stage;
 try{
  const d=await call('roundStart',start),lab=d.round.lab;
  await call('roundVote',{roundId:d.round.id,revision:lab.revision,idea:lab.top[0],vote:'accept'});
  const memory=m.get(base+'/learning/memory'),row=memory.rows[0];
  memory.rows.push({...row,id:'x',origin:'b'.repeat(64),kind:'cipher',field:'Informatik',signature:'b',lens:'Gegenprobe',seq:++memory.serial});
  memory.rows.push({...row,id:'y',origin:'c'.repeat(64),kind:'witness',field:'Deutsch',signature:'c',lens:'Direkt',seq:++memory.serial});
  const fresh=(await call('roundState')).round.lab,idea=fresh.cards.find(c=>c.vote==='accept');
  assert.equal(idea.canRelease,true);
  const input={subject:'Mathematik',grade:'7',topic:'Fehler in statistischen Daten erkennen',allowedTypes:['text'],count:3};
  const context={plan:{slots:[{index:0,recipeId:'fest'},{index:1},{index:2}]}};
  assert.equal(await R.load(db,'a',input,binding,{},context),null);
  const released=await call('roundVote',{roundId:d.round.id,revision:fresh.revision,idea:idea.id,vote:'release'});
  const match=await R.load(db,'a',input,binding,{},context);
  assert.equal(match.source,'memory');assert.equal(match.name,'Fehler aufspüren');assert.deepEqual(match.free,[2,3]);
  assert.equal(await R.load(db,'a',{...input,subject:'Sport'},binding,{},context),null);
  assert.equal(await R.load(db,'a',{...input,notes:'Ohne Fehlersuche'},binding,{},context),null);
  await call('roundVote',{roundId:d.round.id,revision:released.round.lab.revision,idea:idea.id,vote:'withdraw'});
  assert.equal(await R.load(db,'a',input,binding,{},context),null)
 }finally{if(old===undefined)delete process.env.GCLOUD_PROJECT;else process.env.GCLOUD_PROJECT=old}
});
