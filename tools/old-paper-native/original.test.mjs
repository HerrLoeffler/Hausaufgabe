import test from 'node:test';
import assert from 'node:assert/strict';
import {attachOriginalPaper,answerFieldCount} from './paper-check.mjs';
import {originalImageAlt,originalAltText,isOriginalImage} from './original-view.mjs';

// Synthetic input. Only the PDF reader and rasterizer are doubled. No real file,
// browser, network service or example answer is required by these tests.
function fixture(){
  const controller=new AbortController();
  const file={name:'example.pdf'};
  const source='a'.repeat(64);
  const sheet={version:1,sourceSha256:source};
  const draft={questions:[
    {type:'number',points:1,text:'1a) Berechne die Strecke.',unit:'km'},
    {type:'text',points:2,text:'1b) Begründe.\nAntwortfelder: Ansatz · Begründung',manualReview:true}
  ]};
  const field={x:8,y:4,w:100,h:20};
  const crop={width:120,height:60,imageDataUrl:'data:image/jpeg;base64,/9j/2Q=='};
  const crops=[
    {...crop,id:'1a',includesHeading:true,fields:[{...field}]},
    {...crop,id:'1b',fields:[{...field},{...field,y:32}]}
  ];
  const calls=[];
  const opts={draft,sheet,crops,controller,calls,source,current:()=>true};
  const worksheets=async()=>({importWorksheet:async(input,{signal})=>{
    calls.push('read');assert.equal(input,file);assert.equal(signal,controller.signal);
    return sheet;
  }});
  const cropper=async page=>{
    calls.push('crop');assert.equal(page,sheet);
    opts.afterCrop?.();
    return crops;
  };
  opts.run=()=>attachOriginalPaper(draft,file,opts.source,()=>opts.current(),controller.signal,answerFieldCount,worksheets,cropper);
  return opts;
}

test('attaches public crops in part order and binds the geometry to the saved question',async()=>{
  const {draft,crops,calls,run}=fixture();
  const before=structuredClone(draft.questions);
  await run();
  assert.deepEqual(calls,['read','crop']);
  for(const [index,q] of draft.questions.entries()){
    const {imageDataUrl,imageByteSize,imageAlt,...fields}=q;
    assert.deepEqual(fields,before[index]);
    assert.equal(imageDataUrl,crops[index].imageDataUrl);
    assert.equal(imageByteSize,4);
    assert(isOriginalImage(q));
    assert(imageAlt.length<=300);
    assert.equal(imageAlt,await originalImageAlt(fields,crops[index]));
    assert.notEqual(imageAlt,await originalImageAlt({...fields,text:'Andere Aufgabe'},crops[index]));
    assert.notEqual(imageAlt,await originalImageAlt(fields,{...crops[index],width:121}));
    assert(!originalAltText(q).includes('GC1:'));
  }
});

for(const [name,change,error,expected] of [
  ['different worksheet digest',f=>{f.sheet.sourceSha256='b'.repeat(64)},/Aufgabenblatt geändert/,['read']],
  ['missing digest',f=>{f.source=''},/Aufgabenblatt geändert/,['read']],
  ['cancelled before reading',f=>f.controller.abort(),{name:'AbortError'},[]],
  ['cancelled while cropping',f=>{f.afterCrop=()=>f.controller.abort()},{name:'AbortError'}],
  ['teacher switched drafts',f=>{f.afterCrop=()=>{f.current=()=>false}},/Auswahl geändert/],
  ['missing part',f=>f.crops.pop(),/Aufgaben fehlen/],
  ['wrong part ID',f=>{f.crops[1].id='1c'},/Antwortfelder prüfen/],
  ['missing second field',f=>f.crops[1].fields.pop(),/Antwortfelder prüfen/],
  ['off-image field',f=>{f.crops[1].fields[1].x=21},/außerhalb/],
  ['negative coordinate',f=>{f.crops[1].fields[1].y=-1},/Bildmaße/],
  ['fractional coordinate',f=>{f.crops[1].fields[1].x=1.5},/Bildmaße/],
  ['zero width',f=>{f.crops[1].fields[1].w=0},/außerhalb/]
]){
  test(name+' leaves every original question unchanged',async()=>{
    const f=fixture();
    change(f);
    const before=structuredClone(f.draft);
    await assert.rejects(f.run(),error);
    assert.deepEqual(f.calls,expected??['read','crop']);
    assert.deepEqual(f.draft,before);
  });
}
