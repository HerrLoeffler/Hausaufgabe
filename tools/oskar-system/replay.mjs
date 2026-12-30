// Lesezugriff auf die geprüfte Referenz. Keine API-Aufrufe, Noten oder Übernahmen.
// Die Ausgabe verbindet technische Gegenproben mit ihrem jeweiligen Restauftrag.
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {isDeepStrictEqual as same} from 'node:util';
import {evaluate, inspectVariant, perspectives, replayAttempt, studentView} from './pruefkette.mjs';

const base = process.env.OSKAR_WERKBANK || 'results/tools/oskar-werkbank';
const load = name => import(pathToFileURL(resolve(base,name+'.mjs')));
const [{execute},language,space] = await Promise.all(['kern','probe','raum'].map(load));
const models = [...language.models,...space.models];
const report = execute({op:'check'}).reports;
const catalog = await readFile(new URL('../../docs/learning/INTERACTIVE_TASK_CATALOG.md',import.meta.url),'utf8');
const fundus = [...catalog.matchAll(/^\| ((?:VIS|EXP|MOD)\d+ [^|]+)\|/gm)].map(m=>m[1].trim());
if (!fundus.length || new Set(models.map(m=>m.id)).size!==10 || models.length!==10 ||
    report.length!==models.length || report.some(r=>r.passed!==20 || r.solved!==20 || r.issues.length))
  throw Error('Referenz oder Fundus unvollständig');

const checks = [];
function probe(id,title,next) {
  const row = {id,title,observed:'',next,total:0,failures:0};
  checks.push(row);
  return {check(ok){row.total++; if(!ok) row.failures++;}, result(text){row.observed=text;}};
}
const correction=probe('correction','Antworten und offene Wertungen','Offene Antwortformen einzeln gegen Wilmas unabhängige Korrektur prüfen.');
const repeat=probe('feasible','Wiederholung mit identischen Eingaben','Zwei fremde Formate gegen dieselben Schnittstellen prüfen.');
const revision=probe('revise','Geänderter Text mit alter Bewertung','In Emmi Inhalt ändern, neu korrigieren und die Änderung zurücknehmen.');
const creation=probe('create','Verlust der ursprünglichen Bedienung','Den echten Remy-Import öffnen und den Bedienweg vergleichen.');
const restore=probe('restore','Abbruch und doppelte Abgabe','Einen echten Gerätewechsel mit einem zweiten Browser ausprobieren.');
const blind=probe('student','Verdeckte Bewertungsdaten','Die Originaloberfläche ohne Erklärung und mit eigener Eingabe ausprobieren.');
const guard=probe('teacher','Unzulässige Freigaben','Eine Lehrkraft prüft einen vollständigen Befund der laufenden Fassung.');
const expected = {solution:2,alternative:2,partial:1,blank:0,wrong:0};
const familiesData=[], publicViews=[];
let variants=0, manual=0, repeats=0, empty=0, other=0;

// Die Übersetzung der öffentlichen Datenfelder liefert Kontext für den blinden
// Leseversuch. Keine Lösung, internen Kennungen, Lernzieltexte oder Vorversuche.
const labels = {
  start:'Ausgangslage',target:'Ziel',percent:'Prozent',larger:'Größeres Stück',sample:'Erste Gruppe',
  riders:'Davon mit Rad',group:'Zweite Gruppe',startText:'Abfahrt',endText:'Ankunft',word:'Wort',
  sentences:'Sätze',changes:'Änderungen',limits:'Regeln A und B, jeweils ab',max:'Höchstwert',
  count:'Anzahl der Karten',low:'Kleiner Kartenwert',high:'Großer Kartenwert',total:'Gesamtwert',
  buttons:'Tasten A und B'
};
function publicText(d) {
  if(Array.isArray(d.words) && Number.isInteger(d.start))
    return d.words.join(' ')+' · Markiert ist „'+d.words.slice(d.start,d.start+2).join(' ')+'“.';
  return Object.entries(d).filter(([k])=>Object.hasOwn(labels,k)).map(([k,v])=>
    labels[k]+' – '+(Array.isArray(v)?v.map(x=>Array.isArray(x)?x.join(', '):x).join(' / '):v)).join(' · ');
}

