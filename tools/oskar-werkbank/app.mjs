import {mounts as spaceUI} from './raum-ui.mjs';
import {mounts as proofUI} from './probe-ui.mjs';
import {execute as call} from './remote.mjs';
const offline = false;
const players={...spaceUI,...proofUI};
const el=id=>document.getElementById(id);
const txt=(id,text)=>{el(id).textContent=text};
const add=(parent,tag,text='',cls='')=>{
 const n=document.createElement(tag); n.textContent=text; n.className=cls; parent.append(n); return n;
};
const button=(root,text,click,cls='btn')=>{
 const b=add(root,'button',text,cls);b.type='button';b.onclick=click;return b;
};
const dialog=el('dialog'), body=el('body');
const sequence=['plural','uhr','weg','schnitt','bezug','temperatur','reise','gegenbeispiel','wertkarten','schaltplan'];
const names=['Pluralprobe','Zeigeruhr','Zwei Wege zum Ziel','Flächen teilen','Grundwert wechseln','Durch den Nullpunkt','Reisewortschatz','Gegenbeispiele','Wertkarten tauschen','Doppelte Schaltung'];
const choices=['Für Remy vormerken','10 ähnliche','Verbessern','Übertragen','Verwerfen'];
let models,task,answer,opened=0,trial=0,attempt=0;
const drafts=new Map(),votes=new Map(),tried=new Set(),causes=new Map();
const causesList=['Auftrag unklar','Zu leicht zu erraten','Fachlich falsch','Bedienung schwierig','Punkte unfair','Zu ähnlich','Kein Mehrwert'];
let memory=false;
if(offline) {
  txt('mode','Lokale Lehrkraftprobe');
  try {
    const saved=JSON.parse(localStorage.getItem('oskar.privat.01')||'{}');
    for(const [k,v] of saved.votes||[]) if(typeof k==='string' && choices.includes(v))votes.set(k,v);
    for(const [k,v] of saved.drafts||[]) if(typeof k==='string'&&v&&typeof v.prompt==='string'&&(!v.image||/^data:image\/(?:png|jpeg|webp);base64,/.test(v.image))) drafts.set(k,v);
    for(const [k,v] of saved.causes||[]) if(votes.has(k)&&causesList.includes(v))causes.set(k,v);
    memory=true;
  }catch{}
}
function updateHint(){
 txt('hint',offline?(memory?'Lehrkraftprobe · Entwürfe auf diesem Gerät':'Lehrkraftprobe · Änderungen nur in diesem Fenster'):'Privates Labor · Änderungen nur in diesem Fenster');
}
function persist(){
 if(memory)try{localStorage.setItem('oskar.privat.01',JSON.stringify({votes:[...votes],drafts:[...drafts],causes:[...causes]}))}catch{memory=false}
 updateHint();
}
const key=t=>[t.id,t.seed,t.revision].join('.');
function results(value,warn=false){
 const r=el('result');r.hidden=!value;r.dataset.tone=warn?'warn':'ok';r.textContent=value;
}
function header(title){
 body.replaceChildren(); add(body,'h2',title);
 if(!dialog.open)dialog.showModal();
}
function menu() {
 const n=el('list'),c=el('choose');
 n.replaceChildren();c.replaceChildren();
 models.forEach(({id},i)=>{
   const b=button(n,'',()=>openModel(id),'');
   b.dataset.id=id;add(b,'b',String(i+1).padStart(2,'0'));add(b,'span',names[i]);
   const opt=add(c,'option',String(i+1).padStart(2,'0')+'   '+names[i]);opt.value=id;
 });
 c.onchange=()=>openModel(c.value);
}
function displayVotes() {
 const choice=votes.get(key(task));
 const target=el('choices');target.replaceChildren();
 for(const label of choices) {
   const b=button(target,label,()=>{
     const k=key(task);causes.delete(k);
     if(votes.get(k)===label)votes.delete(k);else votes.set(k,label);
     persist();displayVotes();
   });
   b.setAttribute('aria-pressed',String(choice===label));
 }
 const extra=el('follow');extra.replaceChildren();
 const current=task,k=key(task);
 if(choice==='10 ähnliche'){
   add(extra,'p','Zehn weitere Varianten aus dieser Reihe öffnen');
   const group=add(extra,'div','','btns');
   for(let i=1;i<=10;i++) {
     const next=(current.seed+i)%20;
     button(group,String(next+1),()=>openModel(current.id,next));
   }
 }else if(choice==='Verbessern'||choice==='Verwerfen'){
   add(extra,'p','Was soll Oskar daraus lernen?');
   const group=add(extra,'div','','btns');
   for(const reason of causesList){
     const b=button(group,reason,()=>{
       if(causes.get(k)===reason)causes.delete(k);else causes.set(k,reason);
       persist();displayVotes();
     });
     b.setAttribute('aria-pressed',String(causes.get(k)===reason));
   }
 }else if(choice==='Übertragen'){
   add(extra,'p','Vorschlag für den nächsten Versuch · '+models.find(m=>m.id===current.id).transfer);
 }
 txt('decision',choice?'Vorgemerkt für Variante '+(task.seed+1)+'. Im Export enthalten. Keine automatische Freigabe oder Buchung.':'Entscheidungen bleiben privat. Sie lösen keine KI-Kosten aus.');
}
function draw(){
 const t=task;
 const current=++trial;answer=null;attempt++;
 const target=el('play');target.replaceChildren();
 el('check').disabled=true;results('');
 players[t.id](target,t.data,a=>{
   if(current!==trial)return;
   answer=structuredClone(a);attempt++;results('');el('check').disabled=a==null;
 },null);
}
function showTask(){
 const t=task,m=models.find(x=>x.id===t.id);
 const draft=drafts.get(key(t));
 el('choose').value=m.id;
 for(const b of el('list').children)b.setAttribute('aria-current',String(b.dataset.id===m.id));
 txt('kicker',m.subject+'  ·  Klasse '+m.grade+(draft?'  ·  Eigener Entwurf, Bewertung offen':'  ·  2 Punkte'));
 txt('check',draft?'Bewertung prüfen':'Antwort prüfen');
 txt('counter',String(t.seed+1).padStart(2,'0')+' / 20');
 txt('title',m.title);txt('prompt',draft?.prompt||t.prompt);
 txt('action',m.action);txt('origin',t.source);txt('transfer','Transferidee · '+m.transfer);
 const pic=el('extra');pic.hidden=!draft?.image;
 if(draft?.image){pic.src=draft.image;pic.alt=draft.alt||'Zusatzbild zur Aufgabe'}else pic.removeAttribute('src');
 el('more').open=false;
 draw();displayVotes();
}
async function openModel(id,seed=['plural','weg'].includes(id)?10:0){
 const now=++opened;trial++;attempt++;el('paper').setAttribute('aria-busy','true');el('paper').inert=true;
 el('check').disabled=true;
 try{
   const t=await call({op:'open',id,seed});
   if(now!==opened)return;
   if(t.id!==id||t.seed!==seed||!players[t.id])throw Error();
   task=t;showTask();
 }catch{
   if(now===opened){
     if(task)showTask();else txt('title','Variante nicht erreichbar');
     results('Diese Variante konnte nicht geladen werden. Wähle eine andere oder prüfe die Verbindung.',true);
   }
 }finally{if(now===opened){el('paper').removeAttribute('aria-busy');el('paper').inert=false}}
}
async function score(){
 const t=task, token=++attempt;
 if(!t||answer==null)return;
 const invalid=[...el('play').querySelectorAll('input,textarea,select')].find(x=>!x.validity.valid);
 if(invalid){results('Prüfe die markierte Eingabe. Es wurden noch keine Punkte vergeben.',true);invalid.reportValidity();return}
 if(drafts.has(key(t))){
   tried.add(key(t));
   results('Du hast den Auftrag geändert. Die Punkte des Originals gelten hier nicht. Prüfe die Antwort selbst oder lade unter „Bearbeiten“ das Original.',true);
   return;
 }
 el('check').disabled=true;results('Wird geprüft …');
 try{
   const r=await call({op:'score',id:t.id,seed:t.seed,revision:t.revision,answer:structuredClone(answer)});
   if(attempt!==token)return;
   if(r.revision!==t.revision||r.id!==t.id||r.seed!==t.seed)throw Error();
   tried.add(key(t));
   results(r.manual||[ '0 von 2 Punkten. Überprüfe beide Schritte.', '1 von 2 Punkten. Ein Teil stimmt schon.', '2 von 2 Punkten. Beide Schritte stimmen.' ][r.points],r.points!==2);
 }catch{if(attempt===token){results('Prüfung offen. Lade die Variante erneut.',true);el('check').disabled=false}}
}
function edit(){
 const t=task;if(!t)return;
 const k=key(t),draft=drafts.get(k);
 header('Auftrag bearbeiten');
 add(body,'p','Ein eigener Text oder ein Bild braucht eine neue fachliche Prüfung. Die automatische Bewertung pausiert dann. Für geänderte Werte mit passenden Lösungen wechsle die Variante über die Pfeile.');
 const label=add(body,'label','Arbeitsauftrag'),area=add(label,'textarea');area.value=draft?.prompt||t.prompt;area.rows=4;area.maxLength=800;
 const file=add(add(body,'label','Optionales Bild ohne persönliche Daten'),'input');
 file.type='file';file.accept='image/png,image/webp,image/jpeg';
 let img=draft?.image||'';
 const alt=add(add(body,'label','Bildbeschreibung'),'input');alt.value=draft?.alt||'';alt.maxLength=120;
 const notice=add(body,'p',img?'Zusatzbild vorhanden.':'PNG, JPEG oder WebP bis 500 KB.','small');
 const row=add(body,'div','','btns');
 const save=button(row,'Speichern',()=>{
   if(!area.value.trim()||img&&!alt.value.trim()){notice.textContent='Ergänze den Arbeitsauftrag und ggf. die Bildbeschreibung.';return}
   if(area.value.trim()===t.prompt&&!img)drafts.delete(k);
   else drafts.set(k,{prompt:area.value.trim(),image:img,alt:alt.value.trim()});
   votes.delete(k);causes.delete(k);tried.delete(k);persist();dialog.close();showTask();
 },'btn primary');
 button(row,'Bild entfernen',()=>{img='';file.value='';alt.value='';notice.textContent='Ohne Zusatzbild.'});
 button(row,'Original laden',()=>{drafts.delete(k);votes.delete(k);causes.delete(k);tried.delete(k);persist();dialog.close();showTask()});
 file.onchange=()=>{
   const f=file.files[0];if(!f)return;
   if(f.size>500000||!['image/png','image/webp','image/jpeg'].includes(f.type)){notice.textContent='Bitte wähle ein kleineres PNG, JPEG oder WebP.';file.value='';return}
   const reader=new FileReader();save.disabled=true;
   reader.onload=()=>{if(file.files[0]===f){img=reader.result;notice.textContent='Bild ausgewählt. Bitte beschreiben.'}save.disabled=false};
   reader.onerror=()=>{notice.textContent='Bild konnte nicht gelesen werden.';save.disabled=false};
   reader.readAsDataURL(f);
 };
}
async function report(){
 header('Prüfbericht');
 const status=add(body,'p','Technische Prüfung …');status.id='reportStatus';
 const table=add(body,'div');
 add(body,'p','Die Prüfung umfasst nur die Originalvarianten mit Beispielantworten, Teilpunkten, leeren Eingaben und erneutem Laden der Daten. Eigene Entwürfe sind ausgenommen. Keine Unterrichtsfreigabe.','small');
 add(body,'h3','Was vor der Freigabe fehlt');
 add(body,'p','Für alle zehn Modelle stehen der unabhängige Fachcheck, Änderungen mit Emmi, der Gerätetest und eine echte Abgabe mit Wilma aus. Eine Vormerkung für Remy ist deine Empfehlung.');
 add(body,'h3','Testify · 28. Dezember 2026');
 add(body,'p','Die drei Online-Reihen lieferten Ausgangsmaterial. Die erweiterten Bedienwege werden hier separat erprobt.');
 for(const [name,count] of [['Meer · Verbformen','10/10'],['England · Zeitangaben','10/10'],['Wald · Koordinaten','9/10']]){
   const row=add(body,'div','','check-row');add(row,'span',name);add(row,'strong',count);
 }
 add(body,'p','England blieb wegen einer anderen Sortierkarte gesperrt. Im Wald wurde ein Pilz als Pflanze eingeordnet. Die lokale Fassung führt den Fundort unter Pilzforschung. Laut Labor zusammen 0,083788 USD.','small');
 add(body,'h3','Deine Auswahl');
 add(body,'p',votes.size+' Entscheidungen · '+tried.size+' Varianten in diesem Fenster ausprobiert.');
 const frequent=causesList.map(c=>[c,[...causes.values()].filter(x=>x===c).length]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]);
 for(const [label,count] of frequent)add(body,'p',label+' · '+count+' Rückmeldungen im Export','small');
 try{
  const c=await call({op:'check'});
  const n=c.reports.reduce((s,r)=>s+r.passed,0);
  status.textContent=(offline?'Beim Erstellen der Datei geprüft · ':'')+n+' von '+c.reports.length*20+' Varianten technisch bestanden';
  const count=c.reports.reduce((n,r)=>n+(r.solved||0),0);
  add(table,'p',count+' regelbasierte Zweitlösungen stimmen mit der Bewertung überein. Die Prüfprogramme erhalten nur die sichtbaren Angaben. Die fachliche Prüfung durch eine weitere Person steht aus.','small');
  for(const [i,m] of models.entries()){
    const r=c.reports.find(x=>x.id===m.id),row=add(table,'div','','check-row');
    add(row,'span',names[i]);add(row,'strong',r.passed+' / '+r.total);
    if(r.issues.length)add(table,'p',r.issues[0].reason);
  }
 }catch{status.textContent='Technische Prüfung nicht verfügbar.'}
}
function save(){
 const json=JSON.stringify({task:'OSKAR-0b9f576c',private:true,decisions:[...votes].map(([k,choice])=>{
   const [id,seed,revision]=k.split('.');
   return {id,variant:Number(seed)+1,revision,choice,edited:drafts.has(k),reason:causes.get(k)||null};
 })},null,2);
 const a=document.createElement('a');a.download='Oskar-Entscheidungen.json';
 a.href=URL.createObjectURL(new Blob([json],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
async function start(){
 try{
   const list=await call({op:'list'});models=sequence.map(id=>list.find(x=>x.id===id));
   if(models.some(m=>!m))throw Error();
   menu();updateHint();
   el('check').onclick=score;el('reset').onclick=()=>task&&draw();el('edit').onclick=edit;
   el('save').onclick=save;el('review').onclick=report;
   el('prev').onclick=()=>task&&openModel(task.id,(task.seed+19)%20);
   el('next').onclick=()=>task&&openModel(task.id,(task.seed+1)%20);
   await openModel('plural');
 }catch{txt('title','Labor nicht erreichbar');results('Öffne zuerst dein angemeldetes Aufgabenlabor und versuche es erneut.',true)}
}
start();
