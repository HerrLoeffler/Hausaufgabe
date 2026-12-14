export const stageNames={local_checked:'Lokal geprüft',test_deployed:'Auf der Testseite bereitgestellt',test_tried:'Auf der Testseite ausprobiert',public:'Öffentlich'};
const allowed={local:['local_checked'],test:['test_deployed','test_tried'],public:['public']},DAY=86400000;
const fresh=(value,now)=>Number.isFinite(Date.parse(value))&&now>=Date.parse(value)&&now-Date.parse(value)<=14*DAY;
export function importedStatus(task,now=Date.now()){
 const feeds=Object.entries(task.statusImports||{}),holds=(task.statusHolds||[]).filter(h=>h.state==='open'),targets=new Map();let caution=holds.length>0;
 for(const [bindingKey,feed] of feeds)for(const e of feed.record.environments){const key=e.kind+':'+e.target;const values=targets.get(key)||[];values.push({bindingKey,feed,env:e});targets.set(key,values);}
 const environments=[];
 for(const [key,all] of targets){const choice=task.statusChoices?.[key],chosen=choice&&all.find(x=>x.bindingKey===choice.bindingKey&&x.feed.recordHash===choice.recordHash),values=chosen?[chosen]:all;
  const versions=[...new Set(values.map(x=>x.env.version))];let conflict=versions.length>1;
  const stages=allowed[values[0].env.kind].map(stage=>{
   const records=values.map(x=>({source:x,proof:x.env.stages.find(s=>s.stage===stage)})).filter(x=>x.proof&&x.proof.status!=='unknown');
   if(new Set(records.map(x=>x.proof.status)).size>1)conflict=true;
   records.sort((a,b)=>Date.parse(b.proof.at)-Date.parse(a.proof.at));const selected=records[0];
   return {stage,status:selected?.proof.status||'unknown',at:selected?.proof.at||null,evidence:selected?.proof.evidence||null,sourceLabel:selected?.source.feed.sourceLabel||values[0].feed.sourceLabel,capturedAt:selected?.source.feed.capturedAt||values[0].feed.capturedAt,fictional:records.some(x=>x.source.feed.fictional),stale:Boolean(selected&&!fresh(selected.proof.at,now)),qualified:false};
  });
  const ownVersionMismatch=values[0].env.kind==='local'&&task.daily?.version&&versions.some(v=>v!==task.daily.version);conflict=conflict||Boolean(ownVersionMismatch);
  caution=caution||conflict;environments.push({kind:values[0].env.kind,target:values[0].env.target,version:versions.join(' / '),conflict,chosen:chosen&&choice,stages,all});
 }
 for(const env of environments)for(const stage of env.stages)stage.qualified=stage.status==='passed'&&!stage.stale&&!caution;
 const failure=environments.flatMap(e=>e.stages.filter(s=>s.status==='failed'&&!s.stale).map(s=>({...s,kind:e.kind,target:e.target,version:e.version}))).sort((a,b)=>Date.parse(b.at)-Date.parse(a.at))[0]||null;
 const testLocations=environments.flatMap(e=>{
  const stage=e.kind==='local'?e.stages.find(s=>s.stage==='local_checked'&&s.qualified):e.kind==='test'?e.stages.find(s=>s.stage==='test_deployed'&&s.qualified):null;
  const steps=stage?.evidence?.steps||(e.kind==='test'&&e.stages.find(s=>s.stage==='test_tried'&&s.qualified)?.evidence?.steps);
  return stage&&steps?[{kind:e.kind,target:e.target,version:e.version,at:stage.at,steps,reference:stage.evidence.reference,sourceLabel:stage.sourceLabel}]:[];
 });
 const newest=[...feeds].sort((a,b)=>Date.parse(b[1].capturedAt)-Date.parse(a[1].capturedAt))[0]?.[1];
 const currentWork=newest?.record.work,working=Boolean(currentWork?.state==='working'&&fresh(currentWork.at,now)&&!caution);
 return {failure,testLocations,present:feeds.length>0||holds.length>0,feeds,holds,environments,caution,accepted:false,working,work:currentWork,next:newest?.record.next||null,responsible:newest?.record.responsible||null,at:newest?.capturedAt||holds[0]?.incoming.capturedAt||null,fictional:feeds.some(([,f])=>f.fictional),finished:Boolean(currentWork?.state==='done'&&fresh(currentWork.at,now)&&!caution&&!failure&&environments.some(e=>e.kind==='local'&&e.stages.some(s=>s.qualified))),testable:!caution&&!failure&&testLocations.length>0,blocked:caution||currentWork?.state==='blocked'||environments.some(e=>e.stages.some(s=>s.status==='failed'&&!s.stale))};
}