for(const model of models) {
  const {id,action,subject,title}=model;
  const family={title,subject,manual:0,variants:0};
  const shots=report.find(r=>r.id===id).total;
  for(let seed=0;seed<shots;seed++) {
    const open=execute({op:'open',id,seed});
    const {revision:version}=open;
    const input=model.make(seed);
    const visible=studentView(open);
    const source={...open,action,assets:[],rubric:expected};
    const request=k=>({op:'score',id,seed,revision:version,answer:input[k]??null});
    const score=()=>Object.fromEntries(Object.keys(expected).map(k=>[k,execute(request(k))]));
    const scores=score();
    const round={source,restored:structuredClone(source),scoredDraft:structuredClone(source),scores,expected};
    const result=inspectVariant(round);
    correction.check(result.status!=='fail');
    if(result.status==='manual'){
      manual++; family.manual++;
      if(result.manual.includes('blank')) empty++;
      if(result.manual.some(k=>k!=='blank')) other++;
    }
    const again=score();
    const stable=same(scores,again) && same(execute({op:'open',id,seed}),open);
    repeat.check(stable);
    if(stable) repeats++;
    const changed={...source,prompt:source.prompt+' Nicht.'};
    revision.check(inspectVariant({...round,source:changed,restored:changed}).field==='scoredDraft');
    creation.check(inspectVariant({...round,restored:{...source,action:action+' geändert'}}).field==='action');
    const caseId=JSON.stringify([id,seed,version]);
    const scope={attempt:'A',student:'S',revision:caseId,rubric:version};
    const save={...scope,op:'save',base:0,answer:input.partial};
    const submit={...scope,op:'submit',base:1,answer:input.solution};
    const replay=replayAttempt(scope,[JSON.parse(JSON.stringify(save)),{...submit,student:'Fremd',answer:null},
      {...submit,rubric:'veraltet',answer:null},submit,{...submit,base:2,answer:null}]);
    restore.check(replay?.submitted && replay.seq===2 && same(replay.answer,input.solution));
    blind.check(same(visible,studentView({...open,solution:input.solution,
      data:{...open.data,teacher:scores,answer:input.wrong}})));
    if (!family.variants) publicViews.push({prompt:visible.prompt,text:publicText(visible.data)});
    const collision=perspectives.map(({id,source,checks})=>({id,source,revision:caseId,receipt:'gleich',passed:true,
      example:'Synthetische Gegenprobe',next:'Prüfen',checks:Object.fromEntries(checks.map(k=>[k,true]))}));
    const test=evaluate({revision:caseId,evidence:collision});
    guard.check(!test.readyForReview && !test.release && !test.passed);
    variants++; family.variants++;
  }
  familiesData.push(family);
}
if (variants!==200 || publicViews.length!==10 || publicViews.some(v=>!v.text || !v.prompt)) throw Error('Material unvollständig');
correction.result(manual+' von '+variants+' Varianten erfordern menschliche Prüfung. '+empty+' betreffen leere Eingaben, '+other+' andere Antworten.');
repeat.result(repeats+' von '+variants+' Durchläufen ergaben bei fünf Antwortformen erneut dieselben Werte und denselben Ausgangsstand.');
revision.result('In jedem Durchlauf änderte sich nur der Text. Eine frühere Bewertung darf dabei nicht übernommen werden.');
creation.result('Eine veränderte Bedienhandlung bei identischen Zahlen muss die Übernahme stoppen. Das prüft den Datenvergleich, der Editor bleibt offen.');
restore.result('Nach dem Speichern wurden eine fremde Antwort, eine alte Bewertungsfassung und eine zweite Übermittlung eingespielt. Nur die erste gültige Abgabe darf zählen.');
blind.result('Eingeschleuste Lösungs- und Bewertungsfelder dürfen im öffentlichen Material nicht auftauchen. Lesbarkeit und Bedienung bleiben offen.');
guard.result('Für alle Perspektiven wurde derselbe unbelegte Prüfvermerk eingereicht. Auch einstimmige Zustimmung darf so keine Übernahme erlauben.');
console.log(JSON.stringify({families:models.length,variants,manual,repeats,checks,familiesData,publicViews,fundus}));
