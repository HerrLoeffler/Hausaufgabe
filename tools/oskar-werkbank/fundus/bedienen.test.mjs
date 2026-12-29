import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mountExperiment} from './bedienen.mjs';
import server from '../teamdienst/versuch.cjs';

const env=process.env.JSDOM_PATH;
const fixture={x:'Zulauf',y:'Abfluss',measure:'Liter',baseline:40,xA:3,yA:-2,xB:2,yB:-2};
const settle=()=>new Promise(resolve=>setImmediate(resolve));
function page(t){
  const {JSDOM,VirtualConsole}=createRequire(import.meta.url)(env);
  const errors=[], stream=new VirtualConsole();
  stream.on('jsdomError',e=>errors.push(e.message));
  const {window:w}=new JSDOM('<main></main>',{virtualConsole:stream});
  t.after(()=>{w.close();assert.deepEqual(errors,[])});
  const root=w.document.querySelector('main');
  const get=key=>root.querySelector('[data-lab="'+key+'"]');
  const input=value=>{
    const f=root.querySelector('input');f.value=value;f.dispatchEvent(new w.Event('input'));
  };
  return {w,root,get,input,click:key=>get(key).click(),status:()=>root.querySelector('[role=status]').textContent};
}
const testUI=(title,fn)=>test(title,{skip:env?false:'JSDOM_PATH für die simulierte Teamansicht setzen'},fn);
function api(log,recipe=fixture){
  return async request=>{
    log.push(request);
    assert.deepEqual(Object.keys(request).sort(),['actions','op','seed']);
    const {op,seed,actions}=request;
    if(op==='open'){assert.deepEqual(actions,[]);return server.make(recipe,seed)}
    const {complete,points,reading}=server.run(recipe,seed,actions);
    if(op==='measure'){assert.equal(actions.length,1);return {reading}}
    assert.equal(op,'score');assert.equal(actions.length,3);return {complete,points};
  };
}

