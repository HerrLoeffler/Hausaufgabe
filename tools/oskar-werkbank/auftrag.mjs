// Private Arbeitsliste für die Aufsicht. Nur lokale Referenzen. Keine Anmeldung oder Freigabefunktion.
import {readFileSync,statSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {execute} from './kern.mjs';
const rolePlan=[
 ['Oskar','Das Lernziel, die beobachtbare Handlung und die Abbruchgrenze vor dem Versuch festhalten.'],
 ['Forscher','Erfolglose Vorgänger, Hinweise der Lehrkraft und übertragbare Verfahren im Fundus prüfen.'],
 ['Erfinder','Einen neuen Bedienweg begründen. Prüfen, ob ein Raten oder bloßes Ablesen genügen würde.'],
 ['Entwickler','Bedienweg und sichere Bewertung bauen. Nur beanstandete Fälle ändern.'],
 ['Testschüler','20 Varianten aus sichtbaren Angaben lösen und absichtlich teilweise und falsche Antworten abgeben.'],
 ['Kritiker','Lösungshinweise, Wiederöffnung, Kontextwechsel, Bedienung und unabhängige Gegenfälle prüfen.'],
 ['Fachdidaktiker','Lernziel, fachliche Alternativen, Punktgerechtigkeit und Gleichwertigkeit beurteilen.'],
 ['Wissensmanager','Belege, Grenzen und Urteile versionsgebunden sichern. Erst nach Bestätigung für Remy vorschlagen.']
];
export const criteria=['Validität','Kognitive Tiefe','Verständlichkeit','Auswertbarkeit','Rateresistenz','Barrierearmut',
 'Zeitrealismus','Motivation und Kontext','Diagnosewert','Feedbackqualität','Technische Robustheit','Variantenfähigkeit'];
export const barriers=['Lernziel','Bewertbarkeit','Lösung durch Probieren','Zugänglichkeit','Stabilität','Integrität und Rechte'];
export const stages=[
 ['Fachprüfung','Neue Gegenfälle ohne Lösungsvorgabe prüfen und Widersprüche klären.'],
 ['Emmi','Text, Zahlen, Kontext und Bild mit Emmi ändern und entfernen. Lernziel und Handlung erhalten.'],
 ['Wiederöffnung','Remy-Entwurf im normalen Editor speichern und erneut öffnen.'],
 ['Geräte','Am Telefon, Tablet und Rechner auch per Tastatur und Touch bedienen.'],
 ['Abgabe','Eine vollständige, teilweise und falsche Testabgabe mit Wilma auf Staging bewerten.'],
 ['Transfer','Denselben Bedienweg in einem weiteren Fach mit neuem Lernziel prüfen.']
];
const nextByReason={
 'Auftrag unklar':'Den Auftrag aus Schülersicht paraphrasieren lassen und mögliche Missverständnisse erneut testen.',
 'Zu leicht zu erraten':'Zufall, systematisches Probieren und verräterische Rückmeldungen untersuchen.',
 'Fachlich falsch':'Vorlage zurückhalten und von einer zweiten Fachperson aus den sichtbaren Angaben lösen lassen.',
 'Bedienung schwierig':'Die konkrete Handlung mit Touch und Tastatur vergleichen und den fehlerhaften Weg nachstellen.',
 'Punkte unfair':'Strittige Alternativen und Teilpunkte mit einer unabhängigen Korrektur vergleichen.',
 'Zu ähnlich':'Denkhandlung mit vorhandenen Verfahren vergleichen und Dubletten zusammenführen.',
 'Kein Mehrwert':'Das Werkzeug weglassen und prüfen, welche zusätzliche Leistung sich mit ihm beobachten lässt.'
};
const target={
 'Für Remy vormerken':'Prüfkette fortsetzen. Die Vormerkung allein erlaubt keine Freigabe.',
 '10 ähnliche':'Mit denselben Anforderungen zehn abweichende Varianten in der Werkbank vergleichen.',
 'Verbessern':'Den konkreten Fehler nachstellen, gezielt korrigieren und alle betroffenen Varianten nachprüfen.',
 'Übertragen':'Die Handlung mit neuem Lernziel in ein zweites Fach übertragen.',
 'Verwerfen':'Diese Variante zurückstellen und den Ablehnungsgrund im Fundus bewahren.'
};
const task='OSKAR-0b9f576c';
const object=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const safe=ok=>{if(!ok)throw Error('Auftrag, Kennung oder Nachweis ungültig. Keine automatische Übernahme.')};
const fields=(x,keys)=>object(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const ref=v=>typeof v==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9._/-]{5,127}$/.test(v)&&!v.includes('..');
function validateVotes(input,ids) {
 safe(fields(input,['task','private','decisions'])&&input.task===task&&input.private===true&&
     Array.isArray(input.decisions)&&input.decisions.length<=1000);
 const seen=new Set();
 for(const x of input.decisions){
  safe(fields(x,['id','revision','choice','variant','edited','reason'])&&ids.has(x.id)&&typeof x.revision==='string'&&
    /^[a-f0-9]{64}$/.test(x.revision)&&Number.isInteger(x.variant)&&x.variant>=1&&x.variant<=20&&
    typeof x.edited==='boolean'&&typeof x.choice==='string'&&Object.hasOwn(target,x.choice)&&
    (x.reason===null||typeof x.reason==='string'&&Object.hasOwn(nextByReason,x.reason)&&['Verbessern','Verwerfen'].includes(x.choice)));
  const key=x.id+'.'+x.revision+'.'+x.variant;
  safe(!seen.has(key));seen.add(key);
 }
}
export function assess(report,evidence,stalled=false){
 const current=evidence?.revision===report.signature&&evidence?.id===report.id?evidence:{};
 const ratings=criteria.map(k=>current.ratings?.[k]);
 const grades=ratings.map(r=>ref(r?.proof)&&[0,1,2,3].includes(r.value)?r.value:null);
 const score=grades.includes(null)?null:grades.reduce((n,x)=>n+x,0);
 const blocked=barriers.filter(k=>current.safety?.[k]?.status==='fail');
 const missing=barriers.filter(k=>current.safety?.[k]?.status!=='pass'||!ref(current.safety[k].proof));
 const pending=stages.filter(([key])=>!ref(current.checks?.[key])).map(([k])=>k);
 const bad=report.issues.length||report.passed!==20||report.solved!==20||stalled||blocked.length||score!==null&&score<22;
 const ready=score!==null&&score>=28&&Math.min(...grades)>=2&&current.contradictions===false&&!missing.length&&!pending.length;
 const status=bad?'gesperrt':ready?'zur menschlichen Sichtung':score===null?'unvollständig':'nacharbeiten';
 return {status,score,blocked,missing,pending,unrated:criteria.filter((_,i)=>grades[i]===null),approved:false};
}
export function plan(feedback={task,private:true,decisions:[]},evidence=[]){
 const all=execute({op:'list'}),ids=new Set(all.map(m=>m.id));
 validateVotes(feedback,ids);
 safe(Array.isArray(evidence)&&evidence.length<=10&&new Set(evidence.map(x=>x?.id)).size===evidence.length&&evidence.every(x=>ids.has(x?.id)));
 const {reports,actions}=execute({op:'check'});
 const models=all.map(m=>{
  const r=reports.find(x=>x.id===m.id),action=actions.find(a=>a.id===m.id);
  const assessment=assess(r,evidence.find(x=>x.id===m.id),action.kind==='stop');
  const decisions=feedback.decisions.filter(x=>x.id===m.id);
  const usable=decisions.filter(x=>x.revision===r.signature&&!x.edited);
  const requests=usable.map(x=>({variant:x.variant,choice:x.choice,reason:x.reason,
    assignment:x.reason?nextByReason[x.reason]:target[x.choice]}));
  const concern=requests.find(x=>['Verbessern','Verwerfen'].includes(x.choice));
  const next=action.kind!=='verify'?action.reason:concern?.assignment||
    (assessment.blocked.length?'Sperrgrund prüfen · '+assessment.blocked.join(', '):
     stages.find(([key])=>assessment.pending.includes(key))?.[1]||
     (assessment.status==='zur menschlichen Sichtung'?'Lehrkraft entscheidet.':'Belege und Fachurteile vervollständigen.'));
  return {id:m.id,title:m.title,revision:r.signature,action:m.action,transfer:m.transfer,
    passed:r.passed,solved:r.solved,assessment,requests,separateReview:decisions.length-usable.length,next};
 });
 return {task,rolePlan,models,approved:false};
}
function load(file){
 safe(statSync(file).isFile()&&statSync(file).size<=512000);
 return JSON.parse(readFileSync(file,'utf8'));
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const [, ,feedback,evidence]=process.argv;
 console.log(JSON.stringify(plan(feedback?load(feedback):undefined,evidence?load(evidence):undefined),null,2));
}
