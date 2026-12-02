// Generated from existing pure Remy visual/training contracts. Run tools/build-wilma-visual-contract.mjs.
const factories={
"visual-task":(module,exports,require)=>{
"use strict";

// Closed data contract around the approved Prototype 02 deterministic model.
// Kept in each independently deployed codebase; never evaluate task markup.
const core = require("./visual/core");
const VISUAL_FORMATS = Object.freeze(core.formats.filter(format => !["single", "multi", "number"].includes(format)));
const MAX_VISUAL_CHARS = 180000;
const plain = value => value !== null && typeof value === "object" && !Array.isArray(value);
const safeId = value => typeof value === "string" && /^[A-Za-z0-9_-]{1,60}$/.test(value) && !["__proto__", "prototype", "constructor"].includes(value);
function keys(value, allowed, label) {
  if (!plain(value) || Object.keys(value).some(key => !allowed.split(" ").includes(key))) throw new Error(`Ungültige Felder: ${label}.`);
}
function inspect(value, depth = 0, imageField = false) {
  if (imageField) { if(typeof value !== "string" || value.length > 36000 || !/^data:image\/webp;base64,[A-Za-z0-9+/]+={0,2}$/.test(value)) throw new Error("Ungültige Bildkarte."); return; }
  if (depth > 8) throw new Error("Visuelle Aufgabe ist zu stark verschachtelt.");
  if (typeof value === "string" && (value.length > 4000 || /[<>]|(?:javascript|data|vbscript):/i.test(value))) throw new Error("Markup oder unsicherer Text in visueller Aufgabe.");
  if (typeof value === "number" && !Number.isFinite(value)) throw new Error("Ungültige Zahl.");
  if (Array.isArray(value)) {
    if (value.length > 100) throw new Error("Zu viele visuelle Elemente.");
    value.forEach(child => inspect(child, depth + 1));
  } else if (plain(value)) {
    for (const [key, child] of Object.entries(value)) {
      if (!safeId(key)) throw new Error("Unsicherer Feldname.");
      inspect(child, depth + 1, key === "imageDataUrl");
    }
  }
}
const SPEC_FIELDS = {
  hotspot: "scene regions maxSelections", labeling: "scene regions items",
  scale: "context min max step majorStep unit card", angle: "degrees instrument min max",
  grid: "rows columns", chart: "min max step unit categories",
  connections: "directed nodes", coordinate: "mode minX maxX minY maxY step labels",
  evidence: "tokens", range: "min max step majorStep unit context startInclusive endInclusive",
  table: "columns rows answerMode numericForm layout", correction: "rows answerMode numericForm caseSensitive",
  timeline: "min max unit ticks events", sequence: "family items"
};
const SOLUTION_FIELDS = {
  hotspot: "regions text", labeling: "assignments", scale: "value tolerance", angle: "value tolerance",
  grid: "count", chart: "values", connections: "edges", coordinate: "points",
  evidence: "selections", range: "start end", table: "cells", correction: "rowId accepted",
  timeline: "assignments", sequence: "order"
};
function parseVisualTask(raw, { points } = {}) {
  if (typeof raw !== "string" || !raw || raw.length > MAX_VISUAL_CHARS) throw new Error("Visuelle Aufgabe muss begrenzter JSON-Text sein.");
  let task;
  try { task = JSON.parse(raw); } catch { throw new Error("Visuelle Aufgabe enthält ungültiges JSON."); }
  if(task.format !== "sequence" && raw.length > 20000) throw new Error("Visuelle Aufgabe ist zu groß.");
  inspect(task);
  keys(task, "schemaVersion id revision format title subject grade prompt hint maxPoints objective rationale sourceNote spec solution provenance review", "Aufgabe");
  if (!VISUAL_FORMATS.includes(task.format) || !safeId(task.id) || !Number.isInteger(task.revision) || task.revision < 0 || task.revision > 1000000) throw new Error("Ungültiges visuelles Format oder ID.");
  for (const field of ["hint", "sourceNote"]) if (task[field] !== undefined && typeof task[field] !== "string") throw new Error("Ungültiger Aufgabentext.");
  keys(task.spec, SPEC_FIELDS[task.format], "Darstellung");
  keys(task.solution, SOLUTION_FIELDS[task.format], "Lösung");
  if (task.provenance !== undefined) keys(task.provenance, "kind offline model createdAt requestId", "Herkunft");
  if (task.review !== undefined) {
    keys(task.review, "status summary warnings teacherApprovalRequired", "Prüfung");
    if (task.review.warnings !== undefined) {
      if (!Array.isArray(task.review.warnings)) throw new Error("Ungültige Warnungen.");
      task.review.warnings.forEach(warning => keys(warning, "index severity code message", "Warnung"));
    }
  }
  for (const metadata of [task.provenance, task.review]) {
    if (metadata) for (const [key, value] of Object.entries(metadata)) {
      if (key === "warnings") continue;
      if (typeof value !== (["offline", "teacherApprovalRequired"].includes(key) ? "boolean" : "string")) throw new Error("Ungültige Metadaten.");
    }
  }
  const spec = task.spec, solution = task.solution;
  if (Object.hasOwn(spec, "caseSensitive") && typeof spec.caseSensitive !== "boolean") throw new Error("Ungültiger Groß-/Kleinschreibungsmodus.");
  for (const field of ["context", "unit", "card", "instrument", "mode", "answerMode", "numericForm", "scene", "family"]) {
    if (Object.hasOwn(spec, field) && typeof spec[field] !== "string") throw new Error("Ungültiger Darstellungstext.");
  }
  if (Object.hasOwn(solution, "text") && typeof solution.text !== "string") throw new Error("Ungültiger Lösungstext.");
  if (task.format === "correction" && (!Array.isArray(solution.accepted) || solution.accepted.some(value => typeof value !== "string" || !value.trim()))) throw new Error("Korrekturlösungen müssen Text sein.");
  const records = (values, allowed) => {
    if (!Array.isArray(values)) throw new Error("Visuelle Elemente fehlen.");
    values.forEach(value => { keys(value, allowed, "Element"); if (!safeId(value.id)) throw new Error("Unsichere Element-ID."); });
  };
  if (task.format === "labeling") records(spec.items, "id text");
  if (task.format === "timeline") {
    records(spec.ticks, "id value label");
    records(spec.events, "id text");
  }
  if (task.format === "sequence") records(spec.items, spec.family === "generated-four" ? "id caption imageDataUrl" : "id illustration caption");
  if (task.format === "chart") {
    records(spec.categories, "id label value");
    if (spec.categories.some(category => typeof category.label !== "string" || !category.label.trim())) throw new Error("Diagrammbeschriftung fehlt.");
  }
  if (task.format === "connections") {
    records(spec.nodes, "id label shortLabel x y");
    if (typeof spec.directed !== "boolean") throw new Error("Verbindungsrichtung fehlt.");
  }
  if (task.format === "evidence") records(spec.tokens, "id text");
  if (task.format === "correction") records(spec.rows, "id text");
  if (task.format === "table") {
    if (!Array.isArray(spec.rows) || !spec.rows.every(Array.isArray)) throw new Error("Ungültige Tabelle.");
    records(spec.rows.flat(), "id text input control"); records(solution.cells, "id accepted answerMode");
    if (spec.rows.flat().some(cell => typeof cell.input !== "boolean" || typeof cell.text !== "string" || (cell.input && cell.text !== ""))) throw new Error("Tabellen-Eingabezellen müssen leer sein.");
    if (!spec.columns.every(column => typeof column === "string" && column.trim())) throw new Error("Tabellenspalten fehlen.");
  }
  for (const values of [task.format === "labeling" ? spec.items : null, spec.events, spec.tokens, task.format === "correction" ? spec.rows : null]) {
    if (values && values.some(value => typeof value.text !== "string" || !value.text.trim())) throw new Error("Elementtext fehlt.");
  }
  if (task.format === "coordinate") {
    if (!Array.isArray(solution.points)) throw new Error("Punkte fehlen.");
    solution.points.forEach(point => keys(point, "x y", "Punkt"));
    if (!Array.isArray(spec.labels) || spec.labels.some(label => typeof label !== "string" || !label.trim()) || [spec.minX, spec.maxX, spec.minY, spec.maxY].some(n => Math.abs(n) > 10000)) throw new Error("Ungültige Koordinatenbeschriftung oder Grenzen.");
  }
  if (["scale", "range"].includes(task.format) && !["numberline", "timeline", "temperature"].includes(spec.context)) throw new Error("Unbekannte Skala.");
  if (task.format === "angle" && (spec.min !== 0 || spec.max !== 180)) throw new Error("Ungültiger Winkelbereich.");
  const errors = core.validate(task);
  if (errors.length) throw new Error(errors.join(" "));
  if (points !== undefined && task.maxPoints !== Number(points)) throw new Error("Visuelle Punktzahl stimmt nicht mit Aufgabe überein.");
  return task;
}
function withQuestionPoints(question, points) {
  const changed = { ...question, points };
  if (question.type === "visual") {
    // Preserve malformed data for the normal validation/repair path.
    try {
      const task = parseVisualTask(question.visualTask);
      task.maxPoints = points;
      changed.visualTask = JSON.stringify(task);
    } catch { /* Validation reports the original malformed task. */ }
  }
  return changed;
}
function publicVisualTask(raw, options) { return JSON.stringify(core.publicTask(parseVisualTask(raw, options))); }
function serializeVisualAnswer(answer) {
  try {
    const serialized = JSON.stringify(answer ?? null);
    if (!serialized || serialized.length > MAX_VISUAL_CHARS) return "null";
    inspect(JSON.parse(serialized));
    return serialized;
  } catch { return "null"; }
}
function decodeVisualAnswer(answer) {
  if (typeof answer !== "string") return answer;
  try { return JSON.parse(answer); } catch { return answer; }
}
module.exports = { core, VISUAL_FORMATS, MAX_VISUAL_CHARS, parseVisualTask, publicVisualTask, serializeVisualAnswer, decodeVisualAnswer, withQuestionPoints };

},
"core":(module,exports,require)=>{
/* Shared task model and deterministic assessment. No eval, no remote assets. */
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./legacy-core.js'):root.GCPrototypeCore);if(typeof module==='object'&&module.exports)module.exports=api;else root.GC2=api;})(globalThis,function(L){
'use strict';
const formats=Object.freeze(['hotspot','labeling','scale','angle','grid','chart','connections','coordinate','evidence','range','table','correction','timeline','sequence','single','multi','number']);
const names=Object.freeze({...L.names,timeline:'Ereignisse auf der Zeitachse',sequence:'Bilder in die richtige Reihenfolge',connections:'Verbindungen & Pfeile',coordinate:'Punkte & Strecken',evidence:'Textbelege markieren',range:'Bereich markieren',table:'Tabelle vervollständigen',correction:'Fehler finden & berichtigen',single:'Einfachauswahl',multi:'Mehrfachauswahl',number:'Zahl / Bruch eingeben'});
const clone=x=>JSON.parse(JSON.stringify(x));
const plain=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const num=x=>String(Math.round(Number(x)*1e6)/1e6).replace('.',',');
function numeric(x){if(typeof x!=='number'&&typeof x!=='string')return null;let s=String(x).trim().replace(',','.').replace('−','-');const u={'½':.5,'¼':.25,'¾':.75,'⅓':1/3,'⅔':2/3,'⅕':.2,'⅛':.125};if(Object.hasOwn(u,s))return u[s];if(/^[+-]?\d+(?:\.\d+)?\s*\/\s*[+-]?\d+(?:\.\d+)?$/.test(s)){const [a,b]=s.split('/').map(Number);return b===0?null:a/b;}if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(s))return null;const v=Number(s);return Number.isFinite(v)?v:null;}
const text=x=>String(x??'').trim().toLocaleLowerCase('de').replace(/\s+/g,' ');
const equalSet=(a,b)=>a.length===b.length&&new Set(a).size===a.length&&a.every(x=>b.includes(x));
const onGrid=(v,min,step)=>Number.isFinite(v)&&Math.abs((v-min)/step-Math.round((v-min)/step))<1e-6;
const inRange=(v,min,max)=>Number.isFinite(v)&&v>=min-1e-8&&v<=max+1e-8;
const safeId=value=>typeof value==='string'&&/^[A-Za-z0-9_-]{1,60}$/.test(value)&&!['__proto__','prototype','constructor'].includes(value);
const closedFields=(value,fields)=>plain(value)&&Object.keys(value).every(key=>fields.split(' ').includes(key));
const safeText=value=>typeof value==='string'&&value.trim().length>0&&value.length<=4000&&!(/[<>]|(?:javascript|data|vbscript):/i.test(value));
function safeCardImage(value){if(typeof value!=='string'||value.length>36000||!/^data:image\/webp;base64,[A-Za-z0-9+/]+={0,2}$/.test(value))return false;try{const b=globalThis.atob(value.slice(23));return b.slice(0,4)==='RIFF'&&b.slice(8,12)==='WEBP';}catch{return false;}}
const sequenceFamilies=Object.freeze({butterfly:['egg','caterpillar','chrysalis','butterfly'],'water-cycle':['evaporation','condensation','precipitation','collection'],'plant-growth':['seed','germination','seedling','flowering']});
function timelineAnswer(s,answer){if(!plain(answer)||Object.keys(answer).length>s.ticks.length||!Object.keys(answer).every(id=>s.ticks.some(t=>t.id===id)))return false;const values=Object.values(answer).filter(v=>v!==null);return values.every(id=>safeId(id)&&s.events.some(e=>e.id===id))&&new Set(values).size===values.length;}
function sequenceAnswer(s,answer){if(!Array.isArray(answer)||answer.length>s.items.length)return false;const values=Array.from(answer);return values.every(id=>safeId(id)&&s.items.some(item=>item.id===id))&&new Set(values).size===values.length;}
function base(format){return {schemaVersion:2,id:'example-'+format,revision:0,format,title:names[format],subject:'Mathematik',grade:'6',prompt:'',hint:'',maxPoints:2,objective:'',rationale:'',sourceNote:'Eigenes schematisches Vorlagenbeispiel. Vor Verwendung fachlich prüfen.',spec:{},solution:{},provenance:{kind:'template',offline:true}};}
function example(format,options={}){
 const v=Number(options.variant)||0;let q;
 if(L.formats.includes(format)){
  q={...L.generate(format,options),schemaVersion:2,objective:'',rationale:'',sourceNote:'Eigenes schematisches Vorlagenbeispiel. Vor Verwendung fachlich prüfen.',provenance:{kind:'template',offline:true}};
  const obj={hotspot:'Ein fachlich bezeichnetes Element in einer Darstellung wiedererkennen.',labeling:'Bezeichnungen den richtigen Bestandteilen zuordnen.',scale:'Einen gegebenen Wert auf einer beschrifteten Skala verorten.',angle:'Einen Winkel an einem bereits angelegten Winkelmesser ablesen.',grid:'Einen Anteil als Teil einer gleichmäßig unterteilten Fläche darstellen.',chart:'Gegebene Tabellenwerte in ein Säulendiagramm übertragen.'};
  q.objective=obj[format];q.rationale='Die Interaktion erfasst genau die im Lernziel bezeichnete Zuordnung oder Darstellung.';
  if(format==='scale'&&q.spec.context==='timeline'){q.prompt='Ordne das Ereignis „Fall der Berliner Mauer“ auf der Zeitachse ein.';q.objective='Das Jahr des Mauerfalls kennen und auf einer Zeitachse einordnen.';q.hint='Die kleinen Teilstriche stehen für einzelne Jahre. Die Jahreszahl des Ereignisses musst du selbst kennen.';}
  if(format==='grid'){q.prompt='Markiere 3/4 der Fläche.';q.solution.count=15;q.objective='Den Bruch 3/4 als Flächenanteil darstellen.';q.hint='Alle 20 Kästchen sind gleich groß. Jede passende Anordnung ist erlaubt.';}
 }else{
  q=base(format);
  if(format==='timeline'){
   q.subject='Geschichte';q.title='Ereignisse auf der Zeitachse';q.prompt='Ordne die Ereignisse den passenden Jahren zu.';q.hint='Wähle eine Ereigniskarte und dann ein Jahr. Du kannst jede Zuordnung ändern oder entfernen.';q.maxPoints=3;
   q.spec={min:1900,max:2000,unit:'Jahr',ticks:[{id:'t1',value:1914,label:'1914'},{id:'t2',value:1945,label:'1945'},{id:'t3',value:1989,label:'1989'}],events:[{id:'event-a',text:'Fall der Berliner Mauer'},{id:'event-b',text:'Beginn des Ersten Weltkriegs'},{id:'event-c',text:'Ende des Zweiten Weltkriegs in Europa'}]};q.solution={assignments:{t1:'event-b',t2:'event-c',t3:'event-a'}};q.objective='Historische Ereignisse ihrem Jahr zuordnen.';q.rationale='Jede Ereigniszuordnung wird unabhängig auf einer maßstäblichen Zeitachse geprüft.';
  }else if(format==='sequence'){
   const family=Object.hasOwn(sequenceFamilies,options.family)?options.family:'butterfly',illustrations=sequenceFamilies[family],captions={egg:'Ei',caterpillar:'Raupe',chrysalis:'Puppe',butterfly:'Schmetterling',evaporation:'Verdunstung',condensation:'Kondensation',precipitation:'Niederschlag',collection:'Sammlung',seed:'Samen',germination:'Keimung',seedling:'Jungpflanze',flowering:'Blühende Pflanze'};
   q.subject='NT';q.title='Eine Bilderfolge ordnen';q.prompt=family==='water-cycle'?'Ordne den Wasserkreislauf. Beginne mit der Verdunstung.':family==='plant-growth'?'Ordne die Entwicklung der Pflanze. Beginne mit dem Samen.':'Ordne die Entwicklung des Schmetterlings. Beginne mit dem Ei.';q.hint='Bringe die vier Bilder in die richtige Reihenfolge. Du kannst Karten und Reihenfolge jederzeit ändern.';q.maxPoints=4;
   q.spec={family,items:[2,0,3,1].map((i,position)=>({id:'card-'+['a','b','c','d'][position],illustration:illustrations[i],caption:captions[illustrations[i]]}))};q.solution={order:['card-b','card-d','card-a','card-c']};q.objective='Die Schritte eines biologischen oder natürlichen Ablaufs in eine begründete Reihenfolge bringen.';q.rationale='Jeder richtig eingeordnete Schritt erhält einen eigenen Anteil der Punkte.';
  }else if(format==='connections'){
   q.subject='NT';q.title='Eine Nahrungskette verbinden';q.prompt='Verbinde die Lebewesen zur Nahrungskette. Der Pfeil zeigt jeweils vom Futter zum Lebewesen, das es frisst.';q.hint='Tippe erst den Anfang, dann das Ziel an. Tippe eine vorhandene Verbindung erneut an, um sie zu entfernen.';
   q.spec={directed:true,nodes:[{id:'a',label:'Gras',x:110,y:180},{id:'b',label:'Heuschrecke',x:350,y:90},{id:'c',label:'Frosch',x:590,y:180}]};q.solution={edges:[['a','b'],['b','c']]};q.objective='Nahrungsbeziehungen in einer einfachen vorgegebenen Nahrungskette darstellen.';q.rationale='Die Richtung der Verbindung bildet die fachliche Beziehung ab.';
  }else if(format==='coordinate'){
   q.title=v%2?'Eine Strecke einzeichnen':'Einen Punkt eintragen';q.spec={mode:v%2?'segment':'points',minX:-5,maxX:5,minY:-4,maxY:4,step:1,labels:v%2?['A','B']:['P']};q.solution={points:v%2?[{x:-2,y:1},{x:3,y:-2}]:[{x:3,y:-2}]};q.prompt=v%2?'Zeichne die Strecke von A(−2 | 1) nach B(3 | −2).':'Trage den Punkt P(3 | −2) in das Koordinatensystem ein.';q.hint='Tippe auf die Rasterpunkte. Alternativ nutze die beschrifteten Eingabefelder.';q.objective=v%2?'Eine Strecke mit vorgegebenen Endpunkten im Koordinatensystem darstellen.':'Ein geordnetes Zahlenpaar im Koordinatensystem darstellen.';q.rationale='Die Position beziehungsweise die Endpunkte bilden die geforderte geometrische Antwort.';
  }else if(format==='evidence'){
   q.subject='Deutsch';q.title='Eine Aussage mit dem Text belegen';q.prompt='Welche Textstelle belegt, dass Lea umweltfreundlich zur Schule fährt? Markiere genau einen Satz.';
   q.spec={tokens:[{id:'s1',text:'Lea steht morgens um sieben Uhr auf.'},{id:'s2',text:'Sie fährt jeden Tag mit dem Fahrrad zur Schule.'},{id:'s3',text:'In der ersten Stunde hat sie Mathematik.'}]};q.solution={selections:[['s2']]};q.hint='Tippe den passenden Satz an. Durch erneutes Antippen entfernst du die Markierung.';q.objective='Eine explizite Information im Text als Beleg auswählen.';q.rationale='Die Antwort muss eine konkrete passende Textstelle enthalten, nicht nur ein Schlagwort.';
  }else if(format==='range'){
   q.title='Einen Zahlenbereich markieren';q.prompt='Markiere den Bereich von 1/4 bis einschließlich 3/4 auf dem Zahlenstrahl.';q.spec={min:0,max:1,step:.05,majorStep:.25,unit:'',context:'numberline',startInclusive:true,endInclusive:true};q.solution={start:.25,end:.75};q.hint='Wähle Anfang oder Ende und tippe dann auf die Skala. Beide Grenzen gehören zum Bereich.';q.objective='Zwei Bruchgrenzen als zusammenhängenden Bereich darstellen.';q.rationale='Geprüft werden beide Grenzen und der dazwischenliegende Bereich.';
  }else if(format==='table'){
   q.title='Bruch und Dezimalzahl';q.prompt='Ergänze die fehlenden Dezimalzahlen in der Tabelle.';q.spec={columns:['Bruch','Dezimalzahl'],rows:[[{id:'a',text:'1/2',input:false},{id:'b',text:'',input:true}],[{id:'c',text:'3/4',input:false},{id:'d',text:'',input:true}],[{id:'e',text:'1/5',input:false},{id:'f',text:'',input:true}]],answerMode:'numeric'};q.solution={cells:[{id:'b',accepted:['0,5']},{id:'d',accepted:['0,75']},{id:'f',accepted:['0,2']}]};q.maxPoints=3;q.objective='Einfache Brüche in Dezimalzahlen umwandeln.';q.rationale='Die Tabelle stellt zusammengehörige Darstellungen strukturiert gegenüber.';q.hint='Gib Dezimalzahlen ein. Komma und Punkt werden akzeptiert.';
  }else if(format==='correction'){
   q.title='Eine falsche Umwandlung berichtigen';q.prompt='Eine der Umwandlungen ist falsch. Markiere sie und trage den richtigen Dezimalwert ein.';q.spec={rows:[{id:'a',text:'1/4 = 0,25'},{id:'b',text:'1/2 = 0,2'},{id:'c',text:'3/4 = 0,75'}],answerMode:'numeric'};q.solution={rowId:'b',accepted:['0,5']};q.hint='Erst die fehlerhafte Zeile wählen, dann nur den richtigen Wert eintragen.';q.objective='Eine fehlerhafte Bruchumwandlung erkennen und berichtigen.';q.rationale='Fehlererkennung und richtige Korrektur sind getrennt nachvollziehbar.';
  }else if(format==='single'||format==='multi'){
   q.title=format==='single'?'Gleichwertige Brüche':'Gleiche Anteile erkennen';q.prompt=format==='single'?'Welcher Bruch ist gleichwertig zu 1/2?':'Welche Angaben stellen denselben Anteil wie 1/2 dar? Wähle alle passenden Antworten.';q.spec={options:format==='single'?[{id:'a',text:'2/3'},{id:'b',text:'2/4'},{id:'c',text:'1/4'}]:[{id:'a',text:'50 %'},{id:'b',text:'0,2'},{id:'c',text:'2/4'},{id:'d',text:'0,5'}]};q.solution={ids:format==='single'?['b']:['a','c','d']};q.hint=format==='single'?'Wähle genau eine Antwort.':'Es können mehrere Antworten richtig sein. Falsche Markierungen verringern die Punkte dieser Aufgabe.';q.objective='Gleichwertige Darstellungen eines Bruchs erkennen.';q.rationale='Eine Auswahlaufgabe ist für dieses Lernziel ausreichend; eine zusätzliche Grafik wäre nicht nötig.';
  }else if(format==='number'){
   q.title='Brüche addieren';q.prompt='Berechne 1/4 + 1/4. Gib das Ergebnis als Bruch oder Dezimalzahl an.';q.spec={unit:'',min:-1000,max:1000};q.solution={value:.5,tolerance:1e-8};q.hint='Du kannst zum Beispiel a/b eingeben. Komma und Punkt sind ebenfalls möglich.';q.objective='Brüche mit gleichem Nenner addieren.';q.rationale='Die Eingabe prüft das Ergebnis ohne vorgegebene Auswahl.';
  }else throw new Error('Unbekanntes Format');
 }
 if(format==='angle')q.solution.tolerance=3;
 if(['table','correction','number'].includes(format))q.spec.numericForm=format==='number'?'any':'decimal';
 q.id=`example-${format}-${options.scene||'default'}-${v}`;q.revision=v;if(options.maxPoints!==undefined)q.maxPoints=options.maxPoints;return q;
}
function examples(){return [example('hotspot'),example('labeling'),example('scale'),example('angle'),example('grid'),example('chart'),example('connections'),example('coordinate'),example('coordinate',{variant:1}),example('evidence'),example('range'),example('table'),example('correction'),example('timeline'),example('sequence'),example('single'),example('multi'),example('number'),example('scale',{scene:'timeline'}),example('scale',{scene:'temperature'}),example('labeling',{scene:'sentence'}),example('labeling',{scene:'receipt'})];}
function dreisatzConsistent(q){
 const s=q.spec,key=q.solution.cells,solution=c=>key.find(k=>k.id===c.id),read=(r,c)=>{const cell=s.rows[r][c];return cell.input?solution(cell).accepted[0]:cell.text;};
 const number=(r,c)=>{const cell=s.rows[r][c],n=numeric(read(r,c));if(cell.input&&((solution(cell).answerMode||s.answerMode)!=='numeric'||solution(cell).accepted.some(v=>numeric(v)===null||Math.abs(numeric(v)-n)>1e-8)))throw Error('Zahlenmodus oder Zahlenalternativen ungültig');return n;};
 const values=[[0,2],[0,3],[2,2],[2,3],[4,2],[4,3]].map(([r,c])=>number(r,c));if(values.some(v=>v===null))return false;
 return [[1,0,1],[1,4,5],[3,0,1],[3,4,5]].every(([r,oc,fc],i)=>{const o=s.rows[r][oc],f=s.rows[r][fc],from=values[(i<2?0:2)+i%2],to=values[(i<2?2:4)+i%2];let ops;
 if(f.control==='operation'){if(!f.input||o.input||o.text!==''||solution(f).answerMode!=='operation')return false;ops=solution(f).accepted.map(operation);}
 else{const op=operation(String(read(r,oc))+' 1')?.op,n=number(r,fc);if(!op||n===null||f.control)return false;if(o.input&&(o.control!=='operator'||solution(o).answerMode!=='text'||!solution(o).accepted.includes(op)||solution(o).accepted.some(v=>operation(v+' 1')?.op!==op)))return false;ops=[{op,value:n}];}
 return ops.every(a=>{if(!a)return false;const out=a.op==='×'?from*a.value:a.op==='÷'?from/a.value:a.op==='+'?from+a.value:from-a.value;return Number.isFinite(out)&&Math.abs(out-to)<1e-8;});});
}
function validate(q,{publicOnly=false}={}){
 const errors=[];const check=(ok,msg)=>{if(!ok)errors.push(msg)};if(!plain(q))return ['Aufgabe fehlt.'];
 if(['timeline','sequence'].includes(q.format)){check(closedFields(q,'schemaVersion id revision format title subject grade prompt hint maxPoints objective rationale sourceNote spec solution provenance review'),'Unbekannte Aufgabenfelder.');check(safeId(q.id)&&Number.isInteger(q.revision)&&q.revision>=0&&q.revision<=1000000,'Ungültige Aufgaben-ID oder Revision.');}
 check(q.schemaVersion===2,'Unbekannte Schema-Version.');check(formats.includes(q.format),'Nicht unterstütztes Format.');
 for(const k of ['id','title','subject','grade','prompt','objective','rationale'])check(typeof q[k]==='string'&&q[k].trim().length>0&&q[k].length<=4000,`${k}: Text fehlt oder ist zu lang.`);
 check(Number.isFinite(q.maxPoints)&&q.maxPoints>=.5&&q.maxPoints<=100&&Number.isInteger(q.maxPoints*2),'Ungültige Punktzahl.');
 if(!plain(q.spec)||!plain(q.solution))return errors.concat('Darstellung oder Lösung fehlt.');
 const s=q.spec,a=q.solution;check(!s.numericForm||['any','decimal','fraction','integer'].includes(s.numericForm),'Unbekannte Zahlendarstellung.');const arr=(v,min=1,max=80)=>Array.isArray(v)&&v.length>=min&&v.length<=max;const ids=xs=>arr(xs)&&xs.every(x=>plain(x)&&typeof x.id==='string'&&/^[a-zA-Z0-9_-]{1,60}$/.test(x.id))&&new Set(xs.map(x=>x.id)).size===xs.length;
 const scale=()=>{check(Number.isFinite(s.min)&&Number.isFinite(s.max)&&s.min<s.max&&Math.abs(s.min)<1e6&&Math.abs(s.max)<1e6,'Skalenbereich ungültig.');check(Number.isFinite(s.step)&&s.step>0&&(s.max-s.min)/s.step<=240&&onGrid(s.max,s.min,s.step),'Skalenraster ungültig oder zu fein.');check(Number.isFinite(s.majorStep)&&s.majorStep>=s.step&&onGrid(s.majorStep,0,s.step),'Hauptteilstriche ungültig.');};
 try{switch(q.format){
 case 'timeline':{
  check(closedFields(s,'min max unit ticks events')&&closedFields(a,'assignments'),'Zeitachsenfelder ungültig.');
  check(Number.isFinite(s.min)&&Number.isFinite(s.max)&&s.min<s.max&&Math.abs(s.min)<=1e6&&Math.abs(s.max)<=1e6&&safeText(s.unit),'Zeitachsenbereich oder Einheit ungültig.');
  check(arr(s.ticks,2,6)&&ids(s.ticks)&&s.ticks.every((t,i)=>closedFields(t,'id value label')&&safeId(t.id)&&safeText(t.label)&&inRange(t.value,s.min,s.max)&&(i===0||s.ticks[i-1].value<t.value)),'Zeitachsenmarkierungen ungültig.');
  check(arr(s.events,2,6)&&ids(s.events)&&s.events.length===s.ticks.length&&s.events.every(e=>closedFields(e,'id text')&&safeId(e.id)&&safeText(e.text)),'Zeitachsenereignisse ungültig.');
  check(timelineAnswer(s,a.assignments)&&Object.keys(a.assignments).length===s.ticks.length&&s.ticks.every(t=>Object.hasOwn(a.assignments,t.id)&&safeId(a.assignments[t.id])),'Zeitachsenlösung muss jedes Ereignis genau einmal zuordnen.');break;
 }
 case 'sequence':{
  check(closedFields(s,'family items')&&closedFields(a,'order'),'Bilderfolgenfelder ungültig.');
  check(typeof s.family==='string'&&(Object.hasOwn(sequenceFamilies,s.family)||s.family==='generated-four'),'Unbekannte Bilderfamilie.');
  check(arr(s.items,4,4)&&ids(s.items)&&s.items.every(item=>safeId(item.id)&&safeText(item.caption)&&(s.family==='generated-four'?closedFields(item,'id caption imageDataUrl')&&safeCardImage(item.imageDataUrl):closedFields(item,'id illustration caption')&&sequenceFamilies[s.family]?.includes(item.illustration)))&&(s.family==='generated-four'||new Set(s.items.map(item=>item.illustration)).size===4),'Bilderfolge benötigt vier gültige Karten.');
  check(arr(a.order,4,4)&&equalSet(a.order,s.items.map(item=>item.id)),'Bilderfolgenlösung muss jedes Bild genau einmal enthalten.');break;
 }
 case 'hotspot':case 'labeling':{
  check(Object.hasOwn(L.scenes,s.scene),'Nur hinterlegte Fachgrafiken sind erlaubt.');check(arr(s.regions,4,4)&&equalSet(s.regions,['r1','r2','r3','r4']),'Grafikbereiche ungültig.');
  if(q.format==='hotspot'){check(s.maxSelections===1&&arr(a.regions,1,1)&&s.regions.includes(a.regions[0]),'Hotspot-Lösung ungültig.');}
  else{check(ids(s.items)&&s.items.length===4,'Beschriftungen ungültig.');check(plain(a.assignments)&&Object.keys(a.assignments).length===4&&s.regions.every(id=>s.items.some(x=>x.id===a.assignments[id]))&&new Set(Object.values(a.assignments)).size===4,'Beschriftungszuordnung ungültig.');}break;
 }
 case 'scale':scale();check(inRange(a.value,s.min,s.max)&&onGrid(a.value,s.min,s.step),'Antwort liegt nicht auf dem Skalenraster.');check(Number.isFinite(a.tolerance)&&a.tolerance>=0&&a.tolerance<s.step/2,'Ungeeignete Skalentoleranz.');break;
 case 'angle':check(s.instrument==='aligned-protractor','Winkelaufgabe benötigt einen Winkelmesser.');check(Number.isInteger(s.degrees)&&s.degrees>=10&&s.degrees<=170&&a.value===s.degrees,'Winkel und Lösung widersprechen sich.');check(Number.isInteger(a.tolerance)&&a.tolerance>=1&&a.tolerance<=3,'Winkelmessung benötigt eine Toleranz von1 bis3Grad.');break;
 case 'grid':{const n=s.rows*s.columns;check(Number.isInteger(s.rows)&&s.rows>=1&&s.rows<=10&&Number.isInteger(s.columns)&&s.columns>=1&&s.columns<=10&&n<=100,'Flächenraster ungültig.');check(Number.isInteger(a.count)&&a.count>0&&a.count<n,'Anteil muss eindeutig als ganze Kästchen darstellbar sein.');break;}
 case 'chart':check(ids(s.categories)&&s.categories.length<=6,'Diagrammkategorien ungültig.');check(Number.isFinite(s.min)&&Number.isFinite(s.max)&&s.min===0&&s.max>s.min&&s.max<=1000&&s.step>0&&(s.max-s.min)/s.step<=100&&onGrid(s.max,s.min,s.step),'Diagrammskala ungültig.');check(plain(a.values)&&Object.keys(a.values).length===s.categories.length&&s.categories.every(x=>inRange(x.value,s.min,s.max)&&onGrid(x.value,s.min,s.step)&&a.values[x.id]===x.value),'Daten und Diagrammlösung widersprechen sich.');break;
 case 'connections':check(ids(s.nodes)&&s.nodes.length>=2&&s.nodes.length<=8&&s.nodes.every(n=>typeof n.label==='string'&&(n.shortLabel===undefined||(typeof n.shortLabel==='string'&&n.shortLabel.trim().length>0&&n.shortLabel.length<=40))&&inRange(n.x,70,650)&&inRange(n.y,45,300)),'Knoten ungültig.');check(arr(a.edges,1,12)&&a.edges.every(e=>arr(e,2,2)&&e[0]!==e[1]&&e.every(id=>s.nodes.some(n=>n.id===id))),'Verbindungen ungültig.');if(arr(a.edges)){const edges=a.edges.map(e=>edgeKey(e,s.directed));check(new Set(edges).size===edges.length,'Doppelte Lösungsverbindung.');}break;
 case 'coordinate':check(['points','segment'].includes(s.mode),'Koordinatenmodus ungültig.');check([s.minX,s.maxX,s.minY,s.maxY,s.step].every(Number.isFinite)&&s.minX<s.maxX&&s.minY<s.maxY&&s.step>0&&(s.maxX-s.minX)/s.step<=10000&&(s.maxY-s.minY)/s.step<=10000&&onGrid(s.maxX,s.minX,s.step)&&onGrid(s.maxY,s.minY,s.step),'Koordinatenraster ungültig.');check(arr(a.points,s.mode==='segment'?2:1,s.mode==='segment'?2:4)&&arr(s.labels,a.points.length,a.points.length)&&a.points.every(p=>inRange(p.x,s.minX,s.maxX)&&inRange(p.y,s.minY,s.maxY)&&onGrid(p.x,s.minX,s.step)&&onGrid(p.y,s.minY,s.step)),'Punkte sind nicht erreichbar.');if(s.mode==='segment')check(a.points[0].x!==a.points[1].x||a.points[0].y!==a.points[1].y,'Strecke darf nicht Länge null haben.');break;
 case 'evidence':check(ids(s.tokens)&&s.tokens.length<=60&&s.tokens.every(t=>typeof t.text==='string'&&t.text.length<=700),'Textbeleg-Einheiten ungültig.');check(arr(a.selections,1,8)&&a.selections.every(ss=>arr(ss)&&new Set(ss).size===ss.length&&ss.every(id=>s.tokens.some(t=>t.id===id))&&ss.length<s.tokens.length),'Akzeptierte Belegstellen ungültig.');break;
 case 'range':scale();check(inRange(a.start,s.min,s.max)&&inRange(a.end,s.min,s.max)&&a.start<a.end&&onGrid(a.start,s.min,s.step)&&onGrid(a.end,s.min,s.step),'Bereichsgrenzen ungültig.');check(s.startInclusive===true&&s.endInclusive===true,'Im Prototyp werden geschlossene Intervalle unterstützt.');break;
 case 'table':{check(arr(s.columns,1,6)&&arr(s.rows,1,12)&&s.rows.every(row=>arr(row,s.columns.length,s.columns.length)),'Tabellenmaße ungültig.');const cells=s.rows.flat();check(ids(cells),'Tabellenzellen benötigen eindeutige IDs.');const inputs=cells.filter(c=>c.input);check(inputs.length>0&&arr(a.cells,inputs.length,inputs.length)&&new Set(a.cells.map(c=>c.id)).size===a.cells.length&&a.cells.every(c=>inputs.some(i=>i.id===c.id)&&arr(c.accepted,1,8)&&c.accepted.every(v=>typeof v==='string')),'Tabellenlösungen ungültig.');check(['numeric','text'].includes(s.answerMode),'Tabellen-Antwortmodus ungültig.');check(a.cells.every(c=>c.answerMode===undefined||['numeric','text','operation'].includes(c.answerMode)),'Ungültiger Feldmodus.');check(a.cells.every(c=>c.accepted.every(v=>(c.answerMode||s.answerMode)==='numeric'?numeric(v)!==null:(c.answerMode||s.answerMode)==='operation'?operation(v)!==null:true)),'Ungültige Tabellenlösung.');check(s.layout===undefined||s.layout==='dreisatz','Ungültiges Tabellenlayout.');if(s.layout==='dreisatz')check(s.columns.length===6&&s.rows.length===5&&s.rows.every((row,r)=>row.every((c,i)=>{const shown=[0,2,4].includes(r)?[2,3].includes(i):[0,1,4,5].includes(i);return shown?(!c.control||[1,3].includes(r)&&(c.control==='operator'?[0,4].includes(i):[1,5].includes(i))):!c.input&&c.text==='';})),'Dreisatzfelder passen nicht zum Layout.');check(cells.every(c=>c.control===undefined||['operator','operation'].includes(c.control)),'Ungültige Eingabeart.');if(s.layout==='dreisatz'&&!publicOnly)check(dreisatzConsistent(q),'Rechenpfeile und Zahlen widersprechen sich.');break;}
 case 'correction':check(ids(s.rows)&&s.rows.length>=2&&s.rows.length<=8,'Fehlerzeilen ungültig.');check(s.rows.some(r=>r.id===a.rowId)&&arr(a.accepted,1,10),'Fehlerkorrektur-Lösung ungültig.');check(['numeric','text'].includes(s.answerMode),'Korrekturmodus ungültig.');if(s.answerMode==='numeric')check(a.accepted.every(v=>numeric(v)!==null),'Ungültige numerische Korrektur.');break;
 case 'single':case 'multi':check(ids(s.options)&&s.options.length>=2&&s.options.length<=8,'Auswahloptionen ungültig.');check(arr(a.ids,1,q.format==='single'?1:s.options.length-1)&&new Set(a.ids).size===a.ids.length&&a.ids.every(id=>s.options.some(o=>o.id===id)),'Auswahllösung ungültig.');break;
 case 'number':check(Number.isFinite(s.min)&&Number.isFinite(s.max)&&s.min<s.max&&inRange(a.value,s.min,s.max)&&Number.isFinite(a.tolerance)&&a.tolerance>=0&&a.tolerance<=1,'Zahlenlösung ungültig.');break;
 }}catch{errors.push('Unvollständige oder inkonsistente Aufgabenspezifikation.');}
 return [...new Set(errors)];
}
function solutionResponse(q){const a=q.solution;switch(q.format){case'hotspot':return clone(a.regions);case'labeling':case'timeline':return clone(a.assignments);case'sequence':return clone(a.order);case'scale':case'angle':case'number':return a.value;case'grid':return Array.from({length:a.count},(_,i)=>i);case'chart':return clone(a.values);case'connections':return clone(a.edges);case'coordinate':return clone(a.points);case'evidence':return clone(a.selections[0]);case'range':return {start:a.start,end:a.end};case'table':return Object.fromEntries(a.cells.map(c=>[c.id,c.accepted[0]]));case'correction':return {id:a.rowId,text:a.accepted[0]};case'single':case'multi':return clone(a.ids);}}
function edgeKey(e,directed){return (directed?e:[...e].sort()).join('>');}
function notation(value,form){const s=String(value??'').trim();if(form==='decimal')return /^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(s);if(form==='fraction')return /^[+-]?\d+\s*\/\s*[+-]?\d+$/.test(s);if(form==='integer')return /^[+-]?\d+$/.test(s);return true;}
function operation(value){const raw=String(value??'').trim().toLowerCase().replace(/−/g,'-');const m=raw.match(/^(geteilt\s+durch|mal|plus|minus|[×·*x÷:/+\-])\s*([+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+))$/);if(!m)return null;const op=/^(mal|[×·*x])$/.test(m[1])?'×':/^(geteilt|[÷:/])/.test(m[1])?'÷':m[1]==='plus'||m[1]==='+'?'+':'-';const n=numeric(m[2]);return n===null||(op==='÷'&&n===0)?null:{op,value:n};}
function accepted(value,choices,mode,form,caseSensitive=false){if(mode==='operation'){const v=operation(value);return !!v&&choices.some(c=>{const a=operation(c);return a&&a.op===v.op&&Math.abs(a.value-v.value)<1e-8;});}if(mode==='numeric'&&!notation(value,form))return false;return mode==='numeric'?numeric(value)!==null&&choices.some(c=>numeric(c)!==null&&Math.abs(numeric(value)-numeric(c))<1e-8):choices.some(c=>caseSensitive?String(c).trim().normalize('NFC')===String(value??'').trim().normalize('NFC'):text(c)===text(value));}
function grade(q,answer){const errors=validate(q);if(errors.length)throw new Error(errors.join(' '));const s=q.spec,a=q.solution;let ratio=0,details=[];
 const detail=(label,expected,correct)=>details.push({label,expected:String(expected),correct:!!correct});
 if(answer!==null&&answer!==undefined){switch(q.format){
 case'timeline':if(timelineAnswer(s,answer)){for(const tick of s.ticks)detail(tick.label,s.events.find(e=>e.id===a.assignments[tick.id]).text,Object.hasOwn(answer,tick.id)&&answer[tick.id]===a.assignments[tick.id]);ratio=details.filter(d=>d.correct).length/s.ticks.length;}break;
 case'sequence':if(sequenceAnswer(s,answer)){for(let i=0;i<a.order.length;i++)detail('Platz '+(i+1),s.items.find(item=>item.id===a.order[i]).caption,answer[i]===a.order[i]);ratio=details.filter(d=>d.correct).length/a.order.length;}break;
 case'hotspot':ratio=Array.isArray(answer)&&equalSet(answer,a.regions)?1:0;break;
 case'labeling':if(plain(answer)){const values=Object.values(answer);if(new Set(values).size===values.length&&Object.keys(answer).every(id=>s.regions.includes(id))&&values.every(v=>s.items.some(i=>i.id===v))){for(const id of s.regions)detail('Feld '+id.slice(1),s.items.find(i=>i.id===a.assignments[id]).text,answer[id]===a.assignments[id]);ratio=details.filter(d=>d.correct).length/s.regions.length;}}break;
 case'scale':case'angle':case'number':{const n=numeric(answer);ratio=n!==null&&(q.format!=='number'||notation(answer,s.numericForm))&&inRange(n,q.format==='angle'?0:s.min,q.format==='angle'?180:s.max)&&Math.abs(n-a.value)<=a.tolerance+1e-9?1:0;break;}
 case'grid':ratio=Array.isArray(answer)&&new Set(answer).size===answer.length&&answer.every(i=>Number.isInteger(i)&&i>=0&&i<s.rows*s.columns)&&answer.length===a.count?1:0;break;
 case'chart':if(plain(answer)&&Object.keys(answer).every(id=>s.categories.some(c=>c.id===id))){for(const c of s.categories)detail(c.label,num(a.values[c.id])+' '+s.unit,numeric(answer[c.id])===a.values[c.id]);ratio=details.filter(d=>d.correct).length/s.categories.length;}break;
 case'connections':if(Array.isArray(answer)&&answer.every(e=>Array.isArray(e)&&e.length===2&&e[0]!==e[1]&&e.every(id=>s.nodes.some(n=>n.id===id)))){const actual=answer.map(e=>edgeKey(e,s.directed)),gold=a.edges.map(e=>edgeKey(e,s.directed));if(new Set(actual).size===actual.length){const hits=gold.filter(e=>actual.includes(e)).length,extras=actual.filter(e=>!gold.includes(e)).length;ratio=Math.max(0,(hits-extras)/gold.length);for(const e of a.edges)detail('Verbindung',e.map(id=>s.nodes.find(n=>n.id===id).label).join(s.directed?' → ':' — '),actual.includes(edgeKey(e,s.directed)));}}break;
 case'coordinate':if(Array.isArray(answer)&&answer.length===a.points.length&&answer.every(p=>plain(p)&&numeric(p.x)!==null&&numeric(p.y)!==null)){const eq=(p,r)=>Math.abs(numeric(p.x)-r.x)<1e-8&&Math.abs(numeric(p.y)-r.y)<1e-8;ratio=answer.every((p,i)=>eq(p,a.points[i]))||(s.mode==='segment'&&answer.every((p,i)=>eq(p,a.points[1-i])))?1:0;}break;
 case'evidence':ratio=Array.isArray(answer)&&a.selections.some(ss=>equalSet(answer,ss))?1:0;break;
 case'range':ratio=plain(answer)&&numeric(answer.start)!==null&&numeric(answer.end)!==null&&Math.abs(numeric(answer.start)-a.start)<1e-8&&Math.abs(numeric(answer.end)-a.end)<1e-8?1:0;break;
 case'table':if(plain(answer)&&Object.keys(answer).every(id=>a.cells.some(c=>c.id===id))){for(const c of a.cells)detail('Feld '+c.id,c.accepted.join(' / '),accepted(answer[c.id],c.accepted,c.answerMode||s.answerMode,s.numericForm));ratio=details.filter(d=>d.correct).length/a.cells.length;}break;
 case'correction':if(plain(answer)){const hit=answer.id===a.rowId,correct=hit&&accepted(answer.text,a.accepted,s.answerMode,s.numericForm,s.caseSensitive===true);detail('Fehlerstelle',s.rows.find(r=>r.id===a.rowId).text,hit);detail('Berichtigung',a.accepted.join(' / '),correct);ratio=(Number(hit)+Number(correct))/2;}break;
 case'single':ratio=Array.isArray(answer)&&equalSet(answer,a.ids)?1:0;break;
 case'multi':if(Array.isArray(answer)&&new Set(answer).size===answer.length&&answer.every(id=>s.options.some(o=>o.id===id))){ratio=Math.max(0,(answer.filter(id=>a.ids.includes(id)).length-answer.filter(id=>!a.ids.includes(id)).length)/a.ids.length);}break;
 }}
 ratio=Math.max(0,Math.min(1,ratio));const points=Math.floor((q.maxPoints*ratio+1e-8)*2)/2;if(!details.length)detail('Lösung',solutionText(q),ratio===1);return {points,maxPoints:q.maxPoints,correct:ratio===1,details,message:ratio===1?'Richtig.':points>0?'Teilweise richtig.':'Noch nicht richtig oder nicht beantwortet.'};
}
function solutionText(q){const s=q.spec,a=q.solution;switch(q.format){case'timeline':return s.ticks.map(t=>t.label+': '+s.events.find(e=>e.id===a.assignments[t.id]).text).join(' · ');case'sequence':return a.order.map(id=>s.items.find(item=>item.id===id).caption).join(' → ');case'hotspot':return a.text||a.regions.join(', ');case'labeling':return s.regions.map(id=>'Feld '+id.slice(1)+': '+s.items.find(i=>i.id===a.assignments[id])?.text).join(' · ');case'scale':case'number':return num(a.value)+(s.unit?' '+s.unit:'');case'angle':return num(a.value)+'° (±'+num(a.tolerance)+'°)';case'grid':return a.count+' von '+s.rows*s.columns+' gleich großen Feldern';case'chart':return s.categories.map(c=>c.label+': '+num(a.values[c.id])+' '+s.unit).join(' · ');case'connections':return a.edges.map(e=>e.map(id=>s.nodes.find(n=>n.id===id).label).join(s.directed?' → ':' — ')).join('; ');case'coordinate':return a.points.map((p,i)=>(s.labels[i]||'P')+'('+num(p.x)+' | '+num(p.y)+')').join('; ');case'evidence':return a.selections.map(ss=>ss.map(id=>s.tokens.find(t=>t.id===id).text).join(' ')).join(' ODER ');case'range':return '['+num(a.start)+'; '+num(a.end)+'] '+s.unit;case'table':return a.cells.map(c=>c.id+': '+c.accepted.join(' / ')).join(' · ');case'correction':return 'Zeile '+a.rowId+': '+a.accepted.join(' / ');case'single':case'multi':return a.ids.map(id=>s.options.find(o=>o.id===id).text).join(' · ');}}
function isAnswered(q,a){if(a===null||a===undefined)return false;const s=q.spec;switch(q.format){case'timeline':return timelineAnswer(s,a)&&Object.keys(a).length===s.ticks.length&&s.ticks.every(t=>Object.hasOwn(a,t.id)&&a[t.id]!==null);case'sequence':return sequenceAnswer(s,a)&&a.length===s.items.length&&Array.from(a).every(id=>id!==null);case'angle':case'scale':case'number':return numeric(a)!==null;case'labeling':return plain(a)&&s.regions.every(id=>a[id]);case'chart':return plain(a)&&s.categories.every(c=>numeric(a[c.id])!==null);case'table':return plain(a)&&s.rows.flat().filter(c=>c.input).every(c=>String(a[c.id]??'').trim());case'correction':return plain(a)&&!!a.id&&String(a.text??'').trim().length>0;case'range':return plain(a)&&numeric(a.start)!==null&&numeric(a.end)!==null;case'coordinate':return Array.isArray(a)&&a.length===s.labels.length&&a.every(p=>numeric(p.x)!==null&&numeric(p.y)!==null);default:return Array.isArray(a)&&a.length>0;}}
function publicTask(q){const p=clone(q);delete p.solution;delete p.review;delete p.rationale;delete p.provenance;return p;}
function exportBundle(tasks,extra={}){return {application:'GradeCrew Prototyp',schemaVersion:2,productionImportCompatible:false,exportedAt:new Date().toISOString(),tasks:clone(tasks),...extra};}
return {formats,names,scenes:L.scenes,clone,numeric,operation,num,example,examples,validate,grade,solutionResponse,solutionText,isAnswered,publicTask,exportBundle};
});

},
"legacy":(module,exports,require)=>{
/* GradeCrew visual tasks — isolated prototype, no production dependencies.
   Explicit solutions are local ONLY to make the offline demo runnable.
   Production MUST evaluate on the server and keep solutions private. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.GCPrototypeCore=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const formats=Object.freeze(['hotspot','labeling','scale','angle','grid','chart']);
const names=Object.freeze({hotspot:'Bildbereich anklicken',labeling:'Grafik beschriften',scale:'Position auf einer Skala',angle:'Winkel messen',grid:'Flächenanteile markieren',chart:'Diagramm ergänzen'});
const scenes=Object.freeze({
 plant:{name:'Blütenpflanze',subject:'NT',grade:'6',labels:['Blüte','Sprossachse','Blätter','Wurzel'],targets:['Wurzel','Blüte','Blätter','Sprossachse'],targetRegions:['r4','r1','r3','r2']},
 sentence:{name:'Satzglieder',subject:'Deutsch',grade:'6',labels:['Zeitangabe','Prädikat','Subjekt','Ortsangabe'],targets:['das Subjekt','das Prädikat','die Zeitangabe','die Ortsangabe'],targetRegions:['r3','r2','r1','r4']},
 receipt:{name:'Beleg verstehen',subject:'Wirtschaft',grade:'7',labels:['Datum','Artikel','Gesamtbetrag','Zahlungsart'],targets:['den Gesamtbetrag','das Datum','die Zahlungsart','die Artikelzeile'],targetRegions:['r3','r1','r4','r2']}
});
function clone(x){return JSON.parse(JSON.stringify(x));}
function rotate(xs,n){return xs.slice(n%xs.length).concat(xs.slice(0,n%xs.length));}
function numeric(x){if(x===null||x===undefined||typeof x==='boolean'||typeof x==='object')return null;const s=String(x).trim().replace(',','.');if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(s))return null;const v=Number(s);return Number.isFinite(v)?v:null;}
function formatNumber(n){return String(Number(Number(n).toFixed(6))).replace('.',',');}
function generate(format,options={}){
 if(!formats.includes(format))throw new Error('Unbekanntes Format.');
 const variant=Math.max(0,Math.trunc(Number(options.variant)||0));
 const scene=Object.hasOwn(scenes,options.scene)?options.scene:'plant';
 let q={schemaVersion:1,id:`gc-demo-${format}-${options.scene||'default'}-${variant}`,revision:variant,format,title:names[format],subject:'Mathematik',grade:'6',prompt:'',hint:'',maxPoints:2,spec:{},solution:{},provenance:{kind:'curated-demo-template',offline:true}};
 if(format==='hotspot'||format==='labeling'){
  const s=scenes[scene],k=variant%4;
  q.subject=s.subject;q.grade=s.grade;q.spec={scene,regions:['r1','r2','r3','r4']};
  if(format==='hotspot'){
   q.title=scene==='plant'?'Aufbau einer Blütenpflanze':s.name;
   q.prompt=scene==='plant'?`Klicke auf ${s.targets[k]==='Blüte'?'die Blüte':s.targets[k]==='Wurzel'?'die Wurzel':s.targets[k]==='Blätter'?'die Blätter':'die Sprossachse'}.`:`Klicke auf ${s.targets[k]}.`;
   q.hint='Wähle genau einen Bereich aus. Du kannst deine Auswahl bis zur Abgabe ändern.';
   q.maxPoints=1;q.spec.maxSelections=1;q.solution={regions:[s.targetRegions[k]],text:s.labels[Number(s.targetRegions[k].slice(1))-1]};
  }else{
   q.title=scene==='plant'?'Eine Pflanze beschriften':scene==='sentence'?'Satzbausteine zuordnen':'Einen Beleg beschriften';
   q.prompt=scene==='sentence'?'Ordne jedem Satzbaustein seine Funktion zu.':scene==='receipt'?'Ordne die Begriffe den passenden Stellen auf dem Beleg zu.':'Beschrifte die vier markierten Teile der Blütenpflanze.';
   q.hint='Begriff antippen, dann ein Feld antippen. Ziehen ist ebenfalls möglich. Jeder Begriff wird einmal verwendet.';
   q.maxPoints=4;q.spec.items=rotate(s.labels.map((text,i)=>({id:`l${i+1}`,text})),variant%4+1);
   q.solution={assignments:Object.fromEntries(s.labels.map((_,i)=>[`r${i+1}`,`l${i+1}`]))};
  }
 }else if(format==='scale'){
  const context=options.scene==='timeline'?'timeline':options.scene==='temperature'?'temperature':'numberline';
  q.spec={context,min:0,max:1,step:0.05,majorStep:0.25,unit:'',card:'●'};
  if(context==='timeline'){
   q.subject='GPG';q.grade='9';q.title='Auf einer Zeitachse einordnen';q.prompt='Setze die Karte „Mauerfall · 1989“ an die passende Stelle auf der Zeitachse.';
   q.spec={context,min:1945,max:1995,step:1,majorStep:10,unit:'',card:'Mauerfall'};q.solution={value:1989,tolerance:0.01};
  }else if(context==='temperature'){
   q.subject='NT';q.title='Eine Temperatur markieren';const value=[18,-7,24,3][variant%4];q.prompt=`Markiere ${value} °C auf der Temperaturskala.`;
   q.spec={context,min:-20,max:40,step:1,majorStep:10,unit:'°C',card:'Temperatur'};q.solution={value,tolerance:0.01};
  }else{
   const item=[['¾',0.75],['40 %',0.4],['⅕',0.2],['65 %',0.65]][variant%4];
   q.title='Brüche und Prozente verorten';q.prompt=`Markiere ${item[0]} auf dem Zahlenstrahl.`;q.solution={value:item[1],tolerance:0.00001};
  }
  q.hint='Tippe auf einen Teilstrich. Du kannst die Markierung ziehen oder mit den Pfeiltasten verschieben.';
 }else if(format==='angle'){
  const value=[68,112,47,136,81][variant%5];q.title='Mit dem Winkelmesser messen';
  q.prompt='Miss den Winkel α mit dem eingeblendeten Winkelmesser. Trage dein Ergebnis in Grad ein.';
  q.hint='Lies die Skala ab, die am rechten Schenkel bei 0° beginnt. Messtoleranz: ±1°. Es gibt keine automatische Winkelanzeige.';
  q.spec={degrees:value,instrument:'aligned-protractor',min:0,max:180};q.solution={value,tolerance:1};
 }else if(format==='grid'){
  const percent=[35,45,60,25][variant%4];q.title='Einen Flächenanteil darstellen';q.prompt=`Markiere ${percent} % der Fläche.`;
  q.hint='Alle 20 Kästchen sind gleich groß. Entscheidend ist der Anteil, nicht die Anordnung deiner Markierungen.';
  q.spec={rows:4,columns:5};q.solution={count:percent/5};
 }else if(format==='chart'){
  const sets=[[4,7,5],[8,3,6],[6,9,2]];const vals=sets[variant%sets.length];q.subject='NT';q.title='Messwerte in ein Diagramm übertragen';
  q.prompt='Ergänze das Säulendiagramm anhand der gemessenen Pflanzenhöhen in der Tabelle.';
  q.hint='Tippe in eine Säule oder ziehe ihren Griff. Die Pfeiltasten verändern die Höhe in Schritten von 1 cm.';
  q.maxPoints=3;q.spec={min:0,max:10,step:1,unit:'cm',categories:[{id:'a',label:'Pflanze A',value:vals[0]},{id:'b',label:'Pflanze B',value:vals[1]},{id:'c',label:'Pflanze C',value:vals[2]}]};
  q.solution={values:Object.fromEntries(q.spec.categories.map(x=>[x.id,x.value]))};
 }
 if(options.maxPoints!==undefined)q.maxPoints=Number(options.maxPoints);
 validateTask(q);return q;
}
function validateTask(q){
 if(!q||q.schemaVersion!==1||!formats.includes(q.format))throw new Error('Ungültiges Aufgabenformat.');
 if(!Number.isFinite(q.maxPoints)||q.maxPoints<0.5||q.maxPoints>100||!Number.isInteger(q.maxPoints*2))throw new Error('Punkte müssen zwischen 0,5 und 100 in 0,5-Schritten liegen.');
 if(!q.id||typeof q.prompt!=='string'||!q.solution||!q.spec)throw new Error('Aufgabe ist unvollständig.');
 return true;
}
function publicTask(q){const r=clone(q);delete r.solution;return r;}
function solutionResponse(q){
 switch(q.format){
 case 'hotspot':return clone(q.solution.regions);
 case 'labeling':return clone(q.solution.assignments);
 case 'scale':case 'angle':return q.solution.value;
 case 'grid':return Array.from({length:q.solution.count},(_,i)=>i);
 case 'chart':return clone(q.solution.values);
 }
}
function isAnswered(q,a){
 if(a===null||a===undefined)return false;
 if(q.format==='angle'||q.format==='scale')return numeric(a)!==null;
 if(q.format==='hotspot')return Array.isArray(a)&&a.length===1;
 if(q.format==='grid')return Array.isArray(a)&&a.length>0;
 if(q.format==='labeling')return typeof a==='object'&&q.spec.regions.every(id=>Boolean(a[id]));
 if(q.format==='chart')return typeof a==='object'&&q.spec.categories.every(x=>numeric(a[x.id])!==null);
 return false;
}
function grade(q,answer){
 validateTask(q);let ratio=0,details=[],valid=true;
 const invalid=()=>{valid=false;ratio=0;};
 switch(q.format){
 case 'hotspot':{
  const a=Array.isArray(answer)?answer:[];
  valid=a.length<=q.spec.maxSelections&&new Set(a).size===a.length&&a.every(x=>q.spec.regions.includes(x));
  ratio=valid&&a.length===1&&a[0]===q.solution.regions[0]?1:0;
  details=[{expected:q.solution.text,correct:ratio===1}];break;
 }
 case 'labeling':{
  const a=answer&&typeof answer==='object'&&!Array.isArray(answer)?answer:{};
  const vals=Object.values(a).filter(Boolean),ids=q.spec.items.map(x=>x.id);
  if(Object.keys(a).some(k=>!q.spec.regions.includes(k))||vals.some(v=>!ids.includes(v))||new Set(vals).size!==vals.length)invalid();
  details=q.spec.regions.map(id=>({id,correct:a[id]===q.solution.assignments[id],expected:q.spec.items.find(x=>x.id===q.solution.assignments[id]).text}));
  ratio=valid?details.filter(x=>x.correct).length/q.spec.regions.length:0;break;
 }
 case 'angle':case 'scale':{
  const value=numeric(answer),min=q.format==='angle'?0:q.spec.min,max=q.format==='angle'?180:q.spec.max;
  valid=value===null||(value>=min&&value<=max);
  ratio=value!==null&&valid&&Math.abs(value-q.solution.value)<=q.solution.tolerance+1e-9?1:0;
  details=[{expected:formatNumber(q.solution.value)+(q.format==='angle'?'°':q.spec.unit?' '+q.spec.unit:''),correct:ratio===1}];break;
 }
 case 'grid':{
  const a=Array.isArray(answer)?answer:[];
  valid=new Set(a).size===a.length&&a.every(x=>Number.isInteger(x)&&x>=0&&x<q.spec.rows*q.spec.columns);
  ratio=valid&&a.length===q.solution.count?1:0;
  details=[{expected:`${q.solution.count} von ${q.spec.rows*q.spec.columns} Kästchen`,correct:ratio===1}];break;
 }
 case 'chart':{
  const a=answer&&typeof answer==='object'&&!Array.isArray(answer)?answer:{};const keys=q.spec.categories.map(x=>x.id);
  valid=Object.keys(a).every(k=>keys.includes(k))&&Object.values(a).every(v=>numeric(v)!==null&&numeric(v)>=q.spec.min&&numeric(v)<=q.spec.max);
  details=q.spec.categories.map(x=>({id:x.id,expected:`${x.label}: ${q.solution.values[x.id]} ${q.spec.unit}`,correct:numeric(a[x.id])===q.solution.values[x.id]}));
  ratio=valid?details.filter(x=>x.correct).length/keys.length:0;break;
 }
 }
 const points=Math.floor(q.maxPoints*ratio*2+1e-9)/2;
 return {points,maxPoints:q.maxPoints,correct:ratio===1,valid,details,message:!valid?'Ungültige Antwort.':ratio===1?'Richtig gelöst.':points>0?'Teilweise richtig.':'Noch nicht richtig gelöst.'};
}
return Object.freeze({formats,names,scenes,generate,validateTask,publicTask,solutionResponse,isAnswered,grade,numeric,formatNumber,clone});
});

},
"training":(module,exports,require)=>{
'use strict';
const {core,parseVisualTask}=require('../../../functions/lib/visual-task');
const {equivalentOperation,valuesAtPivot}=require('./oracle.cjs');
const op=value=>{
  const text=String(value||'').trim().toLowerCase();
  if(['×','·','*','mal','x'].includes(text))return '×';
  if(['÷',':','/','geteilt durch'].includes(text))return '÷';
  return null;
};
function scoreLearningTask(q,answer){
  const task=parseVisualTask(q.visualTask,{points:q.points});
  if(!answer||typeof answer!=='object'||Array.isArray(answer))return 0;
  const baseline=structuredClone(task);
  let intermediateAnswers=null;
  if(q.trainingPolicy==='relation-choice-v1'){
    const value=(r,c)=>{const cell=task.spec.rows[r][c];return cell.input?task.solution.cells.find(x=>x.id===cell.id).accepted[0]:cell.text;};
    const pivotId=task.spec.rows[2][2].id,unitId=task.spec.rows[2][3].id;
    try{
      const chosen=valuesAtPivot({kind:q.trainingRelation,a:value(0,2),b:value(0,3),c:value(4,2)},answer[pivotId]);
      intermediateAnswers=[[pivotId,chosen.pivot],[unitId,chosen.unit]];
      task.solution.cells.find(x=>x.id===pivotId).accepted=[chosen.pivot];
      task.solution.cells.find(x=>x.id===unitId).accepted=[chosen.unit];
    }catch{
      // Other independent fields retain their canonical reference if no valid
      // finite intermediate row is supplied.
    }
  }
  const edges=[[1,0,1,0,2,2,2],[1,4,5,0,3,2,3],[3,0,1,2,2,4,2],[3,4,5,2,3,4,3]];
  const cellValue=(r,c)=>{
    const cell=task.spec.rows[r][c];
    return cell.input?task.solution.cells.find(x=>x.id===cell.id).accepted[0]:cell.text;
  };
  const pointPerCell=q.points/task.solution.cells.length;
  let points=0;
  const special=new Set();
  for(const [r,oc,fc,fr,fcol,tr,tcol] of edges){
    const operator=task.spec.rows[r][oc],factor=task.spec.rows[r][fc];
    const from=cellValue(fr,fcol),to=cellValue(tr,tcol);
    if(factor.control==='operation'){
      special.add(factor.id);
      const raw=String(answer[factor.id]||'').trim().toLowerCase();
      const match=raw.match(/^(geteilt\s+durch|mal|[×·*x÷:/])\s*(\d+(?:[.,]\d+)?|[.,]\d+)$/);
      if(match&&equivalentOperation(from,to,op(match[1].replace(/\s+/g,' ')),match[2]))points+=pointPerCell;
    }else if(operator.input){
      special.add(operator.id);special.add(factor.id);
      const selected=op(answer[operator.id]);
      if(selected)points+=pointPerCell;
      // A wrong operator does not erase a separately correct canonical factor.
      if(selected?equivalentOperation(from,to,selected,answer[factor.id]):
        String(answer[factor.id]||'').trim().replace(',','.')===String(cellValue(r,fc)).replace(',','.'))points+=pointPerCell;
    }
  }
  const ordinary={...answer};
  for(const key of special)delete ordinary[key];
  if(intermediateAnswers)for(const [id,expected]of intermediateAnswers){
    ordinary[id]=equivalentOperation('1',expected,'×',answer[id])?baseline.solution.cells.find(x=>x.id===id).accepted[0]:'falsch';
  }
  return Math.min(q.points,Math.round((points+core.grade(baseline,ordinary).points)*1000)/1000);
}
module.exports={scoreLearningTask};

},
"oracle":(module,exports,require)=>{
'use strict';
// Deliberately independent of the display builder and its answer key.
const gcd=(a,b)=>b?gcd(b,a%b):a;
function rational(n,d=1n){
  if(d===0n)throw Error('Division durch null.');
  if(d<0n){n=-n;d=-d;}
  const g=gcd(n<0n?-n:n,d);
  return {n:n/g,d:d/g};
}
function parse(value){
  const raw=String(value).trim().replace(',','.');
  if(!/^\d{1,7}(?:\.\d{1,6})?$/.test(raw))throw Error('Zahl mit höchstens sechs Nachkommastellen angeben.');
  const [whole,decimal='']=raw.split('.');
  return rational(BigInt(whole+decimal),10n**BigInt(decimal.length));
}
const multiply=(a,b)=>rational(a.n*b.n,a.d*b.d);
const divide=(a,b)=>rational(a.n*b.d,a.d*b.n);
function decimal(a){
  let d=a.d;
  for(const factor of [2n,5n])while(d%factor===0n)d/=factor;
  if(d!==1n)throw Error('Dieser Wert benötigt eine ausdrücklich festgelegte Rundung.');
  let digits=0n,unit=1n;
  while(unit%a.d!==0n&&digits<6n){unit*=10n;digits++;}
  if(unit%a.d!==0n)throw Error('Dieser Wert benötigt eine ausdrücklich festgelegte Rundung.');
  const scaled=(a.n<0n?-a.n:a.n)*unit/a.d,raw=scaled.toString().padStart(Number(digits)+1,'0');
  return (a.n<0n?'-':'')+(digits?raw.slice(0,-Number(digits))+'.'+raw.slice(-Number(digits)).replace(/0+$/,''):raw);
}
function solve({kind,a,b,c}){
  if(!['direct','inverse'].includes(kind))throw Error('Keine proportionale Beziehung.');
  const numbers=[a,b,c].map(parse);
  if(numbers.some(q=>q.n<=0n))throw Error('Angaben müssen positiv sein.');
  const [x,y,target]=numbers;
  const result=kind==='direct'?divide(multiply(y,target),x):divide(multiply(x,y),target);
  const resultText=decimal(result);
  for(const candidate of [1,2,3,4,5,10,20,25,50,100]){
    try{
      const pivot=parse(candidate),unit=kind==='direct'?divide(multiply(y,pivot),x):divide(multiply(x,y),pivot);
      const first=decimal(divide(x,pivot)),second=decimal(divide(target,pivot));
      return {values:[decimal(x),decimal(y),String(candidate),decimal(unit),decimal(target),resultText],result:resultText,
        invariant:kind==='direct'?x.n+'/'+x.d+':'+y.n+'/'+y.d:decimal(multiply(x,y)),kind,pivot:String(candidate),
        operations:[{op:'÷',value:first},{op:kind==='direct'?'÷':'×',value:first},
          {op:'×',value:second},{op:kind==='direct'?'×':'÷',value:second}]};
    }catch(error){if(!/Rundung/.test(error.message))throw error;}
  }
  throw Error('Der Zwischenweg benötigt eine ausdrücklich festgelegte Rundung.');
}
function compareFacts(expected,actual){
  if(expected.kind!==actual.kind)return false;
  if(!['direct','inverse'].includes(expected.kind))return true;
  try{return ['a','b','c'].every(k=>{const x=parse(expected[k]),y=parse(actual[k]);return x.n===y.n&&x.d===y.d;});}
  catch{return false;}
}
function checkFit(facts){
  const eligible=facts.positive===true&&(facts.relationship==='direct'&&facts.constantRate===true||
    facts.relationship==='inverse'&&facts.constantWork===true);
  return {eligible,reason:eligible?'Die fachliche Beziehung ist belegt.':'Die Voraussetzungen eines einfachen Dreisatzes fehlen.'};
}
function valuesAtPivot({kind,a,b,c},pivot){
  if(!['direct','inverse'].includes(kind))throw Error('Beziehung fehlt.');
  const [x,y,target,p]=[a,b,c,pivot].map(parse);
  if([x,y,target,p].some(v=>v.n<=0n))throw Error('Ein positiver Zwischenwert ist nötig.');
  const unit=kind==='direct'?divide(multiply(y,p),x):divide(multiply(x,y),p);
  const result=kind==='direct'?divide(multiply(y,target),x):divide(multiply(x,y),target);
  return {pivot:decimal(p),unit:decimal(unit),result:decimal(result)};
}
function equivalentOperation(from,to,op,factor){
  if(!['×','÷'].includes(op))return false;
  try{
    const a=parse(from),b=parse(to),raw=String(factor??'').trim().replace(/^[.,]/,'0.');
    const value=parse(raw);
    if(value.n<=0n)return false;
    const result=op==='×'?multiply(a,value):divide(a,value);
    return result.n*b.d===b.n*result.d;
  }catch{return false;}
}
function calculateBinary({op,left,right}){
  const number=value=>{
    const text=String(value).trim().replace(',','.');
    const negative=text.startsWith('-'),q=parse(negative?text.slice(1):text);
    return negative?rational(-q.n,q.d):q;
  };
  const a=number(left),b=number(right);
  if(op==='multiply')return decimal(multiply(a,b));
  if(op==='divide')return decimal(divide(a,b));
  if(op==='add')return decimal(rational(a.n*b.d+b.n*a.d,a.d*b.d));
  if(op==='subtract')return decimal(rational(a.n*b.d-b.n*a.d,a.d*b.d));
  throw Error('Rechenoperation fehlt.');
}
module.exports={calculateBinary,solve,compareFacts,checkFit,equivalentOperation,valuesAtPivot};

},
};
const aliases={"visual-task":{"./visual/core":"core"},"core":{"./legacy-core.js":"legacy"},"legacy":{},"training":{"../../../functions/lib/visual-task":"visual-task","./oracle.cjs":"oracle"},"oracle":{}};const cache={};function load(id){if(cache[id])return cache[id].exports;const module={exports:{}};cache[id]=module;factories[id](module,module.exports,name=>{if(!aliases[id][name])throw Error("Unknown pure contract import");return load(aliases[id][name]);});return module.exports;}
export const visualEngine=load("visual-task");export const scoreLearningTask=load("training").scoreLearningTask;
