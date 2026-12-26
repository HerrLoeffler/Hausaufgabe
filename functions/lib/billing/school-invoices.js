'use strict';
const {URL}=require('node:url');
const{normalizeInvoice}=require('./domain/stripe-contracts');
function createSchoolInvoiceOperations({store,caller,schoolContext,identifier,fail,provider}){
 function periodIds(school){
  const ids=school.periodIds||[school.currentPeriodId];
  if(!Array.isArray(ids)||ids.length>500||new Set(ids).size!==ids.length||!ids.length)fail('failed-precondition','Rechnungshistorie bitte prüfen.');
  return ids.map(identifier);
 }
 async function authorized(tx,actor,schoolId){const access=await schoolContext(tx,actor,schoolId);if(!access.canBill)fail('permission-denied','Nur für die Schulabrechnung.');return access;}
 async function binding(tx,schoolId,periodId){
  const period=await tx.get('billingV2Periods/'+periodId);
  if(!period||period.schoolId!==schoolId)fail('failed-precondition','Schulzeitraum nicht zugeordnet.');
  const order=period.orderId?await tx.get('billingV2Orders/'+identifier(period.orderId)):null;
  const invoice=period.invoiceId?await tx.get('billingV2Invoices/'+identifier(period.invoiceId)):null;
  if(order&&(order.id!==period.orderId||order.kind!=='school'||order.schoolId!==schoolId||order.ownerId!==schoolId||order.periodId!==periodId||(order.invoiceId??null)!==(period.invoiceId??null)||order.startsAtMs!==period.startsAtMs||order.endsAtMs!==period.endsAtMs))fail('failed-precondition','Schulbestellung nicht zugeordnet.');
  if(invoice&&(!order||invoice.invoiceId!==period.invoiceId||invoice.kind!=='school'||invoice.ownerId!==schoolId||invoice.orderId!==order.id||invoice.customerId!==order.customerId))fail('failed-precondition','Schulrechnung nicht zugeordnet.');
  return{period,order,invoice};
 }
 async function getSchoolInvoices(request){
  const actor=await caller(request),schoolId=identifier(request.data?.schoolId),cursor=request.data?.cursor;
  return store.transaction(async tx=>{
   const{school}=await authorized(tx,actor,schoolId),ids=periodIds(school).reverse();
   let start=0;if(cursor!=null){identifier(cursor);const index=ids.indexOf(cursor);if(index<0)fail('invalid-argument','Ungültige Rechnungsseite.');start=index+1;}
   const selected=ids.slice(start,start+10),invoices=[];
   for(const periodId of selected){const{period,order,invoice}=await binding(tx,schoolId,periodId);if(school.stageTestLicense===true&&!invoice)continue;invoices.push({periodId,startsAtMs:period.startsAtMs,endsAtMs:period.endsAtMs,invoiceId:invoice?.invoiceId||order?.invoiceId||period.invoiceId||null,invoiceNumber:invoice?.invoiceNumber||null,totalMinor:invoice?.total??period.agreedAmountMinor??period.amountMinor,remainingMinor:invoice?.remaining??period.agreedAmountMinor??period.amountMinor,currency:period.currency,status:invoice?.status||(period.invoiceId||order?.invoiceId?'reconciliation_pending':'not_issued'),netMinor:invoice?.netMinor??null,taxMinor:invoice?.taxMinor??null,paidAmountMinor:invoice?.paidAmount??null,taxRateIds:invoice?.taxRateIds||[],issuedAtMs:invoice?.issuedAtMs??null,paidAtMs:invoice?.paidAtMs??null,hasDocument:!!invoice&&invoice.status!=='draft'});}
   return{schoolId,invoices,nextCursor:start+selected.length<ids.length?selected.at(-1):null};
  });
 }
 function url(value,host){if(value==null)return null;let u;try{u=new URL(value);}catch{fail('failed-precondition','Rechnungsadresse fehlt.');}if(u.protocol!=='https:'||u.hostname!==host||u.username||u.password||u.port)fail('failed-precondition','Unstimmige Rechnungsadresse.');return u.href;}
 async function getSchoolInvoiceDocuments(request){
  const actor=await caller(request),schoolId=identifier(request.data?.schoolId),periodId=identifier(request.data?.periodId);
  async function load(tx){const{school}=await authorized(tx,actor,schoolId);if(!periodIds(school).includes(periodId))fail('not-found','Rechnung nicht verfügbar.');const value=await binding(tx,schoolId,periodId);if(!value.order?.invoiceId||!value.invoice)fail('not-found','Rechnung noch nicht ausgestellt.');return value;}
  const before=await store.transaction(load);
  if(!provider)fail('failed-precondition','Dokumentabruf noch nicht verfügbar.');
  const actual=await provider.retrieveInvoice(before.order.invoiceId);
  const normalized=normalizeInvoice(actual,{...before.order,orderId:before.order.id});
  if(normalized.status==='draft')fail('failed-precondition','Rechnung noch nicht ausgestellt.');
  const links={invoicePdfUrl:url(actual.invoice_pdf,'pay.stripe.com'),hostedInvoiceUrl:url(actual.hosted_invoice_url,'invoice.stripe.com'),status:normalized.status};
  if(!links.invoicePdfUrl&&!links.hostedInvoiceUrl)fail('failed-precondition','Rechnungsdokument noch nicht verfügbar.');
  await store.transaction(async tx=>{const after=await load(tx);if(JSON.stringify(after.order)!==JSON.stringify(before.order)||after.period.invoiceId!==before.period.invoiceId)fail('failed-precondition','Rechnung wurde aktualisiert. Bitte erneut abrufen.');});
  return links;
 }
 return{getSchoolInvoices,getSchoolInvoiceDocuments};
}
module.exports={createSchoolInvoiceOperations};
