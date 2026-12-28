import test from 'node:test';
import assert from 'node:assert/strict';
import {createReview,layoutPoint} from './review-model.mjs';

const mk=(page,task)=>({page,width:1200,height:1600,image:'data:image/png;base64,PRIVATE'+page,
  tasks:[{task,x:40,y:120,w:1120,h:1320}],
  fields:[{id:'p'+page+'f1',task,x:120,y:404,w:400,h:48,kind:'input',role:'line'},
    {id:'p'+page+'f2',task,x:185,y:920,w:505,h:135,kind:'textarea',role:'grid'}]});
const sheet=()=>({version:1,sourceSha256:'c'.repeat(64),pages:[mk(1,1),mk(2,2)]});

test('scale position into original pixels, including translated zoomed frames',()=>{
  const page=mk(1,1);
  assert.deepEqual(layoutPoint(page,{left:-170,top:22,width:600,height:800},130,222),{x:600,y:400});
  assert.deepEqual(layoutPoint(page,{left:0,top:0,width:300,height:400},-15,610),{x:0,y:1600});
});
test('move, resize, add and undo with stable IDs and no image history or mutation of the input',()=>{
  const src=sheet(),m=createReview(src,[2,4]),key='p1f1';
  const base=m.read().pages[0];
  m.edit(0,key,{x:231,y:412,w:322,h:64});
  assert.equal(m.read().pages[0].fields[0].x,231);
  const added=m.add(0,{x:130,y:730,w:670,h:88});
  assert.equal(m.read().pages[0].fields[1].id,added);
  assert.notEqual(key,added);
  m.remove(0,added);m.undo();assert.equal(m.read().pages[0].fields.length,3);
  m.undo();m.undo();
  assert.deepEqual(m.read().pages[0],base);
  assert.deepEqual(src,sheet());
  m.redo();assert.equal(m.read().pages[0].fields[0].w,322);
  m.remove(0,key);assert(!m.canRedo);
  assert.equal(m.read().pages[1].fields.length,2);
  assert.equal(m.read().pages[0].image,src.pages[0].image);
});
test('do not mask an existing field or allow clipped, invalid or ambiguous boxes',()=>{
  const m=createReview(sheet());
  for(const box of [{x:220,y:404,w:245,h:46},{x:1140,y:401,w:102,h:60},{x:150,y:-1,w:100,h:55},
    {x:150,y:604,w:0,h:20},{x:160,y:NaN,w:92,h:24}]){
    assert.throws(()=>m.add(0,box));
  }
  assert(!m.canUndo);
  assert.throws(()=>m.edit(1,'p1f1',{x:40,y:421,w:400,h:60}));
});
test('split and join preserve every field and all other page scores, invalidate the new scores only',()=>{
  const m=createReview(sheet(),[3,4]);
  assert.throws(()=>m.split(0,421),/Feld/);
  m.split(0,722);
  const p=m.read().pages;
  assert.deepEqual(p[0].tasks.map(t=>t.task),[1,2]);
  assert.deepEqual(p[0].fields.map(f=>f.task),[1,2]);
  assert.equal(p[1].tasks[0].task,3);
  assert.deepEqual(m.scores(),[null,null,4]);
  m.score(1,1);m.score(2,2);
  assert.equal(m.total(),7);
  m.merge(0,1);
  assert.deepEqual(m.scores(),[3,4]);
  assert.deepEqual(m.read().pages[0].fields.map(f=>f.task),[1,1]);
  m.undo();assert.deepEqual(m.scores(),[1,2,4]);
});
test('make margins and shared material part of the task without redrawing the page',()=>{
  const m=createReview(sheet(),[2,3]);m.whole(0);
  assert.deepEqual(m.read().pages[0].tasks[0],{x:0,y:0,w:1200,h:1600,task:1});
  assert.deepEqual(m.scores(),[2,3]);
  assert.throws(()=>m.score(1,0.25));
  assert.throws(()=>m.score(1,NaN));
  m.score(1,2.5);
  assert.equal(m.total(),5.5);
  m.undo();assert.equal(m.total(),5);
  m.undo();assert.equal(m.read().pages[0].tasks[0].x,40);
});
