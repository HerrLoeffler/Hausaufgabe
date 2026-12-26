"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { randomBytes } = require("node:crypto");
const Stripe = require("stripe");
const { createPrivateSandbox } = require("../../functions/lib/billing/private-sandbox");
const { SANDBOX_ACCOUNT } = require("../../functions/lib/billing/stripe-provider");
const { isBillingStageAddress } = require("../../functions/lib/billing/stage-origins");
const secret = "whsec_" + randomBytes(32).toString("hex");
const oldReturn = "https://gradecrew-staging-2026.web.app/workspace.html";
const target = "http://127.0.0.1:18552/workspace.html";
const uid = "qa-teacher";
const projectId = "gradecrew-staging-2026";
const request = data => ({ auth: { uid }, data });
function fixture(Store, file, state = {}) {
  const calls = [];
  class SDK {
    accounts = { retrieve: async () => ({ id: SANDBOX_ACCOUNT }) };
    customers = { create: async () => ({ id: "cus_teacher", livemode: false }) };
    prices = { retrieve: async id => ({ id, active: true, livemode: false, tax_behavior: "inclusive", currency: "eur", unit_amount: 1500, recurring: {interval:"month",interval_count:1} }) };
    checkout = { sessions: { create: async body => {
      calls.push(body);
      state.order = body.client_reference_id;
      return {id:"cs_test_session",livemode:false,url:"https://checkout.stripe.com/c/pay/cs_test_session",expires_at:body.expires_at};
    } } };
    billingPortal = {
      configurations: { retrieve: async id => ({id, active:true,livemode:false, features:{invoice_history:{enabled:true},subscription_cancel:{enabled:true,mode:"at_period_end"},subscription_update:{enabled:false}}}) },
      sessions: { create: async body => {calls.push(body);return {url:"https://billing.stripe.com/p/session/test"};} }
    };
    subscriptions = { retrieve: async id => ({ id, livemode:false, customer:"cus_teacher", metadata:{gc_order_id:state.order}, status:state.status || "active", items:{has_more:false,data:[{price:"price_month",quantity:1,current_period_end:state.end}]}}) };
    invoices = { retrieve: async id => {
      if (state.unavailable) throw Error("offline");
      return {id,livemode:false,object:"invoice",customer:state.foreign?"cus_other":"cus_teacher",currency:"eur",total:1500,amount_due:1500,amount_paid:1500,amount_remaining:0,status:"paid",
        parent:{type:"subscription_details",subscription_details:{subscription:"sub_test",metadata:{gc_order_id:state.order}}},
        lines:{has_more:false,data:[{object:"line_item",invoice:id,livemode:false,currency:"eur",quantity:1,pricing:{type:"price_details",price_details:{price:"price_month"}},
          parent:{type:"subscription_item_details",subscription_item_details:{subscription:"sub_test",proration:false}},period:{start:state.end-2592000,end:state.end}}]}};
    } };
  }
  const db = new Store(file);
  const options = {db,projectId,apiKey:"sk_test_fixture",webhookSecret:secret,Stripe:SDK,now:()=>state.at ?? Date.now()};
  const app = createPrivateSandbox(options);
  return {db,app,options,calls};
}
async function send(app, event, raw = JSON.stringify(event), timestamp) {
  const signature = Stripe.webhooks.generateTestHeaderString({payload:JSON.stringify(event),secret,timestamp});
  const response = {status(n){this.code=n;return this;},json(body){this.body=body;}};
  await app.webhook({method:"POST",rawBody:Buffer.from(raw),headers:{"stripe-signature":signature}},response);
  return response.code;
}
async function exercise(Store,file) {
  const state={at:Date.now(),end:Math.floor(Date.now()/1000)+2591990};
  const {db,app,options,calls}=fixture(Store,file,state);
  const event={object:"event",id:"evt_payment",type:"invoice.paid",livemode:false,data:{object:{id:"in_paid"}}};
  try {
    assert.equal(isBillingStageAddress(target),false);
    assert.throws(()=>createPrivateSandbox({...options,projectId:"hausaufgabe-40294"}));
    assert.throws(()=>createPrivateSandbox({...options,apiKey:"rk_live_fixture"}));
    assert.throws(()=>createPrivateSandbox({...options,webhookSecret:""}));
    db.createFixture(uid);
    await db.updateUser(uid,{metadata:{creationTime:new Date(state.at-30*86400000).toISOString()}});
    await db.doc("users/"+uid).set({role:"teacher",status:"active"});
    await db.doc("appConfig/billingProduct").set({enabled:true,allowedUids:[uid],payments:{enabled:true,ready:true,accountId:SANDBOX_ACCOUNT,portalConfigurationId:"bpc_test",returnUrl:oldReturn,prices:{"personal-monthly":"price_month","personal-yearly":"price_year","school-yearly":"price_school"}}});
    const buy=request({action:"checkout",requestId:"purchase-26",planCode:"personal-monthly"});
    await assert.rejects(app.payments({data:buy.data}));
    assert.equal((await app.pilot(request({action:"access"}))).tier,"free");
    await app.payments(buy);
    assert.equal((await app.payments(buy)).replayed,true);
    await app.payments(request({action:"portal"}));
    assert.deepEqual(calls.map(c=>c.success_url||c.return_url),[target+"?billing=return",target+"?account=invoices"]);
    assert.equal(calls[0].cancel_url,target+"?billing=cancel");
    assert.equal(await send(app,event,"{}"),400);
    assert.equal(await send(app,event,JSON.stringify(event),Math.floor(Date.now()/1000)-600),400);
    assert.equal(await send(app,{...event,livemode:true}),400);
    state.unavailable=true;
    assert.equal(await send(app,event),503);
    state.unavailable=false;state.foreign=true;
    assert.equal(await send(app,event),503);
    assert.equal((await app.pilot(request({action:"access"}))).tier,"free");
    state.foreign=false;
    assert.deepEqual(await Promise.all([send(app,event),send(app,event)]),[200,200]);
    assert.equal((await app.pilot(request({action:"access"}))).tier,"personal_premium");
  } finally {db.close();}
  const restarted=fixture(Store,file,state);
  try {
    assert.equal(await send(restarted.app,event),200);
    assert.equal((await restarted.db.collection("billingV2Grants").get()).size,1);
    assert.equal((await restarted.db.collection("billingV2Invoices").get()).size,1);
    state.status="canceled";
    assert.equal(await send(restarted.app,{...event,id:"evt_end",type:"customer.subscription.deleted",data:{object:{id:"sub_test"}}}),200);
    const access=()=>restarted.app.pilot(request({action:"access"}));
    assert.equal((await access()).tier,"personal_premium");
    state.at=state.end*1000;
    assert.equal((await access()).tier,"free");
  } finally {restarted.db.close();}
}
test("private billing on persistent SQLite, including restart and cancellation",async t=>{
  const fs=require("node:fs"),path=require("node:path");
  const dir=fs.mkdtempSync(path.join(require("node:os").tmpdir(),"gc-stripe-"));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const storePath=path.resolve(process.env.GC_PRIVATE_STORE);
  assert.equal(require("node:crypto").createHash("sha256").update(fs.readFileSync(storePath)).digest("hex"),
    "6ae1aeed9328d4d001b00ba4d60825b9d5a480022cda46710d18e31f28250f0f");
  await exercise(require(storePath).Store,path.join(dir,"billing.sqlite"));
});

