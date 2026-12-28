'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {inspect,checkBase,checkTraffic}=require('./preflight.cjs');
const project='gradecrew-staging-2026', service='remymehrfeld30review';
const loc='projects/'+project+'/locations/europe-west1',run=loc+'/services/'+service;
const old=service+'-00056-pof',trial=service+'-gcai281',anchor=service+'-gcprior281',guard=service+'-gcguard281';
const primaryDigest='sha256:a59f519977b1cc2901703c8e4e0a549256b51cbeb3d24c93b1df63bbfbebe11f';
const testDigest='sha256:affe447db4299bdbc298572b5139deec6ca3d5697a3c6867c1a605040f7070d9';
const succeeded='CONDITION_SUCCEEDED',type='TRAFFIC_TARGET_ALLOCATION_TYPE_REVISION';
const root=process.env.OSKAR_ARTIFACTS,skip=root?false:'OSKAR_ARTIFACTS für bestätigtes Hosting8 setzen';
const read=p=>JSON.parse(fs.readFileSync(path.resolve(root,p),'utf8'));
const source=()=>read('GC-EXTENDED-QUESTION-TYPES-01-20261228/hosting8/after.json');
function traffic(){
 const t=[{type,revision:old,percent:100},{type,revision:trial,tag:'gcai28'}];
 return {name:run,generation:'59',observedGeneration:'59',etag:'test',terminalCondition:{state:succeeded},
    latestReadyRevision:run+'/revisions/'+trial,latestCreatedRevision:run+'/revisions/'+anchor,template:{revision:anchor},
    traffic:t,trafficStatuses:[{...t[1],percent:0},{...t[0]}]};
}
function mocks(change=()=>{}){
 const data=source();
 const ids=read('vidis-betrieb-20261225/migration-supabase-ki/ai/receipts/staging/fix-conditions-1798474147980.json');
 const previous=read('GC-EXTENDED-QUESTION-TYPES-01-20261228/hosting8/release-operations.json').seen.slice(1);
 const site='projects/'+project+'/sites/'+project,channel=site+'/channels/live',entry='remyMehrfeld30Review',all=Object.entries(data.files).map(([path,hash])=>({path,hash}));
 let calls=0;
 const mock={get:async(uri,params)=>{
  const q=params.queryParams;
  assert.equal(params.retries,0);assert.ok(q.fields&&!/env|credentials|secret|account|template\b/i.test(q.fields.replace('environment','').replace('template(revision)','')));
  assert.equal(params.skipLog.resBody,true);assert.ok(uri.startsWith('projects/'+project+'/'));
  let v;
  if(uri===channel)v={name:channel,release:{name:channel+'/releases/1798490696972000',version:{name:data.name}}};
  else if(uri===loc+'/operations'){assert.equal(q.filter,'done=false');v={}}
  else if(uri===loc+'/functions/'+entry)v={name:uri,state:'ACTIVE',environment:'GEN_2',updateTime:'2026-12-25T18:35:09.489293155Z',
    buildConfig:{entryPoint:entry,runtime:'nodejs22',source:{storageSource:{object:entry+'/function-source.zip',generation:'1798223640502300',bucket:'gcf-v2-sources-12345-europe-west1'}}},
    serviceConfig:{service:run,maxInstanceCount:2,timeoutSeconds:80,revision:anchor}};
  else if(uri===run)v=traffic();
  else if(uri===site+'/versions')v={versions:previous.map(([name,status,createTime])=>({name,status,createTime}))};
  else if(uri===data.name)v={name:data.name,config:data.config,status:'FINALIZED',fileCount:'929'};
  else if(uri===data.name+'/files')v=q.pageToken?{files:all.slice(512)}:{files:all.slice(0,512),nextPageToken:'second'};
  else if(uri.startsWith(run+'/revisions/')){
    const name=uri.split('/').at(-1);assert.ok([old,trial,guard,anchor].includes(name));
    v={name:uri,conditions:ids[[old,trial].includes(name)?old:guard].conditions,containers:[{image:'local@'+(name===trial?testDigest:primaryDigest)}]};
  }else throw Error('unbekannter Zugriff');
  change(v,uri,++calls);
  return {body:v};
 }};
 return {run:mock,cloud:mock,host:mock};
}
test('Die getaggte 0-Prozent-Revision bleibt zusätzlich zum normalen Traffic gebunden',()=>{
 const s=traffic();checkTraffic(s);
 for(const mutation of [
  x=>x.traffic.pop(),x=>x.trafficStatuses[0].percent=1,x=>x.trafficStatuses[0].tag='fremd',x=>x.template.revision=old,
  x=>x.traffic[0].type='TRAFFIC_TARGET_ALLOCATION_TYPE_LATEST',x=>x.reconciling=true,x=>x.generation='60']){
  const copy=structuredClone(s);mutation(copy);assert.throws(()=>checkTraffic(copy));
 }
});
test('Hosting8, zwei Zustandsabfragen, alle vier Revisionszustände und zwei Dateiseiten', {skip},async()=>{
 const v=source();checkBase(v);
 const f=await inspect(mocks());assert.equal(f.metadataMatches,true);assert.equal(f.deployApproved,false);assert.equal(f.teamJobsChecked,false);
 assert.equal(f.paths,929);assert.equal(f.providerCalls,0);
});
test('Gegenbeispiele für konkurrierende Arbeit, fremde Änderungen und neue Dienste', {skip},async()=>{
 for(const mutation of [
   (x,p,n)=>{if(x.etag&&n>8)x.etag='neu'},
   (x,p)=>{if(p.endsWith('/operations'))x.operations=[{done:false}]},
   x=>{if(x.versions)x.versions.push({name:x.versions[0].name+'2',status:'CREATED',createTime:'now'})},
   x=>{if(x.files)x.files[0].hash='a'.repeat(64)},
   x=>{if(x.config)x.config={}},
   x=>{if(x.serviceConfig)x.serviceConfig.allTrafficOnLatestRevision=true},
   x=>{if(x.buildConfig)x.buildConfig.source.storageSource.generation='1'},
   (x,p)=>{if(p.endsWith(trial))x.containers[0].image='other'},
   (x,p)=>{if(p.endsWith(trial))x.conditions=[]},
   x=>{if(x.release)x.release.version.name+='x'}
 ])await assert.rejects(inspect(mocks(mutation)));
});
