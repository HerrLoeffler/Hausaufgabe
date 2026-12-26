'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {createEuropeClient} = require('./client.cjs');
const OpenAI = require('openai');
const textModel = 'gpt-5.6-luna';
const speechModel = 'gpt-4o-mini-tts';
const approval = {project:'proj_synthetic', region:'Europe', zdr:true,
  text:[textModel], images:[textModel], speech:[speechModel]};
const url = 'https://eu.api.openai.com/v1';
const text = () => ({model:textModel,store:false,input:[{role:'user',content:'Fiktiv: 2+3'}]});
const image = () => ({...text(),input:[{role:'user',content:[
  {type:'input_image',image_url:'data:image/jpeg;base64,/9j/2Q==',detail:'high'}]}]});
const speech = () => ({model:speechModel,voice:'alloy',input:'Test',response_format:'mp3'});
function setup(policy=approval, status=200) {
  const calls=[];
  const client=createEuropeClient({OpenAI,apiKey:'synthetic',approval:policy,
    transport: async (target,init) => {
      calls.push({target:String(target),init});
      if(status!==200) return Response.json({error:{message:'unavailable'}},{status});
      if(String(target).endsWith('/speech')) return new Response(new Uint8Array(120));
      return Response.json({status:'completed',output:[{type:'message',content:[
        {type:'output_text',text:'{"answers":[],"lines":[]}'}]}]});
    }});
  return {client,calls};
}
for(const [name,request] of [
  ['Wilma',c=>c.responses.create({...text(),service_tier:'default',max_output_tokens:4500})],
  ['Remy',c=>c.responses.create({...text(),reasoning:{effort:'medium'}},{maxRetries:2})],
  ['Emmi',c=>c.responses.create({...text(),text:{format:{type:'json_object'}}},{timeout:240000})],
  ['Coco Bildbeschreibung',c=>c.responses.create(image(),{timeout:20000})],
  ['Audio',c=>c.audio.speech.create(speech())],
  ['Scanner',c=>c.withOptions({baseURL:url}).responses.create(image())]
]) test(name+' – SDK-Transport mit Testdaten',async()=>{
  const {client,calls}=setup();
  await request(client);
  assert.equal(calls.length,1);
  assert.equal(calls[0].target,url+(name==='Audio'?'/audio/speech':'/responses'));
  assert.equal(calls[0].init.redirect,'error');
  const headers=new Headers(calls[0].init.headers);
  assert.equal(headers.get('openai-project'),approval.project);
  assert.equal(headers.has('openai-organization'),false);
});
test('Keine unvollständige Freigabe und kein globaler Ersatzschlüssel',()=>{
  for(const delta of [{project:''},{zdr:false},{region:'Global'},{images:textModel}])
    assert.throws(()=>setup({...approval,...delta}),/EU-Freigabe/);
  assert.throws(()=>createEuropeClient({OpenAI,approval}),/EU-Freigabe/);
});
test('Bild und Sprache brauchen eine eigene Modellfreigabe',()=>{
  const {client,calls}=setup({...approval,images:[],speech:[]});
  assert.throws(()=>client.responses.create(image()),/EU-Freigabe/);
  assert.throws(()=>client.audio.speech.create(speech()),/EU-Freigabe/);
  assert.equal(calls.length,0);
});
test('Keine externen Bildquellen, Dateien, Sitzungen, Tools oder Zielwechsel',()=>{
  const {client,calls}=setup();
  for(const delta of [{store:true},{store:undefined},{model:'other'},{background:true},
      {tools:[]},{previous_response_id:'x'},{prompt_cache_retention:'24h'},
      {input:[{role:'user',content:[{type:'input_image',image_url:'https://example.org/1'}]}]},
      {input:[{role:'user',content:[{type:'input_file',file_id:'x'}]}]}])
    assert.throws(()=>client.responses.create({...text(),...delta}),/EU-Freigabe/);
  assert.throws(()=>client.withOptions({baseURL:'https://api.openai.com/v1'}),/EU-Freigabe/);
  assert.throws(()=>client.responses.create(text(),{fetchOptions:{}}),/EU-Freigabe/);
  assert.equal(calls.length,0);
});
for(const status of [307,403,429,503]) test('Kein Ausweichen bei '+status,async()=>{
  const {client,calls}=setup(approval,status);
  await assert.rejects(async()=>client.responses.create(text(),{maxRetries:2}));
  assert.deepEqual(calls.map(c=>c.target),[url+'/responses']);
});
