import test from 'node:test';
import assert from 'node:assert/strict';
import {recipeFor,trial} from './core.mjs';
import {plans,infer} from './blind.mjs';

const send=(s,op,index,value)=>s.act(s.view().revision,index===undefined?{op}:{op,index,value});
function prepare(s,p) {
  p.bottom.forEach((v,i)=>send(s,'set',i,v));
  p.forecast.flat().forEach((v,i)=>send(s,'predict',i,v));
}
function finish(s,result) {
  send(s,'lamp',0,result.lamp);
  result.edges.forEach((v,i)=>send(s,'edge',i,v));
}

test('20 Geometrien × alle vier Quellen, alle alternativen Messpaare und zwei Reihenfolgen',()=>{
  let count=0;
  const shapes=new Set();
  for(let i=0;i<20;i++) {
    const t=trial(recipeFor(i,0)).view().task;
    const sorted=t.lamps.slice().sort((a,b)=>a-b);
    shapes.add([t.width,...sorted.map(x=>x-sorted[0])].join());
    assert.ok(plans(t).length>=2);
    for(const plan of plans(t)) for(const reverse of [false,true]){
      const p=structuredClone(plan);
      if(reverse){p.bottom.reverse();p.forecast.reverse()}
      const outcomes=new Set();
      for(let source=0;source<4;source++) {
        const r=recipeFor(i,source);
        const s=trial(r);
        assert.deepEqual(t,s.view().task);
        assert.equal(s.grade().points,0);
        prepare(s,p);
        const v=send(s,'measure');
        assert.equal(s.grade().points,3);
        outcomes.add(v.answer.measurement.join());
        const prediction=infer(t,p,v.answer.measurement);
        const resumed=trial(r,JSON.parse(JSON.stringify(s.record())));
        finish(resumed,prediction);
        assert.equal(resumed.grade().points,6);
        assert.equal(prediction.lamp,source);
        assert.notEqual(prediction.edges[0],prediction.edges[1]);
        count++;
      }
      assert.equal(outcomes.size,4);
    }
  }
  assert.equal(shapes.size,20);
  console.log(count,'vollständige Lösungswege');
});

test('Gleiche Folgeantwort, gleiche Messwerte, andere erste Position ohne Trennkraft',()=>{
  for(let i=0;i<20;i++){
    const t=trial(recipeFor(i,0)).view().task;
    const p=plans(t)[0];
    const bad=structuredClone(p);
    // Lowest setting catches just the lowest lamp. A single binary
    // measurement cannot separate the remaining three.
    bad.bottom[0]=t.min;
    bad.forecast[0]=t.lamps.map(x=>Number(x===Math.min(...t.lamps)));
    const codes=t.lamps.map((_,j)=>bad.forecast.map(col=>col[j]).join());
    const source=t.lamps.findIndex((_,j)=>p.forecast[0][j]===bad.forecast[0][j] &&
      codes.filter(code=>code===codes[j]).length>1);
    assert.ok(source>=0);
    const good=trial(recipeFor(i,source)), weak=trial(recipeFor(i,source));
    prepare(good,p);
    prepare(weak,bad);
    const measurement=send(good,'measure').answer.measurement;
    assert.deepEqual(send(weak,'measure').answer.measurement,measurement);
    const result=infer(t,p,measurement);
    finish(good,result);
    finish(weak,result);
    assert.equal(good.grade().points,6);
    assert.equal(weak.grade().points,4);
  }
});

test('Rücknahme, Bindung, veralteter Tab, keine neue Messung oder erfundene Beobachtung',()=>{
  const recipe=recipeFor(0,0),s=trial(recipe);
  const p=plans(s.view().task)[0];
  prepare(s,p);
  const before=s.view();
  send(s,'set',0,before.task.max);
  assert.deepEqual(s.view().answer.forecast[0],[null,null,null,null]);
  assert.deepEqual(send(s,'undo').answer,before.answer);
  assert.throws(()=>s.act(before.revision,{op:'measure'}));
  assert.throws(()=>s.act(s.view().revision,{op:'measure',measurement:[1,1]}));
  const measured=send(s,'measure');
  assert.equal(measured.canUndo,false);
  const reopened=trial(recipe,s.record());
  assert.throws(()=>send(reopened,'undo'));
  assert.throws(()=>send(reopened,'set',0,before.task.min));
  assert.throws(()=>send(reopened,'measure'));
  assert.throws(()=>trial({...recipe,source:1},s.record()));
  assert.throws(()=>send(reopened,'lamp',0,4));
  assert.throws(()=>send(reopened,'lamp',0,'0'));
  assert.deepEqual(reopened.view(),measured);
  const prediction=infer(before.task,p,measured.answer.measurement);
  finish(reopened,prediction);
  send(reopened,'lamp',0,1);
  assert.equal(reopened.grade().points,3);
  assert.deepEqual(reopened.view().answer.edges,[null,null]);
  assert.equal(trial(recipe,reopened.record()).grade().points,3);
  send(reopened,'undo');
  assert.equal(reopened.grade().points,6);
});

