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
function softPage(radius){
 const frame=shot(),ctx=frame.c.getContext('2d');
 ctx.filter='blur('+radius+'px)';ctx.drawImage(source,0,0);
 const prev=createCanvas(384,512).getContext('2d');
 prev.imageSmoothingQuality='high';prev.drawImage(frame.c,0,0,384,512);
 const pix=prev.getImageData(0,0,384,512);
 return {c:frame.c,im:gray(pix),result:inspect(pix)};
}
test('a green region upgrades while its neighbours are blurry, a later softer full sheet never degrades it',()=>{
 const {first,next,out}=start(softPage(1.45));
 assert.ok(first.complete);
 const crop=()=>out.getContext('2d').getImageData(110,110,400,310);
 const initial=quality(gray(crop()),[0,0,400,310]);
 const lower=out.getContext('2d').getImageData(100,1110,400,310).data;
 next(top);const got=next(top);
 assert.ok(got.improved?.length>0);
 assert.ok(quality(gray(crop()),[0,0,400,310]).score>initial.score+.1);
 assert.deepEqual(out.getContext('2d').getImageData(100,1110,400,310).data,lower);
 const best=crop().data;
 for(const f of [softPage(1.6),bottom,softPage(1.6)])next(f);
 assert.deepEqual(crop().data,best);
});
test('a continuous slow sweep fills the missing half before the camera stops',()=>{
 const {first,next}=start(top);assert.ok(!first.complete);
 let state;
 for(let i=1;i<=5;i++){
   state=next(shot({ty:-i*24,blur:'top'}));
   assert.ok(state.m);assert.equal(state.resting,false);
 }
 assert.equal(state.complete,true);
});
test('changing pages after all cells went green retains the best page',()=>{
 const {next,out}=start(base),before=out.toBuffer('image/png');
 for(let i=0;i<3;i++)assert.equal(next(shot({other:true})).m,undefined);
 assert.ok(out.toBuffer('image/png').equals(before));
});
test('a zoomed moving pass upgrades green regions on both ends of a sheet',()=>{
 const {first,next}=start(softPage(1.45));
 assert.ok(first.complete);
 const upgraded=new Set();
 function advance(frame){
   const state=next(frame);
   assert.ok(state.m,'lost page during a gradual sweep');
   for(const i of state.improved||[])upgraded.add(i);
   assert.equal(state.good.filter(Boolean).length,24);
 }
 for(let i=1;i<=12;i++)advance(shot({zoom:1+i*.03,ty:i*16}));
 for(let i=8;i>=-10;i--)advance(shot({zoom:1.36,ty:i*24}));
 assert.ok([...upgraded].some(i=>i<4)&&[...upgraded].some(i=>i>=20),JSON.stringify([...upgraded]));
});

function live(frame){
  const video=createCanvas(W,H);video.videoWidth=W;video.videoHeight=H;
  const out=createCanvas(1,1),scanner=collect(out,video,frame.im,frame.result.box,{continuous:true});
  const next=({c,im,result})=>{video.getContext('2d').drawImage(c,0,0);return scanner.update(im,result.box)};
  return {next,out,scanner,first:next(frame)};
}
test('live mode cannot complete from one still even if perfectly sharp',()=>{
 const {first,next}=live(base);
 assert.equal(first.complete,false);assert.equal(first.good.filter(Boolean).length,0);
 assert.equal(next(base).complete,false);
 const last=next(base);
 assert.ok(last.complete);assert.ok(last.sources>=2);
});
test('a saved close-up taken BEFORE overview contributes sharp strokes to the final page',()=>{
 const near=shot({zoom:1.55,ty:-368,tx:32});
 const {next,out,scanner}=live(top);
 const part=scanner.update(near.im,undefined,near.c);
 assert.ok(part?.m,'cannot register close-up');
 assert.ok(part.owners.slice(12).includes(2),'no pixels recovered');
 next(top);next(top);
 const crop=out.getContext('2d').getImageData(430,1250,350,240);
 assert.ok(quality(gray(crop),[0,0,350,240]).focused);
});
test('tight portrait with tilted edges and a diagonal shadow can enter the scanner',()=>{
 const c=createCanvas(384,512),g=c.getContext('2d');
 g.fillStyle='#25262a';g.fillRect(0,0,384,512);
 g.translate(0,5);g.beginPath();g.moveTo(32,31);g.lineTo(355,21);g.lineTo(365,496);g.lineTo(25,491);
 g.fillStyle='#d3d1c5';g.fill();g.fillStyle='#272938';g.font='9px Arial';
 for(let i=0;i<14;i++)g.fillText('Der Igel geht fort '+i+'. Es wahr ein mal.',57,186+11*i);
 g.fillStyle='rgba(55,56,70,.24)';g.beginPath();g.moveTo(25,88);g.lineTo(281,480);g.lineTo(25,480);g.fill();
 const result=inspect(g.getImageData(0,0,384,512));
 assert.ok(result.box,result.hint);
});
test('a short last page can still be aligned on consecutive overview frames',()=>{
  const c=createCanvas(W,H),g=c.getContext('2d');
  g.fillStyle='#25262a';g.fillRect(0,0,W,H);g.fillStyle='#eee';g.fillRect(120,116,1290,1840);
  g.fillStyle='#203058';g.font='46px Arial';g.fillText('Und so ging alles gut aus.',255,305);
  const small=createCanvas(384,512).getContext('2d');small.drawImage(c,0,0,384,512);
  const pix=small.getImageData(0,0,384,512);
  const frame={c,im:gray(pix),result:inspect(pix)};
  assert.ok(frame.result.box,frame.result.hint);
  const {next}=live(frame);next(frame);
  assert.equal(next(frame).complete,true);
});
