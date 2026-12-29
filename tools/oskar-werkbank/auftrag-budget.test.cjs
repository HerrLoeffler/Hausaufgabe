'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const {access,reserve,settle}=require('./auftrag-budget.cjs');
const project='gradecrew-staging-2026',mission='OSKAR-0b9f576c-v2';
const uid='synthetic-01',binding='b'.repeat(64),path='aiRouting/oskar-budget-0b9f576c',order='aiRouting/oskar-mission-0b9f576c';
process.env.GCLOUD_PROJECT=project;
function fixture(){
 const db={projectId:project,doc:key=>key};
 const values=new Map([
  ['users/'+uid,{role:'teacher',status:'active'}],
  ['remyMehrfeld30Access/'+uid,{ownerId:uid,enabled:true}],
  ['aiRouting/remy-labor-autopilot-v1',{version:1,uid,status:'complete',phase:'end'}],
  [order,{uid,mission,project,binding,active:true,limitEur:30000000,maxUsd:24000000,rateMicros:1250000,prior:83788,
   from:Date.now()-1e4,until:Date.now()+36e5}]
 ]);
 let writes=0;
 const tx={get:async k=>({exists:values.has(k),data:()=>structuredClone(values.get(k))}),
  set(k,v){assert.equal(k,path);values.set(k,structuredClone(v));writes++}};
 const next=()=>({db,tx,uid,mission,binding,id:randomUUID(),lock:randomUUID(),amount:2000000});
 return {next,values,writes:()=>writes};
}

test('Auftragsbindung vor dem Start, abgelaufener Zugang oder unklarer Stand sperren ohne Schreibvorgang',async()=>{
 const {values,next,writes}=fixture();
 assert.equal((await access(next())).free,23916212);
 for(const change of [{binding:'f'.repeat(64)},{uid:'andere-person'},{mission:'fremd'},{amount:100},
   {id:'fremd'},{lock:'offen'},{db:{projectId:'fremd'}}])await assert.rejects(reserve({...next(),...change}));
 const real=values.get(order);
 for(const v of [{active:false},{from:Date.now()+60000},{maxUsd:25000000},{limitEur:31000000},{prior:0},
  {until:Date.now()+86400001},{until:Date.now()-1},{project:'fremd'},{uid:'andere-person'}]){
  values.set(order,{...real,...v});await assert.rejects(access(next()));
 }
 values.delete(order);await assert.rejects(reserve(next()));assert.equal(writes(),0);
});
test('Keine pauschale Berechtigung und keine Umdeutung alter Zustimmungen',async()=>{
 for(const [key,change] of [['users/'+uid,{role:'admin'}],['users/'+uid,{status:'suspended'}],
  ['remyMehrfeld30Access/'+uid,{ownerId:'fremd'}],['remyMehrfeld30Access/'+uid,{enabled:false}],
  ['remyMehrfeld30Access/'+uid,{expiresAt:'2020-01-01'}],['aiRouting/remy-labor-autopilot-v1',{active:false}],
  ['aiRouting/remy-labor-autopilot-v1',{uid:'fremd'}]]){
   const {values,next}=fixture();values.set(key,{...values.get(key),...change});await assert.rejects(access(next()));
 }
});
test('Offene Kosten sperren Wiederholung, falsche Beträge und fremde Sperren',async()=>{
 const {values,next,writes}=fixture(),q=next();
 const first=await reserve(q);
 assert.deepEqual(first,{prior:83788,spent:0,held:2000000,free:21916212,limitEur:30000000,maxUsd:24000000});
 await assert.rejects(reserve(next()));await assert.rejects(reserve(q));
 for(const v of [{spent:0},{spent:-1},{spent:2000001},{spent:0.1},{spent:NaN},{spent:1,lock:randomUUID()},
  {spent:1000,uid:'fremd'},{spent:999,binding:'e'.repeat(64)}])await assert.rejects(settle({...q,...v}));
 assert.equal(writes(),1);
 assert.equal(JSON.stringify(values.get(path)).includes(uid),false);
 values.get(order).active=false;
 const receipt=await settle({...q,spent:921011});assert.equal(receipt.held,0);
 assert.equal(receipt.free,22995201);
 await assert.rejects(settle({...q,spent:921011}));
 values.get(order).active=true;await assert.rejects(reserve({...q,lock:randomUUID()}));assert.equal(writes(),2);
});
test('Gesamtgrenze einschließlich Vorverbrauch und maximaler Folgekosten, auch nach Versionswechsel',async()=>{
 const {values,next}=fixture();
 for(let i=0;i<11;i++){const q=next();await reserve(q);await settle({...q,spent:2000000})}
 assert.equal((await access(next())).free,1916212);
 await assert.rejects(reserve(next()),/vollständige/);
 values.get(order).binding='a'.repeat(64);
 await assert.rejects(reserve({...next(),binding:'a'.repeat(64)}),/vollständige/);
 values.get(path).spent=0;
 await assert.rejects(access({...next(),binding:'a'.repeat(64)}),/unklar/);
});
test('Auftragsbezogene Euro-Obergrenze ohne pauschale Dollargrenze und ohne Wechsel im laufenden Auftrag',async()=>{
 const {values,next,writes}=fixture(),doc=values.get(order);
 for(const rateMicros of [0,null,undefined,NaN,1.2,-4,1200000]){
  values.set(order,{...doc,rateMicros});await assert.rejects(reserve(next()));
 }
 assert.equal(writes(),0);
 const rateMicros=1025437,maxUsd=Math.floor(30e12/rateMicros);
 values.set(order,{...doc,rateMicros,maxUsd});
 assert.equal((await reserve(next())).free,maxUsd-83788-2000000);
 assert.ok(maxUsd*rateMicros<=30e12&&(maxUsd+1)*rateMicros>30e12);
 values.set(order,doc);await assert.rejects(access(next()),/Umrechnung/);
});
