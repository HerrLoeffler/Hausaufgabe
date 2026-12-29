import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {models as first} from '../raum.mjs';
import {models as last} from '../probe.mjs';
import {execute} from '../kern.mjs';
import handle from './author.cjs';
import {execute as remote} from './remote.mjs';

const stage='gradecrew-staging-2026', uid='synthetic';
const previous=process.env.GCLOUD_PROJECT;
process.env.GCLOUD_PROJECT=stage;
after(()=>{if(previous===undefined) delete process.env.GCLOUD_PROJECT; else process.env.GCLOUD_PROJECT=previous});
class HttpsError extends Error {
  constructor(code,msg){super(msg);this.code=code}
}
function fixture(request) {
  const docs={
    ['users/'+uid]:{status:'active',role:'teacher'},
    ['remyMehrfeld30Access/'+uid]:{enabled:true},
    'aiRouting/remy-labor-autopilot-v1':{uid,version:1,status:'complete',phase:'end'}
  };
  const seen=[];
  const db={
    projectId:stage,
    doc:path=>path,
    runTransaction(fn,opts){
      assert.deepEqual(opts,{readOnly:true});
      return fn({async get(path){seen.push(path);return {data:()=>docs[path]}}});
    }
  };
  const payload={
    db,owner:{path:'remyMehrfeld30Reviewers/'+uid},uid,canReview:()=>true,HttpsError,
    data:{action:'oskarWerkbank',request}
  };
  return {payload,docs,seen};
}
const call=request=>handle(fixture(request).payload, execute);

test('Nur die bestehende Projektlehrkraft kommt zur Autorenprobe',async()=>{
  for(const change of [
    f=>f.payload.uid='',
    f=>f.payload.owner.path+='-other',
    f=>f.payload.db.projectId='wrong',
    f=>f.payload.canReview=()=>false,
    f=>f.docs['users/'+uid].role='student',
    f=>f.docs['users/'+uid].role='admin',
    f=>f.docs['users/'+uid].status='disabled',
    f=>f.docs['remyMehrfeld30Access/'+uid].enabled=false,
    f=>delete f.docs['remyMehrfeld30Access/'+uid],
    f=>delete f.docs['aiRouting/remy-labor-autopilot-v1'],
    ...Object.entries({version:2,uid:'other',active:false,enabled:false,workshopEnabled:false,phase:'start',status:'running'})
      .map(([k,v])=>f=>{f.docs['aiRouting/remy-labor-autopilot-v1'][k]=v})
  ]) {
    const f=fixture({op:'list'}); change(f);
    let called=false;
    await assert.rejects(handle(f.payload,()=>{called=true}),{code:'permission-denied'});
    assert.equal(called,false);
  }
  process.env.GCLOUD_PROJECT='other';
  try {await assert.rejects(call({op:'list'}),{code:'permission-denied'})}
  finally {process.env.GCLOUD_PROJECT=stage}
});

test('Nur der eng beschränkte Auftrag gelangt zum Kern',async()=>{
  const f=fixture({op:'list'});
  const data=await handle(f.payload,(...args)=>{assert.deepEqual(args,[{op:'list'}]);return ['ok']});
  assert.deepEqual(data,['ok']);
  assert.deepEqual(f.seen,Object.keys(f.docs));
  for (const change of [
    d=>d.action='generateRecipe',d=>d.uid='other',d=>d.request.op='approve',
    d=>d.request.op='wish',d=>d.request.owner='other',d=>d.request={op:'check',confirm:true},
    d=>d.request={op:'open',seed:20,id:'plural'},
    d=>d.request={op:'score',id:'plural',seed:0,revision:'abc',answer:'ö'.repeat(2048)}
  ]) {
    const invalid=fixture({op:'list'});change(invalid.payload.data);
    await assert.rejects(handle(invalid.payload,execute),{code:'invalid-argument'});
    assert.deepEqual(invalid.seen,[]);
  }
  await assert.rejects(handle(f.payload,()=>({x:{solution:'secret'}})),{code:'invalid-argument'});
  await assert.rejects(handle(f.payload,()=>{throw Error('private')}),{code:'invalid-argument',message:/^Ungültiger/});
});

