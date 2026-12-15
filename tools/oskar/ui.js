// Presentation only. Evidence and release decisions are computed by the callable.
let oskarFilter='Alle',oskarOpen='';
function oskarNav(target){
 mode=target;draw();lab.scrollTop=0;const h=lab.querySelector('h1');if(h){h.tabIndex=-1;h.focus({preventScroll:true})}
}
function oskarBar(host,active,d){
 const o=data.oskar,cards=o?.cards||[],ready=cards.filter(x=>x.ready&&!x.live);
 const bar=box(host,'osk-bar'),logo=add(bar,'span','osk-mascot','🐙');logo.setAttribute('aria-hidden','true');
 const text=box(bar,'osk-line');
 add(text,'strong','',ready.length?ready.length+' bereit zur Integration':active?'Teste die Idee aus drei Blickwinkeln.':'Welche Idee trägt auch in einem anderen Fach?');
 add(text,'small','',o?'Nächster Schwerpunkt · '+o.plan.route:cloud?'Stand wird geladen':'Vorschau mit zehn spielbaren Beispielen');
 const buttons=box(bar,'gc-row');
 btn(buttons,'Mein Fundus',()=>{oskarFilter='Alle';oskarNav('Fundus')},'gc-choice');
 if(o?.night)btn(buttons,'Morgenauswahl',()=>oskarNav('Morgenauswahl'),'gc-main');
 if(!cloud||!cap.enabled||data.pending?.uncertain)add(host,'small','osk-off','KI nicht verfügbar · '+(!cloud?'Lokale Ansicht':data.pending?.uncertain?'Abrechnung unklar. Kein Neustart.':'Kein aktives Kontingent'));
}
function oskarConfirm(side,d){
 const v=data.oskar?.current;
 if(!v)return;
 const box1=box(side,'osk-confirm');
 if(v.issue)add(box1,'strong','',v.issue+' · Überarbeitung nötig');
 else if(v.teacher){
  add(box1,'strong','','Einsatz bestätigt');
  btn(box1,'Fortschritt ansehen',()=>{oskarFilter='Aktuelle Serie';oskarNav('Fundus')},'gc-link')
 }else if(!v.trial)add(box1,'p','','Noch offen: Im Testzugang je einen vollständigen Fall pro Denkauftrag abgeben.');
 else action(box1,'Fachlich passend',()=>send('confirmFit',{id:d.id,confirm:true}),true);
}
function oskarUpdate(o){
 const last=(o.recent||[]).slice(0,6),issue=last.find(x=>x.reason);
 const live=(o.cards||[]).filter(x=>x.live&&!x.failed);
 const next=issue?'Prüfe „'+issue.title+'“ mit einer neuen Variante auf „'+issue.reason+'“.':o.plan?.prüfen||o.plan?.route||'Eine erste Variante erproben.';
 return ['Labor-Update · letzte '+last.length+' Prüfreihen',
  ...last.map(x=>(x.reason?'Überarbeiten':x.ok?'Bestanden':'Offen')+' · '+x.title+(x.reason?' · '+x.reason:'')),
  'Für Remy freigegeben · '+(live.map(x=>x.title).join(', ')||'Noch nichts'),
  'Nächste Gegenprobe · '+next].join('\n')
}
function oskarBoard(main){
 const o=data.oskar,cards=o?.cards||[],board=box(main,'ds osk-board');
 const line=box(board,'gc-row gc-between');
 btn(line,'‹ Entdecken',()=>oskarNav('Entdecken'),'gc-link');
 if(o){
  const report=box(board,'osk-line');
  add(report,'h2','','Was hat Oskar gelernt?');
  const field=add(report,'textarea','', '');
  field.readOnly=true;field.rows=6;field.style.width='100%';
  field.setAttribute('aria-label','Labor-Update');
  field.value=oskarUpdate(o);
  btn(report,'Labor-Update markieren',()=>{field.focus();field.select()},'gc-choice')
 }
 const numbers=box(board,'osk-numbers');
 for(const [name,value] of [['Prüfreihen',o?.total],['Bereit',cards.filter(c=>c.ready&&!c.live).length],['Für Remy',cards.filter(c=>c.live).length],['Zu prüfen',cards.filter(c=>c.failed).length]]){
  const n=box(numbers);add(n,'strong','',o?String(value):'–');add(n,'span','',name)
 }
 const info=details(board,'Wie steigt eine Idee auf?');
 for(const s of ['Eine Prüfserie zählt als ein Einsatz. Andere Zahlen, Namen und Farben zählen nicht als neue Situation.',
 'Für eine Bestätigung braucht es zwei unabhängig gelöste Stichproben, einen getrennten Testzugang mit allen drei Denkaufträgen und das fachliche Urteil.',
 'Ab drei bestätigten Situationen mit mindestens zwei Denkaufträgen wird die Integration geprüft. Methoden müssen sich in zwei Fächern bewähren. Ansichten, Eingaben und Baukästen brauchen zwei unterschiedliche Schrittfolgen.',
 'Nur freigegebene Methoden darf Remy für passende Entwürfe nutzen. Neue Werkzeuge benötigen eine eigene technische Integration. Ein Fehler stoppt die betroffene Freigabe. Die Prüfungen belegen keine Lernwirkung.'])add(info,'p','',s);
 if(o?.approved?.length)oskarTry(board,o.approved);
 const api=details(board,'KI und Verbrauch');
 const last=o?.last,v=last?.receipt;
 const message=!cloud?'Lokale Vorschau ohne KI':data.pending?.uncertain?'Abrechnung unklar. Kein Neustart.':!cap.enabled?'Kein aktives Kontingent':!last?'Kontingent aktiv. Noch keine Antwort.':'Letzte Antwort am '+shortDate(last.at);
 add(api,'p','',message);
 if(v){
  add(api,'strong','',v.model+' · '+(last.status==='done'?'verarbeitet':'verworfen'));
  add(api,'p','',v.input+' Eingabe- und '+v.output+' Ausgabetokens · '+(v.cost/1e6).toFixed(6)+' USD errechnet');
  add(api,'small','',v.responseHash?'Antwortkennung erfasst · '+v.responseHash.slice(0,12):'Keine Antwortkennung belegt. Ein Verbrauchseintrag allein bestätigt keine KI-Verbindung.')
 }
 if(o?.activity)add(api,'p','',o.activity.done+' verarbeitet · '+o.activity.rejected+' verworfen · '+o.activity.identified+' mit Antwortkennung');
 add(api,'p','',o?.night?'Nachtlauf · '+o.night.phase:'Nachtlauf nicht aktiviert.');
 if(cloud)add(api,'p','',cap.starts+' Starts · '+(cap.spent/1e6).toFixed(6)+' USD Verbrauch · '+(cap.reserved/1e6).toFixed(6)+' USD reserviert');
 const deck=data.discovery;
 add(api,'p','',deck?.receipt&&deck.origin==='Remy'?'Letzte Auswahl · '+deck.plans.length+' von 10 Entwürfen spielbar':deck?.origin==='Nacht'?'Aus der Morgenauswahl':'Beispiele · keine KI-Erstellung für diese Auswahl');
 const u=o?.usage;
 if(u){
  const trace=details(board,'Remys letzter Entwurf · '+u.name);
  const states={changed:'Die markierte Aufgabe wurde überarbeitet.',unmarked:'Keine passende Aufgabe markiert.',no_signal:'Die verlangte Denkhandlung war im Text nicht erkennbar.',review:'Die Fachprüfung hat einen Einwand.'};
  add(trace,'strong','',u.positions.length?'Aufgabe '+u.positions[0]+' enthält die erwarteten Merkmale.':states[u.status]||'Kein zuordenbarer Einsatz.');
  add(trace,'p','',u.reason||'Kein Auswahlgrund hinterlegt.');
  const trail=details(trace,'Antwortkennungen vergleichen');
  const stages=[['Forschung',u.origin?.study],['Ideen',u.origin?.ideas],['Gegenprobe',u.origin?.review],['Remy',u.provider?.responseHash]];
  for(const [label,digest] of stages)add(trail,'p','',label+' · '+(digest?digest.slice(0,12):'keine Kennung erfasst'));
  add(trail,'small','','Gekürzte Prüfsummen der Antworten für das ausgewählte Beispiel. Eine Kennung allein belegt weder einen Live-Test noch die Qualität der Aufgabe.');
  const study=u.studyHash&&o.studies?.find(s=>s.receipt?.requestHash===u.studyHash);
  if(study)add(trace,'p','','Forschungsfrage der Prüfserie · '+study.hypothesis+' ('+study.source+')');
  add(trace,'p','',u.count+' Hinweise · '+(u.retained||0)+' passende Textmerkmale · '+(u.withReceipt||0)+' davon mit Antwortkennung');
  if(u.provider)add(trace,'p','',u.provider.model+' · '+shortDate(u.at)+' · '+u.provider.input+' Eingabe- und '+u.provider.output+' Ausgabetokens im Erstellungsblock · '+u.provider.responseHash.slice(0,12));
  else add(trace,'p','','Kein Anbieternachweis für diesen Entwurf.');
  add(trace,'p','',u.good+' positive und '+u.bad+' negative Rückmeldungen zu kürzlich zugeordneten Aufgaben. Textmerkmale allein belegen keine fachliche Eignung.')
 }else add(api,'p','','Noch kein belegter Abruf durch Remy.');
 const labNote=box(board,'osk-research');
 add(labNote,'h2','','Oskars Forschungsfrage');
 const recent=o?.recent.find(x=>x.reason);
 const focus=o?.plan?.beobachtung;
 const explainFocus=f=>f.name+' · '+(f.planned?f.planned+' von '+f.total+' Plätzen im ursprünglichen Plan. ':'')+f.detected+' von '+f.total+' Aufgaben im fertigen Entwurf mit passenden Merkmalen.';
 if(focus){
  add(labNote,'strong','',explainFocus(focus));
  add(labNote,'p','','Welcher andere Denkweg prüft dasselbe Lernziel? Die Häufung ist ein Prüfhinweis. Sie sagt allein nichts über die Qualität.');
 }else add(labNote,'p','',recent?'Was hat bei „'+recent.title+'“ zu „'+recent.reason+'“ geführt?':'Welche Denkwege fehlen noch?');
 const row=box(labNote,'gc-row');
 const explore=action(row,'Ursache erforschen',async()=>{
  if(!confirm('Quellensignale abgleichen und eine Hypothese mit einem KI-Aufruf prüfen lassen?'))return;
  if(!data.lastRead||Date.now()-Date.parse(data.lastRead)>=1800000){await send('refresh');if(unclear||data.pending)return}
  if(!data.sources.some(s=>s.state==='current'&&s.methods.length)){statusLine='Keine aktuelle Quelle. Kein KI-Start.';draw();return}
  await send('investigate',{confirm:true})
 },true);explore.disabled||=!cloud||!cap.enabled;
 btn(row,'Quellen ansehen',()=>oskarNav('Quellen'),'gc-link');
 for(const [i,s] of (o?.studies||[]).entries()){
  const b=details(labNote,s.hypothesis);if(!i)b.open=true;
  if(s.observation)add(b,'p','','Auslöser · '+explainFocus(s.observation));
  for(const [k,v] of [['Vermutete Ursache',s.cause],['Gegenprobe',s.counter],['Nächster Versuch',s.experiment],['Anregung',s.signal]]){add(b,'strong','',k);add(b,'p','',v)}
  add(b,'p','',s.scope+' · '+s.limit);
  if(s.prototype)oskarPrototype(b,s.prototype);
  const a=add(b,'a','',s.source+' · '+shortDate(s.checked)+' ↗');a.href=s.url;a.target='_blank';a.rel='noopener noreferrer';
 }
 if(!cards.length){
  add(board,'h2','','Noch keine bestätigten Situationen');
  add(board,'p','',cloud?'Wähle unter Entdecken eine Idee und starte zehn oder zwanzig Varianten.':'Die Vorschau speichert keine Nachweise in Staging. Du kannst Varianten ausprobieren und bewerten.');
  return btn(board,'Idee ausprobieren',()=>oskarNav('Entdecken'),'gc-main')
 }
 const types=['Alle','Bereit','Für Remy','Überarbeiten','Aktuelle Serie','Methode','Aufgabenmuster','Baukasten','Ansicht','Eingabe'];
 const filter=select(line,types,oskarFilter,v=>{oskarFilter=v;draw()},'Fundus filtern');
 filter.classList.add('osk-filter');
 const list=box(board,'osk-list');
 const filtered=cards.filter(c=>oskarFilter==='Alle'||oskarFilter===c.type||oskarFilter==='Bereit'&&c.ready&&!c.live||oskarFilter==='Für Remy'&&c.live||oskarFilter==='Überarbeiten'&&c.failed||oskarFilter==='Aktuelle Serie'&&o.current?.keys.includes(c.key));
 if(!filtered.length)add(list,'p','','Keine Einträge für diese Auswahl.');
 for(const c of filtered){
  const item=add(list,'details','osk-item');item.open=oskarOpen===c.key;
  const h=add(item,'summary','osk-row'),title=box(h);
  add(title,'small','',c.type+' · Fassung '+c.version);add(title,'strong','',c.title);
  const proof=box(h,'osk-proof');add(proof,'span','',c.passed+' von '+c.situations+' Situationen bestätigt');
  const meter=add(proof,'progress');meter.max=3;meter.value=Math.min(3,c.passed);meter.setAttribute('aria-label','Bestätigte Situationen bis zur Prüfung');
  add(h,'span','osk-badge '+(c.failed?'osk-fail':c.ready?'osk-ok':''),c.level);
  const body=box(item,'osk-more');
  add(body,'p','',c.runs+' Serien · '+c.variants+' Varianten einschließlich Wiederholungen · '+c.checked+' Situationen gegengeprüft · '+c.trials+' Serien im Testzugang erprobt');
  if(c.issues.length)add(body,'strong','',c.issues.join(' · '));
  for(const [field,mode,name] of c.examples)add(body,'p','',field+' · '+mode+' · '+name);
  if(c.need.length)add(body,'p','','Noch nötig · '+c.need.join(' · '));
  if(c.lesson&&c.type==='Methode')for(const [k,v] of [['Einsatz',c.lesson.use],['Grenze',c.lesson.limit],['Fachwechsel',c.lesson.transfer]]){add(body,'strong','',k);add(body,'p','',v)}
  const act=(label,op,prompt)=>action(body,label,()=>{if(confirm(prompt)){oskarOpen=c.key;send(op,{key:c.key,confirm:true})}},true);
  if(c.live)act('Zurückziehen','withdraw','Für künftige Entwürfe zurückziehen?');
  else if(c.ready&&c.type==='Methode')act('Für Remy freigeben','release','Geprüfte Methode für passende Staging-Entwürfe freigeben?');
  else if(c.ready)add(body,'p','','Für die technische Integration vorgemerkt. Kein automatischer Einbau in Prüfungen.');
  if(c.failed)act('Neue Fassung prüfen','revise','Mit der korrigierten Fassung bei null beginnen? Frühere Belege bleiben archiviert.');
 }
}
function oskarMorning(main){
 const n=data.oskar?.night;
 const board=box(main,'ds osk-board');
 btn(board,'‹ Entdecken',()=>oskarNav('Entdecken'),'gc-link');
 if(!n)return add(board,'p','','Kein Nachtlauf hinterlegt.');
 add(board,'h2','','Morgenauswahl · '+n.day);
 add(board,'p','',n.phase+' · '+n.total+' Entwürfe · '+n.valid+' eigenständige Ideen · '+n.tried+' Serien · '+n.review+' Gegenprüfungen · '+n.starts+' KI-Starts · '+(n.spent/1e6).toFixed(6)+' USD errechnet');
 if(n.study){if(n.study.prototype)oskarPrototype(board,n.study.prototype);add(board,'strong','',n.study.hypothesis);add(board,'p','',n.study.counter+' · '+n.study.source)}
 for(const [index,item] of n.top.entries()){
  const b=box(board,'gc-card'),p=item.p;
  add(b,'small','gc-kicker',GC.discovery.fields[p.kind]+' · '+p.lens);
  add(b,'h2','',p.title);add(b,'p','',p.scene);add(b,'strong','',item.report.tactic);add(b,'p','',item.report.use+' '+item.report.limit);
  const t=details(b,'Als Schüler ausprobieren');
  GC.creative.render(box(t,'cx-student'),GC.creative.sample(p,13).student,[]);
  if(item.decision){add(b,'p','',({try:'Zur Erprobung übernommen',reject:'Zurückgestellt',develop:'Zur Weiterentwicklung übernommen'})[item.decision]);continue}
  const actions=box(b,'gc-row');
  for(const [vote,label] of [['try','Erproben'],['develop','Weiterentwickeln'],['reject','Verwerfen']]){
   action(actions,label,async()=>{
    if(vote!=='reject'&&data.discovery?.batch?.length&&!confirm('Bisherige Serie abschließen?'))return;
    await send('morning',{day:n.day,index,vote});
    if(!unclear&&vote!=='reject'){
     if(vote==='develop')return GC.creative.openPlan(p,p.reason,item.report.revision);
     oskarNav('Entdecken')
    }
   },vote==='try')
  }
 }
 if(!n.top.length)add(board,'p','','Noch keine unabhängig geprüften Vorschläge.');
 if(n.notes.length){const ideas=details(board,'Ideen für neue Werkzeuge');for(const note of n.notes)add(ideas,'p','',note)}
}
function oskarPrototype(host,prototype){
 const body=details(host,'Werkzeug ausprobieren · '+prototype.mode),sheet=box(body,'gc-card'),answers=[[],[]];
 let page=0;
 function render(){
  sheet.replaceChildren();
  add(sheet,'small','gc-kicker','Prototyp · ohne Benotung · '+(page+1)+' / 2');
  const p=prototype.parts[page];
  add(sheet,'h3','',p.title);add(sheet,'p','',p.scene);
  GC.creative.render(box(sheet,'cx-student'),p,answers[page]);
  const actions=box(sheet,'gc-row'),msg=add(sheet,'output');msg.setAttribute('role','status');
  if(!page)btn(actions,prototype.mode==='Vorhersage festhalten'?'Festlegen und übertragen':'Zum Vergleich',()=>{
   if(!p.steps.every((s,i)=>answers[0][i])){msg.textContent='Probiere zuerst beide Schritte aus.';return}
   page=1;render()
  },'gc-main');
  else{
   if(prototype.mode==='Vergleichen und überarbeiten')btn(actions,'Erste Entscheidung prüfen',()=>{page=0;render()},'gc-choice');
   btn(actions,'Neu beginnen',()=>{answers[0]=[];answers[1]=[];page=0;render()},'gc-link')
  }
 }
 render()
}

