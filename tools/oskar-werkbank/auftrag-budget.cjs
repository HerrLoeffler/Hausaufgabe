'use strict';
// Extra order-specific limit inside the existing project and provider limits.
// No transfer, changes to the pilot, grant creation, FX lookup or fallback wallet here.
const {createHash}=require('node:crypto');
const project='gradecrew-staging-2026',mission='OSKAR-0b9f576c-v2';
const path='aiRouting/oskar-budget-0b9f576c';
const prior=[33474,32291,18023].reduce((a,b)=>a+b,0); // USD micros on 28 Dec, no re-debit
const limitEur=30_000_000,round=2_000_000;
// An operator-supplied upper bound includes all conversion charges for the order.
// No browser rate, speculative spot conversion or weekly reset.
function ceiling(rateMicros){
 guard(money(rateMicros)&&rateMicros>0,'Bestätigte Euro-Obergrenze je USD fehlt.');
 const cap=Math.floor(limitEur*1_000_000/rateMicros);
 guard(cap>=prior&&Number.isSafeInteger(cap)&&cap*rateMicros<=limitEur*1_000_000);
 return cap;
}
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const hex=/^[a-f0-9]{64}$/;
const money=x=>Number.isSafeInteger(x)&&x>=0;
const digest=(...xs)=>createHash('sha256').update(JSON.stringify(xs)).digest('hex');
function guard(test,message='Auftragsbudget unklar. Kein neuer KI-Auftrag.'){
 if(!test)throw Object.assign(Error(message),{safe:true});
}
function stamp(q){
 guard(q.db?.projectId===project&&process.env.GCLOUD_PROJECT===project&&q.mission===mission&&
   typeof q.uid==='string'&&/^[a-zA-Z0-9_-]{1,128}$/.test(q.uid)&&
   typeof q.binding==='string'&&hex.test(q.binding)&&typeof q.id==='string'&&uuid.test(q.id)&&
   typeof q.lock==='string'&&uuid.test(q.lock)&&q.amount===round);
 return {owner:digest(project,q.uid),job:digest(q.id),claim:digest(project,mission,q.uid,q.binding,q.id,q.lock,q.amount)};
}
function accounting(s,owner){
 const maxUsd=ceiling(s?.rateMicros);
 guard(s?.version===1&&s.owner===owner&&s.prior===prior&&s.maxUsd===maxUsd&&s.limitEur===limitEur&&
   Array.isArray(s.receipts)&&s.receipts.length<=300&&money(s.spent));
 const seen=new Set();let sum=0;
 for(const r of s.receipts){
  guard(hex.test(r.job)&&hex.test(r.claim)&&hex.test(r.binding)&&!seen.has(r.job)&&
    money(r.spent)&&r.spent>0&&r.spent<=round);
  seen.add(r.job);sum+=r.spent;
 }
 const pending=s.pending;
 guard(pending===null||pending&&hex.test(pending.claim)&&hex.test(pending.job)&&hex.test(pending.binding)&&
   !seen.has(pending.job)&&pending.amount===round);
 const held=pending?.amount||0;
 guard(sum===s.spent&&sum+prior+held<=maxUsd);
 return {prior,spent:s.spent,held,free:maxUsd-prior-s.spent-held,limitEur,maxUsd};
}
async function access(q){
 const {db,tx,uid,binding}=q;
 guard(db?.projectId===project&&process.env.GCLOUD_PROJECT===project&&q.mission===mission&&
   typeof uid==='string'&&/^[a-zA-Z0-9_-]{1,128}$/.test(uid)&&typeof binding==='string'&&hex.test(binding));
 const [profile,grant,actor,order,current]=await Promise.all([
  'users/'+uid,'remyMehrfeld30Access/'+uid,'aiRouting/remy-labor-autopilot-v1',
  'aiRouting/oskar-mission-0b9f576c',path
 ].map(async name=>{const snap=await tx.get(db.doc(name));return snap.exists?snap.data():undefined}));
 const now=Date.now();
 guard(profile?.role==='teacher'&&profile.status==='active'&&grant?.enabled===true&&
   (!grant.ownerId||grant.ownerId===uid)&&(!grant.expiresAt||Date.parse(grant.expiresAt)>now)&&
   actor?.uid===uid&&actor.version===1&&actor.active!==false&&actor.enabled!==false&&actor.status==='complete'&&
   actor.phase==='end'&&actor.workshopEnabled!==false,'Das persönliche Laborprojekt fehlt oder ist gesperrt.');
 guard(order?.uid===uid&&order.active===true&&order.mission===mission&&order.binding===binding&&
   order.project===project&&order.limitEur===limitEur&&order.maxUsd===ceiling(order.rateMicros)&&order.prior===prior&&
   money(order.from)&&money(order.until)&&order.from<=now&&now<order.until&&order.until-order.from<=86400000&&
   order.until<=Date.UTC(2027,0,14),'Kein aktiver Betreiberauftrag für diese Laborfassung.');
 const owner=digest(project,uid);
 const {maxUsd,rateMicros}=order;
 guard(current===undefined||current?.rateMicros===rateMicros,'Umrechnung stimmt nicht mit der gespeicherten Abrechnung überein.');
 return accounting(current===undefined?{version:1,owner,prior,maxUsd,rateMicros,limitEur,spent:0,pending:null,receipts:[]}:current,owner);
}
async function reserve(q){
 const {db,tx,binding}=q,{owner,job,claim}=stamp(q);
 const ref=db.doc(path);
 const {maxUsd}=await access(q);
 const {rateMicros}=(await tx.get(db.doc('aiRouting/oskar-mission-0b9f576c'))).data();
 const snap=await tx.get(ref);
 const s=snap.exists?snap.data():{version:1,owner,prior,maxUsd,rateMicros,limitEur,spent:0,pending:null,receipts:[]};
 const info=accounting(s,owner);
 guard(!s.pending,'Offene Vormerkung. Nur laufenden Auftrag abgleichen.');
 guard(!s.receipts.some(r=>r.job===job),'Auftrag bereits abgerechnet.');
 guard(info.free>=round&&s.receipts.length<300,'Verfügbarer Betrag deckt keine weitere vollständige Teamrunde.');
 s.pending={job,claim,binding,amount:round};
 const after=accounting(s,owner);
 tx.set(ref,s);
 return after;
}
async function settle(q){
 const {db,tx,binding,spent}=q,{owner,job,claim}=stamp(q);
 guard(money(spent)&&spent>0&&spent<=round,'Betrag nicht bestätigt. Vormerkung bleibt stehen.');
 const ref=db.doc(path),s=(await tx.get(ref)).data();
 accounting(s,owner);
 guard(s.pending?.claim===claim&&s.pending.job===job&&s.pending.binding===binding);
 s.receipts.push({job,claim,binding,spent});
 s.spent+=spent;s.pending=null;
 const after=accounting(s,owner);
 tx.set(ref,s);
 return after;
}
module.exports={access,reserve,settle};