testUI('20 Varianten, jeweils eine echte Messung und Übertragung mit gleichen Schritten',async t=>{
  const {root,click,get,input,status}=page(t);
  const calls=[];
  await mountExperiment(root,api(calls));
  for(let seed=0;seed<20;seed++){
    assert.equal(root.querySelector('select').value,String(seed));
    const {start,models,transfer}=server.make(fixture,seed);
    assert.ok(get('measure').disabled);
    click('y'+(start.y+1));click('x'+(start.x+1));
    assert.equal(get('y'+start.y).getAttribute('aria-pressed'),'true');
    assert.ok(!get('measure').disabled);
    click('measure');await settle();
    const [a,b,measurement]=[...root.querySelectorAll('.ox-observation b')].map(e=>Number(e.textContent));
    assert.deepEqual([a,b],[43,42]);
    assert.ok([a,b].includes(measurement));
    assert.equal(root.querySelectorAll('svg').length,3);
    assert.ok(get('score').disabled);
    const kept=measurement===43?0:1;
    const prediction=start.value+(transfer.x-start.x)*models[kept].x+(transfer.y-start.y)*models[kept].y;
    click('exclude'+kept);click('exclude'+(1-kept));
    input(String(prediction));
    assert.equal(status(),'');
    click('score');await settle();
    assert.match(status(),/3 von 3 Punkten/);
    assert.equal(root.querySelector('input').disabled,true);
    click('next');await settle();
  }
  assert.equal(calls.filter(r=>r.op==='measure').length,20);
  assert.equal(calls.filter(r=>r.op==='score').length,20);
  assert.equal(root.querySelector('select').value,'0');
});
testUI('Ungeeignete Messung vor der Beurteilung korrigieren. Keine Rohdaten übertragen.',async t=>{
  const {root,click,get,input,status}=page(t);
  const calls=[];await mountExperiment(root,api(calls));
  click('y2');click('measure');await settle();
  assert.deepEqual([...root.querySelectorAll('.ox-observation b')].map(x=>x.textContent),['38','38','38']);
  assert.match(root.textContent,/Passen beide/);assert.match(get('back').textContent,/Keines/);
  click('back');
  assert.ok(get('measure').disabled);
  click('x2');click('measure');await settle();
  click('exclude1');
  for(const n of [' ','1.2','3k','<','9999','NaN','1e2']){input(n);assert.ok(get('score').disabled)}
  input('39');click('score');await settle();
  assert.match(status(),/3 von 3/);
  assert.deepEqual(calls.at(-1),{op:'score',seed:0,actions:[
    {op:'experiment',x:2,y:1},{op:'exclude',model:1},{op:'predict',value:39}
  ]});
  click('restart');assert.equal(status(),'');assert.equal(root.querySelector('input'),null);
});
testUI('Serverurteil ist maßgeblich. Rückwärtswechsel, Eingabefehler, negative Wirkungsrichtung und Tastatur',async t=>{
  const {root,click,input,status,w}=page(t);
  const calls=[];
  const base=api(calls,{...fixture,xA:1,xB:1,yA:-3,yB:3});
  await mountExperiment(root,async payload=>payload.op==='score'?{complete:true,points:0}:base(payload));
  click('prev');await settle();assert.equal(root.querySelector('select').value,'19');
  click('y0');click('measure');await settle();
  assert.deepEqual([...root.querySelectorAll('.ox-observation b')].slice(0,2).map(x=>x.textContent),['43','37']);
  click('exclude0');input('35');
  root.querySelector('input').dispatchEvent(new w.KeyboardEvent('keydown',{key:'Enter'}));await settle();
  assert.equal(status(),'0 von 3 Punkten');
});
testUI('Offene Messung nur einmal auslösen und verspätete Antwort nach Modellwechsel verwerfen',async t=>{
  const {root,click,get}=page(t);
  let resolve,count=0;
  const waiting=new Promise(r=>{resolve=r});
  const first=await mountExperiment(root,async req=>{
    if(req.op==='open')return server.make(fixture,0);
    count++;return waiting;
  });
  click('x2');click('measure');click('measure');assert.equal(count,1);
  assert.ok(get('next').disabled);
  const second=await mountExperiment(root,api([],{...fixture,measure:'Volumen'}));
  first.destroy();resolve({reading:43});await settle();
  assert.match(root.textContent,/Volumen/);assert.ok(get('measure').disabled);
  second.destroy();assert.equal(root.children.length,0);
});
testUI('Keine Feldinjektion, kein ungeprüftes Urteil und keine Ausnahmeinhalte im Fehlerfall',async t=>{
  const {root,status,get,click,input}=page(t);
  const base=api([]);let open=0,measure=0,score=0;
  await mountExperiment(root,async req=>{
    if(req.op==='open'&&!open++)return null;
    if(req.op==='open')return {...await base(req),x:'<img src=x>',prompt:'VERBORGEN'};
    if(req.op==='measure'&&!measure++)throw Error('VERBORGEN');
    if(req.op==='score'&&!score++)return {complete:false,points:3};
    return base(req);
  });
  assert.match(status(),/geladen/);
  click('reload');await settle();
  assert.ok(!root.querySelector('img'));
  click('x2');click('measure');await settle();
  assert.doesNotMatch(root.textContent,/VERBORGEN/);assert.equal(get('measure').disabled,false);
  click('measure');await settle();click('exclude1');input('39');
  click('score');await settle();
  assert.match(status(),/noch offen/);assert.equal(root.querySelector('input').value,'39');
  click('score');await settle();assert.equal(status(),'3 von 3 Punkten');
});

