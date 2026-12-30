import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas,loadImage} from '@napi-rs/canvas';
import {gray} from './page-mosaic.mjs';
import {borders,createPage,N} from './sheet-plane.mjs';

const W=1260,H=1788;
// Stationary page edges, small residual offset of the writing after
// rectification. Neither input contains all the sharp lines.
function exposure(dx,soft){
  const shot=createCanvas(1536,2048),g=shot.getContext('2d');
  g.fillStyle='#35312c';g.fillRect(0,0,1536,2048);
  g.translate(136,128);
  g.fillStyle='#e7e7e7';g.fillRect(0,0,W,H);
  g.fillStyle='#151520';
  for(let i=0;i<18;i++){
    g.font=i===0?'bold 36px Arial':'27px Arial';
    g.filter=(i<5&&soft||i===15&&!soft)?'blur(2px)':'none';
    g.fillText('Eine verbundene Handschrift aus der dritten Klasse. Typische Schrift.',21+dx,132+i*83);
  }
  const p=createCanvas(384,512).getContext('2d');
  p.drawImage(shot,0,0,384,512);
  const im=gray(p.getImageData(0,0,384,512)),ed=borders(im);
  assert.ok(ed.H);
  return [im,ed,shot];
}
const initial=exposure(0,true);
const truth=gray(exposure(0,false)[2].getContext('2d').getImageData(136,128,W,H)).values;

// Keep the same page coordinates across the line. Independently aligning
// each part of the word would mask a step at the first interior seam.
function damage(actual,x0,x1){
  let count=0,ink=0;
  for(let y=70;y<485;y++)for(let x=x0;x<x1;x++){
    const k=x+W*y;
    if(truth[k]<135)ink++;
    if((truth[k]<115&&actual[k]>165)||(truth[k]>202&&actual[k]<118))count++;
  }
  assert.ok(ink>200);
  return count/ink;
}
function measure(g){
  const a=gray(g.getImageData(0,0,W,H)).values;
  return {outer:damage(a,15,155),seam:damage(a,155,220),inner:damage(a,220,410)};
}

for(const dx of [0,-4,4])test('left edge preserves the position of crossing words, offset '+dx,async t=>{
  const next=exposure(dx,false),photo=createCanvas(1,1);
  const page=createPage(photo,initial[0],initial[1].H);
  for(const sample of [initial,initial,next,next,next])assert.ok(page.merge(...sample));
  page.release();
  const raw=measure(photo.getContext('2d'));
  const jpeg=await loadImage(photo.toBuffer('image/jpeg',93));
  const decoded=createCanvas(W,H).getContext('2d');
  decoded.drawImage(jpeg,0,0);
  const saved=measure(decoded);
  t.diagnostic(JSON.stringify({dx,raw,saved,progress:page.progress}));
  assert.equal(page.progress,N,'both exposures are needed to complete the sheet');
  for(const result of [raw,saved]){
    assert.ok(result.seam<.18,'split word at the first vertical seam');
    assert.ok(result.outer<.15,'offset discarded for the whole outer block');
    assert.ok(result.inner<.22,'the rest of the line moved');
  }
});
