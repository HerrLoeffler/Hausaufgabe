import {test} from 'node:test';
import assert from 'node:assert/strict';
import {identifyScanParts,readScanElements} from './scan-elements.mjs';

function fixture(){
  const page={width:1000,height:500,fields:[{x:100,y:300,w:500,h:80}],
    tasks:[{task:1,x:50,y:30,w:900,h:400}]};
  const data=new Uint8ClampedArray(page.width*page.height*4).fill(255);
  function paint(x,y,w,h,colour=[32,48,50]){
    for(let i=y;i<y+h;i++)for(let j=x;j<x+w;j++)data.set(colour,4*(i*page.width+j));
  }
  return {page,data,paint};
}
const word=(x,y,w,text,conf=95)=>[5,1,1,1,1,1,x,y,w,18,conf,text].join('\t');
const scan=(f,...tsv)=>identifyScanParts(f.page,f.data,tsv.join('\n'));

test('separates illustrations and price labels despite a tinted backdrop',()=>{
  const f=fixture();
  f.paint(600,60,280,240,[245,247,249]);
  f.paint(650,90,90,120,[235,110,66]);
  const list=scan(f,word(798,100,50,'42'),word(856,100,16,'€'));
  assert.equal(list.length,2);
  assert.equal(list[0].kind,'image');
  assert(list[0].x<=650&&list[0].x+list[0].w>=740);
  assert(list[0].x+list[0].w<list[1].x);
  assert.equal(list[1].text,'42 €');
});

test('excludes question numbers, score marks, out-of-task text and answer boxes',()=>{
  const f=fixture();
  f.paint(240,302,90,74);
  const items=scan(f,word(80,60,22,'1.'),word(115,60,90,'Ordne'),word(214,60,42,'zu.'),
    word(881,60,24,'/4'),word(100,310,95,'Beispiel'),word(200,460,90,'Seite'));
  assert.deepEqual(items.map(i=>i.text),['Ordne zu.']);
  assert(items[0].x>102);
});

test('offline fallback yields an untranscribed replaceable region without inventing text',()=>{
  const f=fixture();
  for(let i=0;i<6;i++)f.paint(100+12*i,180,7,18);
  const items=scan(f,word(100,180,70,'unsicher',45));
  assert.equal(items.length,1);
  assert.equal(items[0].text,'');
  assert.equal(items[0].kind,'text');
});

test('sparse table rules and thin frames alone never become graphics',()=>{
  const f=fixture();
  for(let row=0;row<5;row++)f.paint(90,80+30*row,600,1);
  for(let col=0;col<5;col++)f.paint(90+150*col,80,1,121);
  assert.deepEqual(scan(f),[]);
});

test('ignores a spurious OCR token inside an illustration',()=>{
  const f=fixture();
  f.paint(470,90,105,115);
  assert.deepEqual(scan(f,word(482,130,52,'Haus')).map(i=>i.kind),['image']);
});

test('scanned pages must be local and bounded',async()=>{
  const f=fixture();
  assert.throws(()=>identifyScanParts(f.page,f.data.slice(1)),/Seitenmaße/);
  await assert.rejects(readScanElements({pages:[f.page]}),/Aufgabenblatt/);
  await assert.rejects(readScanElements({pages:Array(9).fill(f.page),sourceSha256:'a'.repeat(64)}),/Aufgabenblatt/);
  await assert.rejects(readScanElements({pages:[{...f.page,image:'https://example.invalid/image'}],sourceSha256:'a'.repeat(64)}),/Aufgabenbild/);
});

test('a cancelled import never initiates OCR',async()=>{
  const c=new AbortController();
  c.abort();
  await assert.rejects(readScanElements({pages:[],sourceSha256:'a'.repeat(64)},c.signal),{name:'AbortError'});
});

test('compact subquestion crops remain eligible for recognition after reopening',async()=>{
  const page={width:740,height:80,fields:[]};
  const data=new Uint8ClampedArray(page.width*page.height*4).fill(255);
  assert.equal(identifyScanParts(page,data,word(120,30,110,'31 %')).at(0).text,'31 %');
  await assert.rejects(readScanElements({pages:[page],sourceSha256:'not-a-digest'}),/Aufgabenblatt/);
});
