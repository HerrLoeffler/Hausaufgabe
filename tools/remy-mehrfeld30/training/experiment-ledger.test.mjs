import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm,writeFile,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {record,snapshot,createRun} from './experiment-ledger.mjs';
const seed={id:'BIO-01',subject:'Biologie',family:'wirbeltiergruppen',cohort:'development'};
const initial=()=>createRun('probe-01',[seed,{id:'BIO-02',subject:'Biologie',family:'verhalten',cohort:'holdout'}]);
const generated={id:'gen-1',kind:'candidate',caseId:seed.id,revision:'q1',recipeVersion:'recipe-1',signature:{objective:'Wirbeltiere ordnen',material:'Pinguin Lachs Molch',interaction:'Zuordnung'}};
const visual={id:'judge-1',kind:'verdict',caseId:seed.id,revision:'q1',criterion:'visual',reviewer:'visual-a',state:'fail',severity:'critical',evidence:'Pinguin steht nur in der Fußliste.'};
const p=e=>structuredClone(e);
test('idempotent receipts, stale evidence stays visible and revisions do not increase unique count',()=>{
  let s=initial();
  s=record(s,generated);
  assert.strictEqual(record(s,p(generated)),s);
  assert.throws(()=>record(s,{...generated,recipeVersion:'different'}),/different/);
  s=record(s,visual);
  assert.deepEqual(snapshot(s).latest.map(x=>[x.caseId,x.decision]),[[seed.id,'blocked']]);
  s=record(s,{...generated,id:'gen-2',revision:'q2'});
  assert.equal(snapshot(s).unique,1);
  assert.equal(snapshot(s).modelCalls,0);
  assert.equal(snapshot(s).judgments,1);
  assert.equal(snapshot(s).latest[0].decision,'pending');
  assert.throws(()=>record(s,{...visual,id:'late'}),/Stale/);
  assert.throws(()=>record(s,{...generated,id:'gen-3'}),/already/);
  assert.throws(()=>record(s,{...generated,id:'gen-4',revision:'q4',signature:{...generated.signature,material:'Andere Tierkarten'}}),/New task identity/);
  assert.equal(snapshot(JSON.parse(JSON.stringify(s))).latest[0].revision,'q2');
});
test('equivalent normalized signatures across cases do not count as additional tasks; holdout families stay separate',()=>{
  let s=record(initial(),generated);
  s=record(s,{...generated,id:'gen-2',caseId:'BIO-02',signature:{...generated.signature,material:' PINGUIN   Lachs Molch '}});
  assert.equal(snapshot(s).unique,1);
  assert.equal(snapshot(s).duplicates,1);
  assert.deepEqual(snapshot(s).developmentCaseIds,['BIO-01']);
  assert.throws(()=>createRun('leak',[seed,{...seed,id:'BIO-02',cohort:'holdout'}]),/family/);
});
test('only evidenced and balanced comparisons can enter the timeline as an accepted change',()=>{
  const entry={id:'change-1',kind:'comparison',baseline:'r1',candidate:'r2',scope:['BIO-01'],before:1,after:1,regressions:0,critical:0,evidence:'Same input and measurement.'};
  let s=record(initial(),entry);
  assert.equal(snapshot(s).comparisons[0].decision,'keep-baseline');
  s=record(s,{...entry,id:'change-2',baseline:'r2',candidate:'r3',before:0,after:1});
  assert.equal(snapshot(s).comparisons[1].decision,'candidate-for-holdout');
  assert.throws(()=>record(s,{...entry,id:'change-3',scope:['BIO-02']}),/development/);
  assert.throws(()=>record(s,{...entry,id:'change-4',after:2}),/comparison/);
});
test('filesystem journal survives restart, rejects a competing writer and does not double-apply a receipt',async()=>{
 const {appendToFile,initFile}=await import('./experiment-journal.mjs');
 const dir=await mkdtemp(join(tmpdir(),'remy-ledger-'));
 try{
   const file=join(dir,'run.json');
   await initFile(file,initial());
   await assert.rejects(initFile(file,initial()),/EEXIST/);
   await appendToFile(file,generated);
   await appendToFile(file,generated);
   assert.equal(JSON.parse(await readFile(file,'utf8')).events.length,1);
   await mkdir(file+'.lock');
   await assert.rejects(appendToFile(file,visual),/locked/);
   await rm(file+'.lock',{recursive:true});
   await appendToFile(file,visual);
   assert.equal(snapshot(JSON.parse(await readFile(file,'utf8'))).judgments,1);
 }finally{await rm(dir,{recursive:true,force:true});}
});


test('mixed calibration manifest is balanced by subject and separates hidden families',async()=>{
 const {wishes,createMixedRun}=await import('./mixed-experiment.mjs');
 assert.equal(wishes.length,30);
 assert.equal(new Set(wishes.map(w=>w.request)).size,30);
 for(const subject of new Set(wishes.map(w=>w.subject))){
  assert.equal(wishes.filter(w=>w.subject===subject&&w.cohort==='development').length,3);
  assert.equal(wishes.filter(w=>w.subject===subject&&w.cohort==='holdout').length,2);
 }
 const run=createMixedRun(), metrics=snapshot(run);
 assert.equal(metrics.developmentCaseIds.length,18);
 assert.equal(metrics.unique,0);
 assert.equal(metrics.modelCalls,0);
 assert.equal(wishes.find(w=>w.id==='NT-01').expected,'zuordnung');
 assert.equal(wishes.find(w=>w.id==='NT-05').expected,'tabellenfrage');
});
