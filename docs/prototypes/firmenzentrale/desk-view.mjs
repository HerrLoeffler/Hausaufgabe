import {createList,deskTabs,listPages,evidenceList} from './desk-list.mjs';
import {channels,inquiryStates,ranks,indexRows,selection} from './desk-index.mjs';
import {overview,stages,areaNames,stamp,report,dayKey,brief,stageBrief,canStageBrief} from './desk-model.mjs';
import {amountText} from './cost-model.mjs';

const paths={
 mail:'M3 5h18v14H3zM3 6l9 7 9-7',filter:'M3 6h18M6 12h12M9 18h6',
 block:'M4 4l16 16M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0',
 more:'M5 11h1v1H5zM12 11h1v1h-1zM19 11h1v1h-1z',
 logo:'M4 3h7v7H4zM14 3h6v4h-6zM4 13h7v8H4zM14 10h6v11h-6z',
 home:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 ask:'M21 11a9 9 0 0 1-12 9l-6 1 1-6a9 9 0 1 1 17-4M9 10a3 3 0 1 1 4.5 2.6Q12 13 12 14m0 3h.01',
 list:'M9 5h12M9 12h12M9 19h12M2 5l1 1 2-3M2 12l1 1 2-3M2 19l1 1 2-3',
 team:'M12 5a4 4 0 1 0 0 .1M2 21v-2a6 6 0 0 1 12 0v2M16 3a4 4 0 0 1 0 8m1 3q5 1 5 7',
 grid:'M12 3 2 8l10 5 10-5zM2 12l10 5 10-5M2 16l10 5 10-5',
 run:'M2 12h5l3-9 4 18 3-9h5',chart:'M4 20V4m0 16h17M8 16v-4m5 4V6m5 10V9',
 cost:'M3 6h16v15H3V6l14-3v3m-2 5h6v5h-6z',
 book:'M12 6Q7 2 2 5v15q5-3 10 1 5-4 10-1V5q-5-3-10 1v15',
 file:'M14 3H5v18h14V8zM14 3v6h5M8 13h8m-8 4h6',
 sync:'M20 5v6h-6M4 19v-6h6M20 10a8 8 0 0 0-14-4M4 14a8 8 0 0 0 14 4',
 search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M16 16l5 5',
 plus:'M12 5v14M5 12h14',right:'m9 6 6 6-6 6',back:'m15 6-6 6 6 6',close:'M5 5l14 14M19 5 5 19',
 bell:'M4 17h16l-2-3V9a6 6 0 1 0-12 0v5zM10 20q2 3 4 0',
 warn:'M10 4 2 18q-1 2 2 2h16q3 0 2-2L14 4q-2-3-4 0M12 9v4m0 3h.01',
 web:'M3 5h18v14H3zM3 9h18M6 7h.1M9 7h.1',native:'M6 3h12v18H6zM10 6h4m-3 12h2',
 brain:'M12 3v18M12 9 6 5H3v4l4 3-4 3v4h3l6-4m0-6 6-4h3v4l-4 3 4 3v4h-3l-6-4',
 pen:'m4 15 12-12 5 5L9 20l-6 1zM14 5l5 5M3 15l6 6',
 cloud:'M6 18a4 4 0 0 1 0-8A6 6 0 0 1 18 9a4.5 4.5 0 1 1 0 9z',
 arrow:'M4 12h16m-6-6 6 6-6 6',menu:'M3 6h18M3 12h18M3 18h18',
 check:'m4 12 5 5L20 6',external:'M14 4h6v6M20 4l-9 9M9 5H4v15h15v-5',
 date:'M3 5h18v16H3zM3 10h18M8 3v5M16 3v5',info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v6m0-10h.01',
 git:'M6 8a2.5 2.5 0 1 0-.1 0M6 16V8m0 13a2.5 2.5 0 1 0-.1 0M18 16V9q0-4-5-4h-2m3-3-3 3 3 3m4 13a2.5 2.5 0 1 0-.1 0',
 clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',download:'M12 3v12m-5-5 5 5 5-5M4 15v6h16v-6',
};
const esc=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const ico=(k,n=18)=>`<svg aria-hidden="true" width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]||paths.grid}"/></svg>`;
const tag=(kind,label)=>`<span class="gc-tag ${esc(kind)}">${esc(label)}</span>`;
const btn=(a,t,icon='',cls='',id='')=>`<button type="button" class="gc-btn ${cls}" data-act="${a}" data-id="${esc(id)}">${icon?ico(icon):''}${esc(t)}</button>`;
const go=(hash,label,icon='right')=>`<a class="gc-go" href="#/heute/${hash}">${esc(label)}${ico(icon,15)}</a>`;
const external=(path,title)=>`<a class="gc-go" href="https://github.com/HerrLoeffler/Hausaufgabe/${esc(path)}" target="_blank" rel="noopener noreferrer">${esc(title)}${ico('external',15)}</a>`;
const empty=t=>`<p class="gc-empty">${esc(t)}</p>`;
const option=(v,t,selected)=>`<option value="${esc(v)}"${selected?' selected':''}>${esc(t)}</option>`;
const sourceLink=t=>t.source?.pr?external('pull/'+Number(t.source.pr),'PR #'+t.source.pr):t.source?.run?external('actions/runs/'+Number(t.source.run),'Prüflauf öffnen'):'';
const areaIcon={web:'web',learning:'book',native:'native',strategy:'chart',games:'grid',central:'home',operations:'run',classroom:'team',design:'pen',customers:'ask',governance:'file'};
function mark(r){
 const [icon,color]=({'remy-routing':['brain','blue'],'wilma-results':['pen','violet'],'secure-review':['native','green'],'fair-pitch':['chart','orange'],'homepage-gate':['web','orange']})[r.t.key]||[areaIcon[r.domain],r.domain==='design'?'violet':'cyan'];
 return `<span class="gc-mark ${color}">${ico(icon,20)}</span>`;
}
const statusText={success:'Bestanden',failure:'Fehlgeschlagen',cancelled:'Abgebrochen',in_progress:'Läuft',pending:'Wartet',queued:'Eingereiht',waiting:'Wartet',skipped:'Übersprungen',action_required:'Eingriff nötig',timed_out:'Zeit abgelaufen'};
const labels={...listPages,ops:'Betrieb',release:'Releases',cost:'Kosten',changes:'Änderungen',journal:'Verlauf',sources:'Datenquellen'};
function progress(r){
 if(!r.steps.length)return tag(...r.status);
 return `<span class="gc-progress"><span class="gc-bars" aria-hidden="true">${r.steps.map(s=>`<i class="${s.done?'filled':''}"></i>`).join('')}</span><span aria-label="${r.doneSteps} von ${r.steps.length} Planschritten">${r.doneSteps} / ${r.steps.length}</span></span>`;
}
function row(r,full=false){
 return `<button type="button" class="gc-row ${full?'gc-full':''}" data-act="detail" data-id="${esc(r.id)}">
 ${mark(r)}<span class="gc-main"><strong>${esc(r.title)}</strong><small>${r.blocked&&r.steps.length?'<b class="gc-hold">Blockiert · </b>':''}${esc(r.next)}</small></span>
 ${full?`<span class="gc-meta">${esc(r.owner)}<small>${r.due?'Bis '+stamp(r.due):'Stand '+stamp(r.at)}</small></span>`:''}
 ${full&&r.steps.length?tag(...r.status):full?'<span></span>':''}${progress(r)}${ico('right',16)}</button>`;
}
function signal(s){
 const seen=s.seen?'Gesehen':'',g=s.g;
 return `<article class="gc-alert ${s.level}${s.seen?' seen':''}" ${s.level==='critical'&&!s.seen?'role="alert"':''}><div class="gc-alert-symbol">${ico('warn',22)}</div>
 <div><div class="gc-line">${tag(s.level,s.kind)}<small>${esc([g?.count>1?g.count+' Fehlversuche':'',stamp(s.at,true),seen].filter(Boolean).join(' · '))}</small></div>
 <h2>${esc(s.title)}</h2><p>${esc(s.text)}</p></div><div class="gc-actions">${s.row?btn('detail','Prüfen','', 'dark',s.row.id):external('actions/runs/'+g.id,'Prüflauf')}${s.row&&!s.seen?btn('seen','Gesehen','check','text',s.key):''}</div></article>`;
}
function header(title,link=''){return `<header class="gc-head"><h2>${esc(title)}</h2>${link}</header>`;}
function stageSummary(feed){
 const entries=Object.entries(stages).map(([k,t])=>[k,t,feed.streams.filter(s=>s[2]===k).length]);
 const other=feed.streams.length-entries.reduce((n,x)=>n+x[2],0);
 if(other)entries.push(['unknown','Offen',other]);
 return `<div class="gc-distribution" aria-hidden="true">${entries.map(([key,,n])=>`<span class="s-${key}">${'<i></i>'.repeat(n)}</span>`).join('')}</div>
 <div class="gc-legend">${entries.map(([key,t,n])=>`<a class="s-${key}" href="#/heute/release/${key}"><i></i>${esc(t)} <b>${n}</b></a>`).join('')}</div>`;
}
function runs(groups,n=Infinity){
 return groups.slice(0,n).map(g=>`<div class="gc-run">${ico('run')}<div><strong>${esc(g.title)}</strong><small>${esc(g.branch)} · ${stamp(g.at,true)}</small></div>
 ${tag(g.failed?'hold':g.active?'blue':g.result==='success'?'good':'muted',statusText[g.result]||g.result)}${external('actions/runs/'+Number(g.id),'Protokoll')}</div>`).join('')||empty('Keine Läufe im Auszug.');
}
function timeline(b,n=Infinity){
 return b.rows.flatMap(r=>(r.t.desk?.history||[]).map(e=>({e,r}))).sort((a,b)=>Date.parse(b.e.at)-Date.parse(a.e.at)).slice(0,n).map(({e,r})=>
 `<button class="gc-event" data-act="detail" data-id="${esc(r.id)}"><small>${stamp(e.at,true)}</small><strong>${esc(r.title)}</strong><span>${esc(eventText(e))}</span>${ico('right')}</button>`).join('')||empty('Sobald du Entscheidungen oder Schritte speicherst, erscheinen sie hier.');
}
function eventText(e){
 const action={inquiry:'Anfrage · '+inquiryStates[e.state],answer:'Entscheidung',question:'Rückfrage',raise:'Als kritisch gemeldet',resolve:'Meldung geklärt',seen:'Gesehen',plan:'Plan geändert',add:'Schritt ergänzt',step:e.done?'Schritt erledigt':'Schritt geöffnet',note:'Notiz',created:'Angelegt'};
 return [action[e.action],e.message||e.label||e.next,e.reason].filter(Boolean).join(' · ');
}
function workRows(rows){
 return rows.map(t=>`<a class="gc-job" href="${t.route}"><div><strong>${esc(t.title)}</strong><small>${stamp(t.at,true)}</small></div>${tag(t.needs?'hold':'blue',t.status)}${ico('right',15)}</a>`).join('');
}
function rowsSummary(b){
 const imported=b.index.filter(r=>r.imported);
 const latest=imported.map(r=>r.importStatus.at).filter(Boolean).sort((a,b)=>Date.parse(b)-Date.parse(a))[0];
 return b.rows.length+' Vorhaben. '+(latest?imported.length+' mit Prüfmeldung, zuletzt vom '+stamp(latest,true)+'.':'');
}
function pages(page,sub,b,client){
 const {feed,signals,groups}=b;
 const panel=body=>`<section class="gc-panel">${body}</section>`;
 const search=(label,filter='')=>`<div class="gc-filter"><label>${ico('search')}<input type="search" aria-label="${esc(label)}" placeholder="${esc(label)}" id="gc-filter"></label>${filter}</div>`;
 const filter=(items,selected)=>`<select id="gc-select" aria-label="Filtern">${items.map(([v,t])=>option(v,t,v===selected)).join('')}</select>`;
 const group=(title,body)=>panel(header(title)+body);
 if(Object.hasOwn(listPages,page))return '<div class="gc-index"></div>';
 if(page==='ops')return signals.map(signal).join('')+(b.requests.length?group('Aktuelle Aufträge',workRows(b.requests)):'')+group('Prüfläufe',`<p class="gc-pad">Letzter Lauf je Ablauf und Zweig aus ${feed.runs.length} Meldungen vom ${stamp(feed.runTime||feed.seenAt,true)}. Hier siehst du technische Prüfungen. Die Erreichbarkeit von gradecrew.de wird hier nicht überwacht.</p>`+runs(groups))+
  (client.portable?'':'<a class="gc-go" href="#/arbeit/releases">Hosting und technische Nachweise öffnen</a>');
 if(page==='release'){
  return panel(`<div class="gc-pad"><small>Projektregister vom ${stamp(feed.registerDate)} · ${feed.streams.length} Einträge</small>${stageSummary(feed)}${external('blob/'+feed.sha+'/GRADECREW_STATE.json','Originalregister')}</div>`)+
  search('Thema oder Zuständigkeit',filter([['all','Alle Stufen'],...Object.entries(stages)],sub||'all'))+
  panel(feed.streams.filter(s=>!sub||sub==='all'||sub===s[2]).map(([id,title,stage,owner,next])=>`<details class="gc-fold"><summary><strong>${esc(title||id)}</strong>${tag(stage==='production'?'good':'blue',stages[stage]||'Offen')}</summary><p>${esc(owner||'Zuordnung offen')}</p><p>${esc(next||'Nächsten Schritt im Register prüfen.')}</p><small>${esc(id)}</small></details>`).join('')||empty('Keine Einträge in dieser Stufe.'));
 }
 if(page==='changes')return `<p>${feed.limited?'Begrenzter Auszug der zuletzt aktualisierten Änderungen':'Offene Änderungen im erfassten Auszug'} vom ${stamp(feed.seenAt,true)}. Ein Entwurf ist noch keine Freigabe.</p>`+search('Änderung oder Nummer finden')+
  panel(feed.prs.map(([id,title,at,draft])=>`<div class="gc-run">${ico('git')}<div><strong>${esc(title)}</strong><small>${stamp(at,true)}</small></div>${tag(draft?'muted':'blue',draft?'Entwurf':'Offen')}${external('pull/'+Number(id),'#'+Number(id))}</div>`).join('')||empty('Keine offenen Änderungen erfasst.'));
 if(page==='cost')return group('Kostenrahmen je Vorhaben',b.costs.map(({row,entry,stateLabel,providerLabel,incurredMinor,afterReservationMinor,currency})=>`<button class="gc-event" data-act="detail" data-id="${esc(row.id)}"><span>${esc(providerLabel)}</span><strong>${esc(row.title)}</strong><span>${esc(stateLabel)}<small>Belegt ${esc(amountText(incurredMinor,currency))} · Rest ${esc(amountText(afterReservationMinor,currency))}</small></span>${ico('right')}</button>`).join('')||empty('Für diese Vorhaben sind keine aktuellen Belege erfasst. Unbekannte Beträge bleiben offen.'))+
 group('Interner Verbrauch',`<div class="gc-pad"><strong>Wilma · 0,071595 €</strong><p>Vier abgerechnete Anfragen aus dem Staging-Protokoll vom 09.12.2026. Der Betrag ist eine interne Berechnung. Es liegt hier keine Anbieterrechnung vor.</p>${external('pull/462','Herkunft prüfen')}</div>`)+`<p>${client.portable?'Die Datei enthält keine privaten Kostenakten. Die Pflege ist in der lokalen Mac-Vorschau pro Vorgang möglich.':'Die lokale Kostenakte trennt Belege und Reservierungen. Sie löst keine Zahlung aus.'}</p>`;
 if(page==='journal')return group('Deine letzten Änderungen',timeline(b));
 if(page==='sources')return group('Projektquellen',`<div class="gc-pad"><h3>Arbeitsstand</h3>
 <p>${rowsSummary(b)} Öffne ein Vorhaben, um den Umfang der einzelnen Prüfung zu sehen. Vorhaben ohne aktuellen Beleg tragen den Hinweis „Stand prüfen“.</p>
 <p>Die Reihenfolge priorisiert kritische Meldungen, verstrichene Fristen und Blockaden. Danach folgen Rückfragen und die eingestellte Priorität. Ein Testweg ist keine Freigabe.</p>
 <h3>GitHub</h3><p>Änderungen und Prüfläufe vom ${stamp(feed.seenAt,true)}. Die letzten ${feed.runs.length} Prüfläufe werden nach Ablauf und Zweig gruppiert.</p>
 ${client.portable?`<p>Beim Abgleich liest die Datei öffentliche GitHub-Daten von HerrLoeffler/Hausaufgabe. Es werden keine Arbeitsnotizen übertragen. Mit der Automatik prüft die sichtbare Ansicht alle fünf Minuten bis zum Schließen oder Neuladen. Bei Ausfall bleibt der letzte Stand sichtbar.</p><div class="gc-line">${btn('sync','Jetzt abgleichen','sync','primary')}${btn('auto',client.auto?'Automatik ausschalten':'Automatik einschalten','clock')}</div>`:`<a href="#/verbindungen" class="gc-go">Verbindungen und Quellen öffnen</a>`}
 <h3>Fachstand</h3><p>Das Projektregister vom ${stamp(feed.registerDate)} und die datierten Vorgänge sind eigene Quellen. Eine grüne technische Prüfung ändert beides nicht.</p>${external('blob/'+feed.sha+'/GRADECREW_STATE.json','Register')}<h3>Speicher</h3>
 <p>${client.portable?'Deine Änderungen bleiben in diesem Browserprofil unter dem aktuellen Dateipfad. Vor dem Verschieben oder Löschen von Browserdaten den Stand sichern. Die Mac-App und diese Datei gleichen private Einträge nicht automatisch ab.':'Diese Ansicht nutzt den lokalen Vorgangsspeicher der Zentrale.'} Keine Passwörter oder Schülerdaten eintragen.</p>
 ${client.portable?btn('backup','Sicherung herunterladen','download')+btn('restore','Sicherung einlesen','file'):''}</div>`);
 return '';
}

