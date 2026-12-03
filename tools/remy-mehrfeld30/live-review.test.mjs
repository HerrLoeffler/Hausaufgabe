import test from 'node:test';
import assert from 'node:assert/strict';
import {CRITERIA, evaluate, historical, progress} from './live-review.mjs';

const version='draft-7',recipeVersion='recipe-2';
const pass=(criterion,reviewer='a',extra={})=>({criterion,reviewer,version,state:'pass',evidence:'Konkreter Prüfbeleg',...extra});
const verdicts=()=>CRITERIA.flatMap(c=>Array.from({length:c.quorum},(_,i)=>pass(c.id,'pruefer-'+i)));
const transfer={criterion:'transfer',version:recipeVersion,state:'pass',evidence:'Separate verdeckte Fallfamilien geprüft'};
test('counts distinct authored versions separately from rechecks and holdout',()=>{
 const rows=[
  {id:'a',fingerprint:'one',authored:true,checks:1,decision:'pass'},
  {id:'a',fingerprint:'one',authored:true,checks:3,decision:'pass'},
  {id:'b',fingerprint:'one',authored:true,checks:2,decision:'blocked'},
  {id:'c',fingerprint:'two',authored:true,checks:4,decision:'review'},
  {id:'d',fingerprint:'three',authored:false,checks:1,decision:'pending'}];
 assert.deepEqual(progress(rows),{unique:2,checks:11,pass:0,blocked:1,review:1,pending:0});
});
test('needs independent verdicts and version-bound transfer, no majority overrides a blocker',()=>{
 const rows=verdicts();
 assert.equal(evaluate({version,recipeVersion,verdicts:rows,transfer}).state,'pass');
 assert.equal(evaluate({version,recipeVersion,verdicts:rows,transfer:null}).state,'pending');
 assert.equal(evaluate({version,recipeVersion:'other',verdicts:rows,transfer}).state,'pending');
 assert.equal(evaluate({version,recipeVersion,verdicts:rows.filter(x=>x.criterion!=='fit').concat(pass('fit'),pass('fit')),transfer}).state,'pending');
 assert.equal(evaluate({version,recipeVersion,verdicts:rows.concat(pass('fit','b',{version:'old',state:'fail',severity:'critical'})),transfer}).state,'pass');
 assert.equal(evaluate({version,recipeVersion,verdicts:rows.concat(pass('fit','b',{state:'fail',severity:'critical'})),transfer}).state,'blocked');
 assert.equal(evaluate({version,recipeVersion,verdicts:rows.concat(pass('fit','b',{state:'fail'})),transfer}).state,'review');
});
test('archive uses evidence, not synthetic present-day counts',()=>{
 const data={at:'2026-11-18',totalCalls:344,phases:['dev0','dev1','dev2','test0'].map((phase,i)=>({
 phase,cases:[{id:'one',family:i===3?'new':'base'}],metrics:{total:20,ready:i?19:20,firstPass:[16,13,11,13][i]}}))};
 const a=historical(data,{developmentComparisons:[{improved:false},{improved:false}],finalCount:10});
 assert.equal(a.generated,null); assert.equal(a.executions,80); assert.equal(a.modelCalls,344);
 assert.deepEqual(a.timeline.map(x=>x.firstPass),[16,13,11,13]);
 assert.deepEqual(a.timeline.map(x=>x.decision),['Basis','Verworfen','Verworfen','Verdeckte Prüfung']);
 assert.equal(a.finalCount,10);
});
