'use strict';

// Deterministic design assessment: no model call and no simulated teacher,
// device, independent-AI or field-trial evidence.
const TACTICS=Object.freeze({
 witness:'Fehler aufspüren',mix:'Bedingungen verändern',rhythm:'Darstellungen verbinden',
 habitat:'Bedingungen verändern',cipher:'Fehler aufspüren',fair:'Bedingungen verändern',
 route:'Bedingungen verändern',atoms:'Darstellungen verbinden',lever:'Darstellungen verbinden',
 system:'Bedingungen verändern',data:'Fehler aufspüren'
});
const NUMERIC=new Set(['number','signed','molecule','lever']);
const LENSES=Object.freeze(['Direkt','Fehlersuche','Gegenprobe']);
const uniq=a=>[...new Set(a)],sum=a=>a.reduce((s,n)=>s+n,0);
const spec=(value,type,unit='')=>({value:String(value),type,unit});
const rot=(a,n)=>a.slice((n%a.length+a.length)%a.length).concat(a.slice(0,(n%a.length+a.length)%a.length));
const perms=a=>a.length?a.flatMap(x=>perms(a.filter(y=>y!==x)).map(r=>[x,...r])):[[]];
const ticks=a=>a.flatMap((x,j)=>x?[j+1]:[]).join(' · ')||'Keiner';
const site=j=>'ABCD'[j%4]+(1+Math.floor(j/4));

function directLabel(student,index,which){
 let label=String(student.steps[index]?.label||'').split(' — ')[0];
 if(!student.second)return label;
 if(label.startsWith('Für beide Fälle · '))return label.slice('Für beide Fälle · '.length);
 if(label.startsWith('Fall 1 · ')){
  label=label.slice('Fall 1 · '.length);const cut=' / Fall 2 · ';
  if(label.includes(cut)){const pair=label.split(cut);return which===2?pair.slice(1).join(cut):pair[0]}
 }
 return label
}
function routePaths(f,closed=-1){
 const out=[],target=f.names.length-1;
 function walk(node,nodes,edges,time){
  if(node===target){out.push({nodes,time});return}
  f.links.forEach((ends,index)=>{
   if(index===closed||edges.has(index)||!ends.includes(node))return;
   const next=ends[0]===node?ends[1]:ends[0];if(nodes.includes(next))return;
   walk(next,[...nodes,next],new Set([...edges,index]),time+f.times[index])
  })
 }
 walk(0,[0],new Set(),0);return out
}
function bestRoute(f,closed=-1,via=null){
 const rows=routePaths(f,closed).filter(x=>via===null||x.nodes.includes(via)).sort((a,b)=>a.time-b.time||JSON.stringify(a.nodes).localeCompare(JSON.stringify(b.nodes)));
 if(!rows.length||rows[1]?.time===rows[0].time)throw Error('Route nicht eindeutig neu berechenbar.');return rows[0]
}
function conditions(label,names){
 return names.map(name=>{
  const escaped=name.replace(/[|\\{}()[\]^$+*?.-]/g,'\\$&'),m=label.match(new RegExp('(mit|ohne)\\s+'+escaped+'(?:,|\\.|\\s|$)','i'));
  if(!m)throw Error('Standortbedingung fehlt.');return m[1].toLowerCase()==='mit'?1:0
 })
}
function command(a,c){
 if(c==='Nach links')return rot(a,1);if(c==='Nach rechts')return rot(a,a.length-1);
 if(c==='Spiegeln')return a.slice().reverse();if(c==='Mitte tauschen')return[a[0],a[2],a[1],a[3]];
 throw Error('Unbekannter Befehl.')
}
const inverse=c=>c==='Nach links'?'Nach rechts':c==='Nach rechts'?'Nach links':c;

