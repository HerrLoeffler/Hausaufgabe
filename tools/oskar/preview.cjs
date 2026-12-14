'use strict';
// A separate export, never loaded by the production or staging service.
const fs=require('node:fs'),path=require('node:path'),O=require('./evidence.cjs'),Remy=require('./remy.cjs');
const root=path.join(process.env.ROOT,'artifacts/oskar-20261214'),G=require(root+'/atlas/studio/admin/build/studio-core.cjs');
const dir=path.join(process.env.ROOT,'outputs'),file=path.join(dir,'Oskar-Auftragscheck.html');
const l=O.empty(),steps=[];
const lesson={use:'Zwei unabhängige Hinweise vorlegen und eine Aussage mit einem davon belegen lassen.',limit:'Ungeeignet, wenn der Auftrag nur das Erinnern eines Begriffs verlangt.',transfer:'In einem Sachtext zwei widersprüchliche Aussagen herausarbeiten.'};
const brief={subject:'Deutsch',grade:'7',topic:'Widersprüche in Zeitungsberichten',allowedTypes:['text']};
function step(title,why){
 const c=O.all(l).find(c=>c.type==='Methode');
 steps.push({title,why,card:c||null,selected:Remy.select(l,brief)?.name||''})
}
function row(i,index,lens){
 const p=G.discovery.examples().plans[index];
 return {id:String(i),kind:p.kind,field:G.discovery.fields[p.kind],title:p.title,label:G.creative.kinds[p.kind][0],
 view:p.view,tools:['choice'],steps:p.steps,lens,n:10,tactic:'Belege abgleichen',blind:true,trial:true,teacher:true,lesson}
}
step('Neue Idee','Kann man eine Behauptung in verschiedenen Fächern mit einem Beleg überprüfen?');
O.write(l,row(1,0,'Direkt'));step('Eine Situation bestätigt','Deutsch · Eine Zeugenaussage passt nicht zur zeitlichen Abfolge. Die Gegenprobe, der Testzugang und das fachliche Urteil passen zusammen.');
O.write(l,{...row(2,0,'Direkt'),n:20,title:'Die andere Zeugenaussage'});step('20 weitere Varianten','Neue Namen, andere Zahlen, gleiche Denkhandlung. Oskar zählt weiterhin nur eine bestätigte Situation.');
O.write(l,row(3,5,'Gegenprobe'));step('Zweites Fach','Ethik · Zwei Gruppen beurteilen die gleiche Verteilung unterschiedlich. Für welche Sichtweise liefern die Zahlen einen Beleg?');
O.write(l,row(4,0,'Fehlersuche'));step('Bereit zur Integration','Ein anderer Denkauftrag wurde geprüft. Oskar meldet die Methode als bereit. Du entscheidest, ob Remy sie verwenden darf.');
const key=O.all(l).find(c=>c.type==='Methode').key;
O.decide(l,{op:'release',key,confirm:true});step('Freigabe für Remy','Neuer Auftrag · Deutsch 7, Widersprüche in Zeitungsberichten. Das System wählt eine passende freigegebene Methode für den Entwurf.');
const methods=O.approved(l);
function addExample(name,series,use,limit,transfer){
 const ledger=O.empty();
 for(const [i,index] of series.entries()){
  O.write(ledger,{...row(i,index,O.lenses[i]),tactic:name,lesson:{use,limit,transfer}})
 }
 const method=O.all(ledger).find(c=>c.type==='Methode');
 O.decide(ledger,{op:'release',key:method.key,confirm:true});
 methods.push(...O.approved(ledger))
}
addExample('Fehler aufspüren',[1,9,4],'Lege einen plausiblen Rechenweg vor. Die Klasse findet den Fehler, erklärt ihn und korrigiert die Rechnung.','Es muss klar sein, auf welchen Wert sich die Angabe bezieht.','Eine Behauptung über einen Rabatt prüfen.');
addExample('Bedingungen verändern',[8,7,3],'Verändere genau eine Größe und lasse die Folge bei sonst gleichen Bedingungen erklären.','Alle anderen Ausgangswerte müssen bekannt sein.','Einen zweiten Versuch mit neuer Einstellung durchdenken.');
addExample('Perspektive wechseln',[5,6,5],'Zwei Beteiligte treffen mit denselben Informationen verschiedene Entscheidungen. Lass die Klasse beide Sichtweisen begründen.','Die Interessen beider Seiten müssen im Material vorkommen.','Eine Entscheidung aus einer zweiten Sicht beurteilen.');
const example=require('./example.cjs')();
const sample=example.questions.map(q=>({text:q.text,points:q.points,options:q.options?.map(o=>o.text)}));
if(methods.length!==4)throw Error('Beispielfundus prüfen.');
function worksheet(host){
 const pane=box(host,'ds osk-board');
 const line=box(pane,'gc-row gc-between');
 btn(line,'‹ Zum Auftrag',()=>oskarNav('Auftrag'),'gc-link');
 add(line,'small','','Beispielprobe · Mathematik 7 · 20 Punkte');
 const top=box(pane,'osk-research');
 add(top,'h2','','Preise im Fahrradgeschäft');
 add(top,'p','','Sechs vorgegebene Aufgaben aus dem lokalen Test. In Aufgabe 2 ist „Fehler aufspüren“ zu sehen. Keine KI-Erstellung oder Bewertung.');
 const form=box(pane,'osk-sheet');
 for(const [i,q] of fixedSample.entries()){
  const wrap=add(form,'fieldset',i===1?'osk-focus':'');
  add(wrap,'legend','','Aufgabe '+(i+1)+' · '+q.points.toLocaleString('de-DE')+' Punkte'+(i===1?' · Oskars Methode':''));
  add(wrap,'p','',q.text);
  if(q.options){
   for(const option of q.options){
    const radio=add(wrap,'label','gc-row'),input=add(radio,'input');
    input.type='radio';input.name='option-'+i;input.value=option;
    add(radio,'span','',option)
   }
  }else{
   const write=add(wrap,'textarea');write.rows=2;write.maxLength=1500;write.placeholder='Dein Lösungsweg';
   write.setAttribute('aria-label','Antwort auf Aufgabe '+(i+1))
  }
 }
 add(pane,'small','','Deine Eingaben bleiben bis zum Verlassen der Beispielprobe in dieser Ansicht.');
 btn(pane,'Zurück zum Auftrag',()=>oskarNav('Auftrag'),'gc-choice')
}
function tryDemo(host){
 const b=box(host,'ds osk-board');
 const line=box(b,'gc-row gc-between');
 add(line,'strong','','🐙  Oskar & Remy');
 const actions=box(line,'gc-row');
 btn(actions,'10 Ideen ausprobieren',()=>oskarNav('Entdecken'),'gc-choice');
 btn(actions,'So lernt Oskar',()=>oskarNav('Beispiel'),'gc-choice');
 oskarTry(b,trialMethods,{demo:true});
 const info=details(b,'Was kann ich ausprobieren?');
 add(info,'p','','Wähle Mathematik, Deutsch, Ethik oder Physik für einen Beispielauftrag. Schreib auch eigene Lernziele ins Feld. Ziehe eine Freigabe zurück und prüfe, ob die Methode aus der Auswahl verschwindet.');
 add(info,'p','','Vier fiktiv freigegebene Methoden. Die Auswahl nutzt denselben Code wie Remy. Die Beispielprobe und die zehn Ideen sind vorbereitet. Es werden keine Aufträge versendet.');
}
O.write(l,{...row(4,0,'Fehlersuche'),issue:'Lösung sichtbar'});step('Eine Hürde wurde gemeldet','Die Aufgabe verrät die Lösung. Remy erhält die Empfehlung für neue Tests ab sofort nicht mehr.');
function demo(host){
 let current=0;const section=box(host,'ds osk-board');
 function show(){
  const {card,title,why,selected}=sequence[current];
  section.replaceChildren();
  const head=box(section,'gc-row gc-between');
  btn(head,'‹ Zur Auswahl',()=>oskarNav('Entdecken'),'gc-link');
  add(head,'small','gc-kicker','Beispiel mit fiktiven Prüfungen · keine API');
  const panel=box(section,'osk-research');add(panel,'small','gc-kicker','Belege abgleichen · Schritt '+(current+1)+' von '+sequence.length);
  const name=add(panel,'h2','',title);name.tabIndex=-1;
  add(panel,'p','',why);
  const metrics=box(section,'osk-numbers');
  for(const [k,v] of [['Prüfreihen',card?.runs||0],['Varianten',card?.variants||0],['Bestätigt',card?.passed||0],['Fächer',card?.fields.length||0]]){
   const el=box(metrics);add(el,'strong','',String(v));add(el,'span','',k)
  }
  const actionLine=box(section,'gc-row gc-between');
  btn(actionLine,'Zurück',()=>{current--;show()}).disabled=!current;
  btn(actionLine,['Erste Situation','20 Varianten testen','Fach wechseln','Fehlersuche prüfen','Freigabe simulieren','Hürde melden','Von vorne'][current],()=>{current=(current+1)%sequence.length;show()},'gc-main');
  const detail=box(section,'gc-card');
  add(detail,'strong','',card?.level||'Noch keine Nachweise');
  for(const [field,mode,example] of card?.examples||[])add(detail,'p','',field+' · '+mode+' · '+example);
  if(card?.need.length)add(detail,'p','',card.need.join(' · '));
  add(detail,'p','',selected?'Remys Auswahl · '+selected:'Remy erhält noch keine Empfehlung.');
  if(selected){add(detail,'p','',card.lesson.use);add(detail,'p','',card.lesson.limit)}
  name.focus({preventScroll:true})
 }
 show()
}
const input=fs.readFileSync(root+'/Oskar.html','utf8');
let html=input.replace('GradeCrew · Remys Modellatelier','GradeCrew · Oskars Kreativlabor')
 .replace('gradecrew.studio.board.v1','gradecrew.oskar.preview.dec14.v1')
 .replace("cloud=window!==window.parent&&location.protocol==='about:'","cloud=false")
 .replace('"gradecrew-model-studio-v1"','"gradecrew-oskar-demo-editor-v1"')
 .replace('"gradecrew-model-studio-runtime-v1"','"gradecrew-oskar-demo-runtime-v1"')
 .replace('gc.studio.feedback.v2','gc.oskar.preview.feedback.v1')
 .replace("data.rounds[0]);mode='Entdecken'","data.rounds[0]);mode='Auftrag'")
 .replace("mode==='Entdecken'||mode==='Kreativauftrag'?'Oskars Kreativlabor'","['Auftrag','Beispiel','Probe','Entdecken','Kreativauftrag'].includes(mode)?'Oskars Kreativlabor'")
 .replace("const secondary=['Entdecken','Kreativauftrag']","const secondary=['Auftrag','Beispiel','Probe','Entdecken','Kreativauftrag']")
 .replace("admin()?['Entdecken','Kreativauftrag']","admin()?['Auftrag','Entdecken','Kreativauftrag']")
 .replace("btn(buttons,'Mein Fundus'", "btn(buttons,'Auftrag testen',()=>oskarNav('Auftrag'),'gc-main');btn(buttons,'So lernt Oskar',()=>oskarNav('Beispiel'),'gc-choice');btn(buttons,'Mein Fundus'")
 .replace(" if(admin()&&mode==='Fundus')"," if(admin()&&mode==='Auftrag')return tryDemo(main);\n if(admin()&&mode==='Probe')return worksheet(main);\n if(admin()&&mode==='Beispiel')return demo(main);\n if(admin()&&mode==='Fundus')")
 .replace("let oskarFilter=",()=>('const sequence='+JSON.stringify(steps)+',fixedSample='+JSON.stringify(sample)+',trialMethods='+JSON.stringify(methods)+';\n'+[demo,worksheet,tryDemo].map(f=>f.toString()).join('\n')+'\nlet oskarFilter='))
 .replace("if(match)btn(actions,'Freigabe zurückziehen'", "if(match?.name==='Fehler aufspüren'&&task.subject==='Mathematik'&&task.grade==='7'&&task.topic===defaults.Mathematik)btn(actions,'Beispielprobe öffnen',()=>oskarNav('Probe'),'gc-main');if(match)btn(actions,'Freigabe zurückziehen'")
 .replace('</head>',`<style>
 .osk-sheet{display:grid;gap:14px}.osk-sheet fieldset{margin:0;min-width:0;border:1px solid #d5dfe9;background:#fff;border-radius:16px;padding:12px 18px 16px}
 .osk-sheet legend{font-weight:700;color:#253f57;background:#eef3f8;border-radius:8px;padding:6px 12px}
 .osk-sheet fieldset.osk-focus{border:2px solid #157664}.osk-sheet .osk-focus legend{color:white;background:#116858}
 .osk-sheet textarea{display:block;width:100%;font-size:16px;font-family:inherit;padding:12px;border:1px solid #b6c4d5;border-radius:8px;resize:vertical;box-sizing:border-box}
 #lab .osk-sheet input[type=radio]{width:22px;height:22px;margin:0 6px;min-height:0}.osk-sheet label{min-height:44px;cursor:pointer}
 </style></head>`)
 .replace("'Lokaler Entwurf · ohne API'","'Vorschau · ohne API'")
 .replace('Beispielansicht. Die KI benötigt das freigeschaltete Staging.','Wähle eine Idee und probiere 10 oder 20 Varianten aus.');
