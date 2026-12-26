'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const key=(...v)=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const profile={recipientName:'Beispielschule',email:'rechnung@example.invalid',address:{line1:'Testweg 1',line2:'Sekretariat',postalCode:'80331',city:'München',country:'DE'}};
async function fixture(){
 const records=new Map(),clone=v=>v==null?v:globalThis.structuredClone(v),put=(p,v)=>records.set(p,clone(v));
 const tx={get:async p=>clone(records.get(p)||null),find:async(c,filters,limit=50)=>[...records].filter(([p,v])=>p.startsWith(c+'/')&&filters.every(([f,op,x])=>op==='=='&&v[f]===x)).slice(0,limit).map(([p,v])=>({...clone(v),id:p.split('/').at(-1)})),create:(p,v)=>{assert.equal(records.has(p),false);put(p,v);},put,patch:(p,v)=>put(p,{...records.get(p),...v})};
 const uids=['manager','office','teacher','outsider','unverified'];put('appConfig/billingProduct',{enabled:true,allowedUids:uids});for(const uid of uids)put('users/'+uid,{role:'teacher',status:'active'});
 put('billingV2Schools/school',{id:'school',status:'active'});for(const[uid,role]of [['manager','school_admin'],['office','billing'],['teacher','teacher']])put('billingV2Memberships/'+key('school',uid),{schoolId:'school',personId:uid,status:'active',role});
 const calls=[],provider={createCustomer:async data=>({id:'cus_'+data.buyerKey,livemode:false}),updateCustomerProfile:async data=>{calls.push(['profile',clone(data)]);},createCheckout:async data=>{calls.push(['checkout',clone(data)]);return{id:'cs_test',livemode:false,url:'https://checkout.stripe.com/c/pay/cs_test',expires_at:data.checkoutExpiresAtMs/1000};}};
 const {createBillingService}=require('../lib/billing/application');const service=createBillingService({store:{transaction:async f=>f(tx)},now:()=>Date.UTC(2026,11,3),projectId:'demo-gradecrew-billing',provider,getIdentity:async uid=>({uid,email:uid+'@example.invalid',emailVerified:uid!=='unverified',metadata:{creationTime:'2026-10-01T00:00:00Z'}})});
 const request=(uid,data={})=>({auth:{uid},data:{scope:{kind:'school',id:'school'},...data}});return{service,records,request,calls};
}
test('school billing profiles require an active verified school administrator or billing role',async()=>{
 const f=await fixture();for(const uid of ['teacher','outsider','unverified']){await assert.rejects(f.service.getBillingProfile(f.request(uid)));await assert.rejects(f.service.saveBillingProfile(f.request(uid,{profile,expectedVersion:0})));}
 for(const uid of ['manager','office'])assert.equal((await f.service.getBillingProfile(f.request(uid))).profile,null);
});
test('profile revisions preserve immutable previous recipient snapshots and reject stale edits',async()=>{
 const f=await fixture();const first=await f.service.saveBillingProfile(f.request('manager',{profile,expectedVersion:0}));assert.equal(first.version,1);const next={...profile,recipientName:'Korrigierter Empfänger'};assert.equal((await f.service.saveBillingProfile(f.request('office',{profile:next,expectedVersion:1}))).version,2);
 const current=await f.service.getBillingProfile(f.request('office'));assert.equal(current.profile.recipientName,next.recipientName);assert.equal(current.version,2);const versions=[...f.records].filter(([p])=>p.startsWith('billingV2ProfileVersions/'));assert.equal(versions.length,2);assert.equal(versions[0][1].profile.recipientName,profile.recipientName);
 await assert.rejects(f.service.saveBillingProfile(f.request('manager',{profile,expectedVersion:1})),{code:'aborted'});
 f.records.get('billingV2Memberships/'+key('school','office')).status='left';await assert.rejects(f.service.getBillingProfile(f.request('office')),{code:'permission-denied'});
});
test('personal recipients are scoped to the signed-in person and school roles grant no cross-person access',async()=>{
 const f=await fixture();await f.service.saveBillingProfile(f.request('teacher',{scope:{kind:'personal',id:'teacher'},profile,expectedVersion:0}));assert.equal((await f.service.getBillingProfile(f.request('teacher',{scope:{kind:'personal',id:'teacher'}}))).version,1);await assert.rejects(f.service.getBillingProfile(f.request('manager',{scope:{kind:'personal',id:'teacher'}})),{code:'permission-denied'});
});
test('the initial German profile policy rejects unsupported countries, unknown fields, controls and oversized values',async()=>{
 for(const change of [{...profile,admin:true},{...profile,email:'not-email'},{...profile,recipientName:'x'.repeat(201)},{...profile,recipientName:'Hidden\nheader'},{...profile,address:{...profile.address,country:'AT'}},{...profile,address:{...profile.address,postalCode:'x'}},{...profile,address:{...profile.address,taxRateId:'txr_fake'}}]){const f=await fixture();await assert.rejects(f.service.saveBillingProfile(f.request('manager',{profile:change,expectedVersion:0})),{code:'invalid-argument'});assert.equal([...f.records.keys()].some(p=>p.startsWith('billingV2Profiles/')),false);}
});
test('new configured purchases require a profile and bind its immutable version before any provider write',async()=>{
 const f=await fixture();f.records.get('appConfig/billingProduct').payments={enabled:true,ready:true,accountId:'acct_1UYUaw1l0zkqOtXr',portalConfigurationId:'bpc_test',personalTestClockId:'clock_test',returnUrl:'https://gradecrew-staging-2026.web.app/',prices:{'personal-monthly':'price_month','personal-yearly':'price_year','school-yearly':'price_school'},invoicePolicy:{enabled:true,country:'DE',percentage:19,taxRateId:'txr_DE19'}};
 const scope={kind:'personal',id:'teacher'},buy=f.request('teacher',{planCode:'personal-monthly',requestId:'profile-order'});
 await assert.rejects(f.service.checkout(buy),e=>e.details.reasonCode==='billing_profile_required');assert.equal(f.calls.length,0);assert.equal([...f.records.keys()].some(p=>p.startsWith('billingV2Orders/')),false);
 await f.service.saveBillingProfile(f.request('teacher',{scope,profile,expectedVersion:0}));await f.service.checkout(buy);
 const order=[...f.records].find(([p])=>p.startsWith('billingV2Orders/'))[1];assert.equal(order.billingProfile.version,1);assert.equal(order.taxRateId,'txr_DE19');assert.equal(f.calls[0][0],'profile');assert.equal(f.calls[1][0],'checkout');assert.equal(f.calls[1][1].billingProfile.profile.recipientName,profile.recipientName);
 await f.service.saveBillingProfile(f.request('teacher',{scope,profile:{...profile,recipientName:'New recipient'},expectedVersion:1}));await f.service.checkout(buy);assert.equal(order.billingProfile.version,1);assert.equal(f.calls.filter(c=>c[0]==='checkout').length,1);
});
