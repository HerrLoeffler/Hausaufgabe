'use strict';
// A separate export, never loaded by the production or staging service.
const fs=require('node:fs'),path=require('node:path'),O=require('./evidence.cjs'),Remy=require('./remy.cjs');
const root=path.join(process.env.ROOT,'artifacts/oskar-20261214'),G=require(root+'/atlas/studio/admin/build/studio-core.cjs');
const dir=path.join(process.env.ROOT,'outputs'),file=path.join(dir,'Oskar-Kreativlabor.html');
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
 .replace("btn(buttons,'Mein Fundus'", "btn(buttons,'So lernt Oskar',()=>oskarNav('Beispiel'),'gc-main');btn(buttons,'Mein Fundus'")
 .replace(" if(admin()&&mode==='Fundus')"," if(admin()&&mode==='Beispiel')return demo(main);\n if(admin()&&mode==='Fundus')")
 .replace("let oskarFilter=",()=>('const sequence='+JSON.stringify(steps)+';\n'+demo.toString()+'\nlet oskarFilter='))
 .replace("if(mode==='Kreativauftrag'&&admin())", "if(mode==='Kreativauftrag'&&admin())")
 .replace("'Lokaler Entwurf · ohne API'","'Vorschau · ohne API'")
 .replace('Beispielansicht. Die KI benötigt das freigeschaltete Staging.','Wähle eine Idee und probiere 10 oder 20 Varianten aus.');
if(!html.includes('So lernt Oskar')||!html.includes('function demo(host)'))throw Error('Preview build failed');
fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(file,html);
const {JSDOM,VirtualConsole}=require('jsdom'),assert=require('node:assert/strict');
const vc=new VirtualConsole(),errors=[];vc.on('jsdomError',e=>errors.push(e.message));
const dom=new JSDOM(html,{url:'https://demo.invalid/',runScripts:'dangerously',virtualConsole:vc});
const doc=dom.window.document;
function press(label){const b=[...doc.querySelectorAll('#lab button')].find(x=>x.textContent===label);assert(b&&!b.disabled,label);b.click()}
assert.equal(doc.querySelectorAll('.ds-list .ds-item').length,10);
press('So lernt Oskar');press('Erste Situation');press('20 Varianten testen');press('Fach wechseln');press('Fehlersuche prüfen');
assert.match(doc.querySelector('.osk-board').textContent,/Bereit zur Integration/);
press('Freigabe simulieren');assert.match(doc.querySelector('.osk-board').textContent,/Remys Auswahl/);
press('Hürde melden');assert.match(doc.querySelector('.osk-board').textContent,/Überarbeiten/);
press('‹ Zur Auswahl');press('20 ähnliche');assert.equal(doc.querySelectorAll('.ds-pages button').length,20);
assert.deepEqual(errors,[]);dom.window.close();console.log(file);