if(!html.includes('So lernt Oskar')||!html.includes('function demo(host)'))throw Error('Preview build failed');
fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(file,html);
const {JSDOM,VirtualConsole}=require('jsdom'),assert=require('node:assert/strict');
const vc=new VirtualConsole(),errors=[];vc.on('jsdomError',e=>errors.push(e.message));
const dom=new JSDOM(html,{url:'https://demo.invalid/',runScripts:'dangerously',virtualConsole:vc});
const doc=dom.window.document;
const direct=new JSDOM(html,{url:'file:///Oskar-Auftragscheck.html',runScripts:'dangerously',virtualConsole:vc});
assert.match(direct.window.document.querySelector('.osk-result').textContent,/Fehler aufspüren/);direct.window.close();
assert(html.includes("connect-src 'none'")&&html.includes('cloud=false'));
function press(label){const b=[...doc.querySelectorAll('#lab button')].find(x=>x.textContent===label);assert(b&&!b.disabled,label);b.click()}
assert.match(doc.querySelector('.osk-result').textContent,/Fehler aufspüren/);
press('Beispielprobe öffnen');assert.equal(doc.querySelectorAll('.osk-sheet fieldset').length,6);
assert.equal(doc.querySelectorAll('.osk-sheet textarea').length,5);
assert.equal(doc.querySelectorAll('.osk-sheet input:checked').length,0);
assert.match(doc.querySelector('.osk-focus').textContent,/75 €/);
press('‹ Zum Auftrag');
press('Freigabe zurückziehen');assert.match(doc.querySelector('.osk-result').textContent,/Kein Methodenhinweis/);
assert(!doc.querySelector('.osk-result').textContent.includes('Beispielprobe öffnen'));
press('Beispielfreigaben wiederherstellen');
const subject=doc.querySelector('.osk-request select'),goal=doc.querySelector('.osk-request input');
for(const [field,action] of [['Deutsch','Belege abgleichen'],['Physik','Bedingungen verändern'],['Ethik','Perspektive wechseln'],['Mathematik','Fehler aufspüren']]){
 subject.value=field;subject.dispatchEvent(new dom.window.Event('change'));press('Auswahl prüfen');
 assert.equal(doc.querySelector('.osk-result strong').textContent,action)
}
goal.value='Prozentrechnung ohne Fehleranalyse';goal.dispatchEvent(new dom.window.Event('input'));
press('Auswahl prüfen');assert.match(doc.querySelector('.osk-result').textContent,/Einschränkung/);
press('10 Ideen ausprobieren');
assert.equal(doc.querySelectorAll('.ds-list .ds-item').length,10);
press('So lernt Oskar');press('Erste Situation');press('20 Varianten testen');press('Fach wechseln');press('Fehlersuche prüfen');
assert.match(doc.querySelector('.osk-board').textContent,/Bereit zur Integration/);
press('Freigabe simulieren');assert.match(doc.querySelector('.osk-board').textContent,/Remys Auswahl/);
press('Hürde melden');assert.match(doc.querySelector('.osk-board').textContent,/Überarbeiten/);
press('‹ Zur Auswahl');press('20 ähnliche');assert.equal(doc.querySelectorAll('.ds-pages button').length,20);
assert.deepEqual(errors,[]);dom.window.close();console.log(file);
