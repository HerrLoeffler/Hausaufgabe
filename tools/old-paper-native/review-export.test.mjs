import test from 'node:test';
import assert from 'node:assert/strict';
import {pageForPrint,widgetForPrint} from './review-export.mjs';
import {createReview} from './review-model.mjs';

const p={page:2,width:1600,height:1000,printSize:[800,500],
  tasks:[{task:1,x:0,y:0,w:1600,h:1000}],fields:[]};
test('offline copy retains the physical size of each page, rotated or landscape',()=>{
  const copy=createReview({pages:[p]}).read();
  assert.deepEqual(pageForPrint(copy.pages[0]),[800,500]);
  assert.deepEqual(pageForPrint({...p,printSize:[400,800]}).map(Math.round),[842,526]);
  assert.deepEqual(pageForPrint({width:1860,height:2630}).map(Math.round),[595,842]);
});
test('PDF export inverts the vertical axis, binds the right page and never exports field values',()=>{
  const f={x:120,y:150,w:900,h:180,kind:'textarea',task:3,value:'private',default:'private',label:'private'};
  const r=widgetForPrint(p,f,2);
  assert.deepEqual(r.rect,[60,335,510,425]);
  assert.equal(r.name,'Aufgabe03_Feld02');
  assert.equal(r.multiline,true);
  assert.doesNotMatch(JSON.stringify(r),/private/);
  assert.throws(()=>widgetForPrint(p,{...f,w:2000},2));
  assert.throws(()=>widgetForPrint(p,{...f,y:NaN},2));
});
