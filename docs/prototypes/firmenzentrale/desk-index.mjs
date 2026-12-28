import {areaNames} from './desk-model.mjs';

export const channels={mail:'E-Mail',phone:'Telefon',form:'Formular',other:'Sonstiges'};
export const inquiryStates={open:'Offen',waiting:'Wartet auf Antwort',closed:'Erledigt'};
export const ranks={1:'Hoch',2:'Normal',3:'Später'};
export const norm=x=>String(x??'').toLocaleLowerCase('de').normalize('NFD').replace(/\p{M}/gu,'').replace(/ß/g,'ss');
const firstLine=s=>String(s||'').match(/^.*?[.!?](?=\s|$)/)?.[0]||String(s||'').split('\n')[0];
const time=s=>Date.parse(s)||0;
const stageLabel={local_checked:'Lokal geprüft',test_deployed:'Testseite bereitgestellt',test_tried:'Testseite ausprobiert',public:'Öffentliche Seite'};
export const proofLabels=stageLabel;

// Editorially shortened gaps only for these exact records. An update invalidates the caption.
const gaps={
 'b24d12cb2f9d':'Anmeldung und weitere Geräte noch ungeprüft.',
 '547787e44486':'Lehrkraftansicht bisher nur lokal geprüft.',
 '91e8e8a58f40':'Import als Lehrkraft auf der Testseite fehlt.',
 '68433d4b9d63':'Gemeinsamer Test mit dem Klassendienst fehlt.',
 'b61829d6ee58':'Weg von der Freigabe zum Original noch offen.',
 '2269ac259ded':'Handschrift und Erkennungsqualität noch offen.',
 '0da3a92d354b':'Eine richtige Formatabsage kann die einzige Korrektur verbrauchen.'
};
export function indexRows(board){
 const warnings=new Map();
 for(const s of board.signals)if(s.row&&!warnings.has(s.row.id))warnings.set(s.row.id,s);
 return board.rows.map(row=>{
  const r={...row}, info=r.importStatus, d=r.t.desk||{}, signal=warnings.get(r.id);
  r.inquiry=d.inquiry;
  r.closed=r.inquiry?.state==='closed';
  r.stalled=Boolean(r.blocked||signal||r.failure||info.caution||r.paused);
  r.ask=!!(r.question||r.decision||r.overdue);
  r.ready=!!(r.ready&&!r.stalled&&!r.closed&&!r.stale);
  r.sourceNext=info.next;
  // A local plan is authoritative. A feed does not silently replace it.
  r.hasLocalPlan=!!(d.responsible||d.history?.some(e=>e.action==='plan')||r.t.daily?.updatedAt||r.paused);
  r.displayNext=r.closed?r.inquiry.reason||'Anfrage erledigt':(!r.hasLocalPlan&&!info.caution&&info.next)||r.next;
  const feed=info.feeds.length===1?info.feeds[0][1]:null;
  const caption=!info.caution&&!r.stale&&feed?.sourceId==='gradecrew-web-qa'&&gaps[feed.recordHash?.slice(0,12)];
  const fault=r.failure?.evidence?.summary||r.failure?.name;
  const step=r.steps.find(s=>!s.done)?.label;
  const reason=d.sourceBlocker&&!r.steps[d.sourceBlocker.step]?.done?d.sourceBlocker.reason:'';
  const oldGaps={'secure-review':'Antwort auf die Ablehnung noch zu prüfen.', 'remy-routing':'Prüfung im Schulbetrieb steht aus.',
    'workspace-study':'Referenzansicht und Tests der fünf Kernabläufe fehlen.', 'fair-pitch':'Teilnahmebedingungen noch nicht abgeglichen.',
    'evidence-central-20261214':'Bedienabnahme und Produktanbindung stehen aus.'};
  const sourceGap=!r.finishedPlan&&!info.present&&!d.history?.length&&oldGaps[r.t.key];
  const need=signal?.text||(r.failure?.evidence&&caption)||fault||(info.caution?'Widersprüchliche Belege klären.':'')||reason||r.question?.text||
   (r.stalled?r.pinned?.blocker||r.gap:'')||(r.closed?d.inquiry.reason:'')||d.inquiry?.reason|| (d.inquiry?r.t.scope:'')||
   sourceGap||
   caption||(info.present?info.work?.summary:'')||
   (r.finishedPlan?'Alle Planschritte erledigt.':step||r.gap)||'Kein Hindernis erfasst.';
  r.need=firstLine(need).replaceAll(';',',');
  r.action=firstLine(r.displayNext).split(';')[0];
  r.details=signal;
  r.high=r.t.priority===1;
  r.badge=r.alert?['critical','Kritisch']:r.stalled?['hold',r.stale?'Zuletzt blockiert':r.paused?'Pausiert':info.caution?'Vorbehalt':'Blockiert']:
    r.overdue?['critical','Überfällig']:r.question?['ask','Rückfrage']:r.inquiry?[r.closed?'good':'blue',inquiryStates[r.inquiry.state]]:
    r.stale?['muted','Stand prüfen']:r.ready?['good','Testbar']:r.status;
  r.rank=r.alert?0:r.overdue?1:r.stalled&&!r.stale?2:r.ask&&!r.questionStale?3:
   r.stalled?4:r.closed||(!r.inquiry&&(r.done||r.finishedPlan)&&!r.ask)?9:r.inquiry&&r.high?3:r.ask?5:r.high?6:r.stale?8:7;
  r.search=norm([r.title,areaNames[r.domain],r.owner,r.t.externalTaskId,r.t.source?.pr,r.need,r.gap,r.t.scope,r.next,r.displayNext,
   channels[r.inquiry?.channel],r.inquiry?.reason,r.question?.text,r.badge[1],info.work?.summary,
   ...r.steps.map(s=>s.label),...info.environments.map(e=>e.target+' '+e.version)].join(' '));
  return r;
 });
}

