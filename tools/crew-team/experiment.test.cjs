'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {randomBytes}=require('node:crypto');
const {cases,prepare,blind,report,trial}=require('./experiment.cjs');
const {fixture}=require('./test-support.cjs');
const {answer}=require('./fixtures.cjs');
const key=randomBytes(32);
const example=n=>({method:'Belege abgleichen '+n,student:'Prüfe die Behauptung und nenne zwei passende Belege.',
 solution:'Beide Datenreihen widersprechen sich in der zweiten Zeile.',points:'Ein Punkt für jeden zutreffenden Beleg.',counter:'Eine markierte Antwort würde die Lösung verraten.'});
function records(){
 return cases.flatMap((c,i)=>['single','team'].map((mode,j)=>({id:c.id,mode,scope:prepare(c.id,mode).spec.scope,terms:'0'.repeat(64),
 state:'received',delegated:j===1,data:example(2*i+j),costMicros:j?4000:2000,ms:200})));
}
const score=r=>({id:r.id,revision:r.revision,correct:true,independent:true,fair:true,novel:true,transfer:true,critical:false,minutes:3});
test('twelve matched pairs, no hidden transfer leaks and same model, material and limit',()=>{
 assert.equal(cases.length,12);assert.equal(new Set(cases.map(c=>c.id)).size,12);
 for(const c of cases){
  const x=prepare(c.id,'single'),y=prepare(c.id,'team');
  assert.deepEqual(x.spec.body.input.slice(1),y.spec.body.input.slice(1));
  assert.equal(x.spec.body.model,y.spec.body.model);
  assert.equal(x.spec.body.max_output_tokens,y.spec.body.max_output_tokens);
  assert.ok(!JSON.stringify(y.spec.body).includes(c.holdout));
 }
});
test('blind packets strip model and spending, decisions bind to content, never release',()=>{
 const rows=records(),pack=blind(rows,key);
 assert.equal(pack.length,24);
 assert.deepEqual(pack,blind([...rows].reverse(),key));
 assert.ok(!JSON.stringify(pack).match(/delegated|costMicros|gpt-6|profileId|single|"team"/));
 const marks=pack.map(score);
 const r=report(rows,marks,key);
 assert.equal(r.team.accepted,12);assert.equal(r.single.costPerAcceptedMicros,2000);
 assert.equal(r.completedPairs,12);assert.equal(r.release,false);
 assert.throws(()=>report(rows,marks.slice(1),key));
 assert.throws(()=>report(rows,[...marks,marks[0]],key));
 assert.throws(()=>blind([...rows,rows[0]],key));
 assert.throws(()=>blind(rows.slice(1),key));
 rows[0].data.solution='Neue Lösung mit geändertem Beleg.';
 assert.throws(()=>report(rows,marks,key));
});
test('counts actual delegation, failures, duplicate methods and all costs without claiming missing expenses',()=>{
 const rows=records();
 rows[1].delegated=false;
 rows[3]={...rows[3],state:'unknown',data:null,costMicros:null};
 rows[5].data=rows[7].data;
 const marks=blind(rows,key).map(score);
 const single=marks.find(m=>blind(rows,key).find(v=>v.id===m.id).data.method==='Belege abgleichen 0');
 single.critical=true;
 const r=report(rows,marks,key);
 assert.equal(r.team.unknownCost,1);assert.equal(r.team.costPerAcceptedMicros,null);
 assert.equal(r.team.undelegated,1);assert.equal(r.team.accepted,9);
 assert.equal(r.single.accepted,11);assert.equal(r.single.costPerAcceptedMicros,Math.ceil(24000/11));
 assert.equal(r.team.duplicates,1);assert.equal(r.single.critical,1);
});
test('one trial per explicit request through real router, unknown results never retried',async()=>{
 for(const mode of ['single','team']){
  const id=cases[0].id,{ctx,req}=prepare(id,mode);
  const x=fixture({context:ctx,req,mode,respond:()=>answer(mode==='team',example(1))});
  x.params.env={GCLOUD_PROJECT:ctx.project};
  const result=await trial(id,mode,x.params);
  assert.equal(result.state,'received');assert.equal(result.costMicros,14400);
  assert.equal(result.delegated,mode==='team');
  await assert.rejects(trial(id,mode,x.params));assert.equal(x.calls.length,1);
 }
});
test('all 24 controlled requests use the shared ledger once, carry comparable terms and support blind review',async()=>{
 const {database}=require('./test-support.cjs');
 const {createRoutingStore}=require('../../ai-gateway/lib/routing-store.js');
 const db=database(),store=createRoutingStore(db.db),rows=[];
 for(const c of cases)for(const mode of ['single','team']){
  const {ctx,req}=prepare(c.id,mode);
  // Synthetic, in-memory comparison only. Model 24 receipts plus the peak single hold.
  const x=fixture({context:ctx,req,mode,respond:()=>answer(mode==='team',example(rows.length)),
   edit:(_,p)=>{const cap=23*14400+480000;p.budgets.evaluation.dailyMicros=cap;p.budgets.evaluation.monthlyMicros=cap}});
  const params={...x.params,store,env:{GCLOUD_PROJECT:ctx.project}};
  await assert.rejects(trial(c.id,mode,{...params,env:{GCLOUD_PROJECT:'hausaufgabe-40294'}}),/STAGE/);
  const r=await trial(c.id,mode,params);
  assert.equal(r.state,'received');assert.equal(r.delegated,mode==='team');
  assert.match(r.terms,/^[a-f0-9]{64}$/);assert.equal(x.calls.length,1);
  assert.ok(!JSON.stringify(x.calls).includes(c.holdout));
  rows.push(r);
 }
 assert.equal(db.operations().length,24);
 const pack=blind(rows,key),marks=pack.map(score),summary=report(rows,marks,key);
 assert.equal(summary.completedPairs,12);
 assert.equal(summary.team.costPerAcceptedMicros,14400);
 assert.equal(summary.single.knownCostMicros,12*14400);
 for(const p of pack)assert.deepEqual(Object.keys(p).sort(),['data','holdout','id','material','revision','subject']);
 rows[1].terms='1'.repeat(64);
 assert.throws(()=>blind(rows,key),/TERMS/);
});
test('offline reviewer sees only blinded material, makes explicit choices and can export all decisions',()=>{
 const {JSDOM}=require('jsdom'),{reviewForm,scopes}=require('./review.cjs');
 const rows=records();
 rows[0].data.solution='Fünf </script><p id="external">eingefügt</p> Zeichen';
 const page=reviewForm(rows,key);
 assert.ok(!page.match(/gpt-6|actorHash|costMicros|delegated|<p id="external">|\/root\//));
 const dom=new JSDOM(page,{runScripts:'dangerously'}),doc=dom.window.document;
 assert.equal(doc.querySelectorAll('fieldset').length,24);
 assert.equal(doc.getElementById('external'),null);
 assert.ok(doc.body.textContent.includes(rows[0].data.solution));
 assert.equal(doc.querySelector('form').checkValidity(),false);
 for(const box of doc.querySelectorAll('fieldset')){
   for(const e of box.querySelectorAll('select'))e.value=e.name==='critical'?'no':'yes';
   box.querySelector('input').value='2.5';
 }
 assert.equal(doc.querySelector('form').checkValidity(),true);
 doc.querySelector('button').click();
 const parsed=JSON.parse(doc.querySelector('textarea').value);
 const scores=report(rows,parsed,key);
 assert.equal(scores.completedPairs,12);assert.equal(scores.team.minutes,30);
 assert.equal(scores.release,false);
 assert.equal(scopes().length,24);assert.equal(new Set(scopes().map(x=>x.scopeDigest)).size,24);
 assert.ok(!JSON.stringify(scopes()).includes(cases[0].holdout));
 dom.window.close();
});