const field=(label,key,value='',type='text',required=true,max=160)=>`<label class="gc-field">${esc(label)}${type==='area'?`<textarea rows="3" name="${key}" maxlength="${max}" ${required?'required':''}>${esc(value)}</textarea>`:`<input type="${type}" name="${key}" value="${esc(value)}" maxlength="${max}" ${required?'required':''}>`}</label>`;
const message=(label='Notiz')=>field(label,'message','','area',true,2000);
const reason=()=>field('Begründung oder Nachweis','reason','','area',true,800);
const select=(key,label,options,v)=>`<label class="gc-field">${label}<select name="${key}">${options.map(([k,t])=>option(k,t,v===k)).join('')}</select></label>`;
const save=(title='Speichern')=>`<div class="gc-submit"><button class="gc-btn primary" type="submit">${title}</button>${btn('cancel','Zurück')}</div>`;
function detail(r,b,client){
 const d=r.t.desk||{},alerts=b.signals.filter(s=>s.row?.id===r.id);
 return `<div class="gc-line">${tag(...r.badge)}<span>${esc(areaNames[r.domain])}</span></div>
 ${r.t.source?.kind==='selected_status_file'?'':`<p>${esc(r.t.scope)}</p>`}
 ${r.inquiry?`<section class="gc-note ask"><small>Manuell erfasst · ${esc(channels[r.inquiry.channel])} · ${stamp(r.inquiry.at)}</small>
 <h3>${esc(inquiryStates[r.inquiry.state])}</h3><p>${esc(r.inquiry.reason)}</p>${btn('inquiry-state','Anfragestatus ändern','pen','text')}</section>`:''}
 ${r.stalled&&!alerts.length?`<div class="gc-note hold"><b>Was fehlt?</b><p>${esc(r.need)}</p></div>`:''}
 ${alerts.map(s=>`<div class="gc-note ${s.level}"><strong>${esc(s.kind)}</strong><p>${esc(s.text)}</p>${s.g?external('actions/runs/'+s.g.id,'Prüflauf ansehen'):''} ${s.seen?tag('muted','Gesehen'):btn('seen','Gesehen','check','text',s.key)} ${s.key.startsWith('manual:')?btn('resolve','Klärung dokumentieren'):''}</div>`).join('')}
 ${r.question?`<section class="gc-note ask"><small>Rückfrage vom ${stamp(r.question.at||r.at)}${r.questionStale?' · Stand prüfen':''}</small><h3>${esc(r.question.text)}</h3><p>${esc(r.question.why)}</p>${btn('answer','Antwort festhalten','ask','primary')}</section>`:''}
 <div class="gc-next"><small>${r.closed?'Ergebnis':'Als Nächstes'}</small><h3>${esc(r.displayNext)}</h3><p>${esc(r.owner)} · ${esc(ranks[r.t.priority]||"Später")}${r.due?' · bis '+stamp(r.due):''}</p><div class="gc-line gc-wrap">${btn('plan','Plan bearbeiten','pen','text')}${btn('brief','Auftrag vorbereiten','file','text')}</div></div>
 ${r.displayNext!==r.next?`<p class="gc-context">Hinterlegter Schritt · ${esc(r.next)}</p>`:''}
 ${r.sourceNext&&r.displayNext!==r.sourceNext?`<p class="gc-context">Aus der Prüfung · ${esc(r.sourceNext)}</p>`:''}
 ${evidenceList(r,{esc,tag})}
 ${r.gap&&r.gap!==r.need?`<p class="gc-context">${esc(r.gap)}</p>`:''}
 <div class="gc-line spread"><h3>Arbeitsschritte</h3>${r.steps.length?progress(r):''}</div>
 ${r.steps.map((s,i)=>`<button type="button" class="gc-step" data-act="step" data-id="${i}" ${s.source==='project'?'disabled':''}><span class="gc-box ${s.done?'on':''}">${s.done?ico('check',15):''}</span><span>${esc(s.label)}${s.reason?`<small>${esc(s.reason)}</small>`:''}</span><small>${s.source==='project'?'Quelle':s.done?'Lokal':'Offen'}</small></button>`).join('')}
 ${btn('add','Schritt ergänzen','plus','text')}
 <div class="gc-line gc-tools">${btn('note','Notiz','pen')}${!r.question?btn('question','Rückfrage','ask'):''}${!d.incident?btn('raise','Kritisch melden','warn','danger'):''}</div>
 ${client.portable?'':`<a class="gc-go" href="#/arbeit/auftrag/${encodeURIComponent(r.id)}">Vollständige Akte öffnen ${ico('right')}</a>`}
 <div class="gc-origin"><small>Stand ${stamp(r.at)} ${r.stale?' · bitte aktualisieren':''}</small> ${sourceLink(r.t)}</div>
 ${d.history?.length?`<h3>Verlauf</h3>${d.history.slice().reverse().map(e=>`<p class="gc-hist"><small>${stamp(e.at,true)}</small>${esc(eventText(e))}</p>`).join('')}`:''}`;
}
function formFor(action,r,id){
 if(action==='inquiry-new')return ['Anfrage erfassen',field('Betreff','title')+
  select('inquiry','Eingangskanal',Object.entries(channels),'mail')+field('Kurze Zusammenfassung','scope','','area',true,2000)+
  select('domainId','Bereich',Object.entries(areaNames),'customers')+select('priority','Priorität',Object.entries(ranks),'2')+
  field('Verantwortlich','responsible')+field('Nächster Schritt','next','','text',true,400)+save('Anfrage speichern')];
 if(action==='inquiry-state')return ['Anfragestatus ändern',select('state','Neuer Stand',Object.entries(inquiryStates).filter(([k])=>k!==r.inquiry.state),'')+field('Grund oder Ergebnis','message','','area',true,800)+save('Stand speichern')];
 if(action==='create')return ['Neues Vorhaben',field('Titel','title')+select('domainId','Bereich',Object.entries(areaNames),id||'web')+select('priority','Priorität',Object.entries(ranks),'2')+field('Verantwortlich','responsible')+field('Ziel','scope','','area',true,2000)+field('Nächster Schritt','next','','text',true,400)+field('Arbeitsschritte (optional, eine Zeile je Schritt)','steps','','area',false,2400)+save('Vorhaben anlegen')];
 if(action==='plan')return ['Plan bearbeiten',field('Verantwortlich für den nächsten Schritt','responsible',r.owner)+field('Nächster Schritt','next',r.next,'area',true,2000)+field('Fällig am (optional)','due',r.due||'','date',false)+select('priority','Priorität',[[1,'Hoch'],[2,'Normal'],[3,'Später'],...(r.t.priority>3?[[r.t.priority,'Später (bisherige Reihenfolge)']]:[])],r.t.priority)+'<small>Die Planung ändert keine Chatberechtigung und löst keinen Versand aus.</small>'+save()];
 if(action==='answer')return ['Antwort festhalten',`<p>${esc(r.question.text)}</p>`+message('Deine Entscheidung')+reason()+save('Entscheidung speichern')];
 if(action==='step')return [r.steps[id].done?'Schritt wieder öffnen':'Schritt abschließen',`<p>${esc(r.steps[id].label)}</p><small>Dieser Eintrag ändert den Arbeitsplan. Die technische Freigabe bleibt separat.</small>`+reason()+save('Im Plan speichern')];
 const info={note:['Notiz ergänzen','Was hat sich geändert?'],question:['Rückfrage vormerken','Was brauchst du für die Entscheidung?'],raise:['Kritisch melden','Was ist passiert und welches Eingreifen ist nötig?'],resolve:['Meldung klären','Wie wurde der Vorfall geklärt?']};
 if(action==='add')return ['Schritt ergänzen',field('Konkreter Arbeitsschritt','label','','text',true,150)+save()];
 return [info[action][0],message(info[action][1])+save()];
}

