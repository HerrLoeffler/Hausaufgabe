import {areaNames,stamp} from './desk-model.mjs';
import {channels,ranks,selection,areasFor,proofLabels} from './desk-index.mjs';

export const deskTabs={overview:'Übersicht',areas:'Bereiche',blocked:'Blockiert',needs:'Entscheidungen',tests:'Testbar',inquiries:'Anfragen'};
export const listPages={...deskTabs,projects:'Vorhaben'};
const statusOptions=[['','Alle Stände'],['open','Offene Arbeit'],['stalled','Blockiert'],['ask','Entscheidung nötig'],['working','In Arbeit gemeldet'],['ready','Testbar'],['overdue','Überfällig'],['stale','Stand prüfen'],['imported','Mit Prüfmeldung'],['noPlan','Ohne Schrittplan'],['complete','Plan oder Fall erledigt']];
const mailOptions=[['','Alle Stände'],['open','Offen'],['waiting','Wartet auf Antwort'],['closed','Erledigt'],['overdue','Überfällig']];
const choose=(items,value,option)=>items.map(([v,t])=>option(v,t,v===value)).join('');
const base={area:'',priority:'',sort:'priority',status:'',term:''};
export function createList(page,sub,ui){
 const {esc,ico,btn,option,tag,mark,empty,workRows}=ui;
 const isMail=page==='inquiries',isAreas=page==='areas';
 const settings={...base};
 if(Object.hasOwn(areaNames,sub))settings.area=sub;
 else if(statusOptions.some(([k])=>k===sub))settings.status=sub;
 else if(sub==='finishedPlan'||sub==='done')settings.status='complete';
 else if(sub==='blocked')settings.status='stalled';
 const control=(name,label,opts)=>`<label>${label}<select data-query="${name}">${choose(opts,settings[name],option)}</select></label>`;
 function toolbar(){
  const fields=[
   control('area','Bereich',[['','Alle Bereiche'],...Object.entries(areaNames)]),
   control('status','Bearbeitungsstand',isMail?mailOptions:statusOptions),
   control('priority','Priorität',[['','Alle Prioritäten'],...Object.entries(ranks)]),
   control('sort','Sortieren nach',[['priority','Dringlichkeit'],['due','Frist'],['newest','Neuester Beleg'],['oldest','Ältester Beleg'],['title','Titel A–Z']])
  ];
  return `<form class="gc-controls" role="search" aria-label="Vorgänge filtern">
   <label class="gc-query">Suche<span>${ico('search',17)}<input type="search" data-query="term" value="${esc(settings.term)}" autocomplete="off" placeholder="Thema oder Team …"></span></label>
   <button type="button" class="gc-mobile gc-btn" data-act="filters" aria-expanded="false" aria-controls="gc-choices">${ico('filter')}Filter</button>
   <div id="gc-choices">${fields.join('')}</div>
  </form>`;
 }
 const bar=(done,total)=>total?`<span class="gc-meter-plan"><strong>${done} / ${total}</strong><progress value="${done}" max="${total}" aria-label="${done} von ${total} Planschritten erledigt"></progress></span>`:'<span class="gc-dash" aria-label="Kein Schrittplan erfasst">–</span>';
 function taskRow(r){
  const area=areaNames[r.domain]||'Bereich offen',date=stamp(r.at);
  const title=r.title, channel=r.inquiry?channels[r.inquiry.channel]+' · ':'';
  const hints=[r.due&&!r.closed?'Frist '+stamp(r.due):'',r.stale&&!['Stand prüfen','Zuletzt blockiert'].includes(r.badge[1])?'Stand prüfen':'',r.t.priority===1&&!r.closed?'Priorität hoch':''].filter(Boolean);
  return `<tr class="gc-record" data-case="${esc(r.id)}">
   <th scope="row"><button type="button" data-act="detail" data-id="${esc(r.id)}">${mark(r)}<span><strong>${esc(title)}</strong>
   <small>${esc(channel+area)} · ${date}</small></span></button></th>
   <td class="gc-state">${tag(...r.badge)}${hints.length?`<small>${esc(hints.join(' · '))}</small>`:''}</td>
   <td class="gc-need"><small>${isMail?'Anliegen':'Was fehlt?'}</small> ${esc(isMail?r.t.scope:r.need)}</td>
   <td class="gc-action"><small>${r.closed?'Ergebnis':'Als Nächstes'}</small> ${esc(r.action)}<small class="gc-owner">${esc(r.owner==='Noch zu klären'?'Zuständigkeit offen':r.owner)}</small></td>
   <td class="gc-plancol">${bar(r.doneSteps,r.steps.length)}</td>
   <td class="gc-arrow">${ico('right',17)}</td></tr>`;
 }
 function groupRow(a){
  const top=a.list[0],active=top?`<a href="#/heute/projects/${a.domain}">${esc(a.name)}${ico('right',15)}</a>`:`<span>${esc(a.name)}</span>`;
  return `<tr class="gc-group"><th scope="row">${active}<small>${a.list.length} Vorhaben</small></th>
   <td>${top?`<button data-act="detail" data-id="${esc(top.id)}">${esc(top.title)}</button><small>${esc(top.action)}</small>`:btn('create','Vorhaben anlegen','plus','text',a.domain)}</td>
   ${[[a.blocked,'Blockiert'],[a.questions,'Zu klären'],[a.testable,'Testbar'],[a.stale,'Stand prüfen']].map(([n,label])=>`<td class="gc-number"><small>${label}</small>${top?`<b>${n}</b>`:'–'}</td>`).join('')}
   <td class="gc-plancol">${bar(a.done,a.total)}</td></tr>`;
 }
 function table(head,body,group=false){
  return `<div class="gc-sheet"><table class="${group?'gc-group-table':'gc-case-table'}" aria-label="${listPages[page]}"><thead><tr>${head.map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>`;
 }
 function renderResults(b,portable){
  const all=b.index,filtered=selection(all,{...settings,page});
  const changed=Object.keys(base).some(k=>settings[k]!==base[k]);
  const groups=isAreas?areasFor(filtered,!settings.status&&!settings.term&&!settings.priority).filter(g=>!settings.area||g.domain===settings.area):[];
  if(isAreas&&settings.sort!=='priority'){
   groups.sort((a,b)=>settings.sort==='title'?a.name.localeCompare(b.name,'de'):
    (a.list.length?filtered.indexOf(a.list[0]):Infinity)-(b.list.length?filtered.indexOf(b.list[0]):Infinity));
  }
  const count=isAreas?groups.length:filtered.length;
  const noun=isAreas?count===1?'Bereich':'Bereiche':isMail?count===1?'manuelle Anfrage':'manuelle Anfragen':'Vorhaben';
  const content=isAreas?table(['Bereich','Als Nächstes','Blockiert','Zu klären','Testbar','Stand prüfen','Plan'],groups.map(groupRow).join(''),true):
   table([isMail?'Anfrage':'Vorhaben','Status',isMail?'Anliegen':'Was fehlt?',isMail?'Schritt oder Ergebnis':'Nächster Schritt','Plan',''],filtered.map(taskRow).join(''));
  const jobs=changed?[]:page==='needs'?b.requests.filter(t=>t.needs):page==='overview'?b.requests:[];
  const info=isMail?'Noch keine Anfrage manuell erfasst.':page==='blocked'?'Im erfassten Stand ist kein Hindernis gemeldet.':page==='tests'?'Für diesen Stand ist kein aktueller Testweg belegt.':page==='needs'?'Keine Rückfragen oder überfälligen Vorhaben erfasst.':'Keine passenden Vorhaben.';
  return `<div class="gc-caption"><h2 aria-live="polite">${!changed&&page==='overview'?'Nach Dringlichkeit':count+' '+noun}${settings.area&&!isAreas?' · '+esc(areaNames[settings.area]):''}</h2>
   <div class="gc-tools-line">${settings.area&&!portable?`<a class="gc-go" href="#/arbeit/bereich/${esc(settings.area)}">Bereichsakte öffnen</a>`:''}${changed?btn('reset','Zurücksetzen','back','text'):''}
   ${isMail?btn('inquiry-new','Anfrage erfassen','plus','primary'):`<a class="gc-mailhint" href="#/heute/inquiries">${ico('mail',16)}E-Mail nicht verbunden</a>`}</div></div>
   ${jobs.length?`<section class="gc-panel gc-jobs">${workRows(jobs)}</section>`:''}
   ${page==='tests'?'<p class="gc-explain">Öffne ein Vorhaben für Testort, Fassung und Ablauf. Die Prüfung gilt jeweils nur für den genannten Teil.</p>':''}
   ${isMail?mailSummary(all):''}
   ${count?content:`<section class="gc-panel">${empty(changed?'Keine Treffer. Ändere einen Filter oder setze die Auswahl zurück.':info)}</section>`}
   ${count?'<p class="gc-explain">Plan zählt erledigte Schritte. Ein Strich bedeutet, dass kein Schrittplan vorliegt. Die Veröffentlichung wird separat geprüft.</p>':''}`;
 }
 function mailSummary(all){
  const requests=selection(all,{page:'inquiries'}),pending=requests.filter(r=>!r.closed),high=pending.filter(r=>r.high||r.overdue||r.stalled),waiting=pending.filter(r=>r.inquiry.state==='waiting');
  return `<section class="gc-mail-box">${ico('mail',21)}<div><strong>Kein Postfach verbunden</strong><p>Hier siehst du nur selbst erfasste Anfragen. Es werden keine E-Mails gelesen oder versandt.</p>
   ${requests.length?`<p>${pending.length} unerledigt · ${high.length} dringend · ${waiting.length} warten auf Antwort</p>`:''}</div></section>`;
 }
 function init(body,b,portable){
  const box=body.querySelector('.gc-index');
  box.innerHTML=toolbar()+'<div class="gc-hits"></div>';
  const form=box.querySelector('form'),refresh=()=>{box.querySelector('.gc-hits').innerHTML=renderResults(b,portable);};
  form.onsubmit=e=>e.preventDefault();
  form.oninput=e=>{if(e.target.dataset.query==='term'){settings.term=e.target.value;refresh();}};
  form.onchange=e=>{if(e.target.dataset.query){settings[e.target.dataset.query]=e.target.value;refresh();}};
  box.onclick=e=>{
   const hit=e.target.closest('button');
   if(hit?.dataset.act==='reset'){
    Object.assign(settings,base);for(const field of form.querySelectorAll('[data-query]'))field.value=settings[field.dataset.query];
    refresh();form.querySelector('input').focus();return;
   }
   if(hit?.dataset.act==='filters'){const open=form.classList.toggle('is-open');hit.setAttribute('aria-expanded',String(open));return;}
   if(hit||e.target.closest('a')||window.getSelection()?.toString())return;
   e.target.closest('tr[data-case]')?.querySelector('button').click();
  };
  refresh();
 }
 return init;
}