function solveWitness(f,steps){
 const orders=perms([0,1,2,3]),before=(o,p)=>o.indexOf(p[0])<o.indexOf(p[1]);
 const solve=r=>orders.filter(o=>r.every(p=>before(o,p))&&f.voices.filter(p=>before(o,p)).length===2),answer=solve(f.record);
 if(answer.length!==1)throw Error('Quellenlage nicht eindeutig.');
 return steps.map(s=>s==='widerspruch'?spec(f.speakers[f.voices.findIndex(p=>!before(answer[0],p))],'choice'):
  s==='chronik'?spec(JSON.stringify(answer[0].map(j=>f.names[j])),'order'):
  s==='luecke'?spec(solve(f.record.slice(0,1)).length,'number','Abläufe'):(()=>{throw Error('Unbekannter Quellenschritt.')})())
}
function solveRoute(f,steps){return steps.map(s=>{
 if(s==='schnell')return spec(bestRoute(f).nodes.map(j=>f.names[j]).join(' → '),'choice');
 if(s==='umweg')return spec(bestRoute(f,f.closed).nodes.map(j=>f.names[j]).join(' → '),'choice');
 if(s==='puffer')return spec(f.target-bestRoute(f,-1,f.via).time,'number','min');throw Error('Unbekannter Routenschritt.')
})}
function solveHabitat(f,steps,labels){return steps.map((s,j)=>{
 const wanted=conditions(labels[j],f.names);
 if(s==='nische'||s==='wechsel'){const at=f.map.findIndex(row=>row.every((v,k)=>v===wanted[k]));if(at<0)throw Error('Kein eindeutiger Standort.');return spec(site(at),'choice')}
 if(s==='eingriff'){
  const m=labels[j].match(/Auf\s+([A-D][1-4])\b/);if(!m)throw Error('Standort der Änderung fehlt.');
  const at=(+m[1].slice(1)-1)*4+'ABCD'.indexOf(m[1][0]),changed=f.map[at].flatMap((v,k)=>v===wanted[k]?[]:[k]);
  if(changed.length!==1)throw Error('Merkmalsänderung nicht eindeutig.');return spec(f.names[changed[0]],'choice')
 }throw Error('Unbekannter Lebensraumschritt.')
})}
function solveRhythm(f,steps){const echo=rot(f.pattern,f.pattern.length-f.shift);return steps.map(s=>
 s==='kanon'?spec(ticks(echo),'choice'):s==='zusammen'?spec(ticks(echo.map((v,j)=>v&&f.accompaniment[j])),'choice'):
 s==='ruecklauf'?spec(ticks(f.pattern.slice().reverse()),'choice'):(()=>{throw Error('Unbekannter Rhythmusschritt.')})())}
