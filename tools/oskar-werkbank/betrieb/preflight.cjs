'use strict';
// A separate explicitly selected metadata read. No release, upload, callable, POST or datastore access.
const fs=require('node:fs'),path=require('node:path');
const hash=data=>require('node:crypto').createHash('sha256').update(data).digest('hex');
const sort=x=>Array.isArray(x)?x.map(sort):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,sort(x[k])])):x;
const digest=x=>hash(JSON.stringify(sort(x)));
const project='gradecrew-staging-2026', entry='remyMehrfeld30Review', service=entry.toLowerCase();
const loc='projects/'+project+'/locations/europe-west1',fn=loc+'/functions/'+entry, run=loc+'/services/'+service;
const site='projects/'+project+'/sites/'+project, channel=site+'/channels/live';
const version=site+'/versions/716669b6909066a0',release=channel+'/releases/1798490696972000';
const old=service+'-00056-pof',trial=service+'-gcai281',anchor=service+'-gcprior281',guard=service+'-gcguard281';
const primaryDigest='sha256:a59f519977b1cc2901703c8e4e0a549256b51cbeb3d24c93b1df63bbfbebe11f';
const testDigest='sha256:affe447db4299bdbc298572b5139deec6ca3d5697a3c6867c1a605040f7070d9';
const activeFiles='d5cb830d6018cf070c09b8dabf3ab0840bad29196d89b4fc609677a55964039f';
const activeConfig='2483e5d9c2e4aeeb83b2f789247dd69c2ff93f588df205964b9c50b741998c9a';
const historical=new Map([
 ['f5bef956054e7024','2026-12-16T06:34:17.761032Z'],['206af217028e5d7e','2026-12-15T17:14:50.460103Z'],
 ['2174ec7a772de81b','2026-12-09T08:30:50.536953Z'],['a0bba909b6612d8d','2026-12-09T01:16:42.270942Z']
]);
class Stop extends Error {}
function need(ok,reason){if(!ok)throw new Stop(reason)}
const qualify=name=>String(name).startsWith('sites/')?'projects/'+project+'/'+name:name;

function checkBase(host) {
  need(host?.name===version&&Object.keys(host.files||{}).length===929&&digest(host.files)===activeFiles,
    'Hosting-Fassung oder Dateikarte weicht ab.');
  need(host.config&&digest(host.config)===activeConfig,'Hosting-Konfiguration geändert.');
}