// No writes, no navigation to a teacher account, no network requests.
function oskarTry(host,approved,{demo=false}={}){
 const area=box(host,'osk-request');
 const planner=oskarPlanner();
 const intro=box(area,'gc-row gc-between');
 add(intro,'h2','','Welche Methode passt?');
 add(intro,'small','',demo?'Beispielfundus · ohne KI':'Dein Fundus · ohne KI');
 add(area,'p','','Probiere einen neuen Auftrag für sechs Aufgaben aus. Die Auswahl läuft hier im Browser. Erst bei der Testerstellung prüft Remy die verfügbaren Plätze und deine Vorgaben.');
 const defaults={Mathematik:'Prozentrechnung mit Rabatt',Deutsch:'Zwei widersprüchliche Zeugenaussagen mit Textstellen belegen',Ethik:'Zwei Standpunkte zu einer fairen Entscheidung vergleichen',Physik:'Was ändert sich, wenn ein Hebelarm länger wird?'};
 const form=box(area,'osk-try-form');
 const field=(title,choices,initial,change)=>{
  const label=add(form,'label','ds-prompt');
  add(label,'span','',title);
  return select(label,choices,initial,change,title)
 };
 const subjects=['Mathematik','Deutsch','Ethik','Physik','Chemie','Biologie','Geografie','Informatik','Musik','GPG','NT'];
 const subject=field('Fach',subjects,'Mathematik',v=>{
  if(!input.value||Object.values(defaults).includes(input.value))input.value=defaults[v]||'';
  clear()
 });
 const grade=field('Klasse',['6','7','8','9'],'7',()=>clear());
 const label=add(form,'label','ds-prompt osk-goal');add(label,'span','','Thema und Lernziel');
 const input=add(label,'input');input.type='text';input.value=defaults.Mathematik;input.maxLength=320;input.placeholder='Dein Auftrag';input.autocomplete='off';
 const button=btn(form,'Auswahl prüfen',run,'gc-main');
 const result=box(area,'osk-result');result.setAttribute('role','status');
 const blocked=new Set();
 const clear=()=>{result.replaceChildren();button.disabled=!input.value.trim()};
 input.addEventListener('input',clear);
 input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();run()}});
 function run(){
  clear();if(button.disabled)return;
  const task={subject:subject.value,grade:grade.value,topic:input.value.trim(),count:6,allowedTypes:['visual','text','single','multi','matching','markwords','ordering']};
  const match=planner.choose(approved.filter(c=>!blocked.has(c.key)),task);
  if(match){
   add(result,'strong','',match.name);
   add(result,'small','',match.reason);
   add(result,'p','',match.use);
   add(result,'small','','Grenze · '+match.limit);
  }else{
   add(result,'strong','','Kein Methodenhinweis für diesen Auftrag');
   add(result,'p','',!planner.intent(task).eligible?'Die Einschränkung im Auftrag hat Vorrang.':blocked.size?'Für diese Auswahl ist keine weitere passende Methode freigegeben.':'Für Fach und Lernziel liegt keine passende Freigabe vor. Remy kann den Entwurf trotzdem erstellen.')
  }
  if(demo){
   const actions=box(result,'gc-row');
   if(match)btn(actions,'Freigabe zurückziehen',()=>{blocked.add(match.key);run()},'gc-choice');
   if(blocked.size)btn(actions,'Beispielfreigaben wiederherstellen',()=>{blocked.clear();run()},'gc-choice');
   add(result,'small','','Nur für diese Vorschau. Die Entscheidungen verändern keine echten Freigaben.')
  }
 }
 if(demo)run()
}
