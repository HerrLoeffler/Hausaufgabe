import test from 'node:test';
import assert from 'node:assert/strict';
import {inspect, monitor} from './aufsicht.mjs';

const fixture = {
  id: 'summe', title: 'Zerlegen', action: 'Zwei Teile bestimmen',
  subject: 'Mathematik', grade: 4, transfer: 'Bestände aufteilen',
  make(seed) {
    const n = seed + 5;
    return {
      prompt: 'Zerlege die Zahl in zwei positive Summanden.', data: {n},
      solution: [1, n-1], alternative: [2, n-2], wrong: [-1, -1], partial: [1],
    };
  },
  gradeAnswer({n}, a) {
    if (!Array.isArray(a) || !a.length || a.some(x => !Number.isInteger(x) || x <= 0)) return 0;
    if (a.length === 1 && a[0] < n) return 1;
    return a.length === 2 && a[0] + a[1] === n ? 2 : 0;
  }
};

const change = (f, id='probe') => ({
  ...fixture, id,
  make(seed) {
    const v = fixture.make(seed);
    f(v, seed);
    return v;
  }
});

test('20 Varianten, reproduzierbarer Nachweis und getrennte nächste Prüfung', () => {
  const report = inspect(fixture);
  assert.equal(report.passed, 20);
  assert.equal(report.total, 20);
  assert.deepEqual(report.issues, []);
  assert.deepEqual(inspect(fixture), report);
  assert.notEqual(inspect(change(v => {v.prompt += ' Rechne.'}, fixture.id)).signature, report.signature);
  assert.equal(monitor([fixture]).actions[0].kind, 'verify');
});

test('Teilpunkte, alternative Lösungen, falsche und leere Antworten werden getrennt geprüft', () => {
  const model = change((v, i) => {
    if (i === 0) v.partial = v.wrong;
    if (i === 1) v.alternative = [2, 1];
    if (i === 2) v.wrong = v.solution;
    if (i === 3) v.alternative = [...v.solution];
    if (i === 4) v.solution = [0];
  });
  const result = monitor([model]);
  assert.equal(result.reports[0].passed, 15);
  assert.deepEqual(result.actions[0].seeds, [0,1,2,3,4]);
  for (const empty of [null, undefined, '', [], {}]) {
    const permissive = {...fixture, gradeAnswer: (d, a) =>
      JSON.stringify(a) === JSON.stringify(empty) ? 1 : fixture.gradeAnswer(d,a)};
    assert.equal(inspect(permissive).passed, 0);
  }
});

test('Öffentliche Lösungsfelder auch verschachtelt erkennen, keine Daten im Befund', () => {
  const model = change((v,i) => {
    if (i === 3) v.data.items = [{correctAnswer: 'vertraulich'}];
    if (i === 4) v.data['Lösung'] = 'vertraulich';
    if (i === 5) v.data.options = [{is_correct:true}];
    if (i === 6) throw Error('vertraulich');
  });
  const result = monitor([model, fixture]);
  assert.doesNotMatch(JSON.stringify(result), /vertraulich/);
  assert.equal(result.reports[0].passed, 16);
  assert.equal(result.reports[1].passed, 20);
});

test('Ein bloßer Wechsel der ID zählt nicht als neue Aufgabe', () => {
  const copies = change((v,i) => {
    Object.assign(v, fixture.make(0));
    v.data.id = i;
    v.data.seed = i;
  });
  assert.equal(inspect(copies).passed, 1);
});

test('Verlust beim Speichern, wechselnde Fassungen und Nebenwirkungen blockieren', () => {
  const broken = change((v,i) => {
    if (i === 0) v.data.n = NaN;
    if (i === 1) v.data.x = undefined;
    if (i === 2) v.data.label = new Set([1]);
    if (i === 3) v.data.self = v.data;
  });
  assert.equal(inspect(broken).passed, 16);
  let count = 0;
  assert.equal(inspect(change(v => {v.data.counter=++count})).passed, 0);
  const impure = {...fixture, gradeAnswer(d,a){d.changed = true; return fixture.gradeAnswer(d,a)}};
  assert.equal(inspect(impure).passed, 0);
});

test('Nach zwei unveränderten Nacharbeiten gezielt stoppen, neue Fehler und Verbesserungen unterscheiden', () => {
  const broken = change((v,i) => {if (i === 7) v.partial = v.solution});
  const first = monitor([broken, fixture]);
  assert.equal(first.actions[0].kind, 'repair');
  assert.match(first.actions[0].reason, /Teil/);
  const second = monitor([fixture, broken], [first]);
  assert.equal(second.actions[1].kind, 'repair');
  const third = monitor([broken, fixture], JSON.parse(JSON.stringify([first,second])));
  assert.deepEqual(third.actions.map(a=>a.kind), ['stop', 'verify']);
  assert.deepEqual(third.actions[0].seeds, [7]);
  const changed = change((v,i) => {if (i === 9) v.partial = v.solution});
  assert.equal(monitor([changed], [first,second]).actions[0].kind, 'repair');
  assert.equal(monitor([{...fixture,id:broken.id}], [first,second]).actions[0].kind, 'verify');
});

test('Doppelte Kennungen und fehlerhafte Zuordnungen ablehnen', () => {
  assert.throws(() => monitor([fixture, fixture]), /Kennung/);
  assert.throws(() => monitor([{...fixture, id:' '}]), /Kennung/);
});

test('Kosmetische Änderungen setzen den Zähler einer ungelösten Reparatur nicht zurück', () => {
  const fail = (prompt) => change(v => {v.prompt = prompt; v.wrong = v.solution});
  const one = monitor([fail('A')]);
  const two = monitor([fail('B')], [one]);
  const three = monitor([fail('C')], [one,two]);
  assert.equal(three.actions[0].kind, 'stop');
  assert.notEqual(three.reports[0].signature, one.reports[0].signature);
});

test('Auch ein aufgebautes, aber nicht ausgefülltes Formular bleibt ohne Punkte', () => {
  const model = {...fixture, gradeAnswer: (d,a) =>
    Array.isArray(a) && a.length === 2 && a.every(x => x == null) ? 1 : fixture.gradeAnswer(d,a)};
  assert.equal(inspect(model).passed, 0);
});

test('Zehn Familien und 200 technische Fälle im gemeinsamen Lauf, kein Freigabestatus', async () => {
  const {models: probe} = await import('./probe.mjs');
  const {models: raum} = await import('./raum.mjs');
  const models = [...probe,...raum];
  const run = monitor(models);
  assert.equal(run.reports.length, 10);
  assert.equal(new Set(models.map(m => m.action)).size,10);
  for (const [i, report] of run.reports.entries()) {
    assert.equal(report.passed, 20, report.id + ': ' + run.actions[i].reason);
    assert.equal(run.actions[i].kind, 'verify');
  }
  assert.equal(new Set(run.reports.map(r => r.signature)).size,10);
});
