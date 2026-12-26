'use strict';
const{annualSchoolPeriod}=require('./domain/contracts');
const{SCHOOL_ANNUAL_SEAT_MINOR}=require('./domain/catalog');
function createSchoolRenewalOperations({store,now,caller,schoolContext,identifier,requestId,fail,key}){
 function preview(school,base,basePeriodId){
  if(school.stageTestLicense===true)fail('failed-precondition','Kostenlose Stage-Freigaben werden separat verwaltet; es wird kein Folgejahr bestellt.');
  if(!base||base.schoolId!==school.id||base.paymentStatus!=='paid'||!Number.isInteger(school.seats)||school.seats<1||school.seats>500)fail('failed-precondition','Zuerst den bestehenden Schulzeitraum prüfen oder vollständig bezahlen.');
  let calendar;try{calendar=annualSchoolPeriod(base.endDateExclusive);}catch{fail('failed-precondition','Das vereinbarte Laufzeitende muss geprüft werden.');}
  if(calendar.startsAtMs!==base.endsAtMs||calendar.endsAtMs<=now())fail('failed-precondition','Für diese abgelaufene Schule muss ein neues Startdatum vereinbart werden.');
  const record={schoolId:school.id,basePeriodId,...calendar,quantity:school.seats,unitAmountMinor:SCHOOL_ANNUAL_SEAT_MINOR,amountMinor:school.seats*SCHOOL_ANNUAL_SEAT_MINOR,currency:'eur'};
  return{...record,periodId:key(school.id,'renewal',basePeriodId),quoteHash:key('school-renewal-v1',record)};
 }
 async function access(tx,actor,id){const result=await schoolContext(tx,actor,id);if(!result.canBill)fail('permission-denied','Nur für die Schulabrechnung.');return result.school;}
 async function previewSchoolRenewal(request){const actor=await caller(request),id=identifier(request.data?.schoolId);return store.transaction(async tx=>{const school=await access(tx,actor,id),base=await tx.get('billingV2Periods/'+identifier(school.currentPeriodId));return preview(school,base,school.currentPeriodId);});}
 async function confirmSchoolRenewal(request){
  const actor=await caller(request),data=request.data||{},id=identifier(data.schoolId),basePeriodId=identifier(data.basePeriodId);requestId(data.requestId);
  if(data.confirmed!==true||typeof data.quoteHash!=='string')fail('invalid-argument','Die Laufzeit und Platzanzahl müssen ausdrücklich bestätigt werden.');
  return store.transaction(async tx=>{
   const school=await access(tx,actor,id),base=await tx.get('billingV2Periods/'+basePeriodId),expected=preview(school,base,basePeriodId),existing=await tx.get('billingV2Periods/'+expected.periodId);
   if(data.quoteHash!==expected.quoteHash)fail('failed-precondition','Die Verlängerungsvorschau hat sich geändert. Bitte erneut prüfen.');
   if(existing){if(existing.schoolId!==id||existing.previousPeriodId!==basePeriodId||!school.periodIds?.includes(expected.periodId))fail('failed-precondition','Folgezeitraum widersprüchlich.');return{...expected,paymentStatus:existing.paymentStatus,hasOrder:!!existing.orderId,replayed:true};}
   if(school.currentPeriodId!==basePeriodId||school.nextPeriodId)fail('failed-precondition','Es besteht bereits ein Folgezeitraum. Bitte neu laden.');
   if((school.periodIds||[]).length>=500)fail('failed-precondition','Die Schulhistorie muss geprüft werden.');
   const{periodId,quoteHash,...record}=expected;
   tx.create('billingV2Periods/'+periodId,{...record,previousPeriodId:basePeriodId,paymentStatus:'open',taxBehavior:'inclusive',invoiceId:null,confirmedBy:actor.uid,confirmedAtMs:now(),createdAtMs:now()});
   tx.patch('billingV2Schools/'+id,{nextPeriodId:periodId,periodIds:[...new Set([...(school.periodIds||[]),basePeriodId,periodId])]});
   tx.create('billingV2Audit/'+key('school-renewal',id,basePeriodId),{action:'school_renewal_confirmed',schoolId:id,basePeriodId,periodId,actorId:actor.uid,quoteHash,quantity:record.quantity,atMs:now()});return{...expected,paymentStatus:'open',hasOrder:false,replayed:false};
  });
 }
 return{previewSchoolRenewal,confirmSchoolRenewal};
}
module.exports={createSchoolRenewalOperations};
