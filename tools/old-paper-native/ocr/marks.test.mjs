import test from 'node:test';
import assert from 'node:assert/strict';
import {readPage,analyze,reconcile} from './marks.mjs';
function structured(...content){
  const lines=content.map(([text,y,x=.08])=>({text,x,y,w:.3,h:.018,confidence:.92}));
  return analyze([{page:1,lines}]);
}
const simple=structured(['5 Punkte',.05],['1. Wortarten',.2],['/ 2',.2,.7],['2. Leseverständnis (3 P)',.4]);
test('question totals, explicit marks, space after slash and decimal comma',()=>{
  assert.equal(simple.totalPoints,5);
  assert.equal(reconcile(simple,simple).totalMatches,true);
  assert.equal(structured(['Aufgabe 8 Mathe / 1,5',.1]).totalPoints,1.5);
});
test('subtasks are counted exactly once',()=>{
  const p=structured(['4. Zeichne je 1,5 Punkte',.1],['a)',.2],['/1,5',.2,.8],['b)',.3],['/1,5',.3,.8]);
  assert.equal(p.totalPoints,3);
  assert.equal(p.tasks[0].id,'4');
});
test('missing subtask marks are not silently zeroed',()=>{
  const p=structured(['1. Zeichne',.1],['a)',.2],['/1,5',.2,.8],['b)',.3]);
  assert.equal(p.totalPoints,null);
});
test('same sum with different allocations conflicts',()=>{
  const reversed=structured(['1. Wortarten (3 P)',.2],['2. Text /2',.3]);
  const m=reconcile(simple,reversed);
  assert.equal(m.totalPoints,null);assert.ok(m.tasks.every(t=>t.status==='conflict'));
});
test('missing key is always reviewable',()=>{
  const m=reconcile(simple);assert.equal(m.totalPoints,5);assert.ok(m.tasks.every(t=>t.status==='review'));
});
test('duplicate task IDs block totals',()=>{
  const p=structured(['3. Frage /2',.2],['3. Frage /3',.3]);
  assert.equal(p.totalPoints,null);
});
test('incomplete paper blocks full total even if key contains extra marks',()=>{
  const m=reconcile(structured(['1. Frage /2',.2]),simple);
  assert.equal(m.totalPoints,null);
});
test('contradictory total not accepted',()=>{
  const p=structured(['7 Punkte',.05],['1. Frage /2',.2],['2. Frage /3',.3]);
  assert.equal(reconcile(p,simple).totalMatches,false);
});
test('unreadable paper remains open',()=>{
  assert.equal(reconcile(analyze([])).totalPoints,null);
});
test('Tesseract 15 is not reinterpreted as /5 without positive slash evidence',()=>{
  const tsv='1\t1\t0\t0\t0\t0\t0\t0\t80\t30\t-1\t\n4\t1\t1\t1\t1\t0\t0\t0\t45\t30\t-1\t\n5\t1\t1\t1\t1\t1\t0\t0\t45\t30\t98\t15';
  const create=(slope)=>{
    const g=new Uint8Array(80*30).fill(255);
    for(let i=0;i<30;i++)g[80*i+Math.round(13-i*slope)]=0;
    return g;
  };
  assert.equal(readPage(1,tsv,create(.32)).lines[0].slashValue,5);
  assert.equal(readPage(1,tsv,create(0)).lines[0].slashValue,undefined);
  assert.throws(()=>readPage(1,tsv,new Uint8Array(78)),/Seitenmaße/);
});
test('German heading accepted with colon, references to per-item rules ignored',()=>{
  const p=structured(['Aufgabe 15: Text (5 Punkte)',.1],['Aufgabe 15: je 1 P pro Wort.',.7]);
  assert.equal(p.tasks.length,1);assert.equal(p.totalPoints,5);
});