export function selection(all,{page='overview',area='',status='',priority='',sort='priority',term=''}={}){
 const words=norm(term).trim().split(/\s+/).filter(Boolean);
 const result=all.filter(r=>(page==='blocked'?r.stalled:page==='needs'?r.ask:page==='tests'?r.ready:page==='inquiries'?r.inquiry:true)
  &&(!area||r.domain===area)&&(!priority||(priority==='3'?r.t.priority>=3:r.t.priority===Number(priority)))
  &&(!status||(status==='noPlan'?!r.steps.length:status==='open'?(r.inquiry?(page==='inquiries'?r.inquiry.state==='open':!r.closed):!r.closed&&!r.finishedPlan&&!r.done||r.stalled||r.ask):
   status==='waiting'?r.inquiry?.state==='waiting':status==='complete'?(r.inquiry?r.closed:r.finishedPlan||r.done)&&!r.stalled&&!r.ask:!!r[status]))
  &&words.every(word=>r.search.includes(word)));
 const byName=(a,b)=>a.title.localeCompare(b.title,'de');
 return result.sort((a,b)=>(sort==='title'?byName(a,b):sort==='newest'?time(b.at)-time(a.at):sort==='oldest'?time(a.at)-time(b.at):
  sort==='due'?(a.due||'9999').localeCompare(b.due||'9999'):0)||
  a.rank-b.rank||a.t.priority-b.t.priority||Number(!a.details)-Number(!b.details)||time(b.at)-time(a.at)||byName(a,b));
}

export function areasFor(rows,includeEmpty){
 return Object.entries(areaNames).map(([domain,name])=>{
  const list=rows.filter(r=>r.domain===domain);
  return {domain,name,list,blocked:list.filter(r=>r.stalled).length,questions:list.filter(r=>r.ask).length,
    testable:list.filter(r=>r.ready).length,stale:list.filter(r=>r.stale).length,
    done:list.reduce((n,r)=>n+r.doneSteps,0),total:list.reduce((n,r)=>n+r.steps.length,0)};
 }).filter(a=>includeEmpty||a.list.length).sort((a,b)=>(a.list[0]?.rank??99)-(b.list[0]?.rank??99)||b.blocked-a.blocked||a.name.localeCompare(b.name,'de'));
}
