import {dayBoard} from './day-model.mjs';
import {costOverview} from './cost-model.mjs';
import {snapshot} from './desk-snapshot.mjs';

export const areaNames={web:'Tests & Korrektur',classroom:'Schulen & Klassen',native:'Apps & Secure',games:'Lernspiele',learning:'Aufgabenlabor',design:'Design',operations:'Technik & Betrieb',customers:'Kunden & Support',strategy:'Markt & Finanzen',governance:'Recht & Datenschutz',central:'Firmenzentrale'};
export const stages={branch_only:'Entwurf',ci_green:'Tests grün',integrated:'Integriert',staging_deployed:'Testseite',user_tested:'Abgenommen',production:'Veröffentlicht'};
export const dayKey=(now=Date.now())=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin'}).format(now);
export const stamp=(at,time=false)=>Number.isFinite(Date.parse(at))?new Intl.DateTimeFormat('de-DE',{day:'2-digit',month:'2-digit',year:'2-digit',...(time?{hour:'2-digit',minute:'2-digit'}:{}),timeZone:'Europe/Berlin'}).format(new Date(at)):'ohne Datum';
const short=(v,n=250)=>String(v??'').slice(0,n);
const failed=new Set(['failure','timed_out','action_required','startup_failure']);
const running=new Set(['queued','pending','in_progress','waiting','requested']);
export function projectSource(s){
 const github=s.sources?.sources?.github, live=github?.data;
 if(s.publicFeed)return s.publicFeed;
 if(!live?.prs)return snapshot;
 return {...snapshot,prs:live.prs.map(p=>[p.number,p.title,p.updatedAt,p.draft]),seenAt:github.lastSuccess,
  streams:live.workstreams?.map(w=>[w.id,w.title,w.stage,w.owner,w.next])||snapshot.streams,registerDate:live.observedAt||snapshot.registerDate,
  sha:live.commit||snapshot.sha,runs:live.runs||snapshot.runs,runTime:live.runTime||snapshot.seenAt,issue:github.error||live.runError};
}
export function workflowGroups(runs){
 const groups=new Map();
 for(const [id,title,branch,result,at,path,sha] of [...runs].sort((a,b)=>Date.parse(b[4])-Date.parse(a[4])||b[0]-a[0])){
  if(!Number.isSafeInteger(id)||!title||!branch||!path||!Number.isFinite(Date.parse(at)))continue;
  const key=JSON.stringify([path,branch]);
  if(!groups.has(key))groups.set(key,{id,title,branch,result,at,path,sha,failed:failed.has(result),active:running.has(result),count:1,streak:true,history:[]});
  const g=groups.get(key);
  if(g.id!==id){if(g.streak&&failed.has(result)&&g.failed)g.count++;else g.streak=false;}
  g.history.push({id,result,at});
 }
 return [...groups.values()];
}
export function openQuestion(t){
 for(const [source,q] of [['daily',t.daily?.decision],['review',t.review?.question],['catalog',t.decision]])
  if(q?.state==='open')return {source,text:q.question||q.text,why:q.why,at:q.at||q.source?.at||t.source?.at};
 return null;
}
export function indicator(row){
 if(row.alert)return ['critical','Eingriff nötig'];
 if(row.question)return ['ask','Rückfrage'];
 if(row.blocked)return ['hold','Blockiert'];
 if(row.paused)return ['hold','Pausiert'];
 if(row.t.desk?.inquiry)return [row.t.desk.inquiry.state==='closed'?'good':'blue',({open:'Offen',waiting:'Wartet auf Antwort',closed:'Erledigt'})[row.t.desk.inquiry.state]];
 if(row.done)return ['good','Lokal geprüft'];
 if(row.ready)return ['good','Testbar'];
 if(row.working)return ['blue','In Arbeit'];
 if(row.finishedPlan)return ['good','Plan erledigt'];
 if(row.stale)return ['muted','Stand prüfen'];
 return ['blue','Nächster Schritt'];
}
// The inbox and the coordinator can both refer to the same worker request.
// Keep one management row, with the original reply channel and no message body.
export function assignments(state){
 const intake=state.intake?.items||[],owned=new Set(intake.flatMap(x=>[x.routerRequestId,x.workerRequestId,x.questionRequestId]).filter(Boolean));
 const names={queued:'Angenommen',saved:'Vorgemerkt',waiting_connection:'Verbindung fehlt',waiting_coordinator:'Wartet auf Zentrale',starting:'Startet',routing:'In Zuordnung',sending:'In Übergabe',running:'In Arbeit',waiting_user:'Antwort nötig',unknown:'Abgleich nötig',needs_attention:'Klärung nötig',failed:'Fehlgeschlagen',interrupted:'Unterbrochen'};
 const mapped=(t,via)=>{const status=via?t.state:t.status;
  return {state:status,status:names[status],needs:['waiting_user','unknown','needs_attention','failed','interrupted'].includes(status),
   title:short(t.title||(via?'Anliegen an die Zentrale':'Auftrag'),110),at:t.updatedAt||t.createdAt,route:via?'#/arbeit/tagesliste':'#/eingang'};
 };
 return [...intake.map(x=>mapped(x,true)),...(state.requests||[]).filter(t=>!owned.has(t.id)).map(x=>mapped(x,false))]
  .filter(x=>Object.hasOwn(names,x.state)).sort((a,b)=>Number(b.needs)-Number(a.needs)||Date.parse(b.at)-Date.parse(a.at));
}
export function brief(r){
 const source=r.t.source||{},url='https://github.com/HerrLoeffler/Hausaufgabe/';
 const actions=r.steps.filter(s=>!s.done).map(s=>'– '+s.label);
 return [r.title+(r.t.externalTaskId?' · '+r.t.externalTaskId:''),r.owner+(r.due?' · bis '+stamp(r.due):''),'',
  'Ziel',r.t.scope,'','Nächster Schritt',r.next,
  ...(actions.length?['','Offene Schritte',...actions]:[]),
  ...(r.question?['','Offene Frage',r.question.text]:[]),
  ...(r.blocked&&r.gap?['','Zuletzt erfasste Hürde',r.gap]:[]),
  '','Grundlage vom '+stamp(r.at),...(source.pr?[url+'pull/'+Number(source.pr)]:source.run?[url+'actions/runs/'+Number(source.run)]:[]),
  'Bitte den aktuellen Stand und die bestehende Übergabe prüfen. Ergebnis, Beleg und nächsten Schritt zurückmelden. Keine Wiederholung von kostenpflichtigen Anfragen und keine Freigabe für Produktion.'].join('\n');
}
export function canStageBrief(task,preview){
 return !!task?.id&&!task.localOnly&&!task.assignmentReviewRequired&&!preview&&['assigned','settled'].includes(task.delivery);
}
export function stageBrief(storage,message,task,preview){
 if(!canStageBrief(task,preview))throw Error('Diese Akte ist nicht für eine Übergabe freigegeben.');
 const k='gradecrew-work-fields-v1',field='owner-message-'+task.id;
 const previous=JSON.parse(storage.getItem(k)||'{}');
 if(!previous||typeof previous!=='object'||Array.isArray(previous)||(Object.hasOwn(previous,field)&&previous[field]!==''))throw Error('Bitte zuerst den vorhandenen Entwurf in der Akte prüfen.');
 if(!message.trim()||message.length>12000)throw Error('Bitte 1 bis 12.000 Zeichen verwenden.');
 storage.setItem(k,JSON.stringify({...previous,[field]:message}));
}
export function overview(state,now=Date.now()){
 const feed=projectSource(state),groups=workflowGroups(feed.runs||[]),today=dayKey(now);
 const cases=dayBoard(state.operations?.items||[],state.evidence,now).items;
 const rows=cases.map(i=>{
  const t=i.task,d=t.desk||{},steps=d.steps||[],doneSteps=steps.filter(s=>s.done).length;
  const owner=t.daily?.responsible||d.responsible||i.importStatus.responsible||(!t.assignmentReviewRequired&&t.ownerId!=='local-preview'&&t.observation?.title?.replace(/^GC · /,''))||'Noch zu klären';
  const at=i.evidenceAt||t.source?.at||i.at, stale=!Number.isFinite(Date.parse(at))||now<Date.parse(at)||now-Date.parse(at)>14*86400000;
  const question=openQuestion(t),costs=costOverview(t).current,over=costs.find(c=>['overrun','reservation_overrun'].includes(c.state));
  const signals=[];
  if(d.incident)signals.push({key:'manual:'+Date.parse(d.incident.at)+':'+t.id,title:t.title,text:d.incident.message,at:d.incident.at,level:'critical',kind:'Manuell gemeldet'});
  if(!i.importStatus.fictional&&i.importStatus.failure?.kind==='public'&&!i.importStatus.caution){
   const f=i.importStatus.failure;signals.push({key:'public:'+Date.parse(f.at)+':'+t.id,title:t.title,text:'Fehlgeschlagene Prüfung bei '+f.target+' für '+f.version+'.',at:f.at,level:'critical',kind:'Öffentliche Version'});
  }
  if(over)signals.push({key:'cost:'+Date.parse(over.entry.updatedAt||t.updatedAt)+':'+t.id,title:t.title,text:over.providerLabel+' · '+over.stateLabel,at:over.entry.asOf,level:'critical',kind:'Kostenrahmen'});
  const paused=t.review?.state==='paused';
  const blocked=Boolean((d.sourceBlocker&&!d.steps?.[d.sourceBlocker.step]?.done)||i.failure||i.importStatus.blocked||t.daily?.state==='blocked'||t.assessment?.state==='blocked'||t.delivery==='unknown'||(t.assignmentReviewRequired&&i.pinned?.blocker));
  const finishedPlan=steps.length>0&&steps.length===doneSteps;
  const row={...i,t,domain:t.domainId,owner,at,stale,question,signals,steps,doneSteps,finishedPlan,costs,paused,blocked,
   title:t.title,ready:!blocked&&!paused&&!stale&&!signals.length&&i.testable,alert:signals.length>0,overdue:!!(d.due&&d.due<today&&(d.inquiry?d.inquiry.state!=='closed':!finishedPlan&&!i.done)),
   next:i.next||i.importStatus.next||'Nächsten Schritt festlegen',due:d.due,
   updated:d.history?.at(-1)?.at||t.daily?.updatedAt||t.review?.question?.at||at};
  return row;
 });
 for(const r of rows){
  r.questionStale=!!r.question&&now-Date.parse(r.question.at||r.at)>14*86400000;
 }
 const gate=rows.find(r=>r.t.key==='homepage-gate');
 const signals=rows.flatMap(row=>row.signals.map(s=>({...s,row})));
 for(const g of groups.filter(g=>g.failed&&(g.branch==='main'||/production|live.deploy/i.test(g.title)))){
  const special=g.path.endsWith('/guardian-admit-after-pilot.yml')&&g.branch==='main';
  const critical=/production|live.deploy/i.test(g.title);
  if(!special&&!critical)continue;
  const text=g.id===49238196880?'Die Prüfung von Modell und Preis ist abgelaufen. Vor dem nächsten Anlauf muss das Release-Team die Angaben bestätigen.':'Der letzte erfasste Lauf ist fehlgeschlagen. Ursache und betroffene Umgebung im Protokoll prüfen.';
  signals.push({kind:critical?'Veröffentlichung prüfen':'Freigabe blockiert',title:special?'Startseite wartet auf Freigabe':g.title,text,level:critical?'critical':'hold',key:'run:'+g.id,row:special?gate:null,g,at:g.at});
  if(special&&gate){gate.blocked=true;gate.ready=false;}
 }
 for(const s of signals){
  const desk=s.row?.t.desk;
  s.seen=desk?.seen===s.key||!!desk?.history?.some(e=>e.action==='seen'&&e.key===s.key);
 }
 signals.sort((a,b)=>Number(b.level==='critical')-Number(a.level==='critical')||Number(a.seen)-Number(b.seen)||Date.parse(b.at)-Date.parse(a.at));
 const issues=rows.filter(r=>r.question||r.decision||r.overdue).sort((a,b)=>
  Number(b.overdue)-Number(a.overdue)||Date.parse(b.question?.at||b.updated)-Date.parse(a.question?.at||a.updated));
 for(const r of rows)r.status=indicator(r);
 const score=r=>r.alert?0:r.overdue?1:r.question&&!r.stale?2:r.working?3:r.steps.length&&!r.finishedPlan?4:r.ready?5:r.blocked?6:r.done||r.finishedPlan?9:8;
 rows.sort((a,b)=>score(a)-score(b)||a.t.priority-b.t.priority||Date.parse(b.updated)-Date.parse(a.updated));
 return {rows,issues,signals,feed,groups,active:groups.filter(g=>g.active),costs:rows.flatMap(row=>row.costs.map(c=>({...c,row}))),requests:assignments(state)};
}
export function report(board,now=Date.now()){
 const {signals,rows,issues,feed,groups}=board;
 const list=(items,render)=>items.length?items.map(r=>'- '+render(r)).join('\n'):'Im erfassten Stand keine Einträge.';
 const task=r=>r.title+' · '+(r.badge||r.status)[1]+(r.steps.length?' · '+r.doneSteps+'/'+r.steps.length+' Planschritte':'')+'\n  '+r.owner+' → '+(r.displayNext||r.next)+(r.due?' (bis '+r.due+')':'')+'\n  Stand '+stamp(r.at)+(r.t.source?.pr?' · https://github.com/HerrLoeffler/Hausaufgabe/pull/'+r.t.source.pr:'');
 return ['# GradeCrew · Lagebericht vom '+stamp(new Date(now).toISOString()),'GitHub-Stand '+stamp(feed.seenAt,true)+' · Register '+stamp(feed.registerDate)+' · kein Nachweis der Verfügbarkeit von gradecrew.de.',
 '## Eingriffe',list(signals,s=>s.title+' · '+s.text+(s.g?'\n  https://github.com/HerrLoeffler/Hausaufgabe/actions/runs/'+s.g.id:'')),
 '## Bei Martin',list(issues,r=>r.title+' · '+(r.question?.text||r.next)),
 '## Vorhaben',list(rows,task),'## Letzte Entscheidungen',list(rows.flatMap(r=>(r.t.desk?.history||[]).filter(e=>e.action==='answer').map(e=>({...e,title:r.title}))),e=>e.title+' · '+e.message+' ('+e.reason+')'),
 '## Betrieb',list(groups,g=>g.title+' · '+g.result+' · '+stamp(g.at,true))].join('\n\n');
}

