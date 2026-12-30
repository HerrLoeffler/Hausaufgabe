// OSKAR-0b9f576c. Der Controller liefert revisionsgebundene Belege aus seinen
// Prüfwegen. Ausgaben der acht Rollen sind Hinweise und keine solchen Belege.
// Browser und Controller können denselben Befund darstellen. Kein Schreibrecht.
const text = x => typeof x === 'string' && x.trim().length > 0;
const record = x => x !== null && typeof x === 'object' && !Array.isArray(x)
  && [null, Object.prototype].includes(Object.getPrototypeOf(x));
const items = x => Array.isArray(x) ? x : [];
const normalized = s => s.normalize('NFC').trim().replace(/\s+/gu, ' ').toLowerCase();

export const perspectives = Object.freeze([
  ['teacher', 'Lehrkraft', 'Erkenne ich Lernziel, Zeitbedarf und Bewertungsmaßstab sofort?',
    'Eine Lehrkraft soll ohne Zusatzhilfe das Lernziel benennen und die Punkte erklären.', 'teacher-trial', 'goal time rubric'],
  ['student', 'Schülerperspektive', 'Gelingt der Einstieg ohne Erklärung oder Lösungshinweis?',
    'Eine unabhängige Person probiert nur die öffentliche Ansicht und gibt eine eigene Antwort ab.', 'blind-trial', 'publicOnly firstStep ownAnswer'],
  ['create', 'Remy · Erstellung', 'Erhält Remy die Denkhandlung, Darstellung und Bewertung?',
    'Den Entwurf nativ in Remy übernehmen und alle Inhalte nach dem Öffnen vergleichen.', 'remy-import', 'native materials values text language points'],
  ['revise', 'Remy und Emmi · Änderung', 'Ändern sich Lösung und Punkte mit dem Entwurf und funktioniert Zurücknehmen?',
    'Wert und Text ändern, neu korrigieren, zurücknehmen und mit dem Ausgang vergleichen.', 'editor-replay', 'edit recompute invalidate undo'],
  ['feasible', 'Machbarkeit', 'Funktioniert das Verfahren wiederholt mit bekannten und unbekannten Formaten?',
    'Die Werkbank wiederholt durchlaufen und zwei bislang unbekannte Grenzfälle prüfen.', 'regression', 'baseline repeat unseen'],
  ['exam', 'Testeignung', 'Belegt die Antwort die Denkhandlung oder reicht Raten?',
    'Die Interaktion weglassen und eine plausible Fehlstrategie mit einer guten Antwort vergleichen.', 'exam-review', 'diagnostic noShortcut noGuess'],
  ['level', 'Niveau', 'Passt die Schwierigkeit zur Zielgruppe und bleibt die Sprache fair?',
    'Leselast und fachliche Schwierigkeit getrennt an der Zielgruppe prüfen.', 'level-review', 'target reading difficulty'],
  ['adapt', 'Anpassbarkeit', 'Bleiben Bild, Text, Sprache, Werte und Punkte bei Änderungen konsistent?',
    'Material, Sprache, Punktzahl und Schwierigkeit einzeln ändern und alle Abhängigkeiten prüfen.', 'variation-replay', 'image text language values points difficulty'],
  ['transfer', 'Übertragbarkeit', 'Ist die Methode auch in einem anderen Fach brauchbar und eine echte Lücke?',
    'Denkhandlung und Antwortbeleg mit Fundus und verworfenen Ideen vergleichen. Ein anderes Fach gegenprüfen.', 'transfer-review', 'otherSubject catalog rejected newMethod'],
  ['correction', 'Wilma · Korrektur', 'Sind alternative, teilweise richtige und unklare Antworten fair behandelt?',
    'Eine synthetische Abgabe zweimal senden und mit einer unabhängigen Korrektur vergleichen. Freitext offenlassen.', 'wilma-replay', 'submission exactlyOnce independent empty wrong partial alternative manual'],
  ['restore', 'Speichern und Fortsetzen', 'Bleiben Antwort und Bewertungsfassung nach einem Abbruch zusammen?',
    'Speichern, abbrechen und auf einem zweiten Gerät öffnen. Alte und fremde Antworten abweisen.', 'resume-replay', 'isolation restart device revision'],
  ['input', 'Bedienung', 'Funktioniert es auf kleinen Geräten mit Touch und Tastatur ohne Farb- oder Zeitdruck?',
    'Dieselbe Eingabe auf kleinem Bildschirm per Touch und Tastatur ohne Farben und Zeitdruck prüfen.', 'device-trial', 'small touch keyboard noColor noSpeed'],
  ['subject', 'Fachprüfung', 'Trennen die Daten die richtige Erklärung von einer plausiblen Alternative?',
    'Eine unabhängige Fachperson prüft zwei konkurrierende Erklärungen anhand der verfügbaren Daten.', 'subject-review', 'independent facts discrimination']
].map(([id,label,question,next,source,keys]) => Object.freeze({
  id,label,question,next,source,checks:Object.freeze(keys.split(' '))
})));

