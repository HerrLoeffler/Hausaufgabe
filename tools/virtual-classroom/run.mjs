/** Offline companion to Gate E. Real client, handlers, marking and export.
 * Synthetic storage & transport only. No account, endpoint or credentials. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash, webcrypto } from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { assertReceiptMatches } from '../../assessment-receipt-check.mjs';
import { checkTeachers } from './teachers.mjs';

const root = new URL('../../', import.meta.url);
const read = file => readFileSync(new URL(file, root),'utf8');
const fixtureFile = fileURLToPath(new URL('assessment-functions/test/security-audit-behavior.test.js',root));
const source = read('assessment-functions/test/security-audit-behavior.test.js');
const end = source.indexOf('\ntest(');
assert.ok(end > 0 && !process.env.GC_ASSESSMENT_SOURCE, 'Use the checked out assessment fixture only');
const fixture = vm.compileFunction(source.slice(0,end)+'\nreturn fixture;', ['require','__dirname'])(
  createRequire(fixtureFile),fileURLToPath(new URL('assessment-functions/test/',root)));
const client = read('secure-assessment-client.js').replace(/^import .*;\s*/m,'')
  .replace('export function createSecureAssessmentClient','function createSecureAssessmentClient');
const draft = read('secure-draft-persistence.js');
const storage = () => {
  const values = new Map();
  return {getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,String(v)),
    removeItem:k=>values.delete(k), key:i=>[...values.keys()][i], get length(){return values.size;}};
};

function device(f) {
  const disk = storage();
  let queue=Promise.resolve();
  const locks={request(_key,fn){const job=queue.then(fn); queue=job.catch(()=>{}); return job;}};
  return (session=storage())=>{
    const hooks={}, fault={};
    const context={localStorage:disk,sessionStorage:session,crypto:webcrypto,btoa,navigator:{locks},
      getFunctions:()=>({}),httpsCallable:(_,name)=>async data=>{
        const submit=name==='submitAssessmentAttempt';
        const offline=()=>Object.assign(Error('simuliert'),{code:'unavailable'});
        if(fault.offline)throw offline();
        const response=await f.exports[name](f.request(data));
        if(submit&&fault.loseReply){fault.loseReply=false; throw offline();}
        return {data:response};
      }};
    const api=vm.runInNewContext(client+'\ncreateSecureAssessmentClient({})',context);
    function loadDraft(){
      vm.runInNewContext(draft,{...context,URLSearchParams,queueMicrotask,
        location:{search:'?test='+f.quizId},addEventListener:(k,fn)=>hooks[k]=fn,
        document:{getElementById:()=>null,addEventListener(){}}});
    }
    return {api,session,hooks,fault,loadDraft};
  };
}

const f=fixture(), id=f.quizId, prefix='quizzes/'+id+'/';
f.docs.set(prefix+'questions/q2',{id:'q2',position:2,type:'number',text:'Ein Halb als Dezimalzahl',points:2,numericAnswer:0.5});
const rows=[], submissions=[], devices=[], startIds=new Set();
const cases=['Normaler Ablauf','WLAN vor Versand getrennt','Bestätigung verloren','Doppelklick mit Transaktionswiederholung',
 'Tab schließen und Entwurf laden','Personenwechsel und alter Tab','Neue Person am selben Gerät',
 'Zeitlimit verlängert','Automatische Abgabe','Erneuter Einstieg nach Abgabe'];
