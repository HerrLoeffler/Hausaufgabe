import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readPaperElements} from './pdf-elements.mjs';

// Minimal PDF.js API double. The actual task file and its contents stay private.
const ops=Object.fromEntries(['save','restore','transform','paintImageXObject','paintInlineImageXObject',
  'paintImageMaskXObject','paintFormXObjectBegin','paintFormXObjectEnd','paintImageXObjectRepeat',
  'paintImageMaskXObjectRepeat','paintInlineImageXObjectGroup','paintImageMaskXObjectGroup',
  'beginGroup','endGroup'].map((name,i)=>[name,i+1]));
function fixture() {
  const bytes=Buffer.from('%PDF-1.6\nsynthetic public exercise');
  const hash=createHash('sha256').update(bytes).digest('hex');
  const file={size:bytes.length,type:'application/pdf',arrayBuffer:async()=>new Uint8Array(bytes).buffer};
  const sheet={version:1,sourceSha256:hash,pages:[{page:1,width:1860,height:1860}]};
  const controller=new AbortController(),events=[];
  const data={bytes,file,sheet,controller,events,ops:[],items:[],view:[1,0,0,-1,0,620]};
  const page={
    getViewport({scale}) {
      return {width:620*scale,height:620*scale,transform:data.view.map(v=>v*scale)};
    },
    async getTextContent(){
      return {items:data.items,styles:{normal:{ascent:0.75}}};
    },
    async getOperatorList({annotationMode}) {
      assert.equal(annotationMode,0);
      if(data.pending) return data.pending();
      return {fnArray:data.ops.map(([name])=>ops[name]),argsArray:data.ops.map(([,args])=>args||null)};
    },
    cleanup(){events.push('cleanup');}
  };
  const doc={numPages:1,async getPage(n){assert.equal(n,1);return page}};
  data.load=async()=>({
    OPS:ops,AnnotationMode:{DISABLE:0},
    getDocument(options){
      data.options=options;
      events.push('open');
      return {promise:Promise.resolve(doc),destroy:async()=>{events.push('destroy')}};
    }
  });
  data.run=()=>readPaperElements(file,sheet,controller.signal,data.load);
  return data;
}
const sample={str:'Beispiel',fontName:'normal',width:60,height:12,transform:[12,0,0,12,30,500]};
const image=(x,y,w,h)=>({kind:'image',x,y,w,h});

test('public runs and plain inline images share viewport coordinates, without paths or private bytes',async()=>{
  const t=fixture();
  t.items=[sample,{str:'  '},{type:'beginMarkedContent'}];
  t.ops=[['transform',[100,0,0,60,20,30]],['paintInlineImageXObject',[{data:'PRIVATE'}]]];
  assert.deepEqual(await t.run(),{pages:[{page:1,items:[
    {kind:'text',text:'Beispiel',x:90,y:333,w:180,h:36},image(60,1590,300,180)
  ]}]});
  assert.deepEqual(t.events,['open','cleanup','destroy']);
  assert.deepEqual(t.options.data,new Uint8Array(t.bytes));
  assert.equal(t.options.url,undefined);
  assert.equal(t.options.enableXfa,false);
  assert.equal(t.options.isEvalSupported,false);
  assert.equal(t.options.useWorkerFetch,false);
  assert.equal(t.options.maxImageSize,18000000);
});

test('rotation and a translated CropBox transform both the text baseline and picture',async()=>{
  const t=fixture();
  t.view=[0,1,1,0,-5,-10];
  t.items=[sample];
  t.ops=[['transform',[100,0,0,60,20,30]],['paintImageXObject']];
  assert.deepEqual((await t.run()).pages[0].items,[
    {kind:'text',text:'Beispiel',x:1476,y:60,w:36,h:180},image(75,30,180,300)
  ]);
});

test('nested form and save scopes restore the parent; out-of-page boxes are clipped',async()=>{
  const t=fixture();
  t.ops=[['save'],['transform',[2,0,0,2,10,10]],['beginGroup',[{matrix:[2,0,0,2,10,10]}]],
    ['paintFormXObjectBegin',[[20,0,0,10,5,15]]],['paintImageXObject'],['paintFormXObjectEnd'],
    ['endGroup'],['restore'],['transform',[40,0,0,10,-10,615]],['paintImageMaskXObject']];
  assert.deepEqual((await t.run()).pages[0].items,[image(60,1680,120,60),image(0,0,90,15)]);
});

test('repeat and grouped image transforms retain individual positions and coalesce exact duplicates',async()=>{
  const t=fixture();
  t.ops=[['paintImageXObjectRepeat',['object',20,10,new Float32Array([10,30,40,30])]],
    ['paintInlineImageXObjectGroup',[null,[{transform:[20,0,0,10,10,30]}]]],
    ['paintImageMaskXObjectGroup',[[{transform:[0,20,-10,0,20,30]}]]],
    ['paintImageMaskXObjectRepeat',[null,20,0,0,10,[70,30]]]];
  assert.deepEqual((await t.run()).pages[0].items,[
    image(30,1740,60,30),image(120,1740,60,30),image(30,1710,30,60),image(210,1740,60,30)
  ]);
});

test('blank pages and full-sheet scans expose no invented task objects',async()=>{
  const t=fixture();
  const empty={pages:[{page:1,items:[]}]};
  assert.deepEqual(await t.run(),empty);
  t.ops=[['transform',[620,0,0,620,0,0]],['paintImageXObject',['scan',2480,3508]]];
  assert.deepEqual(await t.run(),empty);
});

test('invalid file, mismatched source, unbound solution sheet and canceled imports never load the parser',async()=>{
  for(const change of [t=>t.file.size=9*1024*1024,t=>t.file.type='image/jpeg',
    t=>t.sheet.sourceSha256='0'.repeat(64),t=>delete t.sheet.sourceSha256,
    t=>t.sheet.pages=Array(9).fill({}),t=>t.controller.abort()]){
    const t=fixture();
    change(t);
    await assert.rejects(t.run());
    assert.deepEqual(t.events,[]);
  }
});

test('dimension mismatch, invalid transforms and excessive operator/data counts close all resources',async()=>{
  for(const change of [t=>t.sheet.pages[0].height--,t=>t.ops=[['transform',[NaN,0,1,2,3,4]]],
    t=>t.ops=[['restore']],t=>t.ops=Array(129).fill(['save']),
    t=>t.ops=Array(120001).fill(['save']),t=>t.items=Array(4001).fill(sample)]){
    const t=fixture();
    change(t);
    await assert.rejects(t.run());
    assert.deepEqual(t.events,['open','cleanup','destroy']);
  }
});

test('cancellation interrupts a pending operator request and discards results',async()=>{
  const t=fixture();
  t.pending=()=>new Promise(()=>queueMicrotask(()=>t.controller.abort()));
  await assert.rejects(t.run(),{name:'AbortError'});
  assert.deepEqual(t.events,['open','cleanup','destroy']);
});
test('a filled, editable text widget is not flattened into a student worksheet',async()=>{
  const {hasEnteredText}=await import('./pdf-elements.mjs');
  const field={subtype:'Widget',fieldType:'Tx'};
  assert(!hasEnteredText([{...field,fieldValue:'  '},{...field,readOnly:true,fieldValue:'Example'},
    {...field,fieldType:'Btn',fieldValue:'Off'}]));
  assert(hasEnteredText([{...field,fieldValue:'Private entry'}]));
  assert(hasEnteredText([{...field,fieldValue:'0'}]));
});