test('Ungeeignete Geometrie, Grenzwerte und nur geratene bzw. zufällige Antworten',()=>{
  let seed=485;
  const pick=n=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)%n);
  const r=recipeFor(0,0);
  for(const patch of [{width:1},{source:4},{lamps:[41,41,43,47]},{sensor:47},
                      {lamps:[41,47,53,59]},{lamps:[1,3,5,7],sensor:4}])
    assert.throws(()=>trial({...r,...patch}));
  for(let i=0;i<20;i++){
    const s=trial(recipeFor(i,0)), t=s.view().task;
    assert.throws(()=>send(s,'set',0,t.min-1));
    assert.throws(()=>send(s,'set',0,t.max+1));
    assert.throws(()=>send(s,'measure'));
    const p=plans(t)[0];
    prepare(s,{...p,forecast:[[1,1,1,1],[0,0,0,0]]});
    send(s,'measure');send(s,'lamp',0,0);
    assert.equal(s.grade().points,0);
    for(let n=0;n<100;n++) {
      const session=trial(recipeFor(i,pick(4)));
      const a=t.min+pick(t.max-t.min+1);
      const b=t.min+(a-t.min+1+pick(t.max-t.min))%(t.max-t.min+1);
      prepare(session,{bottom:[a,b],forecast:Array.from({length:8},()=>pick(65536)>>15)});
      send(session,'measure');
      finish(session,{lamp:pick(4),edges:[pick(100),pick(100)]});
      assert.ok(session.grade().points<6);
    }
  }
});

test('Schwacher Plan mit eindeutigem Einzelergebnis behält den Schlusspunkt',()=>{
  const s=trial(recipeFor(0,0));
  const p={bottom:[43,45],forecast:[[1,0,0,0],[0,1,0,1]]};
  prepare(s,p);
  const measured=send(s,'measure').answer.measurement;
  assert.deepEqual(measured,[1,0]);
  finish(s,infer(s.view().task,p,measured));
  assert.equal(s.grade().design,false);
  assert.equal(s.grade().points,5);
});

import {draft} from './author.mjs';
test('Entwurf ändern, neu lösen, zurücknehmen und unvereinbare Wünsche abfangen',()=>{
  const initialRecipe=recipeFor(17,2);
  const doc=draft(initialRecipe);
  const initial=doc.preview();
  const first=trial(initialRecipe);
  prepare(first,plans(initial)[0]);
  const simpler=doc.command('Mach es einfacher');
  assert.ok(simpler.max-simpler.min<initial.max-initial.min);
  assert.throws(()=>trial(doc.snapshot(),first.record()),/Versuchsfassung/);
  const other=doc.command('Andere Zahlen');
  assert.notDeepEqual(other,simpler);
  const edited=doc.edit({sensor:other.sensor+2});
  const s=trial(doc.snapshot());
  const plan=plans(edited)[0];
  prepare(s,plan);
  finish(s,infer(edited,plan,send(s,'measure').answer.measurement));
  assert.equal(s.grade().points,6);
  for(const wish of ['Tausche das Bild aus','Bild entfernen','Mach daraus etwas mit Katzen'])
    assert.throws(()=>doc.command(wish),/Messgeometrie/);
  assert.throws(()=>doc.edit({lamps:[41,41,43,47]}));
  assert.throws(()=>doc.edit({source:0}));
  assert.deepEqual(doc.preview(),edited);
  assert.deepEqual(doc.command('Rückgängig'),other);
  assert.deepEqual(doc.command('Rückgängig'),simpler);
  assert.deepEqual(doc.command('Rückgängig'),initial);
  assert.deepEqual(trial(doc.snapshot(),first.record()).view(),first.view());
});
