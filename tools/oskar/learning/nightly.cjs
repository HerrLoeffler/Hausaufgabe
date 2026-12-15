'use strict';

const stage='gradecrew-staging-2026';
const zone='Europe/Berlin';
const schema='learn.1';
const maxBytes=850000;
const uidPattern=/^[A-Za-z0-9_-]{1,128}$/;
const bindingPattern=/^[a-f0-9]{64}$/;

function clone(value){
 return value===undefined?undefined:JSON.parse(JSON.stringify(value));
}
function dayAt(value){
 const date=value instanceof Date?value:new Date(value);
 if(!Number.isFinite(date.getTime()))throw Error('Ungültiger Zeitpunkt.');
 const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{
  timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'
 }).formatToParts(date).filter(x=>x.type!=='literal').map(x=>[x.type,x.value]));
 return parts.year+'-'+parts.month+'-'+parts.day;
}
function plain(value){
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Ungültiges Laborergebnis.');
 const proto=Object.getPrototypeOf(value);
 if(proto!==Object.prototype&&proto!==null)throw Error('Ungültiges Laborergebnis.');
 const body=JSON.stringify(value);
 if(Buffer.byteLength(body)>maxBytes)throw Error('Laborergebnis zu groß.');
 return body;
}
function result(status,day,extra={}){
 return {status,day,modelCalls:0,costMicros:0,...extra};
}
function ref(db,path){return db.doc(path)}

async function run({db,uid,binding,build,blank,now=new Date()}){
 if(db?.projectId!==stage)throw Error('Nur Staging.');
 if(!uidPattern.test(uid||''))throw Error('Ungültiger Betreiber.');
 if(!bindingPattern.test(binding||''))throw Error('Ungültige Laborbindung.');
 if(typeof build!=='function')throw Error('Kein Laborbauer.');
 const day=dayAt(now),base='aiRouting/oskar-rounds/admins/'+uid;
 const user=ref(db,'users/'+uid),owner=ref(db,base),memoryRef=ref(db,base+'/learning/memory');
 const sheet=ref(db,base+'/morning/'+day),latest=ref(db,base+'/learning/morning');
 const claim=await db.runTransaction(async tx=>{
  const profile=(await tx.get(user)).data();
  if(profile?.role!=='admin'||profile.status!=='active')throw Error('Nur aktive Projektadmins.');
  const existing=(await tx.get(sheet)).data();
  if(existing)return {existing};
  const state=(await tx.get(owner)).data()||{},roundId=state.latest;
  if(!uidPattern.test(roundId||''))return {status:'no_round'};
  const roundRef=ref(db,base+'/rounds/'+roundId),round=(await tx.get(roundRef)).data();
  if(!round||round.id!==roundId||round.owner!==uid||round.status!=='done'||typeof round.lab!=='string')return {status:'no_done_round'};
  if(round.labBinding!==undefined&&round.labBinding!==binding)throw Error('Runde gehört zu einer anderen Laborbindung.');
  let source;
  try{source=JSON.parse(round.lab)}catch{throw Error('Gespeicherte Runde ist nicht lesbar.');}
  if(!source||!Array.isArray(source.cards)||!Number.isSafeInteger(source.revision)||source.revision<0)throw Error('Gespeicherte Runde ist unvollständig.');
  if(!bindingPattern.test(source.origin||''))throw Error('Gespeicherter Rundenursprung fehlt.');
  let memory=(await tx.get(memoryRef)).data();
  if(!memory){
   if(typeof blank!=='function')return {status:'memory_missing'};
   memory=blank(binding);
  }
  if(!memory||memory.schema!==schema||memory.binding!==binding)throw Error('Fundusversion prüfen.');
  const plans=(Array.isArray(source.originals)?source.originals:
   source.cards.filter(c=>c?.source==='KI').map(c=>c.plan))
   .filter(p=>p&&typeof p==='object'&&!Array.isArray(p));
  if(!plans.length)return {status:'no_private_plans'};
  const at=new Date(now).toISOString(),seed=roundId+':'+day;
  tx.create(sheet,{status:'building',owner:uid,day,binding,roundId,roundRevision:source.revision,seed,at});
  return {status:'claimed',roundId,roundRevision:source.revision,plans:clone(plans),memory:clone(memory),
   seed,origin:source.origin,at};
 });
 if(claim.existing){
  const value=claim.existing;
  return result(value.status==='done'?'already_done':value.status==='failed'?'already_failed':'already_running',day,
   {roundId:value.roundId||null,count:value.count||0});
 }
 if(claim.status!=='claimed')return result(claim.status,day);
 let labBody=null,error=null;
 try{
  const lab=await build(claim.plans,claim.memory,claim.seed,claim.origin);
  if(!Array.isArray(lab?.cards)||!Number.isSafeInteger(lab.revision)||lab.revision<0)
   throw Error('Ungültiges Laborergebnis.');
  labBody=plain(lab);
 }catch{error='build_failed';}
 await db.runTransaction(async tx=>{
  const profile=(await tx.get(user)).data();
  if(profile?.role!=='admin'||profile.status!=='active')throw Error('Nur aktive Projektadmins.');
  const current=(await tx.get(sheet)).data();
  if(!current||current.status!=='building'||current.owner!==uid||current.binding!==binding||
     current.roundId!==claim.roundId||current.seed!==claim.seed)throw Error('Tageslauf wurde verändert.');
  const finished=new Date(now).toISOString();
  if(error){
   tx.set(sheet,{...current,status:'failed',error,finished});
   return;
  }
  const parsed=JSON.parse(labBody);
  const count=Array.isArray(parsed.cards)?parsed.cards.length:0;
  tx.set(sheet,{...current,status:'done',lab:labBody,count,finished});
  tx.set(latest,{schema,owner:uid,binding,day,roundId:claim.roundId,path:sheet.path,count,at:finished});
 });
 return result(error?'failed':'done',day,{roundId:claim.roundId,count:error?0:(JSON.parse(labBody).cards?.length||0)});
}

// Opt-in factory only. Importing this module schedules and deploys nothing.
function createScheduled({onSchedule,getFirestore,ownerUid,binding,build,blank}){
 if(typeof onSchedule!=='function'||typeof getFirestore!=='function')throw Error('Scheduler nicht verfügbar.');
 if(!uidPattern.test(ownerUid||''))throw Error('Betreiber muss explizit konfiguriert sein.');
 return onSchedule({schedule:'0 5 * * *',timeZone:zone,region:'europe-west1',retryCount:0,maxInstances:1},
  ()=>run({db:getFirestore(),uid:ownerUid,binding,build,blank,now:new Date()}));
}

function forAdmin({ownerUid,onSchedule,getFirestore}){
 const {binding}=require('./studio-service.cjs');
 const G=require('./studio-core.cjs'),L=require('./learning.cjs');
 return createScheduled({ownerUid,onSchedule,getFirestore,binding,build:(...args)=>L.morning(G,...args),blank:L.blank})
}
module.exports={forAdmin,run,createScheduled,dayAt,stage,zone};
