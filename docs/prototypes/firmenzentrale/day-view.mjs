import {renderCostHistory} from './cost-view.mjs';
import {renderEnvironmentStatus,renderImportHistory} from './status-view.mjs';
import {dayBoard,currentTest,dayRows} from './day-model.mjs';
import {el,add,link,button,field,details,act} from './operations-ui.mjs';
import {plainSummary,date} from './operations-model.mjs';
const labels=[['all','Alle Vorgänge'],['decision','Entscheidung nötig'],['blocked','Hängt fest'],['testable','Jetzt testbar'],['done','Zuletzt abgeschlossen'],['working','In Arbeit gemeldet'],['imported','Aktuell eingelesen']];
export function renderDayBoard(parent,client,state){
 const board=dayBoard(state.operations.items,state.evidence),root=el('section',undefined,'day-board');root.setAttribute('aria-label','Gemeinsame Tagesübersicht');
 const head=add(el('div',undefined,'day-head'),add(el('div'),el('h2','Was braucht heute deinen Blick?'),el('p',`${board.counts.all} Vorgänge · ein gemeinsamer Verlauf je Aufgabe.`,'ops-muted')));
 const create=details('Eigenen Vorgang anlegen',createForm(client));create.classList.add('day-create');add(root,head,create);try{if(sessionStorage.getItem('gradecrew-open-local-case')){sessionStorage.removeItem('gradecrew-open-local-case');create.open=true;requestAnimationFrame(()=>create.querySelector('input')?.focus());}}catch{}
 const filters=el('div',undefined,'day-filters');filters.setAttribute('aria-label','Tagesübersicht filtern');filters.setAttribute('role','group');const list=el('div',undefined,'day-list'),empty=el('p',undefined,'day-empty');empty.setAttribute('role','status');let selected='all';try{selected=localStorage.getItem('gradecrew-day-filter-v1')||'all';}catch{}
 if(!labels.some(([k])=>k===selected))selected='all';const buttons=[];let order='priority';try{order=localStorage.getItem('gradecrew-day-sort-v1')||'priority';}catch{}if(!['priority','newest','oldest','title'].includes(order))order='priority';
 const sorting=select('Sortieren nach','day-sort',[['priority','Dringlichkeit'],['newest','Neuester Nachweis zuerst'],['oldest','Ältester Nachweis zuerst'],['title','Titel']],order);sorting.label.classList.add('day-sort');sorting.input.onchange=()=>{order=sorting.input.value;try{localStorage.setItem('gradecrew-day-sort-v1',order);}catch{}render();};const viewTitle=el('h3',undefined,'day-view-title');
 const render=()=>{list.replaceChildren();const visible=dayRows(board,selected,order);viewTitle.textContent=selected==='testable'?'Was kann ich wirklich testen?':selected==='blocked'?'Was hängt fest?':'Vorgänge';
  for(const item of visible){const row=el('article',undefined,'day-row');row.dataset.workId=item.id;
   const main=el('div',undefined,'day-main');add(main,el('span',item.status,'day-status '+(item.decision?'day-attention':'')),link(item.title,`#/arbeit/auftrag/${item.id}`,'day-title'),el('p',plainSummary(item.question||item.gap||'Kein konkreter Blocker erfasst; aktuellen Stand abgleichen.',145),'day-gap'),add(el('p',undefined,'day-next'),el('strong','Nächster Schritt: '),el('span',plainSummary(item.next,165))));
   if(item.imported){if(item.importStatus.caution)main.append(el('p','Status unter Vorbehalt.','ev-warning'));if(item.importStatus.next)main.append(el('p','Quellschritt: '+plainSummary(item.importStatus.next,165),'day-next'));renderEnvironmentStatus(main,item.importStatus,true);}
   if(!item.imported&&item.locations.length){const loc=item.locations[0];main.append(el('p',`${loc.kind==='test'?'Testseite':'Lokal'}: ${loc.target} · Fassung ${loc.version} · Nachweis ${date(loc.at)}`,'si-meta'));}
   if(selected==='testable')for(const loc of item.locations)main.append(details(`Testablauf: ${loc.target} · ${loc.version}`,el('p',loc.steps,'ops-chat-text'),el('small',loc.sourceLabel+' · '+loc.reference,'ops-muted')));
   const side=el('div',undefined,'day-meta');add(side,el('span',item.responsible),el('small',item.costLabel,item.costAttention?'day-cost-attention':''),el('small',item.task.daily?.version?'Version '+item.task.daily.version:'Aktuelle Version nicht gepflegt'),el('small','Belegstand '+date(item.at)),link('Vorgang öffnen',`#/arbeit/auftrag/${item.id}`,'button secondary'));add(row,main,side);list.append(row);
  }
  const messages={decision:'Keine offene Entscheidungsfrage erfasst.',blocked:'Kein konkreter Blocker in diesem Bestand erfasst.',testable:'Kein aktueller Testpfad belegt. Version und Testnachweis im Vorgang ergänzen.',done:'Noch kein lokaler Abschluss mit passendem erfolgreichem Test erfasst.',working:'Keine aktuelle, ausdrücklich dokumentierte Arbeitsmeldung vorhanden.'};empty.textContent=messages[selected]||'Keine Vorgänge vorhanden.';empty.hidden=visible.length>0;
  for(const [key,b] of buttons)b.setAttribute('aria-pressed',String(selected===key));
 };
 for(const [key,label] of labels){const b=button('',()=>{selected=key;try{localStorage.setItem('gradecrew-day-filter-v1',key);}catch{}render();},'day-filter');add(b,el('strong',String(board.counts[key])),el('span',label));buttons.push([key,b]);filters.append(b);}
 add(root,filters,sorting.label,viewTitle,list,empty,el('p','„In Arbeit“ ist eine datierte lokale Meldung. „Abgeschlossen“ gilt nur lokal mit passendem Test. Keine laufenden Fachchats oder Livefreigaben daraus ableiten.','ev-limit'));parent.append(root);render();
}
function input(title,name,value='',multiline=false){const f=field(title,name,value,multiline?'textarea':'input');f.input.maxLength=multiline?4000:160;return f;}
function select(title,name,options,value){const f=field(title,name,value,'select');for(const [v,label] of options){const o=el('option',label);o.value=v;o.selected=v===value;f.input.append(o);}return f;}
function keep(fields,key){for(const [name,f] of Object.entries(fields))f.input.dataset.keep=key+'-'+name;}
function values(fields){return Object.fromEntries(Object.entries(fields).map(([k,f])=>[k,f.input.value]));}
function submitForm(fields,label,submit){const form=el('form',undefined,'day-form'),error=el('p',undefined,'error'),save=el('button',label,'button primary');error.setAttribute('role','alert');save.type='submit';add(form,...Object.values(fields).map(f=>f.label),save,error);form.onsubmit=async e=>{e.preventDefault();if(!form.reportValidity())return;save.disabled=true;await submit(values(fields),error,form);if(save.isConnected)save.disabled=false;};return form;}
function createForm(client){
 const fs={title:input('Titel','title'),responsible:input('Verantwortlich (Team oder Rolle)','responsible'),scope:input('Ziel und Umfang','scope','',true),next:input('Nächster konkreter Schritt','next','',true),version:input('Aktuelle lokale Version','version')};keep(fs,'day-create');for(const f of Object.values(fs))f.input.required=true;
 return submitForm(fs,'Vorgang lokal anlegen',async(payload,error)=>{
  const key='gradecrew-local-case-pending';try{let pending=JSON.parse(localStorage.getItem(key)||'null');if(pending&&JSON.stringify(pending.payload)!==JSON.stringify(payload))throw Error('Eine vorherige Speicherung ist noch ungeklärt. Mit den bisherigen Angaben erneut prüfen oder den vorhandenen Vorgang öffnen.');if(!pending){pending={id:crypto.randomUUID(),payload};localStorage.setItem(key,JSON.stringify(pending));}
   const r=await client.post('/api/local-cases',{id:pending.id,...payload});localStorage.removeItem(key);for(const f of Object.values(fs)){f.input.value='';f.input.dispatchEvent(new Event('input',{bubbles:true}));}await client.refresh();location.hash='/arbeit/auftrag/'+r.id;
  }catch(e){error.textContent=e.message;}
 });
}
export function renderLocalCase(parent,client,task){
 if(!client.state?.preview?.enabled)return;
 const d=task.daily||{},root=el('section',undefined,'day-case');root.setAttribute('aria-label','Vorgang pflegen');add(root,el('h2','Vorgang pflegen'),el('p','Eigene Angaben, Entscheidungen und Tests werden hier am selben Vorgang gespeichert.','ops-muted'));
 const summary=dayBoard([task],client.state.evidence).items[0];add(root,el('p',summary.status+' · '+summary.costLabel,'day-status'));
 if(summary.blocked&&summary.gap)root.append(el('p',summary.gap,'ev-warning'));
 if(d.decision?.state==='decided')root.append(add(el('div',undefined,'day-decision'),el('h3',d.decision.question),el('strong',d.decision.answer),el('p','Grund: '+d.decision.reason)));
 if(d.activity)root.append(el('p','Lokale Arbeitsmeldung '+date(d.activity.at)+': '+d.activity.text,'ops-muted'));
 if(d.result)root.append(add(el('div',undefined,'day-result'),el('h3','Lokales Ergebnis'),el('p',d.result.text),el('small','Gebundener Test '+d.result.testId+' · keine Fach- oder Livefreigabe.','ops-muted')));
 const fs={title:input('Titel','title',task.title),responsible:input('Verantwortlich (Team oder Rolle)','responsible',d.responsible||''),version:input('Aktuelle lokale Version','version',d.version||''),next:input('Nächster konkreter Schritt','next',task.next,true),state:select('Arbeitsstand','state',[['open','Offen'],['working','In Arbeit (lokale Meldung)'],['blocked','Blockiert'],['done','Lokal abgeschlossen']],d.state||'open'),blocker:input('Konkreter Blocker','blocker',d.blocker||'',true),activity:input('Tatsächlich bearbeiteter Schritt','activity','',true),decisionState:select('Entscheidung','decisionState',[['none','Keine Entscheidung erfasst'],['open','Entscheidung offen'],['decided','Entscheidung getroffen']],d.decision?.state||'none'),decisionQuestion:input('Entscheidungsfrage','decisionQuestion',d.decision?.question||'',true),decisionAnswer:input('Entscheidung / Antwort','decisionAnswer',d.decision?.answer||'',true),decisionReason:input('Grund der Entscheidung','decisionReason',d.decision?.reason||'',true),result:input('Prüfbares lokales Ergebnis','result',d.result?.text||'',true)};
 for(const k of ['title','responsible','version','next'])fs[k].input.required=true;
 keep(fs,'day-edit-'+task.id+'-'+task.revision);
 root.append(el('p',(d.responsible||'Verantwortung nicht bestätigt')+' · '+(d.version||'Version noch ergänzen'),'ops-muted'));
 const edit=submitForm(fs,'Vorgang speichern',async(payload,error)=>{await act(client,'/api/local-cases/update',{id:task.id,revision:task.revision,...payload},error);});
 const grouped=(title,keys)=>{const inner=el('div',undefined,'day-form-group');for(const k of keys)inner.append(fs[k].label);return details(title,inner);};
 for(const section of [grouped('Entscheidung und Begründung',['decisionState','decisionQuestion','decisionAnswer','decisionReason']),grouped('Lokalen Abschluss festhalten',['result'])])edit.insertBefore(section,edit.querySelector('button'));
 const editDetails=details(d.version?'Angaben und Entscheidung bearbeiten':'Verantwortung und Arbeitsstand ergänzen',edit);root.append(editDetails);
 const test=currentTest(task);if(test)add(root,el('h3','Aktueller Testnachweis'),el('p',`${test.name} · ${test.outcome==='passed'?'erfolgreich':'fehlgeschlagen'} · Version ${test.version} · ${date(test.testedAt)}`));
 else root.append(el('p',d.tests?.length?'Kein aktueller Test für die ausgewählte Version. Ältere Nachweise bleiben im Verlauf erhalten.':'Noch kein eigener lokaler Testnachweis eingetragen.','ops-muted'));
 const now=new Date(),localTime=new Date(now-now.getTimezoneOffset()*60000).toISOString().slice(0,16);
 const tf={version:input('Getestete lokale Version','version',d.version||''),name:input('Name des Tests','name'),testedAt:input('Zeitpunkt des Tests','testedAt',localTime),outcome:select('Testergebnis','outcome',[['passed','Erfolgreich'],['failed','Fehlgeschlagen']],'passed'),steps:input('So lässt sich der Test wiederholen','steps','',true),report:input('Prüfausgabe / konkreter Nachweis','report','',true)};tf.testedAt.input.type='datetime-local';tf.testedAt.input.maxLength=40;tf.report.input.maxLength=12000;keep(tf,'day-test-'+task.id+'-'+task.revision);for(const f of Object.values(tf))f.input.required=true;
 root.append(details('Lokalen Testnachweis hinzufügen',el('p','Nur selbst ausgeführte lokale Tests eintragen. Angaben werden mit Version, Zeitpunkt und Prüfsumme gespeichert; es wird kein Test oder Dienst gestartet.','ops-muted'),submitForm(tf,'Testnachweis speichern',async(payload,error)=>{payload.testedAt=new Date(payload.testedAt).toISOString();await act(client,'/api/local-cases/test',{id:task.id,revision:task.revision,...payload},error);})));
 if(d.tests?.length){const history=details('Alle lokalen Testnachweise ('+d.tests.length+')');for(const t of [...d.tests].reverse()){const entry=details(`${t.name} · ${t.outcome==='passed'?'erfolgreich':'fehlgeschlagen'} · ${t.version}`,el('p','Getestet '+date(t.testedAt)+' · eingetragen '+date(t.at)+' · lokale Umgebung'),el('h4','Wiederholen'),el('p',t.steps,'ops-chat-text'),el('h4','Prüfausgabe'),el('p',t.report,'ops-chat-text'),el('small','Selbst eingetragen · SHA256 '+t.reportSha256,'ev-hash'));history.append(entry);}root.append(history);}
 parent.append(root);
}
export function renderLocalHistory(event){
 if(event.kind==='local_cost_saved')return renderCostHistory(event);
 if(event.kind.startsWith('local_status_'))return renderImportHistory(event);
 const d=event.data||{},names={local_case_created:'Eigener Vorgang angelegt',local_case_updated:'Arbeitsstand / Entscheidung / Kosten gepflegt',local_test_recorded:'Lokaler Testnachweis hinzugefügt',local_question:'Lokale Rückfrage',local_answer:'Lokale Antwort',local_pause:'Wiedereinstieg vorgemerkt',local_resume:'Lokal wieder aufgenommen',local_result:'Ergebnisnotiz festgehalten'};
 const row=el('li');row.append(el('span',date(event.at)+' · '+(names[event.kind]||event.kind)));
 if(event.kind==='local_test_recorded')row.append(details('Nachweis ansehen',el('p',d.name+' · '+d.version+' · '+d.outcome),el('p',d.report,'ops-chat-text')));
 else if(event.kind==='local_case_updated'){const hist=details('Gespeicherten Stand ansehen');for(const [k,v] of Object.entries(d.changes||{}))hist.append(el('p',({title:'Titel',next:'Nächster Schritt',scope:'Umfang'}[k]||k)+': '+v));const daily=d.daily||{};add(hist,el('p','Verantwortlich: '+(daily.responsible||'unbekannt')),el('p','Version: '+(daily.version||'unbekannt')),el('p','Arbeitsstand: '+daily.state),el('p','Kosten: '+(daily.cost?.status||'unknown')));if(daily.cost?.amount!==undefined)hist.append(el('p','Kostenbetrag: '+daily.cost.amount+' '+(daily.cost.currency||'')));if(daily.cost?.note)hist.append(el('p','Kostennachweis: '+daily.cost.note));if(daily.result?.text)hist.append(el('p','Damals festgehaltenes lokales Ergebnis: '+daily.result.text));if(daily.activity?.text)hist.append(el('p','Damals gemeldeter Schritt: '+daily.activity.text));if(daily.decision?.answer)hist.append(el('p','Entscheidung: '+daily.decision.answer+' · Grund: '+daily.decision.reason));row.append(hist);}
 else if(d.text)row.append(el('p',d.text,'ops-chat-text'));
 return row;
}
