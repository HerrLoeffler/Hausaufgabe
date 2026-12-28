import test from 'node:test';
import assert from 'node:assert/strict';
import {lookup,comparePath,contrast,scan} from './abgleich.mjs';
import {models as raum} from '../raum.mjs';
import {models as probe} from '../probe.mjs';
import versuch from '../teamdienst/versuch.cjs';
import inventory from './inventar.json' with {type:'json'};

test('Alle 124 Spielnummern sind genau einem Beobachtungsschwerpunkt zugeordnet',()=>{
  const keys=new Set();
  for(let n=1;n<=124;n++){
    const item=lookup(n);keys.add(item.key);
    assert.ok(item.transfer);
  }
  assert.equal(keys.size,12);
  assert.throws(()=>lookup(125));
  assert.equal(inventory.techniques.flatMap(t=>t.numbers).length,124);
  assert.deepEqual([...raum,...probe].map(x=>x.id),inventory.studio);
});
test('Bereits gekoppelte Handlungsfolgen zurückstellen, andere fachlich prüfen',()=>{
  for(const path of inventory.links)assert.equal(comparePath(path).status,'reject');
  const other=['net','cut','projection'];
  assert.equal(comparePath(other).status,'review');
  assert.equal(comparePath(other,[other]).status,'reject');
});
test('Dekorative, vorzeitig bewertete oder instabile Eingriffe nicht als Nachweis zählen',()=>{
  const run=(reading,points)=>(actions)=>({reading:reading(actions[0]),points:actions.length>1?points(actions[0]):null,complete:actions.length>1});
  assert.equal(contrast(run(x=>x,()=>1),1,2,[7]).status,'review');
  assert.equal(contrast(run(()=>1,x=>x),1,2,[7]).status,'review');
  assert.equal(contrast(()=>({reading:0,points:3,complete:true}),1,2,[7]).status,'review');
  let i=0;
  assert.equal(contrast(run(()=>i++,x=>x),1,2,[7]).status,'review');
});
test('20 Varianten. Bei gleicher Folgeantwort zählt nur ein belegter Ausschluss. Beide Achsen und negative Wirkrichtungen prüfen.',()=>{
  const cases=[
    {xA:2,xB:-3,yA:1,yB:1},
    {xA:-2,xB:-2,yA:-3,yB:1}
  ];
  for(const params of cases)for(let seed=0;seed<20;seed++){
    const recipe={x:'Kanal X',y:'Kanal Y',measure:'Anzeige',baseline:60,...params};
    const run=actions=>versuch.run(recipe,seed,actions);
    const {start,models,transfer}=versuch.make(recipe,seed);
    const axis=params.xA===params.xB?'y':'x';
    const control=axis==='x'?'y':'x';
    const move=k=>({op:'experiment',x:start.x,y:start.y,[k]:start[k]+1});
    const reading=run([move(axis)]).reading;
    const retained=models.findIndex(m=>start.value+m[axis]===reading);
    const expected=start.value+models[retained].x*(transfer.x-start.x)+models[retained].y*(transfer.y-start.y);
    const follow=[{op:'exclude',model:1-retained},{op:'predict',value:expected}];
    const verdict=contrast(run,move(axis),move(control),follow);
    assert.deepEqual(verdict,{status:'contrast',points:[3,1],release:false});
  }
});
test('Privater Quellenabgleich aus lokalem Spielprojekt ohne Codeausführung',{skip:!process.env.OSKAR_GAME_OUTPUTS},()=>{
  assert.deepEqual(scan(process.env.OSKAR_GAME_OUTPUTS),{
    numberedGames:124,formatIdentifiersExcludingFinal:124,technicalGroups:12,schoolDraftFamilies:15,
    schoolDraftVariants:150,localAuthorProjections:30,release:false
  });
});
