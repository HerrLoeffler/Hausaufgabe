'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const quick=require('./mapping-quick-run.cjs');
const {batches,fixture}=require('./mapping-fastcheck.mjs');

function fakeDb(){
 const saved=new Map();
 const snap=path=>({exists:saved.has(path),data:()=>structuredClone(saved.get(path))});
 const db={doc:path=>({path,get:async()=>snap(path),set:async d=>saved.set(path,structuredClone(d))}),
   getAll:async(...refs)=>refs.map(r=>snap(r.path)),
   runTransaction:async fn=>fn({get:async r=>snap(r.path),create:(r,d)=>{if(saved.has(r.path))throw Error('already exists');saved.set(r.path,structuredClone(d));}})};
 return {db,saved};
}
function response(request){
 const inputs=JSON.parse(request.input[1].content).inputs;
 return {status:'completed',output_text:JSON.stringify({results:inputs.map(x=>{
  const c=fixture(x.id);return {...c,pairs:c.pairs.map(([left,right])=>({left,right}))};})})};
}
test('fixed batches, private labels and bounded request design',()=>{
 const batch=batches()[0], req=quick.requestFor(batch);
 assert.equal(req.store,false);
 assert.equal(req.max_output_tokens,2200);
 const input=JSON.parse(req.input[1].content);
 assert.equal(input.inputs.length,5);
 assert.equal(input.inputs.some(x=>x.pairs||x.expectedKind),false);
 assert.equal(quick.LIMIT_MICROS,20000);
});
test('status is free, synthetic operator starts once and receives safe stored results',async()=>{
 const {db,saved}=fakeDb(),uid='gc-visual255-e2e';let calls=0;
 const providerCall=async ({customRequest})=>{calls++;return response(customRequest);};
 assert.equal((await quick.handle({db,uid,data:{action:'trainingQuickStatus'}},{providerCall})).status,'not-started');
 await assert.rejects(quick.handle({db,uid:'other',data:{action:'trainingQuickRun',batchIndex:0}},{providerCall}),/Testkonto/);
 const result=await quick.handle({db,uid,data:{action:'trainingQuickRun',batchIndex:0}},{providerCall});
 assert.equal(result.batches[0].status,'screened');
 assert.equal(result.batches[0].rows.length,5);
 assert.doesNotMatch(JSON.stringify(result),/"solution"|"edges"|"pairs"/);
 assert.equal(result.batches[0].rows[0].state,'machine-pass');
 await quick.handle({db,uid,data:{action:'trainingQuickRun',batchIndex:0}},{providerCall});
 assert.equal(calls,1);
 assert.equal(saved.get('taskLearningRuns/'+quick.RUN_ID).limitMicros,quick.LIMIT_MICROS);
});
test('unusable completed response becomes terminal, unknown calls are not retried by the adapter',async()=>{
 const {db}=fakeDb(),uid='gc-visual255-e2e';let calls=0;
 const providerCall=async()=>{calls++;return {status:'completed',output_text:'{}'};};
 const input={db,uid,data:{action:'trainingQuickRun',batchIndex:0}};
 assert.equal((await quick.handle(input,{providerCall})).batches[0].status,'invalid-response');
 await quick.handle(input,{providerCall});assert.equal(calls,1);
 await assert.rejects(quick.handle({...input,data:{action:'trainingQuickRun',batchIndex:4}},{providerCall}),/Paket/);
});
