'use strict';
const {test,after}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'oskar-probe-'));
after(()=>fs.rmSync(dir,{recursive:true,force:true}));
for(const f of ['probe-service.cjs','teamdienst/versuch.cjs','nachlauf.cjs']){
 fs.copyFileSync(path.join(__dirname,f),path.join(dir,path.basename(f)));
}
const {probe}=require(path.join(dir,'probe-service.cjs'));
const recipe={x:'Zulauf',y:'Abfluss',measure:'Liter',baseline:40,xA:3,yA:-2,xB:2,yB:-2};
const mission='OSKAR-0b9f576c-v2',binding='b'.repeat(64),id=require('node:crypto').randomUUID();
const current=()=>({id,index:8,mission,missionBinding:binding,status:'done',inFlight:false,reserved:0,
 result:{developer:{route:'experiment',recipe}},ideas:[{review:{
   state:'verify',solved:true,technical:{passed:20,total:20},recipe:structuredClone(recipe),release:false}}]});
function context(params,row=current(),drafts=new Map()){
 const key='only-my-board/'+id;
 const draftKey=key+'/drafts/personal';
 return {
 tx:{async get(ref){
   if(ref.path===key)return {exists:true,data:()=>row};
   assert.equal(ref.path,draftKey);
   return {exists:drafts.has(draftKey),data:()=>structuredClone(drafts.get(draftKey))};
 },set(ref,value){assert.equal(ref.path,draftKey);drafts.set(draftKey,structuredClone(value))}},
 rounds:{doc(k){return {path:'only-my-board/'+k,collection:c=>({doc:d=>({path:key+'/'+c+'/'+d})})}}},
 binding,mission,d:{mission,binding,id,op:'oskarDiscoverExperiment',probe:params}
 };
}
const start={op:'open',seed:0,actions:[]};
test('20 Varianten nur aus gespeicherter Rezeptfassung, Messung ohne Lösung und eigene Entscheidung vor Abgabe',async()=>{
 for(let seed=0;seed<20;seed++){
  const call=(op,...actions)=>probe(context({seed,op,actions})).then(x=>x.payload);
  const a=await call('open');assert.deepEqual(Object.keys(a).sort(),['x','y','measure','start','transfer','prompt','models','range','version'].sort());
  const test={op:'experiment',x:a.start.x+1,y:a.start.y};
  const m=await call('measure',test);assert.deepEqual(Object.keys(m),['reading']);
  const retained=a.models.findIndex(v=>a.start.value+v.x===m.reading);
  assert.notEqual(retained,-1);
  const value=a.start.value+(a.transfer.x-a.start.x)*a.models[retained].x+(a.transfer.y-a.start.y)*a.models[retained].y;
  const answers=[{op:'exclude',model:1-retained},{op:'predict',value}];
  assert.deepEqual(await call('score',test,...answers),{points:3,complete:true});
  assert.deepEqual(await call('score',{...test,x:a.start.x,y:a.start.y+1},...answers),{points:1,complete:true});
 }
});
test('Wechsel, offene Reservierung, ungelöste Variante, unerlaubte Felder und fremde Kennung sperren',async()=>{
 for(const delta of [{status:'running'},{mission:'v1'},{missionBinding:'a'.repeat(64)},{reserved:1},{index:7},
  {ideas:[]},{inFlight:true},{result:{}},{id:'anders'}])await assert.rejects(probe(context(start,{...current(),...delta})));
 const bad=current();bad.ideas[0].review.recipe.xA=4;await assert.rejects(probe(context(start,bad)));
 const other=context(start);other.d.mission='v1';await assert.rejects(probe(other));
 for(const p of [{seed:20},{seed:'2'},{op:'run'},{answer:1},{points:3},{recipe},
  {op:'score',actions:[]},{op:'measure',actions:[{op:'experiment',x:2,y:2}]}])
   await assert.rejects(probe(context({...start,...p})));
});
test('Nachlauf setzt eine Vorhersage voraus und trennt beide Werkzeuge strikt',async()=>{
 const row=current();
 const recipe={station:'Wasserspender',unit:'ml',step:10,lag:3,boost:2};
 row.result.developer={route:'delay',recipe};row.ideas[0].review.recipe=structuredClone(recipe);
 const call=(op,...actions)=>probe(context({...start,op,actions},row)).then(x=>x.payload);
 const stop={op:'stop',value:220},forecast={op:'forecast',value:250},transfer={op:'transfer',value:300};
 assert.equal((await call('open')).kind,'delay');
 await assert.rejects(call('measure',stop));
 await assert.rejects(call('measure',stop,transfer));
 await assert.rejects(call('measure',{op:'experiment',x:2,y:3}));
 assert.deepEqual(await call('measure',stop,forecast),{reading:250});
 assert.deepEqual(await call('score',stop,forecast,transfer),{complete:true,points:3});
 assert.deepEqual(await call('score',{...stop,value:250},forecast,transfer),{complete:true,points:1});
 row.result.developer.recipe.boost=3;
 await assert.rejects(call('open'));
});
test('Fachspezifische Änderung übersteht Wiederöffnen, alte Antwort und zweiter Tab können sie nicht überschreiben',async()=>{
 const row=current(),base=structuredClone(row),drafts=new Map();
 const call=(op,actions=[],extra={})=>probe(context({...start,op,actions,...extra},row,drafts)).then(x=>x.payload);
 assert.deepEqual(await call('edit'),{route:'experiment',version:0,recipe,canUndo:false});
 const simple=await call('save',[{version:0,wish:'Mach es ein bisschen einfacher!'}]);
 assert.equal(simple.version,1);assert.equal(simple.recipe.xA,2);assert.equal(simple.recipe.xB,1);
 const manual=await call('save',[{version:1,recipe:{...recipe,baseline:45}}]);
 assert.equal(manual.recipe.baseline,45);
 assert.match((await call('save',[{version:1,wish:'Andere Zahlen'}])).error,/neuere/);
 assert.equal((await call('open')).start.value,45);
 const trial=[{op:'experiment',x:2,y:1}];
 await assert.rejects(call('measure',trial));await assert.rejects(call('measure',trial,{version:1}));
 assert.equal((await call('measure',trial,{version:2})).reading,48);
 for(const a of [{wish:'Mach das besser'},{wish:'Setze den Startwert auf 700'},{recipe:{...recipe,yB:3}},{recipe:{...recipe,points:3}}]){
   assert.ok((await call('save',[{version:2,...a}])).error);
 }
 assert.equal((await call('edit')).version,2);
 assert.equal((await call('save',[{version:2,wish:'Setze den Startwert auf 50'}])).recipe.baseline,50);
 assert.equal((await call('undo',[{version:3}])).recipe.baseline,45);
 assert.equal((await call('undo',[{version:4}])).recipe.xA,2);
 assert.deepEqual(await call('undo',[{version:5}]),{route:'experiment',version:6,recipe,canUndo:false});
 assert.ok((await call('undo',[{version:6}])).error);
 assert.deepEqual(row,base);
 const d=[...drafts.values()][0];
 assert.equal(d.release,false);assert.equal(d.technical.passed,20);
 assert.ok(!JSON.stringify(d).includes('Startwert'));
});
test('Nachlauf ändern verschiebt Messung, Bewertungsgrenzen und Lösung aller Varianten gemeinsam',async()=>{
 const row=current(),drafts=new Map();
 const recipe={station:'Wasserspender',unit:'ml',step:10,lag:3,boost:2};
 row.result.developer={route:'delay',recipe};row.ideas[0].review.recipe=structuredClone(recipe);
 const call=(op,actions=[],extra={})=>probe(context({...start,op,actions,...extra},row,drafts)).then(x=>x.payload);
 assert.equal((await call('save',[{version:0,wish:'Erhöhe den Nachlauf'}])).recipe.lag,4);
 assert.ok((await call('save',[{version:1,wish:'Erhöhe den Nachlauf'}])).error);
 for(let seed=0;seed<20;seed++){
  const extra={seed,version:1};
  const v=await call('open',[],extra);
  assert.equal(v.calibration.end-v.calibration.stop,40);
  const old=[{op:'stop',value:v.goal-30},{op:'forecast',value:v.goal},{op:'transfer',value:v.secondGoal-60}];
  const changed=[{op:'stop',value:v.goal-40},old[1],{op:'transfer',value:v.secondGoal-80}];
  assert.equal((await call('score',old,extra)).points,0);
  assert.equal((await call('score',changed,extra)).points,3);
 }
 assert.equal((await call('undo',[{version:1}])).recipe.lag,3);
 await assert.rejects(call('open',[],{version:1}));
});
