'use strict';
// Prepare only the two Oskar assets against the observed hosting version.
// Never export a full site or alter the active version. A fresh comparison is required at release.
const fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
const {gzipSync}=require('node:zlib');
const sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const read=fs.readFileSync;
const {auditBundle}=require('./staging-check.cjs');
const parent='9f57a6735ec6325cba734e0aff14ff828959fad0d0e673bb6e86ad1dab089a71';
const site='d82b6ea16d1c92eba54676a17d343d1db4017a67207a723c94f24bfaf72fd517';
const project='gradecrew-staging-2026';

function prepare(input,previous,current,out) {
  const plan=auditBundle(input);
  assert.equal(sha(read(input+'/composition.json')),parent);
  const old=read(previous+'/hosting/after.json'), now=read(current+'/hosting/after.json');
  assert.equal(sha(old),plan.hostingInput);
  assert.equal(sha(now),site);
  const a=JSON.parse(old).files,{files:b,name}=JSON.parse(now);
  const observed=JSON.parse(read(current+'/hosting/verified.json'));
  assert.equal(name,'projects/'+project+'/sites/'+project+'/versions/95e68de7d32da6ba');
  assert.equal(observed.version,name);
  assert.equal(observed.project,project);
  assert.ok(observed.hostingConfigUnchanged && observed.identityConfigUnchanged);
  assert.equal(observed.count,Object.keys(b).length);
  assert.ok(Object.keys(a).every(p=>Object.hasOwn(b,p)));
  assert.deepEqual(Object.keys(b).filter(k=>a[k]!==b[k]).sort(),[
    '/app.js','/scan/essay-camera.mjs','/scan/page-mosaic.mjs','/worksheet-preview.mjs']);
  const app=read(current+'/candidate/app.js');
  assert.equal(sha(gzipSync(app,{level:9})),b['/app.js']);
  assert.equal(sha(app),observed.public['/app.js']);
  assert.ok(app.includes("import {installLabEntry} from './lab-entry.mjs'") &&
            app.includes('labEntry=installLabEntry(') && app.includes('labEntry?.refresh()'));
  const outputs=[];
  for(const [key,value] of Object.entries(plan.changes)) {
    assert.equal(b[key],value.before);
    const file='hosting'+key, bytes=read(input+'/'+file);
    assert.equal(sha(gzipSync(bytes,{level:9})),value.after);
    outputs.push([file,bytes]);
  }
  for(const [service,info] of Object.entries(plan.services)) {
    const file=service+'.private.zip',bytes=read(input+'/'+file);
    assert.equal(sha(bytes),info.archive);
    outputs.push([file,bytes]);
  }
  Object.assign(plan,{parentComposition:parent,base:name,hostingInput:site,appSha256:sha(app),
    unchanged:Object.keys(b).length-Object.keys(plan.changes).length});
  const body=JSON.stringify(plan,null,2)+'\n';
  fs.mkdirSync(out,{mode:0o700});
  for(const [file,bytes] of [...outputs,['composition.json',body]]) {
    fs.mkdirSync(path.dirname(out+'/'+file),{recursive:true});
    fs.writeFileSync(out+'/'+file,bytes,{flag:'wx',mode:0o600});
  }
  return sha(body);
}
module.exports={prepare};
if(require.main===module)console.log(prepare(...process.argv.slice(2)));