function checkTraffic(s) {
  need(s.name===run&&s.generation==='59'&&s.observedGeneration==='59'&&!s.reconciling&&s.etag&&
    s.terminalCondition?.state==='CONDITION_SUCCEEDED','Cloud Run weicht von Generation 59 ab oder ist noch beschäftigt.');
  need([old,trial].some(id=>s.latestReadyRevision===run+'/revisions/'+id)&&
    s.latestCreatedRevision===run+'/revisions/'+anchor&&s.template?.revision===anchor,'Aktive oder letzte Revision weicht ab.');
  for(const rows of [s.traffic,s.trafficStatuses]){
    need(rows?.length===2&&rows.every(x=>x.type==='TRAFFIC_TARGET_ALLOCATION_TYPE_REVISION')&&
      rows.some(x=>x.revision===old&&!x.tag&&x.percent===100)&&
      rows.some(x=>x.revision===trial&&x.tag==='gcai28'&&(x.percent??0)===0),'Verkehr oder parallele Testadresse geändert.');
  }
}
function checkRevision(r,id){
  const active=id===old||id===trial;
  const has=(type,state,reason)=>r.conditions?.some(x=>x.type===type&&x.state==='CONDITION_'+state&&x.revisionReason===reason);
  need(r.name===run+'/revisions/'+id&&!r.reconciling&&r.containers?.length===1&&
    r.containers[0].image?.endsWith('@'+(id===trial?testDigest:primaryDigest)),'Revisionsabbild weicht ab.');
  need(active?['Ready','Active','ResourcesAvailable','ContainerReady','ContainerHealthy'].every(x=>has(x,'SUCCEEDED')):
      has('Ready','SUCCEEDED','RETIRED')&&has('Active','FAILED','RETIRED'),'Revisionszustand weicht ab.');
}
function checkFunction(f) {
  const b=f.buildConfig,s=f.serviceConfig,o=b?.source?.storageSource;
  need(f.name===fn&&f.environment==='GEN_2'&&f.state==='ACTIVE'&&f.updateTime==='2026-12-25T18:35:09.489293155Z'&&
    b?.entryPoint===entry&&b.runtime==='nodejs22'&&o?.generation==='1798223640502300'&&o.object===entry+'/function-source.zip'&&
    /^gcf-v2-sources-\d+-europe-west1$/.test(o.bucket)&&s?.service===run&&s.revision===anchor&&!s.allTrafficOnLatestRevision&&
    (s.minInstanceCount??0)===0&&s.maxInstanceCount===2&&s.timeoutSeconds===80,'Gen2-Fassung, Quelle oder Verkehrsbindung geändert.');
}
async function inspect(clients) {
  async function get(client,resource,fields,params={}){
    const {body}=await client.get(resource,{queryParams:{fields,...params},retries:0,timeout:20000,redirect:'error',
      headers:{Connection:'close'},skipLog:{body:true,resBody:true,reqBody:true,queryParams:true}});
    return body;
  }
  async function pages(resource,key,fields,consume,size){
    let pageToken;
    for(let n=0;n<50;n++){
      const body=await get(clients.host,resource,key+'('+fields+'),nextPageToken',{pageSize:size,...(pageToken?{pageToken}:{})});
      for(const row of body[key]||[])consume(row);
      pageToken=body.nextPageToken;
      if(!pageToken)return;
    }
    throw new Stop('Unvollständige Hosting-Übersicht.');
  }
  const boundary=async()=>{
    const now=await get(clients.host,channel,'name,release(name,version(name))');
    need(qualify(now.name)===channel&&qualify(now.release?.version?.name)===version&&qualify(now.release?.name)===release,
      'Staging hat sich seit der letzten bestätigten Fassung bewegt.');
    const ops=await get(clients.cloud,loc+'/operations','operations(done),nextPageToken',
      {filter:'done=false',pageSize:1});
    need(!ops.nextPageToken&&!ops.operations?.length,'Funktionsänderung noch offen.');
    const f=await get(clients.cloud,fn,'name,state,environment,updateTime,buildConfig(entryPoint,runtime,source(storageSource)),serviceConfig(service,timeoutSeconds,maxInstanceCount,minInstanceCount,revision,allTrafficOnLatestRevision)');
    checkFunction(f);
    const traffic='(type,revision,percent,tag)';
    const s=await get(clients.run,run,'name,etag,generation,observedGeneration,reconciling,terminalCondition(state),latestReadyRevision,latestCreatedRevision,template(revision),traffic'+traffic+',trafficStatuses'+traffic);
    checkTraffic(s);
    await pages(site+'/versions','versions','name,status,createTime',row=>{
      const name=qualify(row.name);
      need(name.startsWith(site+'/versions/'),'Hostingversion außerhalb der Testseite.');
      if(row.status==='CREATED')need(historical.has(name.slice(-16))&&historical.get(name.slice(-16))===row.createTime,
        'Neue Hostingvorbereitung vorhanden.');
      else need(['FINALIZED','DELETED','ABANDONED','EXPIRED'].includes(row.status),'Unbekannte Hostingphase.');
    },100);
    return digest([s,f,now]);
  };
  const initial=await boundary();
  const v=await get(clients.host,version,'name,status,config,fileCount');
  need(qualify(v.name)===version&&v.status==='FINALIZED'&&Number(v.fileCount)===929,'Aktive Dateiliste unbestätigt.');
  const files=Object.create(null);
  await pages(version+'/files','files','path,hash',r=>{
    need(!Object.hasOwn(files,r.path),'Doppelter Hostingpfad.');files[r.path]=r.hash;
  },1000);
  checkBase({name:version,files,config:v.config});
  for(const id of [old,trial,guard,anchor]){
    const r=await get(clients.run,run+'/revisions/'+id,'name,reconciling,conditions(type,state,revisionReason),containers(image)');
    checkRevision(r,id);
  }
  need(initial===await boundary(),'Arbeitsstand während der Prüfung verändert.');
  return {project,source:old,isolatedRevision:trial,isolatedTraffic:0,traffic:100,hosting:version,paths:929,
    metadataMatches:true,deployApproved:false,teamJobsChecked:false,providerCalls:0};
}

async function main(){
  need(process.argv.length===4&&process.argv[2]==='--read-staging','Nur mit --read-staging und Pfad zum bisherigen common.cjs.');
  const p=path.resolve(process.argv[3]);
  need(fs.lstatSync(p).isFile()&&hash(fs.readFileSync(p))==='83ccaaa85fe7f4fd2a7970195084d778ba6925a06d77da47c9fabd7b1739a0d7',
    'Lokaler Firebase-Helfer nicht bestätigt.');
  const clients=await require(p).clients(project);
  console.log(JSON.stringify({...await inspect(clients),at:new Date().toISOString()}));
}
module.exports={inspect,checkBase,checkTraffic};
if(require.main===module)main().catch(e=>{
  // Do not echo raw Firebase failures, headers, identity or payloads.
  const reason=e instanceof Stop?e.message:[e?.code,e?.original?.code,e?.cause?.code].includes('ENOTFOUND')?
    'Namensauflösung des Betreiberzugangs fehlgeschlagen.':'Keine bestätigte Betreiberverbindung oder Metadaten.';
  console.error(JSON.stringify({metadataMatches:false,reason,deployApproved:false}));process.exitCode=1;
});
