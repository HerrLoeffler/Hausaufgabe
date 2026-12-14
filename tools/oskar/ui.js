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
function oskarBoard(main){
 const o=data.oskar,cards=o?.cards||[],board=box(main,'ds osk-board');
 const line=box(board,'gc-row gc-between');
 btn(line,'‹ Entdecken',()=>oskarNav('Entdecken'),'gc-link');
 const numbers=box(board,'osk-numbers');
 for(const [name,value] of [['Prüfreihen',o?.total],['Bereit',cards.filter(c=>c.ready&&!c.live).length],['Für Remy',cards.filter(c=>c.live).length],['Zu prüfen',cards.filter(c=>c.failed).length]]){
  const n=box(numbers);add(n,'strong','',o?String(value):'–');add(n,'span','',name)
 }
 const info=details(board,'Wie steigt eine Idee auf?');
 for(const s of ['Eine Prüfserie zählt als ein Einsatz. Andere Zahlen, Namen und Farben zählen nicht als neue Situation.',
 'Für eine Bestätigung braucht es zwei unabhängig gelöste Stichproben, einen getrennten Testzugang mit allen drei Denkaufträgen und das fachliche Urteil.',
 'Ab drei bestätigten Situationen mit mindestens zwei Denkaufträgen wird die Integration geprüft. Methoden müssen sich in zwei Fächern bewähren. Ansichten, Eingaben und Baukästen brauchen zwei unterschiedliche Schrittfolgen.',
 'Nur freigegebene Methoden darf Remy für passende Entwürfe nutzen. Neue Werkzeuge benötigen eine eigene technische Integration. Ein Fehler stoppt die betroffene Freigabe. Die Prüfungen belegen keine Lernwirkung.'])add(info,'p','',s);
 const api=details(board,'KI und Verbrauch');
 add(api,'p','',!cloud?'KI nicht verfügbar · lokale Vorschau':data.pending?.uncertain?'KI nicht verfügbar · Beleg unklar':!cap.enabled?'KI nicht verfügbar · kein gültiges Kontingent':!o?.last?'Kontingent aktiv · noch kein API-Beleg':'Letzter belegter Aufruf · '+shortDate(o.last.at));
 if(o?.last?.receipt){
  const v=o.last.receipt;
  add(api,'p','',v.model+' · '+v.input+' Eingabe- und '+v.output+' Ausgabetokens · '+(v.cost/1e6).toFixed(6)+' USD errechnet · '+(o.last.status==='done'?'verarbeitet':'verworfen'))
 }
 add(api,'p','',o?.night?'Nachtlauf · '+o.night.phase:'Nachtlauf nicht aktiviert.');
 if(cloud)add(api,'p','',cap.starts+' Starts · '+(cap.spent/1e6).toFixed(6)+' USD Verbrauch · '+(cap.reserved/1e6).toFixed(6)+' USD reserviert · '+(data.notes||[]).length+' Hinweise im Verlauf');
 const deck=data.discovery;
 add(api,'p','',deck?.receipt?'Letzte Auswahl · '+deck.plans.length+' von 10 KI-Entwürfen spielbar':'Beispiele · keine KI-Erstellung für diese Auswahl');
 add(api,'p','',o?.usage?'Remy hat '+o.usage.count+' Entwürfe mit Methodenhinweisen erstellt. Zuletzt „'+o.usage.name+'“ · '+shortDate(o.usage.at)+'. '+(o.usage.positions.length?'Von Remy ausgewiesen und im Entwurf erhalten · Aufgabe '+o.usage.positions.join(', ')+'. Fachliche Prüfung offen.':'Keine eindeutige Umsetzung erkannt.'):'Noch kein belegter Abruf durch Remy.');
 if(o?.usage)add(api,'p','',o.usage.good+' positive und '+o.usage.bad+' negative Rückmeldungen zu kürzlich zugeordneten Aufgaben.');
 const labNote=box(board,'osk-research');
 add(labNote,'h2','','Oskars Forschungsfrage');
 const recent=o?.recent.find(x=>x.reason);
 add(labNote,'p','',recent?'Was hat bei „'+recent.title+'“ zu „'+recent.reason+'“ geführt?':'Welche Denkwege fehlen noch?');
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
