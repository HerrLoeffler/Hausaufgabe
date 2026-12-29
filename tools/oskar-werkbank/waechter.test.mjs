import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {distinctHistory, isolated, progress, verifyHistory} from './waechter.mjs';
import {monitor} from './aufsicht.mjs';

const broken = (id, version, badSeeds=[3]) => ({
  id,title:version,subject:'Mathematik',grade:4,action:'Zerlegen',transfer:'Teilen',
  make(seed) {
    return {prompt:'Ergänze die Zahl.',data:{n:seed+4},solution:[seed+4],
      alternative:[seed+4,0],wrong:[0],partial:[badSeeds.includes(seed) ? 0 : 1]};
  },
  gradeAnswer({n},a) {
    if (!Array.isArray(a)) return 0;
    return a[0]===n ? 2 : a[0]===1 ? 1 : 0;
  }
});
function evaluate(models,past=[]) {
  const snapshot = monitor(models).reports;
  return progress(past,monitor(models,distinctHistory(snapshot,past)));
}

test('Bei einer Änderung in Modell B stagniert A nicht. Zwei erfolglose Reparaturen stoppen nur B.',()=>{
  const past = [];
  for (const v of ['eins','zwei','drei']) {
    past.push(evaluate([broken('a','stabil'),broken('b',v)],past));
  }
  assert.equal(past[0].state,'repair');
  assert.equal(past[1].state,'repair');
  assert.equal(past[2].state,'stop');
  assert.deepEqual(past[2].tickets.map(t=>[t.id,t.kind,t.seeds]),[['a','repair',[3]],['b','stop',[3]]]);
  assert.match(past[2].tickets[1].reason,/Teilantwort/);
  assert.equal(past[2].current[0].changed,false);
  const fixed = evaluate([broken('a','stabil'),broken('b','vier',[])],past);
  assert.deepEqual(fixed.current[1].repaired,[3]);
  assert.deepEqual(fixed.tickets.map(t=>t.id),['a']);
});

test('Nur verschiedene Modellversionen zählen. Fehlende und zurückgesetzte Stände führen zu keinem Fehlalarm.',()=>{
  const past = [];
  for (const v of ['eins','eins','zwei','eins']) {
    past.push(evaluate([broken('a',v)],past));
  }
  assert.ok(past.every(row=>row.state==='repair'));
  past.push(progress(past,{error:'Modul unlesbar'}));
  assert.equal(past.at(-1).state,'failed');
  assert.equal(past.at(-1).total,0);
  assert.equal(past.at(-1).tickets[0].id,'lauf');
  const next = evaluate([broken('a','drei',[5])],past);
  assert.deepEqual(next.current[0].repaired,[3]);
  assert.deepEqual(next.current[0].regressed,[5]);
});

test('Isolierter Kindprozess lädt alle zehn Modell- und Bedienwege neu',()=>{
  const result = isolated([]);
  assert.equal(result.error,undefined);
  assert.equal(result.reports.length,10);
  const first = progress([],result);
  assert.equal(first.passed,200);
  assert.equal(first.state,'verify');
  assert.deepEqual(first.tickets,[]);
  assert.deepEqual(isolated([first]),result);
});

test('Lücken, Vertauschungen und nachträgliche Änderungen am Beleg erkennen',()=>{
  function seal(data) {
    return {...data,checksum:createHash('sha256').update(JSON.stringify(data)).digest('hex')};
  }
  const a=seal({number:1,prev:null,state:'repair'});
  const b=seal({number:2,prev:a.checksum,state:'verify'});
  assert.deepEqual(verifyHistory([a,b]),[a,b]);
  for (const altered of [[b],[b,a],[{...a,state:'verify'},b],[a,seal({...b,prev:'?'})]]) {
    assert.throws(()=>verifyHistory(altered), /inkonsistent/);
  }
});

test('Aufruf ohne Auswahl und Ausgabe im Repository werden vor dem Schreiben abgewiesen',()=>{
  for (const flags of [[],['--once','--watch','--out',import.meta.dirname],['--once','--out',import.meta.dirname]]) {
    const run=spawnSync(process.execPath,['waechter.mjs',...flags],{
      cwd:import.meta.dirname,encoding:'utf8',timeout:3000
    });
    assert.equal(run.status,1);
    assert.match(run.stderr,/Versionsverwaltung|privater Ordner/);
  }
});