test('Zehn Modelle und 200 serverseitig gebundene Aufgaben im echten Kern',async()=>{
  const models=[...first,...last];
  const list=await call({op:'list'});
  assert.equal(list.length,10);
  assert.deepEqual(list.map(m=>m.id),models.map(m=>m.id));
  const result=await call({op:'check'});
  assert.equal(result.reports.length,10);
  for (const {id,passed,signature} of result.reports) {
    assert.equal(passed,20);
    const model=models.find(x=>x.id===id);
    for(let seed=0;seed<20;seed++){
      const task=await call({op:'open',id,seed});
      assert.equal(task.revision,signature);
      assert.deepEqual(Object.keys(task).sort(),['data','id','prompt','revision','seed','source']);
      const score={op:'score',id,seed,revision:task.revision};
      const {solution,partial}=model.make(seed);
      assert.equal((await call({...score,answer:solution})).points,2);
      assert.equal((await call({...score,answer:partial})).points,1);
      await assert.rejects(call({...score,answer:solution,revision:'obsolete'}),{code:'invalid-argument'});
    }
  }
});

test('Kein Firebase-Import und keine automatische Ausweichverbindung auf fremdem Ursprung',async()=>{
  const old=globalThis.location;
  try {
    globalThis.location={origin:'https://test.invalid'};
    await assert.rejects(remote({op:'list'}),/Staging-Labor/);
  } finally {if(old===undefined)delete globalThis.location;else globalThis.location=old}
});

test('Browserbrücke bindet den bestehenden Aufruf und verwirft Antworten nach Kontowechsel',async()=>{
  const {readFileSync}=await import('node:fs');
  const code=readFileSync(new URL('./remote.mjs',import.meta.url),'utf8');
  // Replace only the four browser imports in memory. Never contact an external service.
  let count=0;
  const isolated=code.replace(/import\('(?:https:\/\/www\.gstatic\.com\/firebasejs\/12\.4\.0\/firebase-(?:app|auth|functions)\.js|\.\.\/\.\.\/firebase-config\.js)'\)/g,
    ()=>{count++;return 'globalThis.fakeFirebase'});
  assert.equal(count,4);
  const old=globalThis.location;
  let notify, sent, switched=false, reloads=0;
  const auth={currentUser:{uid},authStateReady:async()=>{}};
  globalThis.location={origin:'https://'+stage+'.web.app',reload:()=>{reloads++}};
  globalThis.fakeFirebase={
    initializeApp:cfg=>cfg, firebaseConfig:{projectId:stage},
    getAuth:()=>auth,onAuthStateChanged:(_,fn)=>{notify=fn},
    getFunctions:(cfg,zone)=>{assert.equal(cfg.projectId,stage);assert.equal(zone,'europe-west1')},
    httpsCallable:(_,name)=>{
      assert.equal(name,'remyMehrfeld30Review');
      return async data=>{
        sent=data;
        if(switched){auth.currentUser={uid:'other'}; notify(auth.currentUser)}
        return {data:['private']};
      };
    }
  };
  try {
    const bridge=await import('data:text/javascript;base64,'+Buffer.from(isolated).toString('base64'));
    assert.deepEqual(await bridge.execute({op:'list'}),['private']);
    assert.deepEqual(sent,{action:'oskarWerkbank',request:{op:'list'}});
    switched=true;
    await assert.rejects(bridge.execute({op:'check'}),/Konto gewechselt/);
    assert.equal(reloads,1);
    await assert.rejects(bridge.execute({op:'list'}),/Konto gewechselt/);
    assert.equal(sent.request.op,'check');
  } finally {
    if(old===undefined)delete globalThis.location;else globalThis.location=old;
    delete globalThis.fakeFirebase;
  }
});