const label = i=>'Probe '+String(i+1).padStart(2,'0');
const results=()=>[...f.docs.keys()].filter(k=>k.startsWith(prefix+'submissions/'));
for(let i=0;i<30;i++){
  const n=i%10;
  const open=n===6?devices[i-1]:device(f);
  devices.push(open);
  let page=open();
  await page.api.getInfo(id);
  const started=await page.api.start(id,label(i)), key=started.attemptId;
  assert.ok(key && !startIds.has(key));startIds.add(key);
  const path=prefix+'submissions/'+key;
  assert.equal(f.docs.has(path),false);
  assert.equal(started.status,'running');
  assert.equal(JSON.stringify(started.paper).includes('numericAnswer'),false);
  const answers={q1:i%4===0?'3':'4',q2:i%3===0?'0':i%2?'0,5':'0.5'};
  const points=(i%4===0?0:1)+(i%3===0?0:2);
  const expectedGrade=[6,5,3,1][points];
  const submit=()=>page.api.submit(id,answers,{autoSubmitted:n===8});
  if(n===4){
    const draftKey='gradecrew_secure_answers:v1:'+id+':'+key;
    page.loadDraft();page.session.setItem(draftKey,JSON.stringify(answers));page.hooks.pagehide();
    page=open();page.loadDraft();
    assert.deepEqual(JSON.parse(page.session.getItem(draftKey)),answers);
    assert.equal((await page.api.resume(id)).attemptId,key);
  }
  if(n===7){
    const attempt=f.docs.get(prefix+'attempts/'+key);
    attempt.deadlineAt=f.now-31000;
    await assert.rejects(submit(),{code:'deadline-exceeded'});
    assert.equal(f.docs.has(path),false);
    attempt.deadlineAt=f.now+60000;
  }
  if(n===1||n===2){
    page.fault.offline=n===1;page.fault.loseReply=n===2;
    await assert.rejects(submit(),{code:'unavailable'});
    assert.equal(f.docs.has(path),n===2);
    assert.notEqual(page.api.readSession(id).status,'submitted');
    page.fault.offline=true;
    await assert.rejects(page.api.beginNextParticipant(id,{expectedAttemptId:key}),{code:'unavailable'});
    page.fault.offline=false;
  }
  if(n===3)f.retryNextTransaction(async()=>assertReceiptMatches(await submit(),key));
  assertReceiptMatches(await submit(),key);
  if(n===9){
    page=open();
    const restored=await page.api.resume(id);
    assert.equal(restored.status,'submitted');assertReceiptMatches(restored,key);
  }
  const receipt=assertReceiptMatches(await page.api.getReceipt(id),key);
  assert.equal(receipt.totalPoints,points);assert.equal(receipt.grade,expectedGrade);
  assert.equal(Object.hasOwn(receipt,'solutions'),false);
  const doc=f.docs.get(path);
  assert.equal(doc.studentName,label(i));assert.equal(doc.grade,expectedGrade);
  assert.equal(doc.totalPoints,points);assert.equal(doc.autoSubmitted,n===8);
  assert.deepEqual({...doc.answers},answers);assert.equal(results().length,i+1);
  submissions.push(structuredClone(doc));
  if(n===5){
    const saved=JSON.stringify(doc), old=open();
    old.api.readSession(id);
    const next=await page.api.beginNextParticipant(id,{expectedAttemptId:key});
    assert.equal(next.session.attemptId,null);assert.equal(next.session.studentName,null);
    await assert.rejects(old.api.submit(id,answers),{code:'session-replaced'});
    await assert.rejects(open(old.session).api.resume(id),{code:'session-replaced'});
    assert.equal(JSON.stringify(f.docs.get(path)),saved);
  }
  rows.push({nummer:i+1,szenario:cases[n],punkte:points,note:expectedGrade});
}
assert.equal(startIds.size,30);assert.equal(results().length,30);
for(const s of submissions)assert.equal(JSON.stringify(f.docs.get(prefix+'submissions/'+s.attemptId)),JSON.stringify(s));
const teachers=await checkTeachers({f,submissions});
// A separate numeric benchmark for field mapping, not a reconstruction of any uploaded exam.
async function fieldCheck(){
  const test=fixture(),base='quizzes/'+test.quizId+'/', answers={};
  for(let n=1;n<=54;n++){
    const q='q'+n;
    test.docs.set(base+'questions/'+q,{id:q,position:n,type:'number',text:'Feld '+n,
      numericAnswer:n,points:n<=50?0.5:1});
    answers[q]=String(n===37?0:n);
  }
  const open=device(test), initial=open();
  const start=await initial.api.start(test.quizId,'Zusatzprobe');
  const reload=open();
  assert.equal((await reload.api.resume(test.quizId)).attemptId,start.attemptId);
  const receipt=assertReceiptMatches(await reload.api.submit(test.quizId,answers),start.attemptId);
  const saved=test.docs.get(base+'submissions/'+start.attemptId);
  assert.deepEqual({...saved.answers},answers);
  assert.equal(Object.keys(saved.grading).length,54);
  assert.equal(saved.maxPoints,29);assert.equal(receipt.totalPoints,28.5);
  assert.equal(saved.grading.q37.autoPoints,0);
  return {felder:54,max:saved.maxPoints,punkte:receipt.totalPoints};
}
const zusatzprobe=await fieldCheck();
const hashes=Object.fromEntries(['secure-assessment-client.js','secure-draft-persistence.js',
  'assessment-functions/lib/secure-lifecycle.js','assessment-functions/lib/assessment-core.js',
  'functions/lib/wilma/decision.mjs','school-class-export.mjs'].map(k=>[k,createHash('sha256').update(read(k)).digest('hex')]));
console.log(JSON.stringify({modus:'offline',zusatzprobe,teilnahmen:startIds.size,abgaben:results().length,
  szenarien:cases.length,lehrkraft:teachers,klasse:rows,quellen:hashes},null,2));