export function evidenceList(r,{esc,tag}){
 const names={local:'Lokal',test:'Testseite',public:'Öffentlich'};
 const imported=r.importStatus;
 const traces=imported.environments.map(env=>`<details class="gc-proof"><summary>${esc(names[env.kind])} · ${esc(env.target)}</summary>
  <small>Fassung ${esc(env.version)}</small>
  ${env.stages.map(s=>`<p><b>${proofLabels[s.stage]}</b> · ${s.stale?'Veraltet · ':''}${esc(({passed:'Bestanden',failed:'Fehler',unknown:'Offen',withdrawn:'Zurückgezogen'})[s.status])} ${s.at?stamp(s.at):''}</p>
   ${s.evidence?`<p>${esc(s.evidence.summary)}</p>${s.evidence.steps?`<p>${esc(s.evidence.steps)}</p>`:''}<small>${esc(s.evidence.reference)}</small>`:''}`).join('')}</details>`).join('');
 const local=r.locations.filter(x=>!imported.testLocations.includes(x)).map(x=>`<details class="gc-proof"><summary>${esc(names[x.kind])} · ${esc(x.target)}</summary><small>${stamp(x.at)} · ${esc(x.version)}</small><p>${esc(x.steps)}</p></details>`).join('');
 if(!traces&&!local&&!imported.present)return '';
 return `<section class="gc-traces"><h3>Prüfnachweise</h3>
 ${imported.caution?tag('hold','Vorbehalt · Zuordnung prüfen'):''}
 ${imported.present?`<p>${esc(imported.work?.summary)}</p><small>${esc(imported.feeds.map(([,feed])=>feed.sourceLabel+' · '+stamp(feed.capturedAt,true)).join(' / '))}</small>`:''}
 ${!imported.environments.some(e=>e.kind==='public'&&e.stages.some(s=>s.qualified))?'<small>Öffentlicher Stand nicht bestätigt.</small>':''}
 ${traces}${local}</section>`;
}
