"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const {createBillingService, key} = require("../lib/billing/application");
const {createPaymentHandler} = require("../lib/billing/handlers");

function setup(registered="2026-09-01T00:00:00Z") {
  let at = Date.UTC(2026, 11, 14);
  const end = at + 86400000;
  const config = { enabled:true, allowedUids:["teacher","other"], payments:{
    enabled:true, ready:true, accountId:"acct_1UYUaw1l0zkqOtXr", portalConfigurationId:"bpc_test",
    returnUrl:"https://gradecrew-staging-2026.web.app/workspace.html",personalTestClockId:"clock_alreadyAdvanced",
    prices:{"personal-monthly":"price_month","personal-yearly":"price_year","school-yearly":"price_school"}
  }};
  const rows = new Map([["appConfig/billingProduct",config],["users/teacher",{role:"teacher"}],["users/other",{role:"teacher"}]]);
  const tx = {
    get:async k=>rows.get(k), find:async(c,filters)=>[...rows].filter(([p,v])=>p.startsWith(c+"/")&&filters.every(([f,,x])=>v[f]===x)).map(([p,v])=>({...v,id:p.split("/")[1]})),
    put:(k,v)=>rows.set(k,v), patch:(k,v)=>rows.set(k,{...rows.get(k),...v}), create:(k,v)=>{assert(!rows.has(k));rows.set(k,v);}
  };
  const sub = {id:"sub_one",livemode:false,customer:"cus_one",metadata:{},status:"active",items:{has_more:false,data:[{price:"price_month",quantity:1,current_period_end:end/1000}]}};
  const calls = [];
  const provider = {
    createCustomer:async input=>{calls.push(input);return {id:"cus_one",livemode:false};},
    createCheckout:async data=>({id:"cs_"+data.orderId,livemode:false,url:"https://checkout.stripe.com/c/pay/cs_test",expires_at:data.checkoutExpiresAtMs/1000}),
    retrieveSubscription:async()=>sub
  };
  const service=createBillingService({store:{transaction:async f=>f(tx)},now:()=>at,provider,projectId:"demo-gradecrew-billing",getIdentity:async uid=>({uid,email:uid+"@example.invalid",emailVerified:true,metadata:{creationTime:registered}})});
  const req=(data={},uid="teacher")=>({auth:{uid},data});
  const buy=async(requestId="purchase-first")=>service.checkout(req({requestId,planCode:"personal-monthly"}));
  const access=()=>service.getAccess(req());
  const event=(id,type="customer.subscription.updated")=>service.processStripeEvent({id,object:"event",livemode:false,type,data:{object:{id:sub.id}}});
  async function paid(){
    const {orderId}=await buy();sub.metadata.gc_order_id=orderId;
    tx.patch("billingV2Orders/"+orderId,{subscriptionId:sub.id,state:"paid"});
    rows.set("billingV2Grants/"+key("stripe-subscription",sub.id),{personId:"teacher",source:"stripe",scope:{kind:"personal",id:"teacher"},status:"active",orderId,subscriptionId:sub.id,paidPeriods:[{startsAtMs:at-1000,endsAtMs:end}]});
    return orderId;
  }
  return {service,req,sub,rows,calls,buy,access,event,paid,end,advance:(to=end)=>{at=to;},provider};
}
test("a new personal purchase never inherits the time travel of the earlier PayPal simulation", async()=>{
  const f=setup();await f.buy();assert.equal(f.calls[0].testClockId,null);
});
test("cancellation, resumption and payment problems leave prepaid access intact and prevent duplicate orders",async()=>{
  const f=setup();await f.paid();f.sub.cancel_at_period_end=true;await f.event("evt_cancel");
  assert.equal((await f.access()).payments.cancelAtMs,f.end);
  f.sub.cancel_at_period_end=false;await f.event("evt_resume");assert.equal((await f.access()).payments.cancelAtMs,null);
  f.sub.status="past_due";await f.event("evt_failed");const a=await f.access();
  assert.equal(a.payments.subscriptionStatus,"past_due");assert.equal(a.tier,"personal_premium");
  f.advance();assert.equal((await f.access()).tier,"free");await assert.rejects(f.buy("purchase-second"),/Abo/);
});
test("only terminal provider status plus elapsed paid period permits a new purchase, including after redelivery",async()=>{
  const f=setup();const old=await f.paid();f.sub.status="canceled";await f.event("evt_end","customer.subscription.deleted");
  assert.equal((await f.access()).payments.hasSubscription,true);await assert.rejects(f.buy("purchase-second"));
  f.advance();assert.equal((await f.access()).payments.hasSubscription,false);
  const next=await f.buy("purchase-second");assert.notEqual(next.orderId,old);
  assert.deepEqual(await f.event("evt_end","customer.subscription.deleted"),{replayed:true});
  await f.event("evt_late");assert.equal(f.rows.get("billingV2PurchaseLocks/teacher").orderId,next.orderId);
  assert.equal(f.rows.get("billingV2Orders/"+old).state,"paid");
});
test("foreign and live subscriptions cannot alter a test order",async()=>{
  for(const change of [{customer:"cus_wrong"},{id:"sub_wrong"},{livemode:true}]){const f=setup();await f.paid();Object.assign(f.sub,change);await assert.rejects(f.event("evt_wrong"));assert(!f.rows.has("billingV2StripeEvents/evt_wrong"));}
});
test("personal invoice downloads require current verified owner, a bound Stripe document and a fresh permission check",async()=>{
  const f=setup();const orderId=await f.paid();
  f.rows.set("billingV2Invoices/in_one",{kind:"personal",ownerId:"teacher",invoiceId:"in_one",customerId:"cus_one",subscriptionId:"sub_one",orderId,invoiceNumber:"TEST-1",status:"paid",total:1500});
  const request=uid=>createPaymentHandler(f.service)(f.req({action:"getPersonalInvoiceDocuments",invoiceId:"in_one"},uid));
  const invoice={object:"invoice",id:"in_one",livemode:false,customer:"cus_one",number:"TEST-1",currency:"eur",status:"paid",total:1500,parent:{type:"subscription_details",subscription_details:{subscription:"sub_one",metadata:{gc_order_id:orderId}}},invoice_pdf:"https://pay.stripe.com/invoice/test/pdf",hosted_invoice_url:"https://invoice.stripe.com/i/test"};
  let calls=0;f.provider.retrieveInvoice=async()=>{calls++;return invoice;};
  await assert.rejects(request("other"));assert.equal(calls,0);assert.equal((await request("teacher")).invoicePdfUrl,invoice.invoice_pdf);
  for(const bad of [{livemode:true},{customer:"cus_other"},{invoice_pdf:"https://bad.invalid/pdf"},{id:"in_other"},{total:0}]){f.provider.retrieveInvoice=async()=>({...invoice,...bad});await assert.rejects(request("teacher"));}
  f.provider.retrieveInvoice=async()=>{f.rows.get("users/teacher").status="blocked";return invoice;};await assert.rejects(request("teacher"));
});
const {schoolInvoiceFixture}=require("./school-invoice-fixture.cjs");
const start=Date.UTC(2026,11,14);
function configureProfile(f) {
  f.rows.get("appConfig/billingProduct").payments.invoicePolicy={enabled:true,country:"DE",percentage:19,taxRateId:"txr_DE19"};
  f.provider.updateCustomerProfile=async()=>{};
}
const profile={recipientName:"Testperson",email:"test@example.invalid",address:{line1:"Beispielweg 5",line2:"",postalCode:"10115",city:"Berlin",country:"DE"}};
function sendInvoice(f,invoice,type,id){
  f.provider.retrieveInvoice=async()=>invoice;
  return f.service.processStripeEvent({id,object:"event",livemode:false,type,data:{object:{id:invoice.id}}});
}
test("isolated buyer goes from five creations via annual invoice to personal Premium, then read-only on failed renewal",async()=>{
  const f=setup(new Date(start).toISOString());
  configureProfile(f);
  assert.equal((await f.access()).freeCreationsRemaining,5);
  const make=(i,kind)=>f.service.createQuiz(f.req({requestId:"creation-"+i,kind,quiz:{title:"Test "+i}}));
  const kinds=["manual","copy","import","ai","manual"];
  for(const [i,kind] of kinds.entries()){
    const doc=await make(i,kind);
    if(i===0)f.rows.delete("quizzes/"+doc.code);
  }
  assert.equal((await f.access()).freeCreationsRemaining,0);
  await assert.rejects(make(6,"manual"),{code:"permission-denied"});
  const planCode="personal-yearly";
  const {quote}=await f.service.offerQuote(f.req({planCode}));
  assert.equal(quote.totalMinor,12000);
  await f.service.saveBillingProfile(f.req({expectedVersion:0,profile}));
  const {orderId}=await f.service.checkout(f.req({requestId:"annual-buyer",quoteId:quote.id,planCode}));
  const order=f.rows.get("billingV2Orders/"+orderId);
  f.sub.metadata.gc_order_id=orderId;f.sub.items.data[0].price="price_year";f.sub.start_date=start/1000;
  const invoiceFor=(year,status)=>{
    const invoice=schoolInvoiceFixture({...order,startsAtMs:Date.UTC(year,11,14),endsAtMs:Date.UTC(year+1,11,14)},{id:"in_"+year,status});
    invoice.parent={type:"subscription_details",subscription_details:{subscription:f.sub.id,metadata:invoice.metadata}};
    invoice.lines.data[0].parent={type:"subscription_item_details",subscription_item_details:{subscription:f.sub.id,proration:false}};
    return invoice;
  };
  await sendInvoice(f,invoiceFor(2026,"open"),"invoice.finalized","evt_open");
  assert.equal((await f.access()).tier,"trial");
  const paid=invoiceFor(2026,"paid");
  await sendInvoice(f,paid,"invoice.paid","evt_paid");
  assert.deepEqual(await sendInvoice(f,paid,"invoice.paid","evt_paid"),{replayed:true});
  assert.equal((await f.access()).tier,"personal_premium");
  await make(6,"manual");
  assert.equal((await f.access()).freeCreationsRemaining,0);
  assert.equal(f.rows.get("billingV2Invoices/in_2026").taxMinor,1916);
  f.advance(Date.UTC(2027,11,14));f.sub.status="past_due";
  await sendInvoice(f,invoiceFor(2027,"open"),"invoice.payment_failed","evt_failed");
  await f.event("evt_past_due");
  const access=await f.access();assert.equal(access.tier,"free");assert.deepEqual(access.featureCodes,["test.read","test.export"]);
  assert.equal(f.rows.get("billingV2Accounts/teacher").writesUntilMs,0);
  await assert.rejects(make(7,"manual"),{code:"permission-denied"});
});
test("isolated school stays locked after 10 + 20 euros and only unlocks the assigned seat at the full 50 euros",async()=>{
  const f=setup();configureProfile(f);f.rows.get("users/other").role="admin";
  const admin=f.req({ownerId:"teacher",name:"Beispielschule",seats:1,startDate:"2026-12-14",requestId:"school-order"},"other");
  admin.auth.token={auth_time:start/1000};
  const {schoolId,periodId}=await f.service.createSchool(admin);
  await f.service.saveBillingProfile(f.req({scope:{kind:"school",id:schoolId},expectedVersion:0,profile}));
  const {quote}=await f.service.offerQuote(f.req({planCode:"school-yearly",schoolId,periodId}));
  let invoice;
  f.provider.createSchoolInvoice=async order=>{invoice=schoolInvoiceFixture(order);return invoice;};
  f.provider.retrieveInvoice=async()=>invoice;
  await f.service.schoolInvoice(f.req({schoolId,periodId,quoteId:quote.id,requestId:"school-test-invoice"}));
  assert.equal((await f.access()).tier,"free");
  for(const paid of [1000,3000,5000]){
    const complete=paid===5000;
    Object.assign(invoice,{amount_paid:paid,amount_remaining:5000-paid,status:complete?"paid":"open"});
    await sendInvoice(f,invoice,complete?"invoice.paid":"invoice.updated","evt_"+paid);
    assert.equal((await f.access()).tier,complete?"school":"free");
    assert.equal(f.rows.get("billingV2Periods/"+periodId).paymentStatus,complete?"paid":"open");
    assert.equal(f.rows.get("billingV2Invoices/"+invoice.id).remaining,5000-paid);
  }
  assert.equal(f.rows.get("billingV2Accounts/teacher").primarySchoolMembershipId,key(schoolId,"teacher"));
  f.advance(f.rows.get("billingV2Periods/"+periodId).endsAtMs);
  assert.equal((await f.access()).tier,"free");
});
