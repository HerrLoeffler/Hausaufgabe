'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const{createBillingService}=require('../lib/billing/application');
const{trialForRegistration}=require('../lib/billing/domain/access');
const key=(...v)=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
function fixture(){
 let time=Date.UTC(2026,11,3);const registeredAt=time-30*86400000,records=new Map(),reads=[];
 const put=(p,v)=>records.set(p,globalThis.structuredClone(v));
 const tx={get:async p=>{reads.push(p);return records.has(p)?globalThis.structuredClone(records.get(p)):null;},find:async(c,filters,limit=50)=>[...records].filter(([p,v])=>p.startsWith(c+'/')&&p.split('/').length===2&&filters.every(([f,op,x])=>op==='=='&&v[f]===x)).slice(0,limit).map(([p,v])=>({...globalThis.structuredClone(v),id:p.split('/')[1]})),create:(p,v)=>{assert.equal(records.has(p),false);put(p,v);},put,patch:(p,v)=>put(p,{...records.get(p),...v})};
 const store={transaction:async f=>f(tx)};
 const uids=['admin','manager','office','teacher','foreign'];
 put('appConfig/billingProduct',{enabled:true,allowedUids:uids});
 for(const uid of uids){put('users/'+uid,{role:uid==='admin'?'admin':'teacher',status:'active'});put('billingV2Accounts/'+uid,trialForRegistration(time-30*86400000));}
 put('billingV2Schools/school',{id:'school',name:'Testschule',status:'active',currentPeriodId:'p2',periodIds:['p1','p2'],seats:2,usedSeats:2,reservedSeats:0});
 for(const[uid,role]of [['manager','school_admin'],['office','billing'],['teacher','teacher']])put('billingV2Memberships/'+key('school',uid),{schoolId:'school',personId:uid,status:'active',role,seatAssigned:role!=='billing'});
 for(let n=1;n<=2;n++){
  const period={schoolId:'school',startsAtMs:Date.UTC(2023+n,0,1),endsAtMs:Date.UTC(2024+n,0,1),paymentStatus:'paid',amountMinor:5000,quantity:1,unitAmountMinor:5000,currency:'eur',orderId:'o'+n,invoiceId:'in_'+n};put('billingV2Periods/p'+n,period);
  put('billingV2Orders/o'+n,{id:'o'+n,kind:'school',ownerId:'school',schoolId:'school',periodId:'p'+n,customerId:'cus_school',invoiceId:'in_'+n,invoiceUrl:'https://invoice.stripe.com/i/old'+n,unitAmount:5000,quantity:1,priceId:'price_school',...{startsAtMs:period.startsAtMs,endsAtMs:period.endsAtMs}});
  put('billingV2Invoices/in_'+n,{invoiceId:'in_'+n,orderId:'o'+n,kind:'school',ownerId:'school',customerId:'cus_school',invoiceNumber:'TEST-'+n,total:5000,remaining:0,paidAmount:5000,status:'paid',paid:true});
 }
 const provider={retrieveInvoice:async id=>{const n=id.split('_')[1],o=records.get('billingV2Orders/o'+n);return{id,object:'invoice',livemode:false,customer:o.customerId,currency:'eur',status:'paid',total:5000,amount_due:5000,amount_paid:5000,amount_remaining:0,metadata:{gc_order_id:o.id},parent:null,number:'TEST-'+n,invoice_pdf:'https://pay.stripe.com/invoice/'+n+'/pdf',hosted_invoice_url:'https://invoice.stripe.com/i/fresh'+n,lines:{has_more:false,data:[{object:'line_item',invoice:id,livemode:false,currency:'eur',quantity:1,pricing:{type:'price_details',price_details:{price:'price_school'}},parent:{type:'invoice_item_details',invoice_item_details:{proration:false}},period:{start:o.startsAtMs/1000,end:o.endsAtMs/1000}}]}};}};
 const service=createBillingService({store,now:()=>time,provider,projectId:'demo-gradecrew-billing',getIdentity:async uid=>({uid,email:uid+'@example.invalid',emailVerified:true,metadata:{creationTime:new Date(registeredAt).toISOString()}})});
 const request=(uid,data={})=>({auth:{uid,token:{auth_time:time/1000}},data:{schoolId:'school',...data}});
 return{service,records,provider,request,put,reads,setTime:value=>{time=value;}};
}
test('school invoice history survives license expiry for current school administrators and billing-only members',async()=>{
 const f=fixture();for(const uid of ['manager','office','admin']){const r=await f.service.getSchoolInvoices(f.request(uid));assert.equal(r.invoices.length,2);assert.equal(r.invoices[0].invoiceNumber,'TEST-2');assert.equal(r.invoices[0].totalMinor,5000);assert.equal(r.invoices[1].periodId,'p1');assert.equal(JSON.stringify(r).includes('https:'),false);}
});
test('authorized journal rows expose recorded tax and payment values without inventing missing bookkeeping data',async()=>{
 const f=fixture();Object.assign(f.records.get('billingV2Invoices/in_2'),{netMinor:4202,taxMinor:798,taxRateIds:['txr_DE19'],issuedAtMs:Date.UTC(2025,0,1),paidAtMs:Date.UTC(2025,0,2)});
 const rows=(await f.service.getSchoolInvoices(f.request('office'))).invoices;assert.equal(rows[0].netMinor,4202);assert.equal(rows[0].taxMinor,798);assert.equal(rows[0].paidAmountMinor,5000);assert.equal(rows[0].issuedAtMs,Date.UTC(2025,0,1));assert.equal(rows[1].netMinor,null);assert.equal(rows[0].feeMinor,undefined);
});
test('an invoice binding awaiting its provider event is reported as pending reconciliation rather than an unissued invoice',async()=>{
 const f=fixture();f.records.delete('billingV2Invoices/in_2');const row=(await f.service.getSchoolInvoices(f.request('office'))).invoices[0];assert.equal(row.invoiceId,'in_2');assert.equal(row.status,'reconciliation_pending');assert.equal(row.hasDocument,false);
});
test('normal members, outsiders and removed billing roles cannot obtain financial history or documents',async()=>{
 const f=fixture();for(const uid of ['teacher','foreign']){await assert.rejects(f.service.getSchoolInvoices(f.request(uid)),{code:'permission-denied'});await assert.rejects(f.service.getSchoolInvoiceDocuments(f.request(uid,{periodId:'p1'})),{code:'permission-denied'});}
 f.records.get('billingV2Memberships/'+key('school','office')).status='left';await assert.rejects(f.service.getSchoolInvoices(f.request('office')),{code:'permission-denied'});
});
test('document lookup refreshes Stripe URLs and verifies the bound historical invoice',async()=>{
 const f=fixture(),before=globalThis.structuredClone([...f.records]);const r=await f.service.getSchoolInvoiceDocuments(f.request('office',{periodId:'p1'}));assert.equal(r.invoicePdfUrl,'https://pay.stripe.com/invoice/1/pdf');assert.equal(r.hostedInvoiceUrl,'https://invoice.stripe.com/i/fresh1');assert.equal(r.status,'paid');assert.deepEqual([...f.records],before,'a download never creates or modifies an invoice');
});
test('document lookup rechecks permissions after an external provider call',async()=>{
 const f=fixture(),original=f.provider.retrieveInvoice;f.provider.retrieveInvoice=async id=>{const value=await original(id);f.records.get('billingV2Memberships/'+key('school','office')).status='left';return value;};await assert.rejects(f.service.getSchoolInvoiceDocuments(f.request('office',{periodId:'p1'})),{code:'permission-denied'});
});
test('foreign, mismatched and unsafe invoice links fail closed',async()=>{
 for(const mutate of [f=>{f.records.get('billingV2Orders/o1').schoolId='foreign';},f=>{f.records.get('billingV2Invoices/in_1').ownerId='foreign';},f=>{const read=f.provider.retrieveInvoice;f.provider.retrieveInvoice=async id=>({...await read(id),invoice_pdf:'https://evil.invalid/private.pdf'});},f=>{const read=f.provider.retrieveInvoice;f.provider.retrieveInvoice=async id=>({...await read(id),livemode:true});}]){const f=fixture();mutate(f);await assert.rejects(f.service.getSchoolInvoiceDocuments(f.request('manager',{periodId:'p1'})));}
 const f=fixture();await assert.rejects(f.service.getSchoolInvoiceDocuments(f.request('office',{periodId:'foreign'})),{code:'not-found'});
});
test('history pages are bounded and cursors cannot select a foreign period',async()=>{
 const f=fixture(),school=f.records.get('billingV2Schools/school');for(let n=3;n<=13;n++){school.periodIds.push('p'+n);f.put('billingV2Periods/p'+n,{schoolId:'school',startsAtMs:Date.UTC(2024+n,0,1),endsAtMs:Date.UTC(2025+n,0,1),paymentStatus:'open',amountMinor:5000,currency:'eur'});}
 const first=await f.service.getSchoolInvoices(f.request('office'));assert.equal(first.invoices.length,10);assert.ok(first.nextCursor);const next=await f.service.getSchoolInvoices(f.request('office',{cursor:first.nextCursor}));assert.equal(next.invoices.length,3);assert.equal(next.nextCursor,null);await assert.rejects(f.service.getSchoolInvoices(f.request('office',{cursor:'foreign'})),{code:'invalid-argument'});
});
test('a complimentary Stage school is clearly separate from a paid school and cannot create an invoice',async()=>{
 const f=fixture(),school=f.records.get('billingV2Schools/school');school.stageTestLicense=true;school.canonicalSchoolId='canonical_explicit';f.records.get('billingV2Periods/p2').paymentStatus='open';
 const config=f.records.get('appConfig/billingProduct');config.payments={enabled:true,ready:true,accountId:'acct_1UYUaw1l0zkqOtXr',portalConfigurationId:'bpc_existing',personalTestClockId:'clock_existing',prices:{'personal-monthly':'price_month','personal-yearly':'price_year','school-yearly':'price_school'},returnUrl:'https://gradecrew-staging-2026.web.app/workspace.html'};
 const view=await f.service.getSchool(f.request('manager'));assert.equal(view.school.stageTestLicense,true);assert.equal(view.school.canonicalSchoolId,'canonical_explicit');assert.equal(view.period.amountMinor,undefined);assert.equal(view.paymentsEnabled,false);
 const before=globalThis.structuredClone([...f.records]);await assert.rejects(f.service.schoolInvoice(f.request('manager',{requestId:'no-order-stage-fixture'})),/kostenlose Stage/i);assert.deepEqual([...f.records],before);
});
test('Stage school membership supplies actual access without any paid invoice and ignores a forged period flag',async()=>{
 const f=fixture(),school=f.records.get('billingV2Schools/school'),period=f.records.get('billingV2Periods/p2');school.stageTestLicense=true;
 Object.assign(period,{paymentStatus:'not_required',licenseSource:'manual_stage',startsAtMs:Date.UTC(2026,11,1),endsAtMs:Date.UTC(2027,11,1)});
 assert.equal((await f.service.getAccess(f.request('manager'))).tier,'school');
 assert.equal(f.records.get('billingV2Accounts/manager').primarySchoolMembershipId,key('school','manager'));
 school.stageTestLicense=false;period.stageTestLicense=true;
 assert.equal((await f.service.getAccess(f.request('manager'))).tier,'free');
});
test('only the closed enrollment gate identifies an account as outside the billing pilot',async()=>{
 const f=fixture();f.records.get('appConfig/billingProduct').allowedUids=['admin'];await assert.rejects(f.service.getAccess(f.request('manager')),e=>e.code==='failed-precondition'&&e.details.reasonCode==='billing_not_enrolled');
});
test('missing disabled and malformed enrollment configurations never authorize a legacy fallback',async()=>{
 for(const config of [null,{enabled:false,allowedUids:[]},{enabled:true},{enabled:true,allowedUids:'manager'},{enabled:true,allowedUids:[null]}]){const f=fixture();if(config)f.put('appConfig/billingProduct',config);else f.records.delete('appConfig/billingProduct');await assert.rejects(f.service.getAccess(f.request('manager')),e=>e.code==='failed-precondition'&&e.details.reasonCode!=='billing_not_enrolled');}
});
test('the intended tutorial marker survives server creation and reading the stored quiz',async()=>{
 const f=fixture();f.put('billingV2Grants/manual',{personId:'manager',source:'manual',scope:{kind:'personal',id:'manager'},status:'active',startsAtMs:0,endsAtMs:null});const result=await f.service.createQuiz(f.request('manager',{requestId:'tutorial-create-once',kind:'manual',quiz:{title:'Tutorial',tutorialVersion:'gradecrew-live-tour-v8',tutorialReady:false}}));const quiz=f.records.get('quizzes/'+result.code);assert.equal(quiz.tutorialVersion,'gradecrew-live-tour-v8');assert.equal(quiz.tutorialReady,false);
});
function renewalFixture(){const f=fixture(),calendar=require('../lib/billing/domain/contracts').annualSchoolPeriod('2026-12-01');Object.assign(f.records.get('billingV2Periods/p2'),calendar);return f;}
function readyPayments(f){f.records.get('appConfig/billingProduct').payments={enabled:true,ready:true,accountId:'acct_1UYUaw1l0zkqOtXr',portalConfigurationId:'bpc_test',personalTestClockId:'clock_test',returnUrl:'https://gradecrew-staging-2026.web.app/',prices:{'personal-monthly':'price_month','personal-yearly':'price_year','school-yearly':'price_school'}};}
test('returning an existing school invoice revalidates its authoritative bound price before exposing the link',async()=>{
 const f=fixture();readyPayments(f);const id=key('school-order','school','p2'),order={...f.records.get('billingV2Orders/o2'),id,state:'invoice_open'};f.put('billingV2Orders/'+id,order);f.records.get('billingV2Periods/p2').orderId=id;
 f.provider.retrieveInvoice=async()=>{const invoice=require('./school-invoice-fixture.cjs').schoolInvoiceFixture(order,{id:'in_2'});invoice.lines.data[0].pricing.price_details.price='price_foreign';return invoice;};
 await assert.rejects(f.service.schoolInvoice(f.request('manager',{requestId:'bound-price-recheck'})),/Stripe-Rechnung/);
});
test('new school orders and quotes reject expired years while follow-up orders require their bound price preview',async()=>{
 const f=fixture();readyPayments(f);const period=f.records.get('billingV2Periods/p2');Object.assign(period,{paymentStatus:'open',orderId:null,invoiceId:null});
 await assert.rejects(f.service.offerQuote(f.request('manager',{planCode:'school-yearly'})),/abgelaufen/);
 await assert.rejects(f.service.schoolInvoice(f.request('manager',{requestId:'expired-school-order'})),/abgelaufen/);
 period.endsAtMs=Date.UTC(2027,11,1);period.previousPeriodId='previous';
 await assert.rejects(f.service.schoolInvoice(f.request('manager',{requestId:'missing-renewal-quote'})),/Preisvorschau/);
});
test('school renewal needs a conscious confirmation and creates only one separate unpaid following year',async()=>{
 const f=renewalFixture(),beforeOrders=[...f.records.keys()].filter(p=>p.startsWith('billingV2Orders/')).length;
 await assert.rejects(f.service.previewSchoolRenewal(f.request('teacher')),{code:'permission-denied'});
 const preview=await f.service.previewSchoolRenewal(f.request('office'));assert.equal(preview.startDate,'2027-12-01');assert.equal(preview.endDateExclusive,'2028-12-01');assert.equal(preview.amountMinor,10000);
 await assert.rejects(f.service.confirmSchoolRenewal(f.request('manager',{...preview,requestId:'renew-once',confirmed:false})),{code:'invalid-argument'});
 const first=await f.service.confirmSchoolRenewal(f.request('manager',{basePeriodId:preview.basePeriodId,quoteHash:preview.quoteHash,confirmed:true,requestId:'renew-once'}));
 assert.equal(f.records.get('billingV2Schools/school').currentPeriodId,'p2');assert.equal(f.records.get('billingV2Periods/'+first.periodId).paymentStatus,'open');assert.equal(f.records.get('billingV2Periods/'+first.periodId).quantity,2);
 const again=await f.service.confirmSchoolRenewal(f.request('manager',{basePeriodId:preview.basePeriodId,quoteHash:preview.quoteHash,confirmed:true,requestId:'renew-another'}));assert.equal(again.periodId,first.periodId);assert.equal(again.replayed,true);assert.equal([...f.records.keys()].filter(p=>p.startsWith('billingV2Orders/')).length,beforeOrders);
});
test('prepaid school renewal starts at its exact boundary while unpaid renewals and removed memberships never grant access',async()=>{
 const f=renewalFixture(),preview=await f.service.previewSchoolRenewal(f.request('manager')),confirmed=await f.service.confirmSchoolRenewal(f.request('manager',{basePeriodId:preview.basePeriodId,quoteHash:preview.quoteHash,confirmed:true,requestId:'renew-boundary'})),next=f.records.get('billingV2Periods/'+confirmed.periodId);
 assert.equal((await f.service.getAccess(f.request('manager'))).validUntil,preview.startsAtMs);
 next.paymentStatus='paid';assert.equal((await f.service.getAccess(f.request('manager'))).validUntil,preview.startsAtMs);assert.equal(f.records.get('billingV2Schools/school').currentPeriodId,'p2');
 f.setTime(preview.startsAtMs);next.paymentStatus='open';assert.equal((await f.service.getAccess(f.request('manager'))).tier,'free');
 next.paymentStatus='paid';assert.equal((await f.service.getAccess(f.request('manager'))).validUntil,preview.endsAtMs);assert.equal(f.records.get('billingV2Schools/school').currentPeriodId,confirmed.periodId);
 f.records.get('billingV2Memberships/'+key('school','manager')).status='left';assert.equal((await f.service.getAccess(f.request('manager'))).tier,'free');f.records.get('billingV2Memberships/'+key('school','manager')).status='active';f.setTime(preview.endsAtMs);assert.equal((await f.service.getAccess(f.request('manager'))).tier,'free');
});
test('personal invitations resolve the effective prepaid year and preserve explicit Classroom binding on joins and replay',async()=>{
 const f=renewalFixture(),school=f.records.get('billingV2Schools/school');school.seats=3;school.canonicalSchoolId='canonical_explicit';school.adminCount=1;
 const preview=await f.service.previewSchoolRenewal(f.request('manager')),confirmed=await f.service.confirmSchoolRenewal(f.request('manager',{basePeriodId:preview.basePeriodId,quoteHash:preview.quoteHash,confirmed:true,requestId:'renew-invites'}));f.records.get('billingV2Periods/'+confirmed.periodId).paymentStatus='paid';f.setTime(preview.startsAtMs);
 const invitation=await f.service.inviteSchoolMember(f.request('manager',{email:'foreign@example.invalid',role:'teacher',requestId:'invite-effective-year'}));const view=await f.service.previewSchoolInvitation(f.request('foreign',{token:invitation.token}));assert.equal(view.endsAtMs,preview.endsAtMs);
 const first=await f.service.acceptSchoolInvitation(f.request('foreign',{token:invitation.token})),again=await f.service.acceptSchoolInvitation(f.request('foreign',{token:invitation.token}));assert.equal(first.canonicalSchoolId,'canonical_explicit');assert.equal(again.canonicalSchoolId,'canonical_explicit');assert.equal(again.replayed,true);
});
