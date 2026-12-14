import {costOverview} from './cost-model.mjs';
import {importedStatus} from './status-model.mjs';
import {evidenceBoard} from './evidence-model.mjs';
const DAY=86400000;
const fresh=(at,now)=>Number.isFinite(Date.parse(at))&&now>=Date.parse(at)&&now-Date.parse(at)<=14*DAY;
export function currentTest(task,now=Date.now()){
 const daily=task.daily||{},tests=(daily.tests||[]).filter(t=>t.version===daily.version&&t.environment==='local'&&t.kind==='manual_local_test').reverse().sort((a,b)=>Date.parse(b.testedAt)-Date.parse(a.testedAt)||Date.parse(b.at)-Date.parse(a.at));
 return tests[0]&&fresh(tests[0].testedAt,now)?tests[0]:null;
}
export function dayBoard(tasks,bundle,now=Date.now()){
 const pinned=evidenceBoard(bundle,tasks,now).items;const unique=new Map();for(const t of tasks||[])if(!unique.has(t.id))unique.set(t.id,t);
 const items=[...unique.values()].filter(t=>!t.archived).map(task=>{
  const imported=importedStatus(task,now),d=task.daily||{},p=pinned.find(x=>x.workId===task.id),test=currentTest(task,now),hasCurrentVersion=Boolean(d.version),hasDecision=d.decision?.state==='open'||task.decision?.state==='open'||task.review?.question?.state==='open'||task.assessment?.state==='waiting_human';
  let done=((d.state==='done'&&test?.outcome==='passed'&&d.result?.testId===test.id)||imported.finished)&&!hasDecision&&task.review?.state!=='paused';
  const latestManual=[...(d.tests||[])].filter(t=>t.kind==='manual_local_test'&&t.environment==='local').reverse().sort((a,b)=>Date.parse(b.testedAt)-Date.parse(a.testedAt)||Date.parse(b.at)-Date.parse(a.at))[0];
  const manualFailure=latestManual?.outcome==='failed'&&fresh(latestManual.testedAt,now)?latestManual:null;
  const blocked=Boolean(manualFailure)||imported.blocked||d.state==='blocked'||test?.outcome==='failed'||Boolean(p?.hasBlocker)||task.assessment?.state==='blocked'||task.assignmentReviewRequired||['unknown','sending'].includes(task.delivery)||task.review?.state==='paused';
  done=done&&!blocked;
  const testable=!manualFailure&&!imported.failure&&d.state!=='blocked'&&!imported.caution&&(imported.testable||(hasCurrentVersion?test?.outcome==='passed':Boolean(p?.testable)));
  const working=imported.working||(d.state==='working'&&d.activity?.version===d.version&&fresh(d.activity?.at,now));
  const gap=manualFailure?'Lokaler Test fehlgeschlagen: '+manualFailure.version+' · '+manualFailure.name:imported.failure?'Test fehlgeschlagen: '+imported.failure.target+' · Fassung '+imported.failure.version:imported.caution?'Statusmeldung unter Vorbehalt prüfen.':imported.work?.state==='blocked'?imported.work.summary:d.state==='blocked'?d.blocker:test?.outcome==='failed'?'Lokaler Test fehlgeschlagen: '+test.name:p?.proofProblem||p?.blocker||task.gap;
  const costs=costOverview(task),costLabel=costs.dayLabel;
  const locations=[...(imported.testLocations||[])];if(test?.outcome==='passed')locations.push({kind:'local',target:'Eigene Vorschau',version:test.version,at:test.testedAt,steps:test.steps,reference:test.id,sourceLabel:'Eigener lokaler Test'});
  if(p?.testable&&!hasCurrentVersion)locations.push({kind:'local',target:'Firmenzentrale',version:p.proofs.map(s=>s.commit||s.version).filter(Boolean).join(' / ')||'Fassung nicht belegt',at:p.proofs[0]?.at,steps:p.test.instructions.join('\n'),reference:p.proofs[0]?.id,sourceLabel:p.proofLabel});
  const dates=[test?.testedAt,manualFailure?.testedAt,...imported.environments.flatMap(e=>e.stages.map(s=>s.at)),...p?.proofs?.map(s=>s.at)||[]].filter(x=>Number.isFinite(Date.parse(x)));const evidenceAt=dates.sort((a,b)=>Date.parse(b)-Date.parse(a))[0]||null;
  return {costAttention:costs.attention,evidenceAt,locations,failure:manualFailure||imported.failure,id:task.id,task,imported:imported.present,importStatus:imported,title:task.title,decision:hasDecision,blocked:!!blocked,testable:!!testable,done:!!done,working:!!working,test,pinned:p,responsible:d.responsible||imported.responsible||'Verantwortung nicht bestätigt',costLabel,gap,next:task.review?.state==='paused'?task.review.resumeNext:task.next,
   question:d.decision?.state==='open'?d.decision.question:task.review?.question?.state==='open'?task.review.question.text:task.decision?.state==='open'?task.decision.question:'',
   status:hasDecision?'Entscheidung offen':blocked?'Blockiert oder zu klären':done?(imported.finished?'Lokal geprüft · Ergebnis aus Statusdatei':'Lokal abgeschlossen · Selbsteintrag'):working?(imported.working?'In Arbeit · Statusdatei':'In Arbeit · lokal gemeldet'):testable?(imported.present?'Testpfad aus Statusdatei':'Lokal testbar'):'Stand abgleichen',
   at:imported.at|| (done?d.completedAt:working?d.activity?.at:test?.testedAt||p?.proofs?.[0]?.at||task.progressEvidence?.at||task.source?.at||task.createdAt)};
 });
 items.sort((a,b)=>Number(b.imported)-Number(a.imported)||Number(b.decision)-Number(a.decision)||Number(b.blocked)-Number(a.blocked)||a.task.priority-b.task.priority||Date.parse(b.at)-Date.parse(a.at));
 const counts={all:items.length};for(const k of ['decision','blocked','testable','done','working','imported'])counts[k]=items.filter(i=>i[k]).length;
 return {items,counts};
}

export function dayRows(board,filter='all',sort='priority'){
 const rows=board.items.filter(item=>filter==='all'||item[filter]);
 const time=item=>Date.parse(item.evidenceAt);
 const byTime=(a,b,oldest)=>{const x=time(a),y=time(b);if(!Number.isFinite(x))return Number.isFinite(y)?1:0;if(!Number.isFinite(y))return -1;return oldest?x-y:y-x;};
 return rows.sort((a,b)=>(sort==='title'?a.title.localeCompare(b.title,'de'):sort==='newest'?byTime(a,b,false):sort==='oldest'?byTime(a,b,true):Number(Boolean(b.failure||b.importStatus.caution))-Number(Boolean(a.failure||a.importStatus.caution))||Number(b.decision)-Number(a.decision)||a.task.priority-b.task.priority||byTime(a,b,false))||a.id.localeCompare(b.id));
}
