'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const {transfer,publicTask,check,families}=require('./transfer.cjs');

const archive=process.env.OSKAR_ARCHIVE||path.resolve(__dirname,'../../../artifacts/oskar-project-0b9f576c/rounds/candidate/remyMehrfeld30Review.private.zip');
const member='tools/remy-mehrfeld30/training/studio-core.cjs';
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'oskar-transfer-'));
process.on('exit',()=>fs.rmSync(temp,{recursive:true,force:true}));
const core=path.join(temp,'studio-core.cjs');
fs.writeFileSync(core,execFileSync('unzip',['-p',archive,member]));
const G=require(core);
const plans=[...G.discovery.examples().plans,G.creative.seed('data')];

test('real candidate exposes exactly the eleven transfer families',()=>{
 assert.deepEqual([...new Set(plans.map(plan=>plan.kind))].sort(),families.slice().sort());
 assert.equal(plans.length,11);
});

test('each family creates deterministic, separately gradable cross-subject tasks',()=>{
 const keys=['from','to','question','material','answer','method','limit'];
 for(const plan of plans){
  for(const seed of [0,7,23,61,99]){
   const result=transfer(G,plan,seed);
   assert.deepEqual(Object.keys(result),keys,plan.kind);
   assert.deepEqual(transfer(G,plan,seed),result,plan.kind+' deterministic');
   assert.ok(result.from.includes(' · ')&&result.to.includes(' · '),plan.kind);
   assert.notEqual(result.from,result.to,plan.kind);
   assert.match(result.answer,/^Lehrkraftlösung: \S/,plan.kind);
   assert.doesNotMatch(result.question+' '+result.material,/Lehrkraftlösung|\bLösung\b|\bAntwort\b/i,plan.kind);
   const visible=publicTask(result);
   assert.equal(Object.hasOwn(visible,'answer'),false,plan.kind);
   assert.doesNotMatch(JSON.stringify(visible),/Lehrkraftlösung/,plan.kind);
   assert.equal(check(result,result.answer.slice('Lehrkraftlösung: '.length)),true,plan.kind);
   assert.equal(check(result,'unbegründeter Versuch'),false,plan.kind);
  }
 }
});

test('the second task keeps the sampled values and units instead of inventing a loose analogy',()=>{
 const byKind=Object.fromEntries(plans.map(plan=>[plan.kind,plan]));
 const atoms=G.creative.sample(byKind.atoms,7).student.facts;
 const atomTask=transfer(G,byKind.atoms,7);
 assert.match(atomTask.material,new RegExp('Lager: '+atoms.x+' Teile A und '+atoms.y+' Teile B'));
 assert.match(atomTask.material,new RegExp(atoms.a+' Teile A und '+atoms.b+' Teile B'));
 const lever=G.creative.sample(byKind.lever,7).student.facts;
 const leverTask=transfer(G,byKind.lever,7);
 assert.match(leverTask.material,new RegExp(lever.left+' N'));
 assert.match(leverTask.material,new RegExp(lever.l+' m'));
 const data=G.creative.sample(byKind.data,7).student.facts;
 const dataTask=transfer(G,byKind.data,7);
 for(const amount of data.amounts)assert.match(dataTask.material,new RegExp('\\b'+amount+'\\b'));
 assert.match(dataTask.answer,new RegExp(' '+data.unit.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'$'));
});

test('unsupported plans, broken cores and invalid seeds fail before producing a pupil task',()=>{
 assert.throws(()=>transfer(G,G.creative.seed('cube'),0),/Aufgabenfamilie/);
 assert.throws(()=>transfer({},plans[0],0),/Aufgabenmodell/);
 assert.throws(()=>transfer(G,plans[0],-1),/Seed/);
 assert.throws(()=>transfer(G,plans[0],1.5),/Seed/);
 assert.throws(()=>publicTask({}),/Transfer/);
 assert.equal(check(transfer(G,plans[0],0),null),false);
});