function solveFair(f,steps,labels){
 const totals=f.table.map(sum),mins=f.table.map(r=>Math.min(...r));
 return steps.map((s,j)=>{
  if(s==='minimum')return spec(f.names[mins.indexOf(Math.max(...mins))],'choice');
  if(s==='nutzen')return spec(f.names[totals.indexOf(Math.max(...totals))],'choice');
  if(s==='grenze'){const m=labels[j].match(/mindestens\s+(\d+)/i);if(!m)throw Error('Mindestgrenze fehlt.');const ok=totals.map((v,k)=>mins[k]>=+m[1]?v:-Infinity);return spec(f.names[ok.indexOf(Math.max(...ok))],'choice')}
  throw Error('Unbekannter Verteilungsschritt.')
 })
}
function solveCipher(f,steps){
 const run=(a,p)=>p.reduce(command,a.slice());
 return steps.map(s=>{
  if(s==='vorlauf')return spec(JSON.stringify(run(f.start,f.program)),'order');
  if(s==='umkehr')return spec(JSON.stringify(f.program.slice().reverse().reduce((a,c)=>command(a,inverse(c)),f.target.slice())),'order');
  if(s==='defekt'){const all=['Nach links','Nach rechts','Spiegeln','Mitte tauschen'],found=all.filter(c=>JSON.stringify(command(f.before,c))===JSON.stringify(f.after));if(found.length!==1)throw Error('Einzelbefehl nicht eindeutig.');return spec(found[0],'choice')}
  throw Error('Unbekannter Zeichenschritt.')
 })
}
function mixData(f){
 const wm=f.goals[0].match(/mit\s+(\d+)\s+×/i),cm=f.rule.match(/höchstens\s+(\d+)/i);if(!wm)throw Error('Gewichtung fehlt.');
 const w=+wm[1],cap=cm?+cm[1]:Infinity,rows=f.rows.map(r=>({...r,x:w*r.values[1]+r.values[2]-r.values[3],y:r.values[1]+w*r.values[2]-r.values[3]})),pairs=[];
 for(let a=0;a<rows.length;a++)for(let b=a+1;b<rows.length;b++)pairs.push({id:rows[a].id+' + '+rows[b].id,cost:rows[a].values[0]+rows[b].values[0],x:rows[a].x+rows[b].x,y:rows[a].y+rows[b].y});
 return{w,cap,rows,pairs}
}
function uniqueBest(rows,key){const x=rows.slice().sort((a,b)=>b[key]-a[key]||a.id.localeCompare(b.id));if(!x.length||x[1]?.[key]===x[0][key])throw Error('Optimum nicht eindeutig.');return x[0]}
function solveMix(f,steps){
 const{cap,rows,pairs}=mixData(f),allowed=pairs.filter(x=>x.cost<=cap),first=uniqueBest(allowed,'x'),second=f.goals.length>1?uniqueBest(allowed,'y'):null;
 return steps.map(s=>{
  if(s==='duo')return spec(first.id,'choice');if(s==='shift')return spec(second.id,'choice');
  if(s==='gap'){const better=pairs.filter(x=>x.x>first.x).sort((a,b)=>a.cost-b.cost)[0];if(!better)throw Error('Lockerung nicht berechenbar.');return spec(better.cost-cap,'number','Einheiten')}
  if(s==='rank')return spec(JSON.stringify(rows.slice().sort((a,b)=>b.x-a.x).map(x=>x.id+' · '+x.name)),'order');
  if(s==='robust')return spec(uniqueBest(allowed.map(x=>({...x,minimum:Math.min(x.x,x.y)})),'minimum').id,'choice');
  throw Error('Unbekannter Entscheidungsschritt.')
 })
}
function solveAtoms(f,steps){const n=Math.min(Math.floor(f.x/f.a),Math.floor(f.y/f.b));return steps.map(s=>
 s==='bauen'?spec(n,'molecule'):s==='rest'?spec(f.y-n*f.b,'number','Atome'):s==='bilanz'?spec(f.x+f.y,'number','Atome'):
 s==='modell'?spec(f.a+':'+f.b,'particle'):(()=>{throw Error('Unbekannter Teilchenschritt.')})())}
function solveLever(f,steps){const moment=f.left*f.l,balance=moment/f.right;return steps.map(s=>
 s==='platz'?spec(balance,'lever','m'):s==='moment'?spec(moment,'number','Nm'):s==='kraft'?spec(moment,'number','N'):
 s==='seite'?spec(f.right*f.test===moment?'Gleichgewicht':f.right*f.test>moment?'Rechts':'Links','choice'):(()=>{throw Error('Unbekannter Hebelschritt.')})())}
function solveSystem(f,steps){
 let current=f.inputs[0].v;const ops={Summe:(a,b)=>a+b,Abstand:(a,b)=>Math.abs(a-b),Produkt:(a,b)=>a*b,'Kleinerer Wert':Math.min,'Größerer Wert':Math.max,'Rest nach Abzug (mindestens null)':(a,b)=>Math.max(0,a-b),'Wie oft passt der zweite Wert in den ersten?':(a,b)=>Math.floor(a/b),'Rest der ganzzahligen Division':(a,b)=>a%b};
 return steps.map((_,j)=>{const fn=ops[f.operations[j]];if(!fn)throw Error('Unbekannte Wirkung.');current=fn(current,f.inputs[j+1].v);return spec(current,'number')})
}
function solveData(f,steps){return steps.map(s=>
 s==='differenz'?spec(Math.abs(f.amounts[0]-f.amounts[1]),'number',f.unit):s==='maximal'?spec(f.names[f.amounts.indexOf(Math.max(...f.amounts))],'choice'):
 s==='gesamt'?spec(sum(f.amounts),'number',f.unit):s==='vergleich'?spec(f.amounts[2]>f.amounts[3]?f.names[2]:f.names[3],'choice'):(()=>{throw Error('Unbekannter Datenschritt.')})())}
