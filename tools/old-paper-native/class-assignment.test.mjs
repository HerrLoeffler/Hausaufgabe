import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {showAssignment} from './class-assignment.mjs';
const {JSDOM}=createRequire(new URL('../ui/package.json',import.meta.url))('jsdom');

function fixture(){
  const dom=new JSDOM('<main/>'),doc=dom.window.document;
  const make=(tag,text,attrs={})=>{
    const n=doc.createElement(tag);if(text)n.textContent=text;
    for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);
    return n;
  };
  let wrapped;
  const scope={uid:'teacher',school:'school',generation:1,schoolChange:2};
  const calls=[],list=[{id:'one',title:'Biologie',published:true,ownerId:'teacher'},
    {id:'two',title:'Mathematik',ownerId:'teacher',published:true}];
  const target=[{id:'c',name:'7c',year:'2026/27',studentCount:9},{id:'a',name:'7a',year:'2026/27',studentCount:2}];
  const makeOptions={
    make,context:()=>({...scope}),quizzes:()=>list,classes:()=>target,
    formDialog:()=>{
      const d=make('dialog'),f=make('form');d.append(f);doc.body.append(d);
      d.close=()=>d.remove();return {d,f};
    },
    select:(f,label,items)=>{
      const s=make('select');s.required=true;for(const [v,t] of items)s.append(make('option',t,{value:v}));
      s.setAttribute('aria-label',label);f.append(s);return s;
    },
    submit:(f,text,action)=>{const b=make('button',text,{type:'submit'});f.append(b);wrapped=action;},
    assign:async(q,c)=>{calls.push([q,c]);},done:()=>calls.push('monitor')
  };
  const choose=(where,v)=>{
    const el=doc.querySelectorAll('select')[where];el.value=v;el.dispatchEvent(new dom.window.Event('change'));
  };
  return {dom,doc,list,scope,target,choose,calls,run:(...args)=>showAssignment(makeOptions,...args),send:()=>wrapped()};
}
test('a draft, ended round, deleted test or stale quiz never selects a different published test',()=>{
  for(const reason of [{published:false},{ended:true},{rightsHold:true},{isDeleted:true},{ownerId:'other'},{id:'different'}]){
    const f=fixture();Object.assign(f.list[1],reason);f.run('two');
    assert.match(f.doc.body.textContent,/veröffentlichen|verfügbar/i);
    assert.equal(f.doc.querySelector('select,button'),null);assert.deepEqual(f.calls,[]);f.dom.window.close();
  }
});
test('assignment from a test card requires an explicit class, then submits just that test and class',async()=>{
  const f=fixture();f.run('two');
  const [tests,classes]=f.doc.querySelectorAll('select'),b=f.doc.querySelector('button');
  assert.equal(tests.value,'two');assert.equal(tests.options.length,1);assert.equal(classes.value,'');
  assert.ok(b.disabled);assert.ok(!classes.checkValidity());
  await assert.rejects(f.send,/auswählen/);
  f.choose(1,'a');assert.ok(!b.disabled);assert.match(f.doc.body.textContent,/2 Schüler/);
  await f.send();assert.deepEqual(f.calls,[['two','a'],'monitor']);
  assert.equal(f.doc.querySelector('dialog'),null);f.dom.window.close();
});
test('assignment from a class keeps that class, with no arbitrary test preselected',async()=>{
  const f=fixture();f.run(null,'a');
  const [tests,classes]=f.doc.querySelectorAll('select');
  assert.equal(tests.value,'');assert.equal(classes.value,'a');assert.equal(classes.options.length,1);
  f.choose(0,'one');await f.send();assert.deepEqual(f.calls,[['one','a'],'monitor']);f.dom.window.close();
});
test('assignment refuses a stale account, generation, school, draft, class or changed title',async()=>{
  for(const change of [f=>f.scope.uid='other',f=>f.scope.school='other',f=>f.scope.generation++,
    f=>f.scope.schoolChange++,f=>f.list[1].ended=true,f=>f.target.pop(),f=>f.target[1].studentCount=3,
    f=>f.list[1].title='Anderer Titel',f=>f.doc.querySelector('dialog').remove()]){
    const f=fixture();f.run('two');f.choose(1,'a');change(f);
    await assert.rejects(f.send,/erneut|geändert/);assert.deepEqual(f.calls,[]);f.dom.window.close();
  }
});
test('unscoped selection starts blank and missing classes do not fall back',async()=>{
  const f=fixture();f.run();assert.deepEqual([...f.doc.querySelectorAll('select')].map(e=>e.value),['','']);
  f.choose(1,'c');assert.ok(f.doc.querySelector('button').disabled);
  f.choose(0,'two');await f.send();assert.deepEqual(f.calls,[['two','c'],'monitor']);
  f.run(null,'gone');assert.equal(f.doc.querySelector('button'),null);f.dom.window.close();
});
