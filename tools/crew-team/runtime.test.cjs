'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {answer,source,job}=require('./fixtures.cjs');
const {fixture}=require('./test-support.cjs');
const {run,approve,configured,perform}=require('./runtime.cjs');
test('unqualified roles, unapproved material, absent settings or wrong account never call the beta',async()=>{
 const x=fixture();
 for(const patch of [{uid:'someone'},{ctx:{...job(),role:'wilma'}},{req:{...source(),input:[source().input[0],{role:'user',content:'other'}]}},{policy:null}]){
  assert.equal(await run({...x.params,...patch}),null);
 }
 assert.equal(configured({ctx:job(),req:source(),db:x.db,uid:'user'},{}),null);
 assert.equal(x.calls.length,0);
 assert.equal(x.operations().length,0);
});
test('unsigned, changed, expired or unbounded terms cannot execute',async()=>{
 for(const edit of [p=>p.aggregateUsageVerified=false,p=>p.limitEvidence='',p=>p.reservationMicros=7,p=>p.maxCalls=2,p=>p.routes[0].model='test',p=>p.routes[0].price.input=0,p=>p.bucket='production']){
  const x=fixture({edit});
  await assert.rejects(run(x.params));assert.equal(x.calls.length,0);
 }
 const x=fixture();
 await assert.rejects(run({...x.params,policy:structuredClone(x.auth.policy)}));
 const prepared=approve(x.params);
 x.params.req.input[1].content='changed';
 assert.equal(prepared.spec.body.input[2].content,'Ein erfundener Auftrag.');
 assert.throws(()=>{prepared.spec.body.input[2].content='changed'});
 assert.equal(x.calls.length,0);
});
test('at most one debit across simultaneous deliveries and later restarts',async()=>{
 const x=fixture();
 const r=await Promise.allSettled([run(x.params),run(x.params)]);
 assert.equal(r.filter(a=>a.status==='fulfilled').length,1);
 assert.equal(x.calls.length,1);
 await assert.rejects(run(x.params),/ALREADY_CLAIMED/);
 const rec=x.operations()[0];
 assert.equal(rec.actualMicros,14400);assert.equal(rec.costKnown,true);
 assert.equal(rec.team.delegated,true);
 assert.equal(rec.team.spawns,1);
 assert.equal(JSON.stringify(rec).includes('erfundener'),false);
 assert.equal(JSON.stringify(rec).includes('interne'),false);
});
test('a budget refusal performs zero calls and no other paid fallback',async()=>{
 const x=fixture({edit:(_,p)=>p.budgets.evaluation.dailyMicros=50});
 await assert.rejects(run(x.params),/BUDGET_EXHAUSTED/);
 assert.equal(x.calls.length,0);
});
test('unknown charge retained, malformed content charged, no automatic retries, late result ignored',async()=>{
 for(const [respond,known] of [[()=>{throw Error('no reply')},false],[()=>({...answer(),usage:null}),false],
  [()=>({...answer(),usage:{input_tokens:272001,output_tokens:1,total_tokens:272002}}),false],[()=>({...answer(),model:'other'}),false],
  [()=>({...answer(),usage:{input_tokens:30,output_tokens:13,total_tokens:0}}),false],
  [()=>({...answer(),output:[]}),true],[()=>({...answer(),status:'incomplete'}),true],[()=>new Promise(r=>setTimeout(()=>r(answer()),160)),false]]){
   const x=fixture({respond,edit:p=>p.deadlineMs=100});
   await assert.rejects(run(x.params));assert.equal(x.calls.length,1);
   const op=x.operations()[0];assert.equal(op.costKnown,known);
   assert.equal(op.chargedMicros,known?14400:op.reservedMicros);
   assert.notEqual(op.outcome,'accepted');
 }
});
test('actual overrun retained in original store and further budget paused',async()=>{
 const x=fixture({respond:()=>({...answer(),usage:{input_tokens:200000,output_tokens:20,total_tokens:200020}})});
 await assert.rejects(run(x.params));
 const op=x.operations()[0];assert.equal(op.overReservation,true);assert.equal(x.rows.get(op.dailyPath).paused,true);
});
test('loss of accounting response blocks delivery and does not re-send',async()=>{
 const x=fixture();x.params.store.settle=async()=>{throw Error('offline')};
 await assert.rejects(run(x.params),/CREW_ACCOUNTING/);
 await assert.rejects(run(x.params));assert.equal(x.calls.length,1);
});
test('installed OpenAI SDK serializes exact HTTP body, header and endpoint, strips aggregate',async ()=>{
 const OpenAI=require('openai'),x=fixture(),seen=[];
 const client=new OpenAI({apiKey:'local-dummy',baseURL:'https://test.invalid/v1',fetch:async(url,opts)=>{
    seen.push([new URL(url).pathname,new Headers(opts.headers).get('openai-beta'),JSON.parse(opts.body)]);
    const a=answer();delete a.output_text;
    return Response.json(a);
 }});
 const y=await perform(approve(x.params),{client,store:x.params.store});
 assert.deepEqual(seen,[['/v1/responses','responses_multi_agent=v1',x.spec.body]]);
 assert.deepEqual(y.data,{ideas:[]});assert.equal(y.team.delegated,true);
});