import dispenser from '../nachlauf.cjs';
const water={station:'Wasserspender',unit:'ml',step:10,lag:3,boost:2};
function dosing(log,recipe=water){
  return async request=>{
    const {op,seed,actions}=request;
    log.push(request);
    if(op==='open'){assert.deepEqual(actions,[]);return dispenser.make(recipe,seed)}
    const {complete,points,reading}=dispenser.run(recipe,seed,actions);
    if(op==='measure'){assert.equal(actions.length,2);return {reading}}
    assert.equal(op,'score');assert.equal(actions.length,3);return {complete,points};
  };
}
function enter(p,key,n){
  const field=p.get(key);
  field.value=String(n);
  field.dispatchEvent(new p.w.Event('input'));
}
testUI('Nachlauf. 20 Fälle mit echter Mengenübergabe und Abgabe erst nach Messung',async t=>{
  const p=page(t), calls=[];
  await mountExperiment(p.root,dosing(calls));
  for(let seed=0;seed<20;seed++){
    const {calibration,goal,secondGoal,boost}=dispenser.make(water,seed);
    const lag=calibration.end-calibration.stop;
    assert.ok(p.get('measure').disabled);
    assert.ok(!p.get('transfer'));
    assert.equal(p.root.querySelectorAll('svg').length,1);
    enter(p,'stop',goal-lag);assert.ok(p.get('measure').disabled);
    assert.match(p.root.querySelector('svg').getAttribute('aria-label'),new RegExp('Stopp bei '+(goal-lag)+' ml'));
    enter(p,'forecast',goal);assert.equal(calls.at(-1).op,'open');
    p.click('measure');await settle();
    assert.deepEqual(calls.at(-1),{op:'measure',seed,actions:[{op:'stop',value:goal-lag},{op:'forecast',value:goal}]});
    assert.ok(p.get('score').disabled);
    assert.equal(p.root.querySelector('.ox-report .ox-row:last-child b').textContent,goal+' ml');
    enter(p,'transfer',secondGoal-boost*lag);
    p.click('score');await settle();
    assert.equal(calls.at(-1).actions[2].value,secondGoal-boost*lag);
    assert.equal(p.status(),'3 von 3 Punkten');
    p.click('next');await settle();
  }
  assert.equal(calls.filter(r=>r.op==='measure').length,20);
  assert.equal(calls.filter(r=>r.op==='score').length,20);
});
testUI('Nachlauf. Fehler in der Bedienung und korrekte Prognose getrennt werten. Keine Anzeige vor Festlegung.',async t=>{
  const p=page(t), calls=[];
  await mountExperiment(p.root,dosing(calls));
  enter(p,'stop',220);enter(p,'forecast',250);
  p.click('stopPlus');assert.ok(p.get('measure').disabled);
  assert.equal(p.get('forecast').value,'');
  const scale=p.root.querySelector('input[type=range]');
  scale.value='250';scale.dispatchEvent(new p.w.Event('input'));
  assert.equal(p.get('stop').value,'250');
  assert.equal(calls.length,1);
  assert.ok(!p.root.querySelector('.ox-report'));
  enter(p,'forecast',280);p.click('measure');await settle();
  enter(p,'transfer',300);p.click('score');await settle();
  assert.equal(p.status(),'2 von 3 Punkten');
  p.click('restart');assert.equal(p.get('stop').value,'');assert.equal(p.get('forecast').value,'');
});
testUI('Nachlauf. Randwerte in Gramm, Dreifachnachlauf, kein Überspringen und kein stilles Runden',async t=>{
  const p=page(t),calls=[];
  await mountExperiment(p.root,dosing(calls,{station:'Dosierer',step:5,unit:'g',boost:3,lag:4}));
  for(const n of [-5,1,199,201,205]){enter(p,'stop',n);assert.ok(p.get('measure').disabled)}
  enter(p,'stop',200);assert.ok(p.get('stopPlus').disabled);
  for(const n of [-5,1,219,221,225]){enter(p,'forecast',n);assert.ok(p.get('measure').disabled)}
  enter(p,'forecast',220);p.click('measure');await settle();
  assert.match(p.root.textContent,/dreimal/);
  assert.match(p.root.querySelector('.ox-report').textContent,/220 g/);
  enter(p,'transfer',111);assert.ok(p.get('score').disabled);
  enter(p,'transfer',120);
  p.get('transfer').dispatchEvent(new p.w.KeyboardEvent('keydown',{key:'Enter'}));await settle();
  assert.equal(p.status(),'2 von 3 Punkten');
});

