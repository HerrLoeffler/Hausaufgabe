'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {select,build,profiles}=require('./roles.cjs');
const {decode,send}=require('./responses.cjs');
const {source,job,answer}=require('./fixtures.cjs');

test('only synthetic stage scope and role-specific tasks qualify',()=>{
  for (const kind of ['oskar','remy','emmi']) assert.equal(select(job(kind)).role,kind);
  for (const role of ['coco','wilma','central','__proto__','unlisted']) assert.equal(select({...job(),role}),null);
  for (const project of ['hausaufgabe-40294','hausaufgabe-staging',undefined])assert.equal(select({...job(),project}),null);
  for(const op of ['learnTen','judge','release','reset','pupilSubmit'])assert.equal(select({...job(),op}),null);
  for(const bad of [{count:2},{offset:10},{count:21},{hasMedia:true},{recipe:true},{difficult:false,goals:1,variant:false}])assert.equal(select({...job('remy'),...bad}),null);
  for(const bad of [{editable:1},{whole:false},{op:'patch'}])assert.equal(select({...job('emmi'),...bad}),null);
  assert.equal(select({...job(),op:'investigate'}).role,'oskar');
  assert.equal(select({...job('remy'),difficult:false,goals:1,variant:true}).role,'remy');
});
test('keeps strict schema and messages, strips unrelated settings, buckets 6 perspectives into 3',()=>{
  const orig=source('oskar'), copy=structuredClone(orig);
  const a=build(job(),orig), b=build(job(),orig,'single');
  assert.deepEqual(orig,copy);
  assert.deepEqual(a.body.text,orig.text);
  assert.equal(a.body.store,false);
  assert.equal(a.body.model,'gpt-6.3-astra');
  assert.equal(a.body.multi_agent.max_concurrent_subagents,3);
  assert.equal(a.body.input.at(-1).content,b.body.input.at(-1).content);
  assert.equal(a.body.max_output_tokens,b.body.max_output_tokens);
  assert.equal(b.body.multi_agent,undefined);
  assert.notEqual(a.scope,b.scope);
  for(const key of ['tools','previous_response_id','temperature','max_tool_calls','metadata','stream'])assert.equal(a.body[key],undefined);
  assert.equal(profiles.oskar.length,3);
  assert.throws(()=>build(job(),source('emmi')));
  assert.throws(()=>build(job(),{...orig,input:[orig.input[0],{role:'user',content:[{type:'input_image'}]}]}));
  assert.throws(()=>build(job(),orig,'auto'));
});
test('HTTP beta only on team path, strict root final, intermediate text never parsed',async()=>{
  const spec=build(job(),source()),payload=answer();
  let called=0;
  const raw=await send(spec,{responses:{create:async(body,opts)=>{
    called++;
    assert.equal(opts.headers['OpenAI-Beta'],'responses_multi_agent=v1');
    assert.equal(opts.maxRetries,0);
    assert.deepEqual(body,spec.body);
    return payload;
  }}},AbortSignal.timeout(1000));
  const result=decode(spec,raw);
  assert.deepEqual(result.data,{ideas:[]});
  assert.equal(result.spawns,1);
  assert.equal(result.delegated,true);
  assert.equal(called,1);
  assert.equal(JSON.stringify(result).includes('interne'),false);
  const single=build(job(),source(),'single');
  const simple=answer(false);
  assert.equal(decode(single,simple).spawns,0);
  assert.throws(()=>decode(single,payload));
});
test('misleading aggregate, multiple finals, refusals, unexpected actions and incomplete responses fail closed',()=>{
 const spec=build(job(),source()),a=answer(),final=a.output.at(-1);
 for(const patch of [{status:'incomplete'},{model:'unapproved'},{output:[]},{output:[final,final]},{output:[{...final,phase:'commentary'}]},
  {output:[{...final,content:[{type:'refusal'}]}]},{output:[{type:'function_call'},final]},
  {output:[{...final,content:[{type:'output_text',text:'not JSON'}]}]}])assert.throws(()=>decode(spec,{...a,...patch}));
 const x=decode(spec,{...a,output:[final]});
 assert.equal(x.delegated,false);
 assert.equal(x.spawns,0);
});
test('only a completed child linked by name to its own root acknowledgement proves delegation',()=>{
 const spec=build(job(),source());
 for(const mutate of [
  a=>a.output[1].call_id='unrelated',a=>a.output[1].output=[],
  a=>a.output[1].action='wait_agent',a=>a.output[2].agent.agent_name='/root/anderer',
  a=>a.output[2].role='user',a=>a.output[2].phase='commentary',
  a=>a.output[1].output=[{type:'output_text',text:'not JSON'}],
  a=>a.output[1].output=[{type:'output_text',text:'{"error":"not created"}'}]
 ]){
  const a=answer();mutate(a);
  assert.equal(decode(spec,a).delegated,false);
 }
});
