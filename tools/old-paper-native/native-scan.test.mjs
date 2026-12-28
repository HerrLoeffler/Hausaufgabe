import test from 'node:test';
import assert from 'node:assert/strict';
import {nativeInkWords,recoverScanWords} from './native-scan.mjs';
import {consistentCellNumber} from './scan-elements.mjs';
import {compileNativeCard,nativeFromSaved} from './native-tasks.mjs';

function image(){
  const page={width:1000,height:280,page:1};
  const data=new Uint8ClampedArray(page.width*page.height*4).fill(255),tokens=[];
  const block=(x,y,w,h)=>{
    for(let i=y;i<y+h;i++)for(let j=x;j<x+w;j++){
      const n=(i*page.width+j)*4;
      data.fill(0,n,n+3);
    }
  };
  const rect=(x,y,w,h)=>{
    block(x,y,w,1);block(x,y+h-1,w,1);
    block(x,y,1,h);block(x+w-1,y,1,h);
  };
  const word=(x,y,w,h,text)=>tokens.push([5,1,1,1,1,1,x,y,w,h,91,text].join('\t'));
  const read=(fn,privateOnly)=>recoverScanWords(page,data,tokens.join('\n'),fn,privateOnly).sort((a,b)=>a.x-b.x||a.y-b.y).map(t=>t.text);
  return {page,data,word,read,rect,block};
}

test('empty squares only replace a matching glyph. Crossed boxes, numbers and a private key keep their transcript',()=>{
  const {word,rect,block,read}=image();
  rect(32,45,18,18);word(32,45,18,18,'O');word(60,46,74,16,'Aussage');
  rect(32,85,18,18);block(38,90,4,5);word(32,85,18,18,'X');word(60,86,74,16,'Andere');
  rect(32,125,18,18);word(32,125,18,18,'0');word(60,126,74,16,'Null');
  rect(32,165,18,18);word(32,165,63,18,'Rest');
  assert.deepEqual(read(),['☐','X','0','Rest','Aussage','Andere','Null']);
  assert.deepEqual(read(null,true),['O','X','0','Rest','Aussage','Andere','Null']);
});
test('recover only a clear gap within print, leaving underlines and full writing guides alone',()=>{
  const {word,block,read}=image();
  word(90,60,55,18,'Ich');block(162,77,80,2);word(267,60,90,18,'gerne.');
  word(408,60,51,18,'Text');block(407,77,54,2);block(420,65,4,9);
  block(90,167,830,2);block(90,217,135,2);
  assert.deepEqual(read(),['Ich','___','gerne.','Text']);
  assert.deepEqual(read(null,true),['Ich','gerne.','Text']);
});
test('a centered multiplication dot is distinct from a division colon',()=>{
  const {word,block,read}=image();
  word(120,46,16,20,'2');word(147,50,3,11,':');word(161,46,45,20,'1,50');
  block(147,55,3,3);
  assert.deepEqual(read(null,true),['2','·','1,50']);
  block(147,50,3,3);block(147,60,3,3);
  assert.deepEqual(read(null,true),['2',':','1,50']);
});
test('cell reads need matching confident segmentation and never substitute a letter, extrapolate or pick one reading',()=>{
  for(const [a,b,confidence,expected] of [
    ['4','4',80,'4'],['0','0',93,'0'],['0,05','0,05',99,'0,05'],['4','A',99,null],['3','8',99,null],
    ['2','2',79,null],['4','4',NaN,null],['A','A',95,null],['1.9','1,9',90,null],['','',92,null]
  ]){
    const out=consistentCellNumber(mode=>mode===6?{text:a,confidence:92}:{text:b,confidence});
    assert.equal(out,expected);
  }
  assert.equal(consistentCellNumber(()=>null),null);
});
test('recover a missing number only inside a closed grid with an actual input in the same row',()=>{
  const {word,rect,block,read}=image();
  rect(100,50,601,61);block(300,50,1,61);block(500,50,1,61);
  word(140,72,48,18,'Anzahl');block(393,72,9,16);
  let count=0;const digit=box=>{count++;assert.equal(box.x,393);return '3';};
  assert.deepEqual(read(digit),['Anzahl']);assert.equal(count,0);
  word(555,72,80,18,'___');
  assert.deepEqual(read(digit),['Anzahl','3','___']);assert.equal(count,1);
  assert.deepEqual(read(digit,true),['Anzahl','___']);assert.equal(count,1);
  assert.deepEqual(read(()=>null),['Anzahl','___']);
  assert.deepEqual(read(()=>'A'),['Anzahl','___']);
  word(390,72,17,18,'2');assert.deepEqual(read(digit),['Anzahl','2','___']);assert.equal(count,1);
});
test('invalid transcript coordinates are ignored',()=>{
  const rows=[[11,8,7,10],[-1,4,2,12],[2,50,20,7],[44,1,18,2],[9,0,1.3,1],[9,0,0,1]];
  const tsv=rows.map((r,i)=>[5,1,1,1,1,1,...r,99,String(i)].join('\t')).join('\n');
  assert.deepEqual(nativeInkWords(tsv,{height:50,width:50}).map(w=>w.text),['0']);
});
test('teacher price fields reopen with a decimal comma, stable cents and lossless tolerances',()=>{
  for(const [unit,value,expected] of [['€',22.5,'22,50'],['€',0,'0,00'],['€',.005,'0,005'],['EUR',-3,'-3,00'],['m',1.125,'1,125'],['m',1e-7,'0,0000001']]){
    const q=compileNativeCard({points:1,type:'number',text:'Betrag?',numericAnswer:expected,unit,tolerance:'0,01'},'n',1);
    assert.equal(q.numericAnswer,value);
    const card=nativeFromSaved(q);
    assert.equal(card.numericAnswer,expected);assert.equal(card.tolerance,'0,01');
    assert.deepEqual(compileNativeCard(card,'n',1),q);
  }
});
