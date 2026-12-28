// OSKAR-0b9f576c. Nur technische Eingangsprüfung mit synthetischen Antworten.
// Die Fallbeispiele kommen vom Modell. Sie ersetzen keine unabhängige Fachprüfung.
import {createHash} from 'node:crypto';
import {isDeepStrictEqual as equal} from 'node:util';

const total = 20;
const probes = [
  ['solution', 'Musterlösung', 2],
  ['alternative', 'Alternativlösung', 2],
  ['partial', 'Teilantwort', 1],
  ['wrong', 'Falschantwort', 0]
];
const keyName = name => name.toLowerCase().normalize('NFD').replace(/[^a-z]/g,'');
const hidden = /^(?:is|has|expected|right|correct|model|sample|valid|target|true)?(?:solution|answer|result|correct|expected|correctness|losung|loesung|musterlosung|musterloesung|richtig|antwort|sollwert|alternative|partial|wrong|score|rubric|grading|losungsschlussel|loesungsschluessel)s?(?:key|index|indices|value|ids?|text|flag|map|options?|choices?|answers?)?$/;
// An untouched form can still have keys, empty fields and nested rows.
function blankForm(value) {
  if (typeof value === 'string') return '';
  if (Array.isArray(value)) return value.map(blankForm);
  if (!value || typeof value !== 'object') return null;
  return Object.fromEntries(Object.keys(value).map(k => [k,blankForm(value[k])]));
}

// Public-data field screen. Deliberately makes no claim to detect hints in prose.
function containsKey(value) {
  return !!value && typeof value === 'object' &&
    Object.entries(value).some(([k,v]) => hidden.test(keyName(k)) || containsKey(v));
}

// Ignore bookkeeping fields and object key order when counting distinct cases.
function content(value) {
  if (Array.isArray(value)) return value.map(content);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.keys(value).sort()
    .filter(k => !/^(?:id|seed|variant|variante|revision|version|timestamp|createdat)$/.test(keyName(k)))
    .map(k => [k,content(value[k])]));
}

function checkAnswer(model, data, answer, expected, label, issue) {
  const d = structuredClone(data);
  const a = structuredClone(answer);
  try {
    const score = model.gradeAnswer(d,a);
    if (score !== expected) issue(label + ' muss ' + expected + ' von 2 Punkten erhalten.');
    if (!equal(d,data) || !equal(a,answer)) issue('Bewertung darf Aufgabendaten und Eingaben nicht verändern.');
  } catch {
    // Never echo exception text, answers or private solution data in the report.
    issue('Bewertung für ' + label + ' bricht ab.');
  }
}

export function inspect(model, solve) {
  const {id,title,subject,grade,action,transfer} = model;
  const digest = createHash('sha256').update(JSON.stringify([
    id,title,subject,grade,action,transfer,String(model.make),String(model.gradeAnswer),String(model.reviewReason),typeof solve==="function"
  ]));
  const issues = [];
  const seen = new Set();
  let passed = 0, solved = 0;
  for (let seed = 0; seed < total; seed++) {
    const reasons = new Set();
    const issue = reason => reasons.add(reason);
    let step = 'Erzeugung';
    try {
      const original = model.make(seed);
      step = 'Speichern oder Wiederöffnen';
      const serialized = JSON.stringify(original);
      const variant = JSON.parse(serialized);
      digest.update(JSON.stringify([seed,serialized]));
      if (!equal(variant,original)) issue('Datenverlust beim Speichern oder Wiederöffnen beheben.');
      step = 'Wiederholung';
      if (!equal(model.make(seed),variant)) issue('Dieselbe Startzahl muss dieselbe Variante erzeugen.');
      step = 'Prüfung der Aufgabendaten';
      const {prompt,data} = variant;
      if (typeof prompt !== 'string' || !prompt.trim()) issue('Eine konkrete Aufgabenstellung ergänzen.');
      if (!data || typeof data !== 'object' || !Object.keys(data).length) issue('Sichtbare Aufgabendaten ergänzen.');
      if (containsKey(data)) issue('Lösungsfelder aus den öffentlichen Daten entfernen.');
      const fingerprint = JSON.stringify(content(data));
      if (seen.has(fingerprint)) issue('Andere Aufgabendaten erzeugen. Eine neue Kennung genügt nicht.');
      seen.add(fingerprint);
      if (equal(variant.solution,variant.alternative)) issue('Eine unterscheidbare zweite gültige Eingabe ergänzen.');
      step = 'Antwortprüfung';
      for (const [field,label,points] of probes) {
        if (variant[field] == null) issue(label + ' als Prüffall ergänzen.');
        else checkAnswer(model,data,variant[field],points,label,issue);
      }
      for (const blank of [null,undefined,'','  ',{},[],blankForm(variant.solution)]) {
        checkAnswer(model,data,blank,0,'Leere Eingabe',issue);
      }
      if(typeof solve==='function'){
        step='Gegenprobe nur aus sichtbarem Material';
        const chosen=solve({id,prompt,data:structuredClone(data)});
        const accepted=chosen!=null && !model.reviewReason?.(data,chosen) &&
          model.gradeAnswer(structuredClone(data),structuredClone(chosen))===2;
        if(!accepted)issue('Gegenprobe abweichend. Auftrag, Lösung und Alternativen nachprüfen.');
        else solved++;
      }
      // A repeated answer after other attempts must not inherit their score.
      checkAnswer(model,data,variant.solution,2,'Wiederholte Musterlösung',issue);
    } catch {
      issue(step + ' für diese Startzahl reparieren.');
    }
    if (reasons.size === 0) passed++;
    else for (const reason of reasons) issues.push({seed,reason});
  }
  const signature = digest.update(JSON.stringify(issues)).digest('hex');
  return {id,passed,total,issues,signature,...(typeof solve==="function"?{solved}:{})};
}

export function monitor(models, previous = [], solve) {
  const ids = new Set();
  const reports = models.map(model => {
    if (typeof model?.id !== 'string' || !model.id.trim() || ids.has(model.id)) {
      throw new Error('Jedes Modell benötigt eine eindeutige Kennung.');
    }
    ids.add(model.id);
    return inspect(model,solve);
  });
  const actions = reports.map(({id,issues}) => {
    if (!issues.length) {
      return {id,kind:'verify',seeds:[],reason:'Technische Stichproben bestanden. Fachprüfung, Bearbeitung, Schüleransicht und Abgabe separat belegen.'};
    }
    // Same failing cases after two repairs. Wording changes must not restart this count.
    const stalled = previous.length >= 2 && previous.slice(-2).every(round =>
      equal(round?.reports?.find(report => report.id === id)?.issues,issues));
    const seeds = [...new Set(issues.map(issue => issue.seed))];
    const reason = [...new Set(issues.map(issue => issue.reason))].join(' ');
    return {
      id, kind: stalled ? 'stop' : 'repair', seeds,
      reason: stalled ? 'Zwei Nachprüfungen ohne Fortschritt. Automatik anhalten und Ursache untersuchen. ' + reason : reason
    };
  });
  return {reports,actions};
}