test("the private webhook accepts signed raw bytes on a Unix socket without opening the account API",async t=>{
  const {bindPrivateSandbox}=require("../../functions/lib/billing/private-sandbox");
  const express=require("express"),http=require("node:http"),fs=require("node:fs"),path=require("node:path");
  const app=express(),dir=fs.mkdtempSync(path.join(require("node:os").tmpdir(),"gcb-"));
  const socketPath=path.join(dir,"w.sock");
  const {db,options}=fixture(require(path.resolve(process.env.GC_PRIVATE_STORE)).Store,":memory:");
  const api=new Map(["billingPilot","billingPayments"].map(k=>[k,{kind:"call",config:{enforceAppCheck:false}}]));
  const input={...options,router:app,express,runtime:{db,project:projectId,api},exclusive:work=>work()};
  assert.throws(()=>bindPrivateSandbox({...input,runtime:{db,project:"hausaufgabe-staging",api}}));
  bindPrivateSandbox(input);
  await assert.rejects(api.get("billingPayments").run({data:{action:"checkout"}}));
  const server=app.listen(socketPath);
  t.after(async()=>{await new Promise(r=>server.close(r));db.close();fs.rmSync(dir,{recursive:true,force:true});});
  await require("node:events").once(server,"listening");
  const payload=JSON.stringify({object:"event",id:"evt_review",type:"charge.refunded",livemode:false,data:{object:{id:"ch_test"}}},null,2);
  const signature=Stripe.webhooks.generateTestHeaderString({payload,secret});
  function post(body,headers={},url="/internal/stripe/sandbox") {
    return new Promise((ok,fail)=>{
      const req=http.request({socketPath,path:url,method:"POST",agent:false,headers:{"content-type":"application/json","stripe-signature":signature,...headers}},res=>{
        res.resume();res.on("end",()=>ok(res.statusCode));
      });
      req.on("error",fail);req.end(body);
    });
  }
  assert.equal(await post(payload,{origin:"http://127.0.0.1:18552"}),403);
  assert.equal(await post(payload,{cookie:"gc_local_1=fake"}),403);
  assert.equal(await post(payload,{},"/gc/call"),404);
  assert.equal(await post(payload.trim()+" "),400);
  assert.equal(await post(payload),200);
  assert.equal(await post(payload),200);
  assert.equal((await db.collection("billingV2Reviews").get()).size,1);
});