function rowFor(p, entries, receipts) {
  const relevant = entries.filter(e => e.id === p.id);
  const base = {id:p.id, label:p.label, question:p.question, status:'open',
    example:'Für diese Fassung fehlt der Nachweis.', next:p.next};
  // Widersprüche nie durch Reihenfolge oder Mehrheitsvotum auflösen.
  const failure = relevant.find(e => e.passed === false || (record(e.checks) &&
    p.checks.some(key => Object.hasOwn(e.checks,key) && e.checks[key] === false)));
  if (failure) return {...base, status:'fail', example:text(failure.example) ? failure.example : 'Gegenprobe fehlgeschlagen.',
    next:text(failure.next) ? failure.next : p.next};
  if (!relevant.length || !relevant.every(e => e.source === p.source && e.passed === true &&
    text(e.receipt) && receipts.get(e.receipt).size === 1 && text(e.example) && text(e.next) &&
    record(e.checks) && p.checks.every(k => Object.hasOwn(e.checks,k) && e.checks[k] === true) &&
    Object.values(e.checks).every(v => v === true))) return base;
  return {...base, status:'pass', example:relevant[0].example, next:relevant[0].next};
}

// revision ist der vollständige Controller-Schlüssel für den geprüften Stand.
// history protokolliert ausschließlich tatsächlich abgeschlossene Reparaturversuche
// in derselben Entwicklungslinie: {id, revision, passed}. Wiederholungen zählen einmal.
export function evaluate(input = {}) {
  const {revision, evidence = [], history = []} = record(input) ? input : {};
  const entries = items(evidence).filter(e => text(revision) && record(e) && e.revision === revision);
  const receipts = new Map();
  for (const e of entries) {
    if (!receipts.has(e.receipt)) receipts.set(e.receipt,new Set());
    receipts.get(e.receipt).add(e.id);
  }
  const rows = perspectives.map(p => rowFor(p,entries,receipts));
  const failures = rows.filter(r => r.status === 'fail');
  const parked = failures.find(f => new Set(items(history).filter(h => record(h) && h.id === f.id &&
    text(h.revision) && h.passed === false).map(h => h.revision)).size >= 2);
  const missing = rows.find(r => r.status === 'open');
  const status = parked ? 'park' : failures.length ? 'repair' : missing ? 'open' : 'review';
  const finding = parked ? {...parked, next:'Nach zwei erfolglosen Reparaturen offenlassen und die nächste Lücke bearbeiten.'}
    : failures[0] ?? missing ?? {id:'human', label:'Entscheidung der Lehrkraft',
      example:'Für diese Fassung liegen die Prüfbelege vor.', next:'Belege ansehen und ausdrücklich entscheiden.'};
  return {status,rows,finding,passed:rows.filter(r=>r.status==='pass').length,total:rows.length,
    readyForReview:status === 'review', release:false};
}

// Nur vom Controller gelieferte, öffentliche Werkbankdaten entgegennehmen.
// Vor dem blinden Durchlauf verbleibende bekannte interne Metadaten entfernen.
const internal = new Set(('solution answer alternative partial wrong rubric checks score correct expected teacher ' +
  'points exampleid sceneid __proto__ constructor prototype').split(' '));
function strip(value) {
  if (Array.isArray(value)) return value.map(strip);
  if (!record(value)) return value;
  return Object.fromEntries(Object.entries(value).filter(([k]) => !internal.has(normalized(k)))
    .map(([k,v]) => [k,strip(v)]));
}
export function studentView(open) {
  if (!record(open) || !text(open.prompt) || !record(open.data)) return null;
  return {prompt:open.prompt, data:strip(open.data)};
}

