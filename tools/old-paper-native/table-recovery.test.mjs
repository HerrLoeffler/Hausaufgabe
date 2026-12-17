import test from 'node:test';
import assert from 'node:assert/strict';
import {priceTableModel,recoverTable} from './table-recovery.mjs';
import {hasWorkingNote,paperNoteText} from './answer-fields.mjs';
import {originalImageAlt,readOriginalCrop} from './original-view.mjs';
import {reviveLayerCard} from './paper-flow.mjs';

const sample=[['1,50','10 % Senkung'],['3,40','15 % Erhöhung'],['8,00','9 % Senkung']];
test('six empty inputs and six separate decimal keys in row order',()=>{
  const model=priceTableModel(sample,8);
  assert.equal(model.maxPoints,3);
  assert.equal(model.spec.answerMode,'numeric');
  const inputs=model.spec.rows.flat().filter(c=>c.input);
  assert.equal(inputs.length,6);
  assert(inputs.every(c=>c.text===''));
  assert.deepEqual(model.spec.rows.map(r=>r.slice(0,2).map(c=>c.text)),sample);
  assert.deepEqual(inputs.map(c=>c.id),model.solution.cells.map(c=>c.id));
  assert.deepEqual(model.solution.cells.map(c=>c.accepted),['0,15','1,35','0,51','3,91','0,72','7,28'].map(x=>[x]));
  assert(hasWorkingNote({type:'visual',text:model.prompt}));
});
test('refuse ambiguous units, missing rows, fractional cents and untrusted numbering',()=>{
  for(const first of [['1.50','10 % Senkung'],['1,51','10 % Senkung'],['0,00','8 % Erhöhung'],
    ['2,00','20 %'],['2,00','10 % Erhöhung!'],['1,00','-5 % Erhöhung'],['1,00',null]]){
    assert.equal(priceTableModel([first,...sample.slice(1)],2),null);
  }
  assert.equal(priceTableModel(sample.slice(1),2),null);
  assert.equal(priceTableModel(sample,'<b>'),null);
});
test('an original overlay and valid arithmetic alone cannot authorize an unknown paper',async()=>{
  const crop={id:'8',width:400,height:400,imageDataUrl:'data:image/jpeg;base64,abc=',
    fields:Array.from({length:7},(_,i)=>({x:200+i%2*100,y:100+Math.floor(i/2)*50,w:100,h:50}))};
  const parts=sample.flatMap((pair,i)=>pair.map((text,j)=>({kind:'text',x:j*100,y:110+i*50,w:80,h:20,text})));
  const q={id:'sample',type:'text',points:3,manualReview:true,acceptedAnswers:[],imageDataUrl:crop.imageDataUrl,
    text:'Beispiel\nAntwortfelder: a · b · c · d · e · f · '+paperNoteText};
  q.imageAlt=await originalImageAlt(q,crop);
  assert.equal((await readOriginalCrop(q)).fields.length,7);
  reviveLayerCard(q,{crop,parts,edits:[]});
  const before=structuredClone(q);
  assert.equal(await recoverTable(q),null);
  assert.deepEqual(q,before);
  q.points=4;
  assert.equal(await recoverTable(q),null);
});
