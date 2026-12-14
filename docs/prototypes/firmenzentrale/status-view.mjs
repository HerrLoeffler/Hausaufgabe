import {importedStatus,stageNames} from './status-model.mjs';
import {el,add,button,field,details,link,act} from './operations-ui.mjs';
const envNames={local:'Lokal',test:'Testseite',public:'Öffentlich'};
const when=x=>x?new Date(x).toLocaleString('de-DE'):'Zeit fehlt';
const stateNames={passed:'Erfolgreich gemeldet',failed:'Fehlgeschlagen gemeldet',withdrawn:'Zurückgezogen',unknown:'Nicht belegt'};
export function renderEnvironmentStatus(parent,summary,compact=false){
 const group=el('div',undefined,compact?'si-envs si-compact':'si-envs');
 for(const env of summary.environments){const box=el('section',undefined,'si-env');add(box,el('h4',`${envNames[env.kind]}: ${env.target}`),el('p','Version '+env.version,'si-meta'));
  if(env.conflict)box.append(el('p','Widersprüchliche Versions-/Statusmeldungen.','ev-warning'));
  for(const s of env.stages){const row=el('div',undefined,'si-stage');add(row,el('strong',stageNames[s.stage]),el('span',(s.stale?'Veraltet · ':summary.caution?'Vorbehalt · ':'')+stateNames[s.status]+(s.fictional?' · fiktiv':'')));if(s.at)row.append(el('small','Nachweis '+when(s.at)+' · Quelle '+when(s.capturedAt)));if(!compact&&s.at){if(s.evidence)row.append(details('Nachweis lesen',el('p',s.evidence.reference),el('p',s.evidence.summary,'ops-chat-text'),s.evidence.steps&&el('p','Wiederholen: '+s.evidence.steps,'ops-chat-text')));}box.append(row);}
  if(!compact&&env.chosen)box.append(el('p','Bewusst gewählte Quellmeldung: '+env.chosen.reason,'ops-muted'));group.append(box);
 }
 parent.append(group);
}
function template(task){
 const at=new Date().toISOString();return {schemaVersion:1,sourceId:'eigener-status',sourceLabel:'Eigene lokale Statusdatei',capturedAt:at,fictional:true,records:[{key:task?'vorgang-'+task.id:'neuer-vorgang',...(task?{caseId:task.id}:{}),title:task?.title||'Fiktiver eigener Vorgang',next:'Nächsten Quellschritt hier eintragen',environments:[{kind:'local',target:'eigene-vorschau',version:'version-eintragen',observedAt:at,stages:[{stage:'local_checked',status:'unknown'}]},{kind:'test',target:'eigene-testseite',version:'version-eintragen',observedAt:at,stages:[{stage:'test_deployed',status:'unknown'},{stage:'test_tried',status:'unknown'}]},{kind:'public',target:'oeffentliche-seite',version:'version-eintragen',observedAt:at,stages:[{stage:'public',status:'unknown'}]}]}]};
}
function download(task){const content=JSON.stringify(template(task),null,2)+'\n',url=URL.createObjectURL(new Blob([content],{type:'application/json'})),a=link('Statusvorlage herunterladen',url);a.download='gradecrew-status-vorlage.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
export function renderStatusImport(parent,client){
 const root=details('Aktuellen Stand aus Statusdatei übernehmen');root.classList.add('si-import');root.setAttribute('aria-label','Lokaler Statusimport');
 add(root,el('p','Datei selbst auswählen, Vorschau prüfen, dann bewusst übernehmen. Nur datensparsame Projektstände; keine Personen-, Konto- oder Schülerdaten.','ops-muted'));
 const input=field('JSON-Statusdatei auswählen','status-file','','input');input.input.type='file';input.input.accept='.json,application/json';input.input.removeAttribute('value');
 const message=el('p',undefined,'ops-muted'),error=el('p',undefined,'error'),previewBox=el('div'),inspect=button('Vorschau prüfen',async()=>{error.textContent='';inspect.disabled=true;try{const p=await client.post('/api/status-import/preview',{text,bindings});renderPreview(p);}catch(e){error.textContent=e.message;}finally{inspect.disabled=!text;}},'button secondary');error.setAttribute('role','alert');inspect.disabled=true;
 let text='',bindings={},generation=0,applying=false;
 input.input.onchange=async()=>{const mine=++generation;text='';bindings={};previewBox.replaceChildren();inspect.disabled=true;error.textContent='';const file=input.input.files?.[0];if(!file)return;
  if(file.size>48000){error.textContent='Datei zu groß. Höchstens48000UTF8-Bytes und50Vorgänge.';return;}
  try{const content=await file.text();if(mine!==generation)return;text=content;message.textContent=file.name+' · '+file.size+'Bytes · noch nicht übernommen';inspect.disabled=false;}catch{error.textContent='Die ausdrücklich ausgewählte Datei konnte nicht gelesen werden.';}
 };
 add(root,input.label,message,add(el('div',undefined,'si-actions'),inspect,button('Leere Vorlage herunterladen',()=>download(null)),link('Eingabevertrag lesen','./STATUSDATEI.md','ops-text-link')),error,previewBox);parent.append(root);
 function renderPreview(p){
  previewBox.replaceChildren();const stamp=generation;
  add(previewBox,el('h3','Importvorschau'),el('p',p.sourceLabel+' · Quellenzeit '+when(p.capturedAt)+(p.fictional?' · fiktiver Datensatz':''),'si-meta'));
  for(const entry of p.entries){const row=el('article',undefined,'si-preview-row');const names={create:'Neuer lokaler Vorgang',update:'Vorhandenen Vorgang ergänzen',unchanged:'Bereits bekannt',hold:'Unter Vorbehalt festhalten',blocked:'Zuordnung klären'};
   add(row,el('h4',entry.title),el('strong',names[entry.action]),el('p','Kennung '+entry.caseId,'ev-hash'));if(entry.existingTitle)row.append(el('p','Bestehende Akte: '+entry.existingTitle));
   for(const note of [...entry.reasons,...entry.notes])row.append(el('p',note,entry.reasons.includes(note)?'ev-warning':'ops-muted'));
   const mapping=field('Ziel für '+entry.key,'binding-'+entry.key,'','select');const empty=el('option','Zuordnung aus Datei / bestehender Quellenbindung');empty.value='';mapping.input.append(empty);
   for(const task of client.state.operations.items){const o=el('option',task.title+' · '+task.id.slice(0,8));o.value=task.id;mapping.input.append(o);}const option=el('option','Bewusst als neuen Vorgang anlegen');option.value='new';mapping.input.append(option);mapping.input.value=bindings[entry.key]||'';
   mapping.input.onchange=()=>{if(mapping.input.value)bindings[entry.key]=mapping.input.value;else delete bindings[entry.key];previewBox.replaceChildren(el('p','Zuordnung geändert. Vorschau erneut prüfen.','ev-warning'));};row.append(mapping.label);
   const source={sourceId:p.sourceId,sourceLabel:p.sourceLabel,capturedAt:p.capturedAt,fictional:p.fictional,recordHash:'preview',record:entry.record};renderEnvironmentStatus(row,importedStatus({statusImports:{preview:source}}));previewBox.append(row);
  }
  const consent=el('label',undefined,'si-consent'),check=el('input');check.type='checkbox';check.setAttribute('aria-label','Diese Vorschau bewusst übernehmen');add(consent,check,el('span','Diese Vorschau bewusst übernehmen. Eigene Entscheidungen bleiben erhalten.'));
  const apply=button('Vorschau übernehmen',async()=>{if(!check.checked||applying||stamp!==generation)return;apply.disabled=true;applying=true;error.textContent='';try{await client.post('/api/status-import/apply',{text,bindings,planHash:p.planHash,confirm:true});generation++;text='';input.input.value='';previewBox.replaceChildren();message.textContent='Übernommen. Gleiche Quellenkennungen werden beim nächsten Einlesen wiedererkannt.';try{localStorage.setItem('gradecrew-day-filter-v1','imported');}catch{}await client.refresh();}catch(e){error.textContent=e.message;apply.disabled=!check.checked;}finally{applying=false;}},'button primary');apply.disabled=true;check.onchange=()=>{apply.disabled=!check.checked||!p.canApply||applying;};add(previewBox,consent,apply);
 }
}
export function renderImportedStatus(parent,client,task){
 const summary=importedStatus(task);if(!summary.present){if(client.state?.preview?.enabled)parent.append(details('Statusdatei mit diesem Vorgang verbinden',el('p','Vorlage mit dieser Vorgangskennung herunterladen, datensparsam ergänzen und auf Heute auswählen.','ops-muted'),button('Vorlage für diesen Vorgang herunterladen',()=>download(task)),el('small','Vorgangskennung '+task.id,'ev-hash')));return;}
 const root=el('section',undefined,'si-case');root.setAttribute('aria-label','Stand aus Statusdateien');add(root,el('h2','Stand aus Statusdateien'),el('p','Bewusst eingelesene Quellmeldungen. Sie ersetzen keine unabhängige Prüfung und erteilen keine Livefreigabe.','ops-muted'));
 if(summary.fictional)root.append(el('p','Enthält ausdrücklich fiktive Beispielmeldungen.','ev-warning'));
 if(summary.caution)root.append(el('p','Vorbehalt: widersprüchliche oder noch ungeklärte Meldungen. Keine positive Gesamtfreigabe.','ev-warning'));
 renderEnvironmentStatus(root,summary);
 if(summary.work)add(root,el('h3','Arbeit aus der Quelle'),el('p',summary.work.summary+' · '+when(summary.work.at)));
 if(summary.next)add(root,el('strong','Nächster Schritt aus der Quelle'),el('p',summary.next),el('small','Dein eigener nächster Schritt bleibt gesondert erhalten.','ops-muted'));
 for(const h of summary.holds){const box=el('section',undefined,'si-hold');add(box,el('h3','Widerspruch klären'),el('p',h.reason),el('p',h.incoming.sourceLabel+' · '+when(h.incoming.capturedAt)),details('Zurückgehaltene Meldung lesen',el('p',h.incoming.record.next),...h.incoming.record.environments.map(e=>el('p',`${e.kind}/${e.target} · ${e.version} · ${e.stages.map(s=>s.stage+': '+s.status).join(', ')}`))));
  const why=field('Grund der Einordnung','status-resolution-'+h.id),error=el('p',undefined,'error');why.input.maxLength=1000;why.input.required=true;
  const resolve=action=>{if(!why.input.reportValidity())return;return act(client,'/api/status-import/resolve',{id:task.id,revision:task.revision,holdId:h.id,action,reason:why.input.value},error);};add(box,why.label,add(el('div',undefined,'si-actions'),button('Bisherigen Stand behalten',()=>resolve('keep_current')),button('Eingelesenen Stand wählen',()=>resolve('accept_incoming'))),el('small','Wählt eine Quellmeldung mit Begründung. Nachweisalter und fehlende Prüfungen bleiben wirksam.','ops-muted'),error);root.append(box);
 }
 const provenance=details('Quellen und frühere Einordnungen');for(const [key,f] of summary.feeds)provenance.append(el('p',`${f.sourceLabel} · ${key} · Quellenzeit ${when(f.capturedAt)} · übernommen ${when(f.importedAt)}`));for(const h of (task.statusHolds||[]).filter(h=>h.state==='resolved'))provenance.append(el('p',`Einordnung ${when(h.resolution.at)}: ${h.resolution.action==='keep_current'?'bisherigen Stand behalten':'eingelesenen Stand gewählt'} · ${h.resolution.reason}`));root.append(provenance);parent.append(root);
}
export function renderImportHistory(event){const d=event.data||{},i=d.incoming,row=el('li'),labels={local_status_imported:'Statusdatei übernommen',local_status_held:'Statusmeldung unter Vorbehalt',local_status_resolved:'Vorbehalt mit Grund eingeordnet'};add(row,el('span',when(event.at)+' · '+labels[event.kind]));const box=details('Quellmeldung und Einordnung lesen');if(i){add(box,el('p',i.sourceLabel+' · Quellenzeit '+when(i.capturedAt)),el('p','Quellschritt: '+i.record.next));renderEnvironmentStatus(box,importedStatus({statusImports:{history:i}}));}if(d.reason)box.append(el('p',d.reason));if(d.resolution)box.append(el('p','Begründung: '+d.resolution.reason));row.append(box);return row;}
