import test from 'node:test';
import assert from 'node:assert/strict';
import {shareEditorSave} from './editor-save.mjs';

function saveFixture(){
  const state={actor:'teacher',active:true,epoch:1,quiz:{id:'local'},dirty:true};
  const save=shareEditorSave(()=>state);
  let resolve;
  const promise=new Promise(done=>{resolve=done;});
  const wait={promise,resolve};
  let starts=0;
  const write=async scope=>{
    starts++;
    state.quiz={id:'remote'};
    scope.adopt(state.quiz);
    await wait.promise;
    if(!scope.current())return false;
    state.dirty=false;
    state.quiz={...state.quiz,title:'Fertig'};
    scope.adopt(state.quiz);
    return true;
  };
  return {state,save,wait,write,count:()=>starts};
}
test('rapid save, preview and further clicks before and after the new id use one write',async()=>{
  const {state,save,wait,write,count}=saveFixture();
  const original=save(write),preview=save(write);
  assert.equal(original,preview);await Promise.resolve();
  assert.equal(state.quiz.id,'remote');assert.equal(save(write),original);assert.equal(count(),1);
  wait.resolve();assert.equal(await original,true);assert.equal(await preview,true);assert.equal(state.dirty,false);
  assert.equal(await save(write),true);assert.equal(count(),2);
});
test('failed saves, exceptions and later edits never approve a stale preview and allow deliberate retries',async()=>{
  const {state,save}=saveFixture();
  const first=save(()=>false);
  assert.equal(await save(()=>true),false);assert.equal(await first,false);
  await assert.rejects(save(()=>{throw Error('offline');}),/offline/);
  assert.equal(await save(()=>true),false);
  state.dirty=false;assert.equal(await save(()=>true),true);
});
test('no save result or partial copy carries into a different draft, login, role or generation',async()=>{
  for(const change of [{actor:'someone'},{quiz:{id:'remote'}},{active:false},{epoch:2}]){
    const {state,save,wait,write,count}=saveFixture();
    const flight=save(write);
    await Promise.resolve();
    Object.assign(state,change);
    const other=save(write);wait.resolve();assert.equal(await other,false);
    assert.equal(await flight,false);assert.equal(count(),1);assert.equal(state.dirty,true);
  }
  const {state,save,write,count}=saveFixture();
  const flight=save(write);state.epoch++;
  assert.equal(await flight,false);assert.equal(count(),0);
});
test('an unfinished user context does not create a quiz',async()=>{
  for(const change of [{actor:''},{quiz:null},{active:false}]){
    const {state,save,write,count}=saveFixture();Object.assign(state,change);
    assert.equal(await save(write),false);assert.equal(count(),0);
  }
});