function solveFacts(kind,f,steps,labels){
 const all={witness:solveWitness,mix:solveMix,rhythm:solveRhythm,habitat:solveHabitat,cipher:solveCipher,fair:solveFair,route:solveRoute,atoms:solveAtoms,lever:solveLever,system:solveSystem,data:solveData};
 if(!all[kind])throw Error('Keine schlüsselunabhängige Zweitrechnung für diese Familie.');return all[kind](f,steps,labels)
}
function display(a){
 if(a.type==='particle'){const[x,y]=a.value.split(':');return x+' × A und '+y+' × B'}
 if(a.type==='order')return JSON.parse(a.value).join(' → ');
 return a.value+(a.unit?' '+a.unit:a.type==='molecule'?' Molekül(e)':'')
}
function solveStudent(student,plan){
 const first=solveFacts(student.kind,student.facts,plan.steps,plan.steps.map((_,j)=>directLabel(student,j,1)));
 if(!student.second){
  const diagnosis=student.steps.every(q=>q.options?.includes('Stimmt'));if(!diagnosis)return first.map(x=>x.value);
  return first.map((a,j)=>{const fix='Korrektur auf „'+display(a)+'“';return student.steps[j].options.includes(fix)?fix:'Stimmt'})
 }
 const second=solveFacts(student.second.kind,student.second.facts,plan.steps,plan.steps.map((_,j)=>directLabel(student,j,2)));
 return first.map((a,j)=>{
  if(j===0)return a.value;const b=second[j];
  if(NUMERIC.has(a.type))return String(Number(b.value)-Number(a.value));
  if(a.type==='order'){const x=JSON.parse(a.value),y=JSON.parse(b.value);return String(x.filter((v,k)=>v===y[k]).length)}
  return '① '+display(a)+'   ·   ② '+display(b)
 })
}
function forbidden(value,path=''){
 if(!value||typeof value!=='object')return[];const out=[];
 for(const[key,child]of Object.entries(value)){const next=path?path+'.'+key:key;if(/^(?:key|solution|answer|correct|score|points|private|lösung|richtig)$/i.test(key))out.push(next);out.push(...forbidden(child,next))}return out
}
function verify(G,task,plan){
 const r={probes:0,misgraded:0,solved:false,correct:false,empty:false,wrong:false,partial:false,alternative:true,alternatives:0,leaks:forbidden(task.student),error:'',answers:[]};
 try{
  const answers=solveStudent(task.student,plan),canonical=G.creative.grade(task,answers);r.solved=answers.length===task.student.steps.length;r.correct=r.solved&&canonical.points===canonical.max;
  r.empty=G.creative.grade(task,[]).points===0;r.wrong=G.creative.grade(task,answers.map(()=>'__kein_gueltiger_wert__')).points===0;
  r.partial=answers.length<2||G.creative.grade(task,answers.map((v,j)=>j===answers.length-1?'__falsch__':v)).points===canonical.max-1;
  // Probe plausible near-misses separately from gibberish and empty answers.
  task.student.steps.forEach((q,j)=>{
   const right=String(answers[j]);
   const options=Array.isArray(q.options)?q.options.filter(x=>typeof x==='string'&&x!==right):[];
   const wrong=NUMERIC.has(q.type)&&Number.isFinite(Number(right))?String(Number(right)+1):
    q.type==='choice'&&options.length?options[0]:null;
   if(wrong===null)return;
   const near=answers.slice();near[j]=wrong;r.probes++;
   if(G.creative.grade(task,near).points!==canonical.max-1)r.misgraded++
  });
  task.student.steps.forEach((q,j)=>{if(!['number','signed','molecule'].includes(q.type)||!Number.isInteger(Number(answers[j])))return;const alt=answers.slice();alt[j]=answers[j]+',0';r.alternatives++;if(G.creative.grade(task,alt).points!==canonical.max)r.alternative=false});r.answers=answers
 }catch(e){r.error=String(e?.message||e).slice(0,180)}return r
}
const criterion=(name,score,reason)=>({name,score,reason});

