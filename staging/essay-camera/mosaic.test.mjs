import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {inspect} from './live-camera.mjs';
import {collect,gray,track,project,quality} from './page-mosaic.mjs';
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas');
globalThis.document={createElement:()=>createCanvas(1,1)};
const W=1536,H=2048;
function sheet(other=false){
  const c=createCanvas(W,H),ctx=c.getContext('2d');
  ctx.fillStyle='#263a42';ctx.fillRect(0,0,W,H);ctx.fillStyle='#efeee9';ctx.fillRect(184,176,1168,1680);
  ctx.fillStyle='#1b335a';ctx.font='42px Arial';
  const lines=other?['Morgens war der Himmel voller Sterne.','Noch einmal lief der Hund zur Tür.','Vor der Schule spielten viele Kinder.']:
    ['Beim alten Schlos lag ein blauer Stein.','Dann rannte der kleine Igel in den Wald.','Plötzlig raschelte etwas unter dem Laub.','Die Maus kam hinter einem Baum hervor.'];
  for(let i=0;i<24;i++)ctx.fillText(lines[i%lines.length]+' '+i,240+i%4*11,254+i*65);
  return c;
}
const source=sheet(),alternate=sheet(true);
function shot({other=false,blur='',zoom=1,tx=0,ty=0}={}){
 const c=createCanvas(W,H),ctx=c.getContext('2d'),src=other?alternate:source;
 ctx.translate(W/2+tx,H/2+ty);ctx.scale(zoom,zoom);ctx.translate(-W/2,-H/2);ctx.drawImage(src,0,0);
 if(blur){
  ctx.beginPath();ctx.rect(196,blur==='top'?193:1016,1144,815);ctx.clip();ctx.filter='blur(5px)';ctx.drawImage(src,0,0);
 }
 const small=createCanvas(384,512),s=small.getContext('2d');s.imageSmoothingQuality='high';s.drawImage(c,0,0,384,512);
 const pix=s.getImageData(0,0,384,512);
 return {c,im:gray(pix),result:inspect(pix)};
}
const base=shot(),top=shot({blur:'bottom'}),bottom=shot({blur:'top'});
function start(frame){
  const video=createCanvas(W,H);video.videoWidth=W;video.videoHeight=H;
  const out=createCanvas(1,1),scanner=collect(out,video,frame.im,frame.result.box);
  const next=({c,im,result})=>{video.getContext('2d').drawImage(c,0,0);return scanner.update(im,result.box)};
  return {next,out,first:next(frame)};
}
test('focus responds to blur and shade, independent of OCR',()=>{
 const measure=({c})=>quality(gray(c.getContext('2d').getImageData(300,1300,256,256)),[0,0,256,256]);
 assert.ok(measure(base).focused);assert.ok(!measure(top).focused);assert.equal(measure(top).flat,false);
 const dark=quality({width:200,height:200,values:new Uint8Array(40000).fill(60)},[0,0,200,200]);
 assert.ok(dark.shaded);
});
test('full sharp page is captured and includes every corner',()=>{
 const {first,out}=start(base);
 assert.equal(first.complete,true);assert.ok(out.height>=1680);assert.ok(out.width>=1168);
});
test('same paper with complementary focus yields one sharper image',()=>{
 const {next,out,first}=start(top);
 const rect=[200,1100,250,350],measure=()=>quality(gray(out.getContext('2d').getImageData(...rect)),[0,0,250,350]);
 assert.ok(!first.complete&&first.good.some(Boolean));assert.ok(!measure().focused);
 const before=out.getContext('2d').getImageData(120,120,400,320).data;
 next(bottom);const result=next(bottom);
 assert.ok(result.complete,JSON.stringify(result));assert.ok(measure().focused);
 assert.deepEqual(out.getContext('2d').getImageData(120,120,400,320).data,before);
});
test('changed page does not overwrite any stored tile',()=>{
 const {next,out}=start(top),snapshot=out.toBuffer('image/png'),other=shot({other:true});
 for(let i=0;i<4;i++)assert.equal(next(other).m,undefined);
 assert.ok(out.toBuffer('image/png').equals(snapshot));
});
test('overlapping close-ups track positions even when corners leave frame',()=>{
 const locate=track(base.im,base.result.box);
 for(let i=1;i<=9;i++){
   const zoom=1+i*.047,frame=shot({zoom,ty:-i*16,tx:i*7});
   const result=locate(frame.im,frame.result.box);
   assert.ok(result,'lost frame '+i);
   const p=project(result.m,210,310);
   assert.ok(Math.hypot(p[0]-(192+18*zoom+i*7/4),p[1]-(256+54*zoom-i*4))<1.6,'drift '+i);
 }
});

test('a zoomed and shifted view replaces only the unfinished lower half',()=>{
 const {first,next,out}=start(top);
 const upper=out.getContext('2d').getImageData(80,100,1130,760).data;
 let result;
 for(let i=1;i<=8;i++)result=next(shot({zoom:1+i*.032,ty:-i*28,blur:'top'}));
 const near=shot({zoom:1.256,ty:-224,blur:'top'});
 for(let i=0;i<4;i++)result=next(near);
 assert.equal(result.complete,true,JSON.stringify(result));
 assert.deepEqual(out.getContext('2d').getImageData(80,100,1130,760).data,upper);
 const restored=gray(out.getContext('2d').getImageData(430,1250,350,240));
 assert.ok(quality(restored,[0,0,350,240]).focused);
});
test('a bright reflection blocks the affected area instead of declaring the page complete',()=>{
 const frame=shot(),ctx=frame.c.getContext('2d');
 ctx.fillStyle='white';ctx.fillRect(500,500,252,205);
 const {first}=start(frame);
 assert.equal(first.complete,false);assert.match(first.hint,/spiegelt/);
});
