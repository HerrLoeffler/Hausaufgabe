'use strict';
// A fresh snapshot may contain another scanner or worksheet release.
// Produce a conditional two-path diff, never a request or a whole-site restore.
const fs=require('node:fs');
const {createHash}=require('node:crypto');
const assert=require('node:assert/strict');
const {auditBundle}=require('./staging-check.cjs');
const sha=data=>createHash('sha256').update(data).digest('hex');
const project='gradecrew-staging-2026';
const unrelated=new Set(['/scan/essay-camera.mjs','/scan/page-mosaic.mjs','/worksheet-preview.mjs']);

function compare({dir,baseline,current}) {
  const plan=auditBundle(dir);
  assert.equal(sha(fs.readFileSync(dir+'/composition.json')),'c064a60a4a0137b4dde28cba5c116cdc24e17180eee4a58566589d2452840700');
  assert.equal(sha(baseline),plan.hostingInput);
  const initial=JSON.parse(baseline),latest=JSON.parse(current);
  const root='projects/'+project+'/sites/'+project+'/versions/';
  assert.ok(latest.name.startsWith(root) && /^[0-9a-f]{16}$/.test(latest.name.slice(root.length)),'Wrong hosting origin');
  assert.deepEqual(latest.config,initial.config,'Hosting configuration changed');
  const keys=Object.keys(initial.files);
  assert.deepEqual(Object.keys(latest.files).sort(),keys.sort(),'Reconcile path inventory');
  const updates=Object.keys(plan.changes);
  let applied=0;
  const preserved=[];
  for(const key of keys){
    const actual=latest.files[key];
    assert.match(actual,/^[0-9a-f]{64}$/);
    if(updates.includes(key)){
      const {before,after}=plan.changes[key];
      assert.ok(before===initial.files[key] && (actual===before||actual===after),'Reconcile '+key);
      if(actual===after) applied++;
    } else if(initial.files[key]!==actual){
      assert.ok(unrelated.has(key),'Reconcile '+key);
      preserved.push(key);
    }
  }
  assert.ok(applied===0 || applied===updates.length,'Incomplete release. Reconcile without retry.');
  const result={request:plan.request,execute:false,modelCalls:0,project,base:latest.name,
    inventory:sha(current),unrelated:keys.length-updates.length,preserved,
    status:applied?'already_present':'previous',patch:{},rollback:{}};
  if(!applied)for(const key of updates){
    const {before,after}=plan.changes[key];
    result.patch[key]={expected:before,replace:after};
    result.rollback[key]={expected:after,replace:before};
  }
  return result;
}
module.exports={compare};
if(require.main===module) {
  const [, ,dir,origin,latest]=process.argv;
  console.log(JSON.stringify(compare({dir,baseline:fs.readFileSync(origin),current:fs.readFileSync(latest)}),null,2));
}
