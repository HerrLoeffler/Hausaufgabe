import test from 'node:test';
import assert from 'node:assert/strict';
import {mapPaperParts,composePaperParts} from './paper-parts.mjs';

const sheet={pages:[{page:1,width:800,height:1000}]};
const field={x:120,y:80,w:70,h:10};
const jpeg='data:image/jpeg;base64,/9j/2Q==';
const png='data:image/png;base64,iVBORw0KGgo=';
const crop={page:1,id:'1a',rect:{x:100,y:120,w:400,h:200},width:200,height:100,fields:[field],imageDataUrl:jpeg};
const text={kind:'text',x:110,y:140,w:180,h:40,text:'Wie teuer ist der Helm?'};
const price={kind:'text',x:330,y:140,w:100,h:40,text:'85 €'};
const image={kind:'image',x:110,y:202,w:100,h:100};
const mapped=items=>mapPaperParts(sheet,{pages:[{page:1,items}]},[crop])[0];

test('maps page geometry to crop pixels, keeps prices and blank scan prompts',()=>{
  assert.deepEqual(mapped([price,text,text,image]),[
    {kind:'text',x:5,y:10,w:90,h:20,text:text.text},
    {kind:'text',x:115,y:10,w:50,h:20,text:'85 €'},
    {kind:'image',x:5,y:41,w:50,h:50}
  ]);
  assert.equal(mapped([{...text,text:''}])[0].text,'');
  assert.equal(mapped([{...price,text:'19,5 % Rabatt'}]).length,1);
  assert.deepEqual(mapPaperParts(sheet,{pages:[]},[crop]),[[]]);
});

test('excludes numbers of exercises, printed scores, markup, fields and clipped elements',()=>{
  for(const label of ['1.', 'a)', 'Teilaufgabe 2', '1. Überschrift','___ / 2', '3 Punkte','<img src=x>']){
    assert.deepEqual(mapped([{...text,text:label}]),[]);
  }
  assert.deepEqual(mapped([{...text,x:95},{...text,x:340,y:280,w:120,h:18},{...text,w:NaN}]),[]);
  assert.throws(()=>mapped(null));
  assert.throws(()=>mapPaperParts(sheet,{pages:[]},[{...crop,page:2}]));
});

test('prefers pictures over embedded OCR but never allows ambiguous overlapping peers',()=>{
  assert.deepEqual(mapped([image,{...text,x:112,y:215,w:80}]),mapped([image]));
  assert.deepEqual(mapped([text,{...text,x:120}]),[]);
  assert.deepEqual(mapped([image,{...image,x:114}]),[]);
  assert.deepEqual(mapped([image,{...text,x:112,y:215,w:80,text:'1a)'}]),[]);
});

function mockCanvas(t){
  const events=[];
  class Bitmap {
    async decode(){
      events.push(['decode',this.src]);
      [this.naturalWidth,this.naturalHeight]=this.src===jpeg?[200,100]:[40,20];
    }
  }
  const canvas={
    getContext(){return {
      canvas,drawImage(img,...xy){events.push(['image',img.src,...xy]);},
      getImageData(){return {data:Uint8ClampedArray.from(Array(20000).fill([220,236,255,255]).flat())};},
      fillRect(...box){events.push(['fill',this.fillStyle,...box]);},
      measureText(value){return {width:value.length*8,actualBoundingBoxAscent:10,actualBoundingBoxDescent:2};},
      fillText(...args){events.push(['text',...args]);}
    }},
    toDataURL(type){assert.equal(type,'image/jpeg');return jpeg;}
  };
  const globals={Image:Bitmap,document:{createElement:type=>{assert.equal(type,'canvas');return canvas;}}};
  for(const [name,value] of Object.entries(globals)){
    const before=Object.getOwnPropertyDescriptor(globalThis,name);
    Object.defineProperty(globalThis,name,{value,configurable:true});
    t.after(()=>{if(before)Object.defineProperty(globalThis,name,before);else delete globalThis[name]});
  }
  return events;
}

test('replaces only the selected rectangles, retains tint and contains the new image',async t=>{
  const events=mockCanvas(t);
  const [amount,photo]=mapped([price,image]);
  const edits=[{...amount,text:'95 €'},{...photo,imageDataUrl:png}];
  const snapshot=structuredClone(edits);
  assert.equal(await composePaperParts(crop,edits),jpeg);
  assert.deepEqual(edits,snapshot);
  assert.deepEqual(events.filter(e=>e[0]==='fill'),[
    ['fill','rgb(220,236,255)',115,10,50,20],['fill','rgb(220,236,255)',5,41,50,50]
  ]);
  assert.deepEqual(events.find(e=>e[0]==='text'),['text','95 €',116,24]);
  assert.deepEqual(events.at(-1),['image',png,5,53,50,25]);
});

test('rejects clipping, unsafe sources and overlapping or distorted geometry',async t=>{
  const events=mockCanvas(t);
  const [amount,photo]=mapped([price,image]);
  await assert.rejects(composePaperParts(crop,[{...amount,text:'Dieser Satz ist viel zu lang.'}]),/kürzen/);
  assert(!events.some(e=>e[0]==='text'));
  for(const edits of [[{...amount,text:'<script>'}],[{...amount,text:'x\ny'}],[{...amount,text:''}],
    [{...amount,...field}],[{...amount,x:-2}],[amount,amount],[{...photo,kind:'vector'}],
    [{...photo,imageDataUrl:'https://example.invalid/x.png'}],[{...photo,imageDataUrl:'data:image/svg+xml;base64,QQ=='}],
    [{...photo,imageDataUrl:'data:image/png;base64,PHN2Zz4='}]]){
    await assert.rejects(composePaperParts(crop,edits));
  }
  await assert.rejects(composePaperParts({...crop,imageDataUrl:'file:///tmp/x.png'},[]));
  await assert.rejects(composePaperParts({...crop,width:201},[]));
  assert(events.filter(e=>e[0]==='decode').every(e=>e[1]===jpeg));
});
