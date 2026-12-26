'use strict';
// Run only the reviewed SDK invocation expressions, never a cloud handler.
// Check the entire source hash before extracting any expression.
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { createHash } = require('node:crypto');
const { runInNewContext } = require('node:vm');
const assert = require('node:assert/strict');
const OpenAI = require('openai');
const { createEuropeClient } = require('./client.cjs');

const cases = [
  ['Wilma','reviewWilmaAnswers','lib/wilma/provider.mjs',17,17,'8d4008a05d1eefe79d6f056cc61e87f0cb29b8e6753aa360ec49cfb7f902817e'],
  ['Remy','processAiTestJob','index.js',193,197,'404cf038d9a5832fb3789a5c1b2c24248df8f8741b25f5e79fd544dba43dcf15'],
  ['Emmi','reviseWholeTest','main.js',398,417,'f38a6667a35a3926454d6a0eb8e082edf1d4aa75e1aa2b37aab32e7f33bea023'],
  ['Coco','cocoSupport','main.js',275,278,'483b469a99dd55dd247c08cdb208c7492c3425b596d62838726fea3d4aae4cbf'],
  ['Audio','generateQuestionAudio','lib/audio-flow.js',20,26,'29ba0a45164c85c23b5dab7f3d69196ff972a15439fb5bfd2614b4334249ffc1'],
  ['Scanner','recognizeScanPage','scan-recognition.js',14,14,'975533de2be0cf26d0327bdb174e7658a75cd4cd93c112cc084d01e8bcef7275']
];
const sha = data => createHash('sha256').update(data).digest('hex');
const read = file => readFileSync(file, 'utf8');
const model = 'gpt-5.6-luna';
const audio = 'gpt-4o-mini-tts';
const text = () => 'Fiktives Beispiel';
const schema = {type:'object',properties:{}};
const bytes = Buffer.from([255,216,255,217]); // placeholder, no actual image
const image = 'data:image/jpeg;base64,'+bytes.toString('base64');

async function run(manifest, sources) {
  const units = JSON.parse(read(manifest));
  for (const [name,unit,file,start,end,digest] of cases) {
    const id = units[unit].archive;
    assert.match(id,/^[a-f0-9]{64}$/);
    const dir = join(sources,id);
    const source = read(join(dir,file));
    assert.equal(sha(source),digest,name+' – Quelle erneut prüfen');
    assert.equal(sha(read(join(dir,'lib/openai-client.js'))),
      '01d256814c8bdb39a2a0e6a206cad2fbba96949b59e8857c4b85eb67b4b44180');
    const constants = read(join(dir,'lib/constants.js'));
    assert.ok(constants.includes(name==='Audio'?audio:model));
    const expression = source.split('\n').slice(start-1,end).join('\n').split('await ')[1].replace(/;\}?\s*$/, '');
    const sent=[];
    const client = createEuropeClient({OpenAI, apiKey:'synthetic',
      approval:{region:'Europe',zdr:true,project:'proj_synthetic',text:[model],images:[model],speech:[audio]},
      transport:async (url,options)=>{
        sent.push({target:String(url),body:JSON.parse(options.body),redirect:options.redirect});
        return name==='Audio' ? new Response(new Uint8Array(120)) : Response.json({status:'completed',output:[]});
      }});
    await runInNewContext(expression,{
      client,getOpenAI:()=>client,requestStructured:(send,body)=>send(body),
      model,TEXT_MODEL:model,AUDIO_MODEL:audio,system:text(),task:{answers:[]},
      constrained:schema,essaySystemPolicy:text,systemPrompt:text(),userPrompt:text(),content:[],
      schemaName:'synthetic',schema,WHOLE_TEST_REVISION_SYSTEM:text(),clean:{},feedbackMemory:{},
      wholeTestRevisionPrompt:text,learningPrompt:text,wholeTestRevisionSchema:()=>schema,
      image,bytes,extra:false,voice:'alloy',script:text()
    },{timeout:1500,contextCodeGeneration:{strings:false,wasm:false}});
    assert.equal(sent.length,1);
    const [call]=sent;
    assert.equal(call.redirect,'error');
    assert.equal(call.target,'https://eu.api.openai.com/v1/'+(name==='Audio'?'audio/speech':'responses'));
    if(name!=='Audio') assert.equal(call.body.store,false);
    if(['Scanner','Coco'].includes(name)) assert.ok(JSON.stringify(call.body.input).includes(image));
    console.log(name,unit,id.slice(0,12),'OK (offline)');
  }
}
run(...process.argv.slice(2)).catch(err=>{console.error(err.message);process.exitCode=1;});