// Eine Familiensignatur allein trennt keine Startwerte. Die gespeicherte Kopie
// des gesamten Entwurfs bindet auch reine Textänderungen an eine neue Prüfung.
// Nur für interne JSON-Daten des Controllers. Keine Antwort im Prüfschlüssel.
function canonical(x) {
  if (Array.isArray(x)) {
    if (Object.keys(x).length!==x.length) throw new TypeError('Kein vollständiges Array');
    return Array.from(x,canonical);
  }
  if (record(x)) return Object.fromEntries(Object.keys(x).sort().map(k => [k, canonical(x[k])]));
  if (x === null || typeof x === 'boolean' || typeof x === 'string' || Number.isFinite(x)) return x;
  throw new TypeError('Kein JSON-Wert');
}
function same(a,b) { return JSON.stringify(canonical(a)) === JSON.stringify(canonical(b)); }
function draftOK(d) {
  return record(d) && text(d.id) && Number.isSafeInteger(d.seed) && d.seed >= 0 &&
    text(d.revision) && text(d.prompt) && record(d.data) && text(d.action) &&
    record(d.rubric) && Object.keys(d.rubric).length > 0 && Array.isArray(d.assets);
}

// Fehlversuche liefern genau die erste verletzte Bedingung, für den Gegenversuch
// auf derselben Fassung. Ein technischer Erfolg ist kein Fach- oder Gerätenachweis.
export function inspectVariant(input) {
  const {source,restored,scoredDraft,scores,expected} = record(input) ? input : {};
  const fail = (id, field) => ({status:'fail', id, field});
  if (!draftOK(source) || !draftOK(restored)) return fail('create','draft');
  try {
    for (const key of new Set([...Object.keys(source), ...Object.keys(restored)])) {
      if (!Object.hasOwn(source,key) || !Object.hasOwn(restored,key) || !same(source[key],restored[key]))
        return {...fail('create',key),loss:firstLoss(source,restored)};
    }
    if (!draftOK(scoredDraft) || !same(source,scoredDraft)) return fail('revise','scoredDraft');
  } catch { return fail('create','json'); }
  if (!record(scores) || !record(expected)) return fail('correction','missing');
  const manual = [];
  for (const key of ['solution','alternative','wrong','blank','partial']) {
    const score = scores[key], target = expected[key];
    if (!Object.hasOwn(scores,key) || !Object.hasOwn(expected,key) || !Number.isFinite(target) || target < 0 ||
        !record(score) || score.revision !== source.revision || score.seed !== source.seed || score.id !== source.id ||
        !Number.isFinite(score.max) || score.max <= 0 || target > score.max ||
        score.max !== scores.solution.max || (score.points !== null && score.points !== target)) return fail('correction',key);
    if (score.points === null) manual.push(key);
  }
  if (expected.solution !== scores.solution.max || expected.alternative !== expected.solution ||
      expected.blank !== 0 || expected.wrong !== 0 || expected.partial <= 0 || expected.partial >= expected.solution)
    return fail('correction','expectations');
  return {status:manual.length ? 'manual' : 'checked', manual};
}

// Ein Entwurf kann auf mehreren Geräten geöffnet werden. Ein gespeicherter
// Versionsstand gehört immer zum selben synthetischen Versuch. Die Ablage muss
// die gewählte Änderung atomar gegen die letzte sequenzielle Version schreiben.
export function replayAttempt(scope, events) {
  const keys = ['attempt','student','revision','rubric'];
  if (!record(scope) || !keys.every(k => text(scope[k])) || !Array.isArray(events)) return null;
  let state = {...Object.fromEntries(keys.map(k => [k,scope[k]])), seq:0, answer:null, submitted:false};
  for (const e of events) {
    if (state.submitted) break;
    if (!record(e) || !keys.every(k => e[k] === scope[k]) ||
        !['save','submit'].includes(e.op) || e.base !== state.seq ||
        !Object.hasOwn(e,'answer')) continue;
    try {
      state = {...state,seq:state.seq+1,answer:canonical(e.answer),submitted:e.op === 'submit'};
    } catch { /* Nicht speicherbare Eingaben dürfen den letzten Stand nicht verdrängen. */ }
  }
  return state;
}

// Der dokumentierte Übernahmetest lieferte nur „rubric“. Hier bleibt auch der
// kleinste Verlust sichtbar, ohne echte Antworten oder Inhalte weiterzugeben.
export function firstLoss(original, copy) {
  function compare(a,b,fields) {
    if (Object.is(a,b)) return null
    if (!a || !b || typeof a!=='object' || typeof b!=='object' ||
        Array.isArray(a)!==Array.isArray(b)) return fields
    for(const k of new Set([...Object.keys(a),...Object.keys(b)])) {
      const current=[...fields,k]
      if (!Object.hasOwn(a,k)||!Object.hasOwn(b,k)) return current
      const change=compare(a[k],b[k],current)
      if(change) return change
    }
    return null
  }
  try {
    const changed=compare(canonical(original),canonical(copy),[])
    return changed ? {status:'changed',fields:changed} : {status:'intact',fields:[]}
  }catch{return {status:'invalid',fields:[]}}
}
