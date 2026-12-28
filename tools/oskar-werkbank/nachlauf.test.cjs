'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {make,run,inspect}=require('./nachlauf.cjs');
const recipe={station:'Wasserspender',unit:'ml',step:10,lag:3,boost:2};
const stop={op:'stop',value:220},forecast={op:'forecast',value:250},transfer={op:'transfer',value:300};
test('Füllstände folgen der eigenen Handlung, der zweite Nachlauf betrifft nur die Restmenge',()=>{
 const a=make(recipe,0);
 assert.deepEqual(a.calibration,{stop:120,end:150});
 assert.deepEqual([a.goal,a.secondGoal],[250,360]);
 const play=(...actions)=>run(recipe,0,actions);
 assert.deepEqual(play(stop),{reading:null,complete:false,points:null});
 assert.deepEqual(play(stop,forecast),{reading:250,complete:false,points:null});
 assert.deepEqual(play(stop,forecast,transfer),{reading:250,complete:true,points:3});
 assert.equal(play({...stop,value:250},forecast,transfer).points,1);
 assert.equal(play({...stop,value:250},{...forecast,value:280},transfer).points,2);
 assert.equal(play({...stop,value:250},forecast,{...transfer,value:330}).points,0);
});
test('Alle 36 Parametrierungen haben 20 unterschiedliche, eindeutig lösbare Fälle für beide Stopps',()=>{
 for(const lag of [2,3,4])for(const step of [5,10,20])for(const boost of [2,3])for(const unit of ['g','ml']){
  const r={...recipe,station:unit==='g'?'Mehlwaage':'Wasserhahn',step,lag,boost,unit};
  assert.deepEqual(inspect(r),{passed:20,total:20,problems:[]});
  for(let seed=0;seed<20;seed++){
   const a=make(r,seed);
   const more=a.calibration.end-a.calibration.stop;
   const options=Array.from({length:41},(_,i)=>i*a.step);
   const first=options.filter(x=>x+more===a.goal);
   const second=options.filter(x=>x+a.boost*more===a.secondGoal);
   assert.equal(first.length,1);assert.equal(second.length,1);
   assert.notEqual(first[0],second[0]);
   assert.deepEqual(run(r,seed,[{...stop,value:first[0]},{...forecast,value:a.goal},{...transfer,value:second[0]}]),
    {reading:a.goal,complete:true,points:3});
  }
 }
});
test('Ungültige Rezepte, übersprungene Prognosen und mitgelieferte Punkte werden abgewiesen',()=>{
 for(const r of [{unit:'l'},{boost:1},{step:0},{station:'<img>'},{lag:5},{script:'abc'}])
  assert.equal(inspect({...recipe,...r}).passed,0);
 for(const a of [[forecast],[stop,transfer],[stop,forecast,transfer,transfer],[{...stop,points:3}],[{...stop,value:123}],[{...stop,value:410}],
  [stop,{...forecast,value:450}],[{...stop,value:-10}],[{...stop,value:'220'}]])assert.throws(()=>run(recipe,0,a));
 for(const seed of [-1,20,1.5,'1'])assert.throws(()=>make(recipe,seed));
 assert.equal(run({...recipe,lag:4},19,[{...stop,value:400},{...forecast,value:440}]).reading,440);
});