export function download(name,content,type='text/plain'){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([content],{type:type+';charset=utf-8'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
export function mountDesk(parent,client,brand,section='',sub=''){
 const page=Object.hasOwn(labels,section)?section:'overview';
 const listing=Object.hasOwn(listPages,page);
 const init=listing?createList(page,sub,{esc,ico,btn,option,tag,mark,empty,workRows}):null;
 const root=document.createElement('div');root.className='gc-desk gc-library';
 root.innerHTML=`<div class="gc-space"><header class="gc-mast"></header><main class="gc-body"></main></div><aside class="gc-nav" id="gc-nav" aria-label="Weitere Ansichten"></aside>
 <dialog class="gc-dialog" aria-labelledby="gc-dtitle"></dialog><div class="gc-toast" role="status" aria-live="polite"></div><button class="gc-shade" aria-label="Menü schließen" data-act="menu"></button>`;
 parent.replaceChildren(root);
 const q=s=>root.querySelector(s),modal=q('dialog'),body=q('.gc-body');
 let b,current=null,signature='',timer,pending=false,lastFocus=null;
 const notify=t=>{q('.gc-toast').textContent=t;clearTimeout(timer);timer=setTimeout(()=>q('.gc-toast').textContent='',4200);};
 const draw=(state,err)=>{
  if(!state?.operations){body.textContent=err||'Projektstand wird geladen …';return;}
  const token=JSON.stringify([state.operations.items.map(i=>[i.id,i.revision,i.assessment?.state,i.observation?.lastMessage?.id]),state.requests?.map(r=>[r.id,r.status,r.updatedAt]),state.intake?.items?.map(r=>[r.id,r.state,r.updatedAt]),state.sources?.sources?.github?.lastSuccess,state.sources?.sources?.github?.error,state.publicFeed?.seenAt,state.connected,state.evidence?.capturedAt,err,client.auto,client.busy,dayKey()]);
  if(signature===token)return;signature=token;b=overview(state);
  b.index=selection(indexRows(b));
  const title=labels[page],bad=b.signals.filter(s=>!s.seen).length;
  document.title=(b.signals.some(s=>!s.seen&&s.level==='critical')?'Eingriff nötig · ':bad?'('+bad+') ':'')+title+' · GradeCrew';
  const nav=(key,k,count=0)=>`<a href="#/heute/${key}" ${key===page?'aria-current="page"':''}>${ico(k)}${labels[key]}${count?`<b>${count}</b>`:''}</a>`;
  const more=client.portable?'':`<div class="gc-navset"><small>Arbeitsplatz</small>${!state.preview?.enabled?`<a href="#/arbeit/tagesliste">${ico('plus')}An die Zentrale</a>`:''}<a href="#/eingang">${ico('ask')}Eingang</a><a href="#/arbeit/chats">${ico('team')}Fachchats</a>${state.preview?.enabled?`<a href="#/arbeit/tagesliste">${ico('list')}Tests & Import</a>`:`<a href="#/arbeit/auftraege">${ico('list')}Auftragsakten</a>`}<a href="#/arbeit/landkarte">${ico('grid')}Firmennetz</a><a href="#/wissen">${ico('book')}Wissen</a></div>`;
  q('.gc-nav').innerHTML=`<div class="gc-navset"><div class="gc-line spread"><b>Weitere Ansichten</b>${btn('menu','Schließen','close','text')}</div>
  ${nav('ops','run',bad)}${nav('release','cloud')}${nav('changes','git')}${nav('cost','cost')}${nav('journal','clock')}${nav('sources','sync')}</div>${more}
  <div class="gc-navset">${btn('report','Lagebericht','file','text')}${btn('sync',client.busy?'Prüfe …':client.portable?'GitHub abgleichen':'Aktualisieren','sync','text')}</div>`;
  const prev=q('#gc-filter')?.value;
  const numbers={areas:Object.keys(areaNames).length,blocked:b.index.filter(r=>r.stalled).length,
    needs:b.index.filter(r=>r.ask).length+b.requests.filter(t=>t.needs).length,tests:b.index.filter(r=>r.ready).length,
    inquiries:b.index.filter(r=>r.inquiry&&!r.closed).length};
  const symbols={overview:'home',areas:'grid',blocked:'warn',needs:'ask',tests:'check',inquiries:'mail'};
  const tabs=Object.entries(deskTabs).map(([k,t])=>`<a href="#/heute/${k}" ${(page==='projects'?'overview':page)===k?'aria-current="page"':''}>${ico(symbols[k],17)}${t}${k==='overview'||k==='areas'||k==='inquiries'&&!numbers[k]?'':`<b>${numbers[k]}</b>`}</a>`).join('');
  const mode=client.portable?client.auto?'GitHub alle 5 Min.':'Lokale Datei':state.preview?.enabled?'Lokale Vorschau':state.connected?'Desktop verbunden':'Desktop getrennt';
  const date=stamp(b.feed.seenAt,true);
  const old=Date.now()-Date.parse(b.feed.seenAt)>14*86400000;
  q('.gc-mast').innerHTML=`<div class="gc-wrap-head"><div class="gc-logo-line">
   <a class="gc-brand" href="#/heute"><img src="${esc(brand)}" alt="">GradeCrew</a>
   <div class="gc-stamp"><a href="#/heute/sources">${esc(mode)} · GitHub-Stand ${date}${old?' · Stand prüfen':''}</a></div>
   <button class="gc-top-icon" data-act="search" aria-label="Überall suchen">${ico('search',19)}</button>
   <a class="gc-top-icon gc-notices" aria-label="Betrieb, ${bad} ${bad===1?'neue Meldung':'neue Meldungen'}" href="#/heute/ops">${ico('bell',20)}${bad?'<i></i>':''}</a>
   <button class="gc-more" data-act="menu" aria-label="Weitere Ansichten" aria-controls="gc-nav" aria-expanded="false">${ico('menu',18)}<span>Weitere Ansichten</span></button>
  </div><div class="gc-main-line"><div><h1>${listing?'Firmenzentrale':esc(title)}</h1>
   <p>${b.rows.length} Vorhaben <span>·</span> ${numbers.areas} Bereiche <span>·</span> ${numbers.blocked} blockiert</p></div>
   <div class="gc-head-actions">${btn('report','Lagebericht','file','report-btn')}${btn('create','Neues Vorhaben','plus','new-btn')}</div></div></div>`;
  body.innerHTML=`<nav class="gc-sections" aria-label="Firmenzentrale">${tabs}</nav>
   ${err||b.feed.issue?`<div role="alert" class="gc-note hold">${esc(err||'GitHub-Abgleich nicht möglich. Letzter bekannter Stand wird angezeigt.')}</div>`:''}
   ${page!=='ops'&&b.signals.some(s=>!s.row||s.level==='critical')?`<a class="gc-runtime" href="#/heute/ops">${ico('warn')} Betriebsmeldungen prüfen ${ico('right')}</a>`:''}
   ${pages(page,sub,b,client)}
   <footer>${go('sources','Quellen & Speicher','info')}<span>${state.preview?.enabled||client.portable?'Lokal gespeichert · kein Chatversand':'Freigaben erfolgen getrennt'}</span></footer>`;
  if(init)init(body,b,client.portable);
  q('.new-btn')?.setAttribute('aria-label','Neues Vorhaben');
  if(root.classList.contains('menu-open'))toggleMenu(true);
  if(q('#gc-filter')&&prev){q('#gc-filter').value=prev;filterList(prev);}
  if(modal.open&&current&&!pending&&current.t.revision!==b.rows.find(r=>r.id===current.id)?.t.revision)q('.gc-error').textContent='Der Stand wurde geändert. Vorgang vor dem Speichern erneut öffnen.';
 };
 const off=client.subscribe(draw);
 function show(title,html){
  if(!modal.open)lastFocus=document.activeElement;
  modal.innerHTML=`<header class="gc-dhead"><h2 id="gc-dtitle">${esc(title)}</h2><button class="gc-btn" data-act="close" aria-label="Schließen">${ico('close')}</button></header><div class="gc-dbody">${html}<div role="alert" class="gc-error"></div></div>`;
  if(!modal.open)modal.showModal();
  modal.scrollTop=0;modal.querySelector('input,textarea')?.focus();
 }
 function openItem(id){current=b.index.find(r=>r.id===id);if(current)show(current.title,detail(current,b,client));}
 function filterList(term){
  let count=0;for(const e of body.querySelectorAll('.gc-row,.gc-run,.gc-fold')){
   e.hidden=!e.textContent.toLocaleLowerCase('de').includes(term.toLocaleLowerCase('de'));if(!e.hidden)count++;
  }
  q('.gc-none')?.remove();
  if(!count&&term)body.insertAdjacentHTML('beforeend','<p class="gc-none">Keine Treffer für diese Suche.</p>');
 }
 function find(term=''){
  const contains=s=>s.toLocaleLowerCase('de').includes(term.trim().toLocaleLowerCase('de'));
  const work=b.rows.filter(r=>contains([r.title,r.next,r.t.scope,r.owner,r.t.externalTaskId,areaNames[r.domain],r.question?.text].join(' '))).slice(0,12);
  const prs=b.feed.prs.filter(p=>contains('#'+p[0]+' '+p[1])).slice(0,10);
  q('.gc-results').innerHTML=work.map(r=>row(r)).join('')+prs.map(([id,t])=>`<p>${external('pull/'+Number(id),'#'+id+' · '+t)}</p>`).join('')||empty('Keine Treffer.');
 }
 const search=()=>{current=null;show('In GradeCrew suchen','<input id="gc-find" class="gc-input" aria-label="Suche" placeholder="Vorhaben, Team, Änderung …" type="search"><div class="gc-results"></div>');find();};
 function toggleMenu(open){
  root.classList.toggle('menu-open',open);
  q('.gc-space').inert=open;
  q('.gc-mast [data-act="menu"]').setAttribute('aria-expanded',String(open));
  q(open?'.gc-nav [data-act="menu"]':'.gc-mast [data-act="menu"]')?.focus({preventScroll:true});
 }
 const keyDown=e=>{
  if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'&&!modal.open){if(root.classList.contains('menu-open'))toggleMenu(false);e.preventDefault();e.stopImmediatePropagation();search();}
  if(e.key==='Escape'&&root.classList.contains('menu-open'))toggleMenu(false);
  if(e.key==='Tab'&&root.classList.contains('menu-open')){
   const elements=q('.gc-nav').querySelectorAll('a,button');
   if(document.activeElement===(e.shiftKey?elements[0]:elements[elements.length-1])){
    e.preventDefault();elements[e.shiftKey?elements.length-1:0].focus();
   }
  }
 };
 document.addEventListener('keydown',keyDown,true);
 root.oninput=e=>{if(e.target.id==='gc-filter')filterList(e.target.value);if(e.target.id==='gc-find')find(e.target.value);};
 root.onchange=e=>{if(e.target.id==='gc-select')location.hash='/heute/'+page+'/'+e.target.value;};
 modal.onclose=()=>{
  const id=current?.id;current=null;
  const target=lastFocus?.isConnected?lastFocus:[...body.querySelectorAll('[data-act="detail"]')].find(x=>x.dataset.id===id)||q('.gc-query input')||q('.gc-brand');
  target?.focus({preventScroll:true});
 };
 const post=async(path,data,callback)=>{
  if(pending)return;
  pending=true;const submit=modal.querySelector('[type=submit]');if(submit)submit.disabled=true;
  try{
   const saved=await client.post(path,data);await client.refresh();
   if(root.isConnected){callback(saved);notify('Lokal gespeichert');}
  }catch(error){if(modal.open)q('.gc-error').textContent=error.message;else notify(error.message);}
  finally{pending=false;if(submit)submit.disabled=false;}
 };
 root.onclick=async e=>{
  const button=e.target.closest('[data-act]');if(!button||pending||!b)return;
  const {act:a,id}=button.dataset;
  if(a==='menu'){toggleMenu(!root.classList.contains('menu-open'));return;}
  if(root.classList.contains('menu-open'))toggleMenu(false);
  if(a==='close'){modal.close();return;}
  if(a==='cancel'){if(current)openItem(current.id);else modal.close();return;}
  if(a==='search'){search();return;}
  if(a==='detail'){openItem(id);return;}
  if(a==='brief'&&current){
   show('Auftrag vorbereiten',`<p>Text prüfen und bei Bedarf anpassen. Es wurde nichts versendet.</p>
    <label class="gc-field">Arbeitsauftrag<textarea id="gc-brief" rows="14" maxlength="12000">${esc(brief({...current,next:current.displayNext}))}</textarea></label>
    <div class="gc-submit">${btn('copy-brief','Kopieren','file','primary')}${btn('download-brief','Herunterladen','download')}
    ${canStageBrief(current.t,client.portable||client.state.preview?.enabled)?btn('stage-brief','Entwurf in Akte öffnen','arrow'):''}${btn('cancel','Zurück')}</div>
    <small role="status" id="gc-copy-state"></small>`);return;
  }
  if(['copy-brief','stage-brief','download-brief'].includes(a)){
   const box=q('#gc-brief');if(!box)return;
   if(a==='download-brief'){download('GradeCrew-Auftrag-'+dayKey()+'.txt',box.value);return;}
   if(a==='copy-brief'){
    try{await navigator.clipboard.writeText(box.value);q('#gc-copy-state').textContent='Kopiert.';}
    catch{box.select();q('#gc-copy-state').textContent='Markierten Text mit ⌘ C oder Strg C kopieren.';}return;
   }
   if(!client.portable&&!client.state.preview?.enabled)try{
    const task=client.state.operations.items.find(t=>t.id===current.id);
    if(!task||task.revision!==current.t.revision)throw Error('Vorgang wurde geändert. Bitte neu öffnen.');
    stageBrief(window.localStorage,box.value,task,client.state.preview?.enabled);location.hash='/arbeit/auftrag/'+encodeURIComponent(task.id);
   }catch(x){q('.gc-error').textContent=x.message;}
   return;
  }
  if(a==='report'){
   current=null;show('Lagebericht',`<p>Überblick über alle Vorhaben, unabhängig von den Filtern. Private Notizen vor der Weitergabe prüfen.</p>${btn('download','Bericht herunterladen','download','primary')}<pre>${esc(report({...b,rows:b.index}))}</pre>`);return;
  }
  if(a==='download'){download('GradeCrew-Lagebericht-'+dayKey()+'.md',q('.gc-dialog pre').textContent,'text/markdown');return;}
  if(a==='sync'||a==='auto'){
   if(client.busy)return;
   try{if(a==='auto')await client.toggle();else if(client.sync)await client.sync();else{if(!client.state.preview?.enabled)await client.post('/api/refresh',{});await client.refresh();}
    notify(client.error|| (client.portable?client.auto?'Automatischer Abgleich aktiv':a==='auto'?'Automatik aus':'GitHub abgeglichen':client.state.preview?.enabled?'Lokaler Bestand neu geladen':'Abgleich angefordert'));
   }catch(error){notify(error.message);}return;
  }
  if(a==='backup'){download('GradeCrew-Sicherung-'+dayKey()+'.json',client.backup(),'application/json');return;}
  if(a==='restore'){
   current=null;show('Sicherung einlesen','<p>Nur eigene Sicherungen aus dieser Datei verwenden. Vorhandene Änderungen werden vor der Übernahme gesichert.</p><input type="file" id="gc-backup" accept=".json" aria-label="Sicherungsdatei">');
   q('#gc-backup').onchange=async e=>{try{
    const f=e.target.files[0];if(!f)return;if(f.size>4000000)throw Error('Datei ist zu groß.');
    const data=client.validate(await f.text());show('Sicherung übernehmen',`<p>Die Sicherung enthält ${data.items.length} Vorgänge. Der bisherige lokale Stand wird heruntergeladen und dann ersetzt.</p>${btn('apply-restore','Sichern und übernehmen','check','primary')}`);
    q('[data-act="apply-restore"]').onclick=async()=>{try{download('GradeCrew-vor-Import.json',client.backup(),'application/json');await client.restore(data);modal.close();}catch(x){q('.gc-error').textContent=x.message;}};
   }catch(x){q('.gc-error').textContent=x.message;}};return;
  }
  if(a==='seen'){
   const signal=b.signals.find(s=>s.key===id);if(!signal?.row)return;
   const r=signal.row;await post('/api/desk',{id:r.id,revision:r.t.revision,action:'seen',key:id},()=>{if(modal.open)openItem(r.id);});return;
  }
  const creating=a==='create'||a==='inquiry-new';if(creating)current=null;
  if(!['create','inquiry-state','inquiry-new','step','add','answer','plan','raise','question','resolve','note'].includes(a))return;
  const [title,fields]=formFor(a,current,id);
  const newId=creating?crypto.randomUUID():null;
  show(title,`<form>${client.portable||client.state.preview?.enabled?'<p class="gc-local-only">Nur fiktive Angaben. Keine Namen, Adressen oder Originalnachrichten. Kein Versand.</p>':''}${fields}</form>`);
  q('.gc-dialog form').onsubmit=async ev=>{
   ev.preventDefault();const p=Object.fromEntries(new FormData(ev.target));
   if(creating){
    p.priority=Number(p.priority);p.steps=(p.steps||'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
    return post('/api/desk/new',{...p,id:newId,version:'Plan 1'},v=>openItem(v.id));
   }
   if(a==='step'){p.index=Number(id);p.done=!current.steps[id].done;}
   if(a==='plan')p.priority=Number(p.priority);
   if(a==='answer')p.source=current.question.source;
   const task=current.t;
   await post('/api/desk',{...p,id:task.id,revision:task.revision,action:a==='inquiry-state'?'inquiry':a},()=>openItem(task.id));
  };
 };
 return ()=>{clearTimeout(timer);document.removeEventListener('keydown',keyDown,true);off();root.remove();};
}