function assess(G,p){
 if(!G?.discovery?.batch||!G.discovery.blind||!G?.creative?.grade)throw TypeError('Studio-Core mit discovery.batch, discovery.blind und creative.grade erforderlich.');
 if(!p||typeof p!=='object'||!Array.isArray(p.steps))throw TypeError('Akzeptierter Discovery-Plan erforderlich.');
 const blocked=[],open=[
  'Lehrkraft muss Lernziel, Referenzlösung, Teilpunkte und fachliche Angemessenheit nachvollziehen (E3).',
  'Transfer derselben Taktik in einem zweiten Fach muss mit mindestens zwei Prüfperspektiven belegt werden.',
  'Smartphone, Tablet und Desktop mit Touch, Maus, Tastatur, 200 % Zoom sowie assistiven Zugängen real prüfen.',
  'Reload, Verbindungsabbruch, Rückweg, Wiederaufnahme und doppelte Abgabe im eingebetteten Ablauf prüfen.',
  'Zeitbedarf und Rückmeldung nach Abgabe mit Lernenden beziehungsweise einem langsamen Testprofil prüfen.'
 ];
 let inspection=null;try{inspection=G.discovery.inspect(p)!==false}catch(e){blocked.push('Planprüfung fehlgeschlagen: '+String(e?.message||e).slice(0,150))}
 let series={batch:[],variety:0};try{series=G.discovery.batch(p,20)}catch(e){blocked.push('Variantenserie konnte nicht erzeugt werden: '+String(e?.message||e).slice(0,150))}
 const rows=Array.isArray(series.batch)?series.batch:[];if(rows.length!==20)blocked.push('Gefordert sind exakt 20 tatsächliche Varianten.');
 const samples=rows.map(x=>G.creative.sample(x.plan,x.i)),checks=samples.map((t,j)=>verify(G,t,rows[j].plan));
 const lenses=uniq(rows.map(x=>x.plan.lens||'Direkt')).sort((a,b)=>LENSES.indexOf(a)-LENSES.indexOf(b)),missing=LENSES.filter(x=>!lenses.includes(x));
 if(missing.length)blocked.push('Prüfperspektiven fehlen: '+missing.join(', ')+'.');
 let holdouts=[];try{holdouts=rows.length?G.discovery.blind({id:'scorecard',selected:0,plans:[p],brief:'',batch:rows,variety:series.variety}):[]}catch(e){blocked.push('Zwei neue Gegenproben fehlen: '+String(e?.message||e).slice(0,150))}
 const seen=new Set(samples.map(t=>JSON.stringify(t.student)));
 for(const t of holdouts){
  const key=JSON.stringify(t.student);
  if(seen.has(key))blocked.push('Gegenprobe wiederholt einen bekannten Fall.');
  seen.add(key);
 }
 const blindChecks=holdouts.map(t=>verify(G,t,p)),blind=blindChecks.filter(x=>x.solved&&x.correct).length;
 if(blind!==2)blocked.push('Nicht beide Gegenproben wurden schlüsselunabhängig und fachlich richtig gegengerechnet.');
 const all=[...checks,...blindChecks],allCorrect=all.length===rows.length+2&&all.every(x=>x.solved&&x.correct),grading=all.length>0&&all.every(x=>x.empty&&x.wrong&&x.partial&&x.alternative),leaks=uniq(all.flatMap(x=>x.leaks));
 const probes=sum(all.map(x=>x.probes)),misgraded=sum(all.map(x=>x.misgraded));
 if(misgraded)blocked.push('Eine fachlich falsche, aber plausible Eingabe erhält unpassende Punkte.');
 if(!allCorrect)blocked.push('Mindestens eine Referenzlösung weicht von der separaten fachlichen Zweitrechnung ab.');
 if(!grading)blocked.push('Leer-, Fehl-, Teil- oder Alternativantwort wird nicht durchgehend nachvollziehbar bewertet.');
 if(leaks.length)blocked.push('Private Lösungs- oder Bewertungsfelder sind sichtbar: '+leaks.slice(0,3).join(', ')+'.');
 let deterministic=false;try{deterministic=JSON.stringify(series)===JSON.stringify(G.discovery.batch(p,20))}catch{}
 if(!deterministic)blocked.push('Dieselbe Planversion erzeugt keine reproduzierbare Variantenserie.');
 const distinct=new Set(samples.map(t=>JSON.stringify(t.student))).size,sameLoad=uniq(samples.map(t=>t.student.steps.length)).length===1;
 if(distinct!==rows.length)blocked.push('Die Serie enthält doppelte Schülerfassungen.');if(!sameLoad)blocked.push('Parallele Varianten haben unterschiedlich viele bewertete Teilaufgaben.');
 const clean=samples.every(t=>t.student.title?.trim()&&t.student.scene?.trim()&&t.student.steps.every(q=>q.label?.trim())),context=Boolean(p.title?.trim()&&p.scene?.trim()&&(p.reason||p.note)?.trim());
 const variant=rows.length===20&&distinct===20&&lenses.length===3&&blind===2&&Number(series.variety)>=2,diagnostic=lenses.includes('Fehlersuche')&&lenses.includes('Gegenprobe')&&allCorrect;
 // These checks assess the draft only. Do not equate them with field tests.
 const named=clean&&samples.length===20&&samples.every(({student:t})=>
  t.steps.length>0&&t.steps.every(q=>q.type&&q.label.length<340&&(!q.options||new Set(q.options).size===q.options.length)));
 const loads=samples.map(({student:t})=>[t.title,t.scene,...t.steps.flatMap(q=>[q.label,...(q.options||[])])].join(' ').trim().split(/\s+/u).length);
 const words=Math.max(0,...loads);
 const bounded=sameLoad&&loads.length===20&&Math.min(...loads)>0&&words<=420&&samples.every(t=>t.student.steps.length<=6);
 const hints={witness:'Prüfe für jede Aussage, ob die Reihenfolge dazu passt.',mix:'Prüfe zuerst die gemeinsame Kostengrenze, dann die Gewichtung.',rhythm:'Nummeriere die Taktschläge und prüfe den Übergang zum ersten Schlag.',habitat:'Streiche pro Merkmal alle unpassenden Felder.',cipher:'Notiere nach jedem Befehl eine Zwischenfolge.',fair:'Vergleiche Gesamtsumme und kleinsten Einzelwert getrennt.',route:'Streiche die gesperrte Verbindung und addiere jede verbleibende Wegzeit.',atoms:'Zähle vollständige Gruppen und kontrolliere anschließend beide Restmengen.',lever:'Vergleiche links und rechts jeweils Kraft mal Abstand.',system:'Übertrage jedes Zwischenergebnis in den nächsten Schritt.',data:'Prüfe die Einheit und ordne jedem Wert zuerst seine Messstelle zu.'};
 const feedback=diagnostic&&grading&&hints[p.kind]?hints[p.kind]:'';
 const clearLabels=clean&&rows.length===20&&samples.every(({student:t})=>new Set(t.steps.map(q=>q.label.trim())).size===t.steps.length&&t.steps.every(q=>q.label.length<=140&&q.label.includes('?')));
 const fairDuration=bounded&&words<=200&&words<=Math.min(...loads)*1.5;
 const criteria=[
  criterion('Validität',inspection&&lenses.length===3?2:inspection?1:0,inspection&&lenses.length===3?'Plan regelkonform; dieselbe Denkhandlung wird in drei Perspektiven geprüft. Lehrerbestätigung bleibt offen.':'Automatischer Validitätsbeleg unvollständig.'),
  criterion('Kognitive Tiefe',p.steps.length>=2&&lenses.length===3?3:p.steps.length>=2?2:1,p.steps.length>=2&&lenses.length===3?'Mindestens zwei Denkhandlungen in drei Perspektiven.':'Denkhandlung noch zu schmal.'),
  criterion('Verständlichkeit',clearLabels?3:clean?2:0,clearLabels?'Alle Teilfragen sind kurz, als Frage formuliert und unterscheidbar.':clean?'Alle 20 Fassungen haben Kontext, Auftrag und Eingabefelder; Zielgruppenverständnis ist offen.':'Ein sichtbarer Auftrag ist unvollständig.'),
  criterion('Auswertbarkeit',allCorrect&&grading?3:allCorrect?1:0,allCorrect&&grading?'20 Varianten und zwei neue Gegenproben separat berechnet. Leere, falsche und teilweise richtige Eingaben geprüft.':'Zweitrechnung oder Punkteprüfung unvollständig.'),
  criterion('Schutz vor Erraten',!leaks.length&&grading&&!misgraded?(probes>=44?3:2):leaks.length||misgraded?0:1,probes>=44&&!misgraded&&!leaks.length&&grading?probes+' plausible Fehlantworten geprüft. Kein Punkt für den falschen Schritt. Bedienung am Gerät offen.':!leaks.length&&grading&&!misgraded?'Keine privaten Schlüsselfelder; Fehl- und Leerantworten ohne Punkte. UI-Durchprobieren bleibt offen.':'Lösungsleck- oder Fehlversuchstest unvollständig.'),
  criterion('Barrierearmut',named?2:1,named?'Alle Felder haben einen Textauftrag und einen Eingabetyp. Geräteprüfung offen.':'Textaufträge oder Eingabetypen unvollständig.'),
  criterion('Zeitrealismus',fairDuration?3:bounded?2:1,bounded?'Gleiche Schrittzahl und höchstens '+words+' Wörter in den Aufträgen mit Auswahloptionen. Lesezeit im Unterricht offen.':'Umfang zu groß oder uneinheitlich.'),
  criterion('Motivation und Kontext',context?2:0,context?'Titel, Szene und didaktischer Grund vorhanden; keine Wirkungsbehauptung.':'Kontext oder didaktischer Grund fehlt.'),
  criterion('Diagnosewert',diagnostic?3:lenses.includes('Fehlersuche')?2:0,diagnostic?'Fehlersuche und Gegenprobe fachlich gegengerechnet.':'Diagnoseperspektiven unvollständig.'),
  criterion('Feedbackqualität',feedback?2:1,feedback?'Hinweis nach Abgabe vorhanden. Die Wirkung bleibt offen.':'Fachlicher Hinweis oder Fehlerdiagnose fehlt.'),
  criterion('Technische Robustheit',deterministic&&inspection?2:0,deterministic&&inspection?'Erzeugung und Bewertung reproduzierbar; Geräte- und Zustandsbelege offen.':'Reproduzierbarkeit oder Vollprüfung fehlgeschlagen.'),
  criterion('Familien- und Variantenfähigkeit',variant&&sameLoad?3:rows.length===20?1:0,variant&&sameLoad?'20 unterschiedliche Fassungen, drei Perspektiven, mehrere Lösungen und zwei neue neue Gegenproben belegt.':'Variantenbreite, Gleichlast oder Gegenprobe unvollständig.')
 ];
 const total=sum(criteria.map(x=>x.score)),status=blocked.length||total<22?'rot':total>=28&&criteria.every(x=>x.score>=2)?'grün':'gelb',tactic=TACTICS[p.kind]||'Fehler aufspüren';
 const summary=total+'/36 · '+status+' · Entwurfsprüfung. '+rows.length+' Varianten, '+lenses.length+' Perspektiven und '+blind+' schlüsselunabhängig gegengerechnete neue Gegenproben; '+(blocked.length?blocked.length+' harte Sperrgründe.':'keine automatisch festgestellten harten Sperrgründe, Menschen- und Gerätebelege bleiben offen.');
 return{total,feedback,criteria,blocked:uniq(blocked),open,variants:rows.length,blind,lenses,tactic,summary,preview:{
  status,scope:'Orientierende Entwurfswertung; keine unabhängige KI-, Geräte-, Lehrer- oder Wirksamkeitsprüfung.',family:p.kind,title:p.title,variety:Number(series.variety)||0,
  checks:{recalculated:all.filter(x=>x.solved).length,matched:all.filter(x=>x.correct).length,empty:all.filter(x=>x.empty).length,wrong:all.filter(x=>x.wrong).length,partial:all.filter(x=>x.partial).length,alternative:all.reduce((n,x)=>n+x.alternatives,0),leaks:leaks.length,deterministic},
  samples:rows.slice(0,3).map((x,j)=>({number:j+1,lens:x.plan.lens||'Direkt',seed:x.i,fields:samples[j]?.student.steps.length||0})),
  holdouts:blindChecks.map((x,j)=>({number:j+1,recalculated:x.solved,matched:x.correct}))
 }}
}
module.exports={assess};
