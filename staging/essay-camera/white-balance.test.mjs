import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas,loadImage} from '@napi-rs/canvas';
import {gray} from './page-mosaic.mjs';
import {borders,createPage} from './sheet-plane.mjs';

// Give two exposures different light and complementary soft rows. The
// sharp ink in each exposure must survive the join with its own colour.
function lit(bg,parity){
  const shot=createCanvas(1536,2048),g=shot.getContext('2d');
  g.fillStyle='#35312c';g.fillRect(0,0,1536,2048);
  g.translate(136,128);
  g.fillStyle=bg;g.fillRect(0,0,1260,1788);
  for(let i=0;i<18;i++){
    const y=132+i*83;
    g.filter=i%2===parity?'none':'blur(2px)';
    g.fillStyle=i%2?'#1937b1':'#b32a26';
    g.font='30px Arial';
    g.fillText('Der kleine Frosch '+(i+1)+' sitzt am Ufer.',115,y);
    g.fillRect(70,y-18,18,18);
    g.filter='none';
    g.fillStyle='#a1b3d2';g.fillRect(690,y,300,3);
  }
  const p=createCanvas(384,512).getContext('2d');
  p.drawImage(shot,0,0,384,512);
  const im=gray(p.getImageData(0,0,384,512)),edge=borders(im);
  assert.ok(edge.H);
  return [im,edge,shot];
}
test('paper does not alternate between warm and cool across joins, coloured marks and rules remain',async t=>{
  const first=lit('#f9e9c3',0),next=lit('#dae7f8',1);
  const photo=createCanvas(1,1),page=createPage(photo,first[0],first[1].H);
  for(const frame of [first,first,first,next,next,next])assert.ok(page.merge(...frame));
  assert.ok(page.sources>1);
  page.release();
  const g=photo.getContext('2d');
  g.drawImage(await loadImage(photo.toBuffer('image/jpeg',96)),0,0);
  const read=(x,y)=>g.getImageData(x,y,1,1).data;
  const casts=[];
  for(let i=0;i<18;i++){
    const y=132+i*83;
    const [r,,b]=read(90,y-9);
    casts.push(r-b);
    const [red,,blue]=read(79,y-9);
    const [pr,,pb]=read(770,y+1);
    assert.ok(i%2?blue-red>70:red-blue>70);
    assert.ok(pb-pr>7);
  }
  t.diagnostic(JSON.stringify({sources:page.sources,casts}));
  assert.ok(Math.max(...casts)-Math.min(...casts)<10);
});
