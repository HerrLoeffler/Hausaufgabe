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
