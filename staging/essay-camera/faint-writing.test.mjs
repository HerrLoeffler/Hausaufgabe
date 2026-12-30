import {createCanvas,loadImage} from '@napi-rs/canvas';
import {gray} from './page-mosaic.mjs';
import {borders,createPage} from './sheet-plane.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
const W=1260,H=1788;
function exposure(blur,shift,shade){
  const shot=createCanvas(1536,2048),g=shot.getContext('2d');
  g.fillStyle='#35312c';g.fillRect(0,0,1536,2048);
  g.translate(136+shift,128);
  g.fillStyle='#fff';g.fillRect(0,0,W,H);
  g.fillStyle='#121534';g.font='bold 34px Arial';g.fillText('Ein Tag am See',85,145);
  g.strokeStyle='rgb('+shade+','+shade+','+shade+')';g.lineWidth=3;g.lineJoin='round';
  g.filter=blur?'blur('+blur+'px)':'none';
  g.beginPath();g.moveTo(238,748);
  for(let i=0;i<11;i++){
    const x=238+i*41,h=14+i*7%25;
    g.bezierCurveTo(x+21,735,x+24,748-h,x+15,748-h);
    g.bezierCurveTo(x+4,748-h,x+10,753,x+41,748);
  }
  g.stroke();
  const p=createCanvas(384,512).getContext('2d');
  p.drawImage(shot,0,0,384,512);
  const im=gray(p.getImageData(0,0,384,512)),ed=borders(im);
  assert.ok(ed.H);
  return [im,ed,shot];
}
for(const blur of [1.2,1.6])test('faint loops resolve only on a sharp return after blur '+blur,async()=>{
  const bright=236,photo=createCanvas(1,1);
  let page;
  for(const [i,shift] of [0,4,0].entries()){
    const f=exposure(blur,shift,bright);
    page??=createPage(photo,f[0],f[1].H);
    page.merge(...f,false,false,i*240);
    assert.ok(!page.complete);
  }
  assert.ok(page.pendingText);
  for(const [i,shift] of [0,4,0,4].entries())page.merge(...exposure(0,shift,bright),false,false,24000+i*240);
  assert.ok(page.complete);
  page.release();
  const g=createCanvas(W,H).getContext('2d');
  g.drawImage(await loadImage(photo.toBuffer('image/jpeg',93)),0,0);
  const actual=gray(g.getImageData(225,695,500,67)).values;
  const truth=gray(exposure(0,0,bright)[2].getContext('2d').getImageData(136+225,128+695,500,67)).values;
  let retained=0,n=0;
  for(let i=0;i<truth.length;i++)if(truth[i]<=238){
    n++;if(actual[i]<=245)retained++;
  }
  assert.ok(n>1000&&retained>.87*n);
});