function editor(route,calls){
  const adapter=route==='delay'?dispenser:server;
  const history=[];
  let recipe=route==='delay'?water:fixture,version=0;
  const snapshot=()=>({version,route,recipe,canUndo:history.length>0});
  return async request=>{
    calls.push(request);
    const {op,seed,actions:[change]}=request;
    if(op==='open')return {...adapter.make(recipe,seed),version};
    if(op==='edit')return snapshot();
    if(op==='measure'||op==='score')return {...adapter.run(recipe,seed,request.actions),version};
    if(change.version!==version)return {error:'Die Aufgabe wurde inzwischen geändert.'};
    if(op==='save'){
      if(change.wish&&change.wish!=='Erhöhe den Nachlauf')return {error:'Wunsch nicht erkannt.'};
      history.push(recipe);
      recipe=change.recipe||{...recipe,lag:recipe.lag+1};
    }else if(op==='undo')recipe=history.pop();
    version++;
    return snapshot();
  };
}
testUI('Lehrkraft. Erst nach Öffnen laden, unverändert schließen, Fassung sichern und Probe neu starten',async t=>{
  const p=page(t), calls=[];
  await mountExperiment(p.root,api([]));
  assert.equal(p.get('edit'),null);
  await mountExperiment(p.root,editor('experiment',calls));
  assert.deepEqual(calls,[{op:'open',seed:0,actions:[]}]);
  assert.equal(p.get('save'),null);
  p.click('next');await settle();
  p.click('x3');p.click('edit');await settle();
  assert.deepEqual(calls.at(-1),{op:'edit',seed:1,actions:[]});
  assert.equal(p.get('undo'),null);
  assert.ok(p.get('measure').closest('[hidden]'));
  const field=k=>p.root.querySelector('[data-field='+k+']');
  assert.equal(p.root.querySelectorAll('[data-field]').length,8);
  field('baseline').value='65';
  p.click('cancelEdit');
  assert.equal(p.get('measure').disabled,false);
  p.click('edit');await settle();
  assert.equal(field('baseline').value,'40');
  field('baseline').value='91';p.click('save');
  assert.equal(calls.at(-1).op,'edit');
  field('baseline').value='65';field('y').value='Rücklauf';field('xA').value='4';
  p.click('save');p.click('save');await settle();
  assert.deepEqual(calls.slice(-2),[
    {op:'save',seed:1,actions:[{version:0,recipe:{...fixture,baseline:65,y:'Rücklauf',xA:4}}]},
    {op:'open',seed:1,actions:[],version:1}
  ]);
  assert.match(p.root.textContent,/Liter · 65/);
  assert.ok(p.get('measure').disabled);
  p.click('x3');p.click('measure');await settle();
  assert.equal(calls.at(-1).version,1);
  p.click('exclude0');p.input('63');p.click('score');await settle();
  assert.equal(calls.at(-1).op,'score');assert.equal(calls.at(-1).version,1);
  const score=p.status();p.click('edit');await settle();p.click('cancelEdit');
  assert.match(score,/von 3 Punkten/);assert.equal(p.status(),score);
  p.click('edit');await settle();p.click('undo');await settle();
  assert.deepEqual(calls.slice(-2),[{op:'undo',seed:1,actions:[{version:1}]},{op:'open',seed:1,actions:[],version:2}]);
  assert.match(p.root.textContent,/Liter · 40/);
  assert.ok(p.get('measure').disabled);
});
testUI('Nachlauf. Regelbefehl und direkte Mengenänderung sind getrennt. Fehler behalten den Entwurf.',async t=>{
  const p=page(t),calls=[];
  await mountExperiment(p.root,editor('delay',calls));
  p.click('edit');await settle();
  p.click('wishMode');p.get('wish').value='Mach irgendwas';p.click('applyWish');await settle();
  assert.match(p.status(),/nicht erkannt/);
  assert.equal(p.get('wish').value,'Mach irgendwas');
  p.click('example2');p.click('applyWish');await settle();
  assert.deepEqual(calls.at(-2),{op:'save',seed:0,actions:[{version:0,wish:'Erhöhe den Nachlauf'}]});
  assert.equal(calls.at(-1).version,1);
  p.click('edit');await settle();
  const recipe={station:'Portionierer',unit:'g',step:5,lag:4,boost:3};
  for(const [key,value] of Object.entries(recipe)){
    const field=p.root.querySelector('[data-field='+key+']');
    field.value=String(value);field.dispatchEvent(new p.w.Event('change',{bubbles:true}));
  }
  assert.match(p.root.textContent,/zuerst 20 g, dann 60 g/);
  p.click('save');await settle();
  assert.deepEqual(calls.at(-2),{op:'save',seed:0,actions:[{version:1,recipe}]});
  assert.match(p.root.textContent,/Portionierer/);
  assert.equal(p.get('stop').value,'');
});
testUI('Unklare Speicherantwort. Nicht erneut senden, letzten Stand frisch abrufen',async t=>{
  const p=page(t),calls=[];
  const service=editor('delay',calls);
  await mountExperiment(p.root,async request=>{
    const reply=await service(request);
    if(request.op==='save')throw Error('intern');
    return reply;
  });
  p.click('edit');await settle();p.click('save');await settle();
  assert.ok(p.get('save').disabled);assert.doesNotMatch(p.root.textContent,/intern/);
  p.click('reloadEdit');await settle();
  assert.deepEqual(calls.at(-1),{op:'open',seed:0,actions:[]});
  assert.match(p.root.textContent,/Fassung 1/);
});
