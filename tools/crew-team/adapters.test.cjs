'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {source,job,answer}=require('./fixtures.cjs');
const {fixture}=require('./test-support.cjs');
const {draft,remy,emmi,labResult}=require('./adapters.cjs');
const {approve}=require('./runtime.cjs');
const {select}=require('./roles.cjs');
test('adapters distinguish standard, complex, batch, media and locked work',()=>{
 const input={count:6,learningGoals:['a','b'],imageMode:'none',audioMode:'none'};
 const project=job().project;
 assert.equal(select(remy(input,0,false,false,project)).role,'remy');
 for(const args of [[input,10,false,false],[input,0,true,false],[input,0,false,true],[{...input,freeDreisatzRelation:'direct'},0,false,false]])assert.equal(select(remy(...args,project)),null);
 const clean={test:{questions:[{}, {}, {},{locked:true}]}};
 assert.equal(select(emmi(clean,project)).role,'emmi');
 clean.test.questions[0].locked=true;assert.equal(select(emmi(clean,project)),null);
});
test('draft keeps existing structured path unchanged when team disabled',async()=>{
 const x=fixture();let prior=0;
 const exec=draft({ctx:x.params.ctx,uid:x.params.uid,getClient:()=>x.params.client,db:x.db,env:{}},(make,params)=>{prior++;return make(params)});
 assert.equal(await exec(()=>42,source()),42);
 assert.equal(prior,1);assert.equal(x.calls.length,0);
});
test('Oskar converts a verified response back to the existing structured format without child text',async()=>{
 const x=fixture();
 const a=await labResult(approve(x.params),{db:x.db,client:x.params.client});
 assert.equal(a.output_text,'{"ideas":[]}');
 assert.equal(a.team.delegated,true);
 assert.equal(a.costMicros,14400);assert.equal(x.calls.length,1);
});
test('Oskar received malformed content is billed and rejected, unknown status stays unknown',async()=>{
 for(const bad of [{output:[]},{usage:null}]){
  const x=fixture({respond:()=>({...answer(),...bad})});
  const result=await labResult(approve(x.params),{db:x.db,client:x.params.client});
  if(bad.output)assert.equal(result.costMicros,14400);else assert.equal(result,null);
  assert.ok(!result?.output_text);
 }
});
