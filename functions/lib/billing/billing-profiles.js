'use strict';
const{cleanBillingProfile}=require('./domain/billing-profile');
function createBillingProfileOperations({store,caller,context,fail,key,identifier,now}){
 function scopeFor(actor,value){const scope=value||{kind:'personal',id:actor.uid};if(!scope||!['personal','school'].includes(scope.kind))fail('invalid-argument','Ungültiger Rechnungsbereich.');identifier(scope.id);if(scope.kind==='personal'&&scope.id!==actor.uid)fail('permission-denied','Fremde Rechnungsdaten.');return{kind:scope.kind,id:scope.id};}
 async function authorized(tx,actor,scope){
  const ctx=await context(tx,actor);if(!ctx.person.emailVerified)fail('permission-denied','Bitte zuerst die E-Mail-Adresse bestätigen.');
  if(scope.kind==='school'){const school=await tx.get('billingV2Schools/'+scope.id),member=await tx.get('billingV2Memberships/'+key(scope.id,actor.uid));if(!school||school.status!=='active')fail('not-found','Schule nicht verfügbar.');if(ctx.person.role!=='admin'&&!(member?.status==='active'&&['school_admin','billing'].includes(member.role)))fail('permission-denied','Nur für die Rechnungsverwaltung.');}
  return ctx;
 }
 const path=scope=>'billingV2Profiles/'+key(scope.kind,scope.id);
 async function getBillingProfile(request){const actor=await caller(request),scope=scopeFor(actor,request.data?.scope);return store.transaction(async tx=>{await authorized(tx,actor,scope);const current=await tx.get(path(scope));return{scope,version:current?.version||0,profile:current?.profile||null};});}
 async function saveBillingProfile(request){
  const actor=await caller(request),data=request.data||{},scope=scopeFor(actor,data.scope);
  if(!Number.isSafeInteger(data.expectedVersion)||data.expectedVersion<0||data.expectedVersion>=100000)fail('invalid-argument','Gültige Profilversion erforderlich.');
  let profile;try{profile=cleanBillingProfile(data.profile);}catch(error){fail('invalid-argument',error.message);}
  return store.transaction(async tx=>{
   await authorized(tx,actor,scope);const current=await tx.get(path(scope));if((current?.version||0)!==data.expectedVersion)fail('aborted','Die Rechnungsdaten wurden inzwischen geändert. Bitte neu laden.');
   const version=data.expectedVersion+1,record={scope,version,profile,updatedBy:actor.uid,updatedAtMs:now()};
   tx.create('billingV2ProfileVersions/'+key(scope.kind,scope.id,version),record);tx.put(path(scope),record);
   tx.create('billingV2Audit/'+key('billing_profile',scope.kind,scope.id,version),{action:'billing_profile_saved',actorId:actor.uid,scope,version,atMs:now()});return{scope,version,profile};
  });
 }
 async function snapshot(tx,ctx,kind,ownerId){
  const policy=ctx.config.payments?.invoicePolicy;if(policy?.enabled!==true)return{};
  if(policy.country!=='DE'||policy.percentage!==19||typeof policy.taxRateId!=='string'||!/^txr_[A-Za-z0-9]+$/.test(policy.taxRateId))fail('failed-precondition','Rechnungssteuer-Konfiguration bitte prüfen.');
  const current=await tx.get(path({kind,id:ownerId}));if(!current?.profile||!Number.isSafeInteger(current.version)||current.version<1)fail('failed-precondition','Bitte zuerst die Rechnungsdaten vollständig speichern.',{reasonCode:'billing_profile_required',kind,ownerId});
  let profile;try{profile=cleanBillingProfile(current.profile);}catch{fail('failed-precondition','Bitte die Rechnungsdaten prüfen.');}
  return{billingProfile:{version:current.version,profile},taxRateId:policy.taxRateId};
 }
 return{getBillingProfile,saveBillingProfile,snapshot};
}
module.exports={createBillingProfileOperations};
