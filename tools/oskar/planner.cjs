'use strict';
// A single pure selector for the admin's local what-if and server-side teacher requests.
// The server always obtains fresh grants and never accepts a client decision.
function oskarPlanner(){
const tactics={
 'Perspektive wechseln':[/sicht|standpunkt|rolle|perspektiv|pers[oö]nlich/iu,'Stelle zwei Sichtweisen gegenüber und fordere eine begründete Zuordnung.'],
 'Bedingungen verändern':[/wenn|bedingung|veränder|ändert|varii|parameter/iu,'Verändere genau eine Bedingung. Frage nach der Folge bei sonst gleichen Voraussetzungen.'],
 'Darstellungen verbinden':[/darstell|abbild|diagramm|tabelle|schaubild|symbol/iu,'Lasse Angaben zwischen zwei vollständig gegebenen Darstellungen zuordnen.'],
 'Fehler aufspüren':[/fehler|falsch|korrigier|stimmt|widerspr|überprüf/iu,'Zeige einen plausiblen Denkfehler und verlange eine Korrektur mit Begründung.'],
 'Wirkungen vorhersagen':[/wirk|prognose|vorher|vermute|folge|erwart/iu,'Lasse vor der Auflösung eine begründete Vorhersage treffen.'],
 'Eine Regel umkehren':[/umkehr|rückwärts|ausgangs|ursprüng|anfangs/iu,'Gib eine eindeutige Wirkung vor. Frage nach der fehlenden Ausgangsbedingung.'],
 'Unter Grenzen optimieren':[/beste|günstig|optim|grenze|minimal|maximal|budget/iu,'Lasse unter expliziten Grenzen Alternativen vergleichen. Prüfe Gleichstände.'],
 'Belege abgleichen':[/beleg|aussage|quelle|textstelle|zitat|bericht|widerspr|argument/iu,'Gib unabhängige Belege vor. Verlange eine Aussage und einen konkreten Beleg.'],
 'Muster übertragen':[/muster|übertrag|regel|gemeinsam|analogie/iu,'Zeige ein Muster und frage nach seiner Anwendung unter veränderten Voraussetzungen.']
};
const types=new Set(['single','text','multi','matching','markwords','ordering']);
const allowedFields={
 witness:/deutsch|literatur|sprache/i,fair:/ethik|religion|philosoph/i,route:/geogr|erdkunde|gpg/i,
 atoms:/chemie|natur und technik|^NT$/i,lever:/physik|natur und technik|^NT$/i,
 cipher:/informatik/i,habitat:/biologie|natur und technik|^NT$/i,rhythm:/musik/i,
 mix:/mathe|wirtschaft|wib/i,system:/mathe|informatik/i,data:/mathe|statistik/i
};
// Sparse term vectors for matching a teaching goal, without sending prompts to another provider.
function similarity(text,other){
 const vector=x=>new Set((String(x).toLowerCase().match(/[a-zäöüß]{5,}/gu)||[]).filter(w=>!['einem','einer','diese','dabei','einen','sowie','durch','unter','andere','sollen'].includes(w)).map(w=>w.slice(0,6)));
 const a=vector(text),b=vector(other),same=[...a].filter(v=>b.has(v)).length;
 return same/Math.max(1,Math.sqrt(a.size*b.size))
}
function intent(input){
 const grade=Number(String(input.grade).match(/^\s*(\d{1,2})\b/)?.[1]);
 const goal=[input.topic,...(input.learningGoals||[]),input.notes].filter(Boolean).join(' ').normalize('NFKC').replace(/\[\[GRADECREW_CONTENT_LOCALE=de-DE\]\]/g,'').trim();
 const eligible=grade>=6&&grade<=9&&!input.sourceTest&&!input.freeDreisatzRelation&&!input.materials?.length&&input.materialMode!=='only'&&input.generationMode!=='variant'&&
  input.allowedTypes?.some(t=>types.has(t))&&!/(?:\bkein|\bohne\b|\bnur\b|\bnicht\b|ausschlie[ßs]|lediglich|vermeid|GRADECREW_CONTENT_LOCALE=en)/iu.test(goal);
 // An implicit topic match is not a request for six identical tables.
 const broad=eligible&&Number(input.count)>=3&&/mathe/iu.test(input.subject)&&
  /prozentrechnung|prozentaufgaben|rabatt|preissenkung|preiserhöhung|mehrwertsteuer/iu.test(goal)&&
  !/dreis[aä]tz|proportional|(?:rechen|wert)?tabelle|pfeil|schrittfolge|vorgegeben|sämtlich|jede aufgabe|alle (?:\d+ )?aufgaben|immer /iu.test(goal)&&
  !input.learningGoals?.some(g=>/berechn|ausrechn|bestimm/iu.test(g))&&
  !/(?:prozentwert|prozentsatz|grundwert) (?:berechn|bestimm|ermittel)/iu.test(goal);
 return {eligible,goal,broad}
}
function openSlots(input,plan){
 if(!intent(input).broad||!plan?.slots||plan.slots.length!==input.count||!plan.slots.every(s=>s.recipeId==='dreisatz-direct'&&s.format==='table'))return plan;
 return {...plan,slots:plan.slots.map((slot,i)=>i===0?slot:{index:slot.index,points:slot.points,variant:slot.variant??i})}
}
function choose(approved,input){
 const {eligible,goal,broad}=intent(input);
 if(!eligible)return null;
 const options=[];
 for(const c of approved){
  const actions=c.name.split(' → ');
  if(actions.length>2||actions.some(a=>!Object.hasOwn(tactics,a))||new Set(actions).size!==actions.length)continue;
  const rules=actions.map(a=>tactics[a]);
  // Only the frozen lessons from the relevant discipline may inform this request.
  const relevant=(c.examples||[]).filter(r=>allowedFields[r.kind]?.test(input.subject));
  if(!relevant.length)continue;
  const lessons=relevant.map(r=>({...r,score:similarity(goal,c.name+' '+r.lesson.use)})).sort((a,b)=>b.score-a.score);
  const {score,lesson:{use,limit,transfer}}=lessons[0];
  const explicit=rules.some(rule=>rule[0].test(goal));
  const general=broad&&['Fehler aufspüren','Darstellungen verbinden','Eine Regel umkehren','Unter Grenzen optimieren'].includes(c.name);
  if(!explicit&&score<0.44&&!general)continue;
  if(![use,limit,transfer].every(x=>typeof x==='string'&&x.length<=175&&!/[\r\n<>{}@]|https?:/i.test(x)))continue;
  const reason=explicit?'Denkhandlung im Auftrag erkannt':score>=0.44?'Lernziel und geprüfter Einsatz stimmen sprachlich überein':'Offene Prozentprobe mit unterschiedlichen Denkwegen';
  options.push({score:score+(explicit?2:0),key:c.key,version:c.version,name:c.name,use,limit,transfer,studyHash:lessons[0].studyHash||null,origin:lessons[0].origin||null,idea:rules.map(r=>r[1]).join(" "),
   reason:reason+' · erprobt in '+[...new Set(relevant.map(r=>r.field))].join(', ')})
 }
 return options.sort((a,b)=>b.score-a.score||a.key.localeCompare(b.key))[0]||null
}
function context(input,expanded){
 const {eligible,goal}=intent(input);
 if(!eligible||input.count<3||/übungsreihe|gleichartig|gleiches (muster|format)|wiederhol|trainier|festig|dreis[aä]tz/iu.test(goal))return null;
 return {planned:expanded?input.count:0,excluded:Object.keys(tactics).filter(a=>tactics[a][0].test(goal))}
}
return {choose,intent,similarity,openSlots,types,context};
}
module.exports=oskarPlanner;
