'use strict';
const test=require('node:test');
const src=require('node:fs').readFileSync(__dirname+'/guide.js','utf8');
const ok=(v,m='unexpected guide state')=>{if(!v)throw Error(m)};
function fixture(n,flags={}){
 const run={mode:'offline-fixture',status:'running',runId:'demo',visible:16,heldOut:4,attempts:n,...flags};
 run.cases=Array.from({length:16},(_,i)=>({id:'c'+i,subject:'Deutsch',revision:i<n?'v':null,judgments:[],
  publicTask:{id:'c'+i,quizId:'training:demo',version:'1'}}));
 function node(tag='',textContent=''){
   return {tag,textContent,children:[],dataset:{},classList:{add(){}},querySelector:()=>node(),querySelectorAll(){return this.children},
    append(...items){items.forEach(item=>{item.parentNode=this;this.children.push(item)})},prepend(){},insertBefore(){},setAttribute(){},removeAttribute(){}};
 }
 const ctx={el:node,button:(t,k,fn)=>({...node('button',t),click:fn}),owner:true,unknown:false,notice:'',loop:false,pending:null,dead:false,busy:false,
  stateFor:()=>'',statuses:{running:'Läuft'},run,selected:null,showCase:r=>ctx.visited.push(r.id),visited:[]};
 for(const k of 'status freeStart heading toolbar list detail readButton pauseButton cancelButton filterLabel filter root nextStep caseHeading runDetails intro counters issues checkButton resumeButton sealButton'.split(' '))ctx[k]=node();
 for(const row of run.cases){const b=node();b.dataset.runCase=row.id;ctx.list.append(b)}
 const api=Function(...Object.keys(ctx),src+'; return {drawGuide,inspect,reviewTarget,caseName};')(...Object.values(ctx));
 api.drawGuide();
 return {...ctx,...api};
}
test('Start and last pending case use just the free action',()=>{
 for(const n of [0,15]){
  const x=fixture(n);ok(!x.checkButton.hidden&&x.inspect.hidden);
  ok(x.checkButton.textContent.startsWith(String(16-n)+' '));
  ok(!x.visited.length);
 }
});
test('Completed technical checks keep the held-out count and move through different cases',()=>{
 const x=fixture(16);ok(x.checkButton.hidden&&!x.inspect.hidden);
 ok(x.status.textContent.includes('16 von 16 technisch geprüft · 4 Transferfälle zurückgehalten'));
 x.inspect.click();x.inspect.click();ok(x.visited.join()==='c0,c1');
});
test('A critical case receives priority before the remaining cases',()=>{
 const x=fixture(16);x.run.cases[8].critical=true;x.inspect.click();ok(x.visited[0]==='c8');
});
test('A filtered or empty selection cannot open hidden cases',()=>{
 const x=fixture(16);x.list.children=x.list.children.slice(-1);x.drawGuide();
 x.inspect.click();ok(x.visited[0]==='c15');ok(x.inspect.hidden);
});
test('Paused and cancelled free runs cannot start the review action',()=>{
 for(const status of ['paused','cancelled']){const x=fixture(12,{status});ok(x.checkButton.hidden&&x.inspect.hidden)}
});
test('Only synthetic case names receive the friendly mapping',()=>{
 const x=fixture(16),row={subject:'Deutsch',id:'de-claims',wish:'Andere Aufgabe'};
 ok(x.caseName(row).includes('Behauptung'));x.run.mode='paid-model-pair-v1';ok(x.caseName(row).includes('Andere Aufgabe'));
});
