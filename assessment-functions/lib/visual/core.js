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
// Public diagram geometry only. Do not derive or expose the private grading key here.
function compassPrompt(direction){
 if(![0,2,4,6].includes(direction))throw Error('Ungültige Himmelsrichtung.');
 return 'Tippe auf die Insel '+['nördlich','östlich','südlich','westlich'][direction/2]+' des Leuchtturms.';
}
function signalSpec(circuit){
 if(!['parallel','series'].includes(circuit))throw Error('Schaltung unbekannt.');
 const labels=['Beide offen','Nur A geschlossen','Nur B geschlossen','Beide geschlossen'];
 return {layout:'signal',circuit,answerMode:'text',columns:['Schalter','Lampe'],
  rows:labels.map((text,i)=>[{id:'state'+i,text,input:false},{id:'r'+i,text:'',input:true}])};
}
function signalShape(q,publicOnly){
 const s=q.spec,reference=signalSpec(s.circuit);
 return q.maxPoints===1&&closedFields(s,'layout circuit answerMode columns rows')&&s.answerMode==='text'&&
  s.columns.length===2&&s.columns.every((name,i)=>name===reference.columns[i])&&
  s.rows.length===4&&s.rows.every((row,i)=>row.every((cell,j)=>{
   const target=reference.rows[i][j];
   return closedFields(cell,'id text input')&&cell.id===target.id&&cell.input===target.input&&cell.text===target.text;
  }))&&(publicOnly||q.solution.cells.every((cell,i)=>closedFields(cell,'id accepted')&&
     cell.id==='r'+i&&cell.accepted.length===1&&['an','aus'].includes(cell.accepted[0])));
}
function articleShape(q,publicOnly){
 const s=q.spec,nouns=s.rows.map(row=>row[0].text);
 return q.maxPoints===3&&closedFields(s,'layout answerMode columns rows')&&s.answerMode==='text'&&
  s.columns.length===2&&s.columns[0]==='Fundstück'&&s.columns[1]==='Artikel'&&
  s.rows.length===3&&['Muschel Stein Blatt','Muschel Kiesel Blume','Muschel Stein Zweig'].includes(nouns.join(' '))&&
  s.rows.every(([noun,entry],i)=>closedFields(noun,'id text input')&&noun.id==='noun'+i&&noun.input===false&&
    closedFields(entry,'id text input')&&entry.id==='r'+i&&entry.input===true&&entry.text==='')&&
  (publicOnly||q.solution.cells.every((cell,i)=>closedFields(cell,'id accepted')&&
    cell.id==='r'+i&&cell.accepted.length===1&&['der','die','das'].includes(cell.accepted[0])));
}
// A missing choice stays open in the progress meter. If a student submits
// anyway, grade each independent word. Reject unknown keys and invalid values.
function articleResponse(a){
 return plain(a)&&Object.entries(a).every(([key,v])=>
   ['r0','r1','r2'].includes(key)&&[null,'','der','die','das'].includes(v));
}
function articleAnswered(a){
 return plain(a)&&Object.keys(a).length===3&&[0,1,2].every(i=>
   Object.hasOwn(a,'r'+i)&&['der','die','das'].includes(a['r'+i]));
}
function signalAnswered(a){
 return plain(a)&&Object.keys(a).length===4&&[0,1,2,3].every(i=>
   Object.hasOwn(a,'r'+i)&&['an','aus'].includes(a['r'+i]));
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
  check(typeof s.family==='string'&&Object.hasOwn(sequenceFamilies,s.family),'Unbekannte Bilderfamilie.');
  check(arr(s.items,4,4)&&ids(s.items)&&s.items.every(item=>closedFields(item,'id illustration caption')&&safeId(item.id)&&safeText(item.caption)&&sequenceFamilies[s.family]?.includes(item.illustration))&&new Set(s.items.map(item=>item.illustration)).size===4,'Bilderfolge benötigt vier unterschiedliche Bilder ihrer Familie.');
  check(arr(a.order,4,4)&&equalSet(a.order,s.items.map(item=>item.id)),'Bilderfolgenlösung muss jedes Bild genau einmal enthalten.');break;
 }
 case 'hotspot':case 'labeling':{
  if(s.scene==='compass'){
   check(q.format==='hotspot'&&q.maxPoints===1&&q.prompt===compassPrompt(s.direction)&&closedFields(s,'scene north direction regions maxSelections')&&
    [2,4,6].includes(s.north)&&[0,2,4,6].includes(s.direction)&&s.maxSelections===1&&
    arr(s.regions,8,8)&&s.regions.every((id,i)=>id==='r'+(i+1))&&arr(a.regions,1,1)&&
    s.regions.includes(a.regions[0]),'Ungültige Kompasskarte.');break;
  }
  check(!Object.hasOwn(s,'north')&&!Object.hasOwn(s,'direction'),'Keine Kompasskarte.');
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
 case 'table':{check(arr(s.columns,1,6)&&arr(s.rows,1,12)&&s.rows.every(row=>arr(row,s.columns.length,s.columns.length)),'Tabellenmaße ungültig.');const cells=s.rows.flat();check(ids(cells),'Tabellenzellen benötigen eindeutige IDs.');const inputs=cells.filter(c=>c.input);check(inputs.length>0&&arr(a.cells,inputs.length,inputs.length)&&new Set(a.cells.map(c=>c.id)).size===a.cells.length&&a.cells.every(c=>inputs.some(i=>i.id===c.id)&&arr(c.accepted,1,8)&&c.accepted.every(v=>typeof v==='string')),'Tabellenlösungen ungültig.');check(['numeric','text'].includes(s.answerMode),'Tabellen-Antwortmodus ungültig.');check(a.cells.every(c=>c.answerMode===undefined||['numeric','text','operation'].includes(c.answerMode)),'Ungültiger Feldmodus.');check(a.cells.every(c=>c.accepted.every(v=>(c.answerMode||s.answerMode)==='numeric'?numeric(v)!==null:(c.answerMode||s.answerMode)==='operation'?operation(v)!==null:true)),'Ungültige Tabellenlösung.');if(s.layout==='signal'){
  check(signalShape(q,publicOnly),'Die Signaltabelle benötigt vier feste Fälle und genau einen gemeinsamen Punkt.');
 }else if(s.layout==='article'){
  check(articleShape(q,publicOnly),'Die Artikeltabelle benötigt drei bekannte Fundstücke und drei Punkte.');
 }else check(s.circuit===undefined&&(s.layout===undefined||s.layout==='dreisatz'),'Ungültiges Tabellenlayout.');
 if(s.layout==='dreisatz')check(s.columns.length===6&&s.rows.length===5&&s.rows.every((row,r)=>row.every((c,i)=>{const shown=[0,2,4].includes(r)?[2,3].includes(i):[0,1,4,5].includes(i);return shown?(!c.control||[1,3].includes(r)&&(c.control==='operator'?[0,4].includes(i):[1,5].includes(i))):!c.input&&c.text==='';})),'Dreisatzfelder passen nicht zum Layout.');check(cells.every(c=>c.control===undefined||['operator','operation'].includes(c.control)),'Ungültige Eingabeart.');if(s.layout==='dreisatz'&&!publicOnly)check(dreisatzConsistent(q),'Rechenpfeile und Zahlen widersprechen sich.');break;}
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
 case'table':if(s.layout==='signal'){
  const correct=signalAnswered(answer)&&a.cells.every(c=>answer[c.id]===c.accepted[0]);
  detail('Alle vier Schalterstellungen',a.cells.map((c,i)=>s.rows[i][0].text+' – '+c.accepted[0]).join(' · '),correct);
  ratio=correct?1:0;break;
 }if(s.layout==='article'){
  if(articleResponse(answer)){
   for(const [i,c] of a.cells.entries())detail(s.rows[i][0].text,c.accepted[0],Object.hasOwn(answer,c.id)&&answer[c.id]===c.accepted[0]);
   ratio=details.filter(d=>d.correct).length/3;
  }
  break;
 }if(plain(answer)&&Object.keys(answer).every(id=>a.cells.some(c=>c.id===id))){for(const c of a.cells)detail('Feld '+c.id,c.accepted.join(' / '),accepted(answer[c.id],c.accepted,c.answerMode||s.answerMode,s.numericForm));ratio=details.filter(d=>d.correct).length/a.cells.length;}break;
 case'correction':if(plain(answer)){const hit=answer.id===a.rowId,correct=hit&&accepted(answer.text,a.accepted,s.answerMode,s.numericForm,s.caseSensitive===true);detail('Fehlerstelle',s.rows.find(r=>r.id===a.rowId).text,hit);detail('Berichtigung',a.accepted.join(' / '),correct);ratio=(Number(hit)+Number(correct))/2;}break;
 case'single':ratio=Array.isArray(answer)&&equalSet(answer,a.ids)?1:0;break;
 case'multi':if(Array.isArray(answer)&&new Set(answer).size===answer.length&&answer.every(id=>s.options.some(o=>o.id===id))){ratio=Math.max(0,(answer.filter(id=>a.ids.includes(id)).length-answer.filter(id=>!a.ids.includes(id)).length)/a.ids.length);}break;
 }}
 ratio=Math.max(0,Math.min(1,ratio));const points=Math.floor((q.maxPoints*ratio+1e-8)*2)/2;if(!details.length)detail('Lösung',solutionText(q),ratio===1);return {points,maxPoints:q.maxPoints,correct:ratio===1,details,message:ratio===1?'Richtig.':points>0?'Teilweise richtig.':'Noch nicht richtig oder nicht beantwortet.'};
}
function solutionText(q){const s=q.spec,a=q.solution;switch(q.format){case'timeline':return s.ticks.map(t=>t.label+': '+s.events.find(e=>e.id===a.assignments[t.id]).text).join(' · ');case'sequence':return a.order.map(id=>s.items.find(item=>item.id===id).caption).join(' → ');case'hotspot':return a.text||a.regions.join(', ');case'labeling':return s.regions.map(id=>'Feld '+id.slice(1)+': '+s.items.find(i=>i.id===a.assignments[id])?.text).join(' · ');case'scale':case'number':return num(a.value)+(s.unit?' '+s.unit:'');case'angle':return num(a.value)+'° (±'+num(a.tolerance)+'°)';case'grid':return a.count+' von '+s.rows*s.columns+' gleich großen Feldern';case'chart':return s.categories.map(c=>c.label+': '+num(a.values[c.id])+' '+s.unit).join(' · ');case'connections':return a.edges.map(e=>e.map(id=>s.nodes.find(n=>n.id===id).label).join(s.directed?' → ':' — ')).join('; ');case'coordinate':return a.points.map((p,i)=>(s.labels[i]||'P')+'('+num(p.x)+' | '+num(p.y)+')').join('; ');case'evidence':return a.selections.map(ss=>ss.map(id=>s.tokens.find(t=>t.id===id).text).join(' ')).join(' ODER ');case'range':return '['+num(a.start)+'; '+num(a.end)+'] '+s.unit;case'table':return a.cells.map(c=>c.id+': '+c.accepted.join(' / ')).join(' · ');case'correction':return 'Zeile '+a.rowId+': '+a.accepted.join(' / ');case'single':case'multi':return a.ids.map(id=>s.options.find(o=>o.id===id).text).join(' · ');}}
function isAnswered(q,a){if(a===null||a===undefined)return false;const s=q.spec;switch(q.format){case'timeline':return timelineAnswer(s,a)&&Object.keys(a).length===s.ticks.length&&s.ticks.every(t=>Object.hasOwn(a,t.id)&&a[t.id]!==null);case'sequence':return sequenceAnswer(s,a)&&a.length===s.items.length&&Array.from(a).every(id=>id!==null);case'angle':case'scale':case'number':return numeric(a)!==null;case'labeling':return plain(a)&&s.regions.every(id=>a[id]);case'chart':return plain(a)&&s.categories.every(c=>numeric(a[c.id])!==null);case'table':if(s.layout==='signal')return signalAnswered(a);if(s.layout==='article')return articleAnswered(a);return plain(a)&&s.rows.flat().filter(c=>c.input).every(c=>String(a[c.id]??'').trim());case'correction':return plain(a)&&!!a.id&&String(a.text??'').trim().length>0;case'range':return plain(a)&&numeric(a.start)!==null&&numeric(a.end)!==null;case'coordinate':return Array.isArray(a)&&a.length===s.labels.length&&a.every(p=>numeric(p.x)!==null&&numeric(p.y)!==null);default:return Array.isArray(a)&&a.length>0;}}
function publicTask(q){const p=clone(q);delete p.solution;delete p.review;delete p.rationale;delete p.provenance;return p;}
function exportBundle(tasks,extra={}){return {application:'GradeCrew Prototyp',schemaVersion:2,productionImportCompatible:false,exportedAt:new Date().toISOString(),tasks:clone(tasks),...extra};}
return {compassPrompt,signalSpec,formats,names,scenes:L.scenes,clone,numeric,operation,num,example,examples,validate,grade,solutionResponse,solutionText,isAnswered,publicTask,exportBundle};
});
