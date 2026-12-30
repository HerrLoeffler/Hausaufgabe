import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {watchTrial,isTrialCode,allowScan} from './trial-wilma.mjs';
const {JSDOM}=createRequire(import.meta.url)(process.env.JSDOM_PATH||'jsdom');
const dom=new JSDOM('<body></body>');
globalThis.document=dom.window.document;
const row=id=>({id,attemptId:id,answers:{q:'Der Funt'},status:'submitted',scanBindings:{q:{version:1,revision:'r',pages:['p'],pageSources:['ocr']}}});
function setup(){
 let ok=true;const calls=[],panel=document.createElement('main');
 const watcher=watchTrial({panel,authorized:()=>ok,review:async(...a)=>calls.push(a),feedback:()=>{}});
 const arm=()=>panel.querySelector('button').click();
 const server=rows=>watcher.render(rows,true);
 return {watcher,panel,calls,arm,server,logout:()=>{ok=false}};
}
test('only new confirmed server submission after teacher choice and never twice',()=>{
 const f=setup();f.watcher.render([]);assert(!f.panel.firstChild);
 const a=row('A'),b=row('B');f.server([a]);f.arm();f.watcher.render([a,b]);assert.equal(f.calls.length,0);
 f.server([a,b]);f.server([a,b,row('C')]);assert.deepEqual(f.calls,[['B','q','r']]);
});
for(const k of ['cancel','unreadable','other owner','manual','multiple','unmounted','draft'])test(k+' must not start Wilma',()=>{
 const f=setup(),a=row('A');f.server([]);f.arm();
 if(k==='cancel')f.arm();if(k==='other owner')f.logout();if(k==='unmounted')f.watcher.stop();
 if(k==='unreadable')a.answers.q='[unleserlich]';if(k==='manual')a.scanBindings.q.pageSources=['manual'];
 if(k==='draft')a.status='running';
 f.server(k==='multiple'?[a,row('B')]:[a]);assert.equal(f.calls.length,0);
});
test('trial-specific Wilma spend guard, using compiled transaction fragment',async()=>{
 const code=process.env.TRIAL_CODE,pin=createHash('sha256').update(code).digest('hex');
 assert(await isTrialCode(code,pin));assert(!await isTrialCode('OTHER',pin));
 const src=readFileSync('build-review/reviewWilmaAnswers/lib/wilma/runtime.mjs','utf8');
 const block=src.slice(src.indexOf("if(projectId==='gradecrew-staging-2026'&&createHash"),src.indexOf('const previous=job.exists?job.data():null;'));
 assert(block.includes(pin));
 const run=new Function('createHash','tx','now','quote','data','task','db','uid','fail','projectId','return (async()=>{'+block+'})()');
 const docs=new Map([['_wilmaPilotPrivate/essay-trial-'+code,{enabled:true,syntheticOnly:true,ownerId:'owner',quizId:code,questionId:'q',expiresAt:Date.parse('2026-12-19')}],['quizzes/'+code+'/submissions/A',row('A')]]);
 const request=(maxMicros,uid='owner')=>run(createHash,{get:async k=>({data:()=>docs.get(k)}),set:(k,v)=>docs.set(k,v)},()=>Date.parse('2026-12-14'),{maxMicros},{quizId:code,questionId:'q',answerIds:['A']},{maximum:27,essayCriterionContract:{sourceMode:'scan-confirmed',criteria:Array(19)}},{doc:k=>k},uid,()=>{throw Error('denied')},'gradecrew-staging-2026');
 await assert.rejects(request(150000,'other'));
 await request(200000);await assert.rejects(request(400001));await request(190000);await assert.rejects(request(10000));
 assert.deepEqual(docs.get('_wilmaPilotPrivate/essay-review-'+code),{started:2,maxMicros:390000});
});
for(const variant of ['ok','changed','logged-out','already-enabled','wrong rubric'])test('saved draft '+variant,async()=>{
  let authorized=true;
  const calls=[],question={id:'q',type:'text',answerFormat:'essay',scanMode:'extend',points:27,essayRubric:{criteria:Array(variant==='wrong rubric'?18:19)}};
  const go=()=>allowScan({sourceHash:async()=>'a'.repeat(64),current:()=>authorized,question,call:async data=>{
    calls.push(data);
    if(variant==='logged-out')authorized=false;
    return {version:1,questionId:'q',revision:2,sourceHash:(variant==='changed'?'b':'a').repeat(64),enabled:data.enabled||variant==='already-enabled'};
  }});
  if(['ok','already-enabled'].includes(variant))await go();else await assert.rejects(go());
  assert.equal(calls.length,variant==='ok'?2:variant==='wrong rubric'?0:1);
  if(calls.length===2)assert.deepEqual(calls[1],{action:'configure',confirm:true,enabled:true,expectedSourceHash:'a'.repeat(64)});
});