// Public, fixed endpoints. No private work item, user input, cookie or token leaves the client.
export async function readPublic(get,now=Date.now()){
 const page=n=>get('pulls?state=open&sort=updated&direction=desc&per_page=100&page='+n);
 const [pulls,actions]=await Promise.all([page(1),get('actions/runs?per_page=50')]);
 if(!Array.isArray(pulls)||!Array.isArray(actions?.workflow_runs))throw Error('Quelle unvollständig');
 const records=new Map();
 let batch=pulls,limited=false;
 for(let n=1;n<=6;n++){
  if(n>1)batch=await page(n);
  if(!Array.isArray(batch))throw Error('Änderungsliste unvollständig');
  for(const p of batch)if(!records.has(p.number))records.set(p.number,[p.number,short(p.title),p.updated_at,!!p.draft]);
  limited=batch.length===100;
  if(!limited)break;
 }
 const prs=[...records.values()];
 const runs=actions.workflow_runs.map(r=>[r.id,short(r.name),short(r.head_branch),short(r.conclusion||r.status),r.updated_at,short(r.path),short(r.head_sha)]);
 if(prs.some(p=>!Number.isSafeInteger(p[0])||!p[1]||!Number.isFinite(Date.parse(p[2])))||runs.some(r=>!Number.isSafeInteger(r[0])||!r[1]||!Number.isFinite(Date.parse(r[4]))))throw Error('Unvollständige GitHub-Daten');
 return {prs,runs,seenAt:new Date(now).toISOString(),limited};
}
