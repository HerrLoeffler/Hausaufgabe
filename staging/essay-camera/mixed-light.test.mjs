import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas,loadImage} from '@napi-rs/canvas';
import {gray} from './page-mosaic.mjs';
import {borders,createPage} from './sheet-plane.mjs';

// A desk lamp and a window illuminate opposite sides of a moving shadow.
// Alternate which lines are sharp, so the JPEG requires both exposures.
function mixed(odd){
  const shot=createCanvas(1536,2048),g=shot.getContext('2d');
  g.fillStyle='#35312c';g.fillRect(0,0,1536,2048);
  g.translate(136,128);
  const grad=g.createLinearGradient(0,0,1260,1788);
  grad.addColorStop(odd ? .18 : .52,'#f9e9c3');
  grad.addColorStop(odd ? .30 : .64,'#acb8ce');
  g.fillStyle=grad;g.fillRect(0,0,1260,1788);
  for(let i=0;i<18;i++){
    const y=132+i*83;
    g.filter=i%2===odd?'none':'blur(2px)';
    g.fillStyle=i%2?'#1937b1':'#b32a26';
    g.font='30px Arial';
    g.fillText('Ein Igel sucht ein Nest. Nummer '+(i+1),115,y);
    g.fillRect(70,y-18,18,18);
    g.filter='none';
    g.fillStyle='rgba(0,0,0,.12)';g.fillRect(667,y-22,5,21);
    g.fillStyle='#fff176';g.fillRect(695,y+13,240,20);
    g.fillStyle='#4b9b66';g.fillRect(1040,y-18,40,40);
    g.fillStyle='#a1b3d2';g.fillRect(690,y,300,3);
  }
  const p=createCanvas(384,512).getContext('2d');
  p.drawImage(shot,0,0,384,512);
  const im=gray(p.getImageData(0,0,384,512)),edge=borders(im);
  assert.ok(edge.H);
  return [im,edge,shot];
}
test('moving warm and cool shadows do not leave coloured seams in the JPEG',async t=>{
  const first=mixed(0),next=mixed(1);
  const photo=createCanvas(1,1),page=createPage(photo,first[0],first[1].H);
  for(const frame of [first,first,first,next,next,next])assert.ok(page.merge(...frame));
  assert.ok(page.sources>1);
  page.release();
  const g=photo.getContext('2d');
  g.drawImage(await loadImage(photo.toBuffer('image/jpeg',96)),0,0);
  const read=(x,y)=>g.getImageData(x,y,1,1).data;
  const casts=[],marks=[],draws=[],rules=[];
  for(let i=0;i<18;i++){
    const y=132+i*83;
    for(const x of [100,605,663,1012,1120]){
      const [r,,b]=read(x,y-9);casts.push(Math.abs(r-b));
    }
    const [red,,blue]=read(79,y-9);
    const pencil=read(669,y-9)[1],paper=read(660,y-9)[1];
    assert.ok(paper-pencil>15,'a pale pencil stripe lost contrast');
    const [pr,,pb]=read(770,y+1);
    assert.ok(i%2?blue-red>70:red-blue>70);
    const [hr,,hb]=read(725,y+20),[dr,dg]=read(1060,y);
    marks.push(hr-hb);draws.push(dg-dr);rules.push(pb-pr);
  }
  t.diagnostic(JSON.stringify({sources:page.sources,casts,marks,draws,rules}));
  assert.ok(Math.min(...marks)>70&&Math.min(...draws)>50&&Math.min(...rules)>7);
  assert.ok(Math.max(...casts)<12);
});
