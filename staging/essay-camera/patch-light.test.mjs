import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas,loadImage} from '@napi-rs/canvas';
import {gray} from './page-mosaic.mjs';
import {borders,createPage} from './sheet-plane.mjs';

// Give two exposures different light and complementary soft rows. The
// sharp ink in each exposure must survive the join with its own colour.
function lit(bg,parity,axis){
  const shot=createCanvas(1536,2048),g=shot.getContext('2d');
  g.fillStyle='#35312c';g.fillRect(0,0,1536,2048);
  g.translate(136,128);
  const grad=g.createLinearGradient(0,0,...axis);
  grad.addColorStop(0,bg);grad.addColorStop(1,parity?'#f9e9c3':'#dae7f8');
  g.fillStyle=grad;g.fillRect(0,0,1260,1788);
  for(let i=0;i<18;i++){
    const y=132+i*83;
    g.filter=i%2===parity?'none':'blur(2px)';
    g.fillStyle=i%2?'#1937b1':'#b32a26';
    g.font='30px Arial';
    g.fillText('Der kleine Frosch '+(i+1)+' sitzt am Ufer.',115,y);
    g.fillRect(70,y-18,18,18);
    g.filter='none';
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
for(const axis of [[0,1788],[1260,0],[1260,1788]])test('opposing warm and cool gradients in complementary exposures retain ink, drawing and highlighter '+axis,async t=>{
  const first=lit('#f9e9c3',0,axis),next=lit('#dae7f8',1,axis);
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
    // JPEG colour bleed near the ink can affect single pixels. Take the median of a paper strip.
    const paper=[];
    for(let x=90;x<=104;x++){
      const [r,,b]=read(x,y-9);paper.push(r-b);
    }
    casts.push(paper.sort((a,b)=>a-b)[7]);
    const [red,,blue]=read(79,y-9);
    const [pr,,pb]=read(770,y+1);
    assert.ok(i%2?blue-red>70:red-blue>70);
    const [hr,,hb]=read(725,y+20),[dr,dg]=read(1060,y);
    marks.push(hr-hb);draws.push(dg-dr);rules.push(pb-pr);
  }
  assert.ok(Math.min(...marks)>70&&Math.min(...draws)>50&&Math.min(...rules)>7);
  t.diagnostic(JSON.stringify({sources:page.sources,casts,marks,draws,rules}));
  assert.ok(Math.max(...casts)-Math.min(...casts)<10);
});

// Two previously shadowed, diagonally adjacent patches can deadlock
// when each mistakes the other's provisional brightness for writing.
function shadowPass(dx,dim,z=1){
  const shot=createCanvas(1536,2048),g=shot.getContext('2d');
  g.fillStyle='#35312c';g.fillRect(0,0,1536,2048);
  g.translate(768+dx,1024+Math.floor(dx*.35));
  g.rotate(-.025+.0006*dx+(z-1)*.019);g.transform(z,.002,-.016*z,z,0,0);
  const t=(z-1)/.56;
  g.translate(-1260*(.5-.438*t),-1788*(.5+.205*t));
  const paper=g.createLinearGradient(0,1788,1260,596);
  paper.addColorStop(0,'#c7b08c');paper.addColorStop(.38,'#e1ccac');paper.addColorStop(1,'#eee0c7');
  g.fillStyle=paper;g.fillRect(0,0,1260,1788);
  g.fillStyle='#262524';g.font='23px Arial';
  for(let i=0;i<14;i++)g.fillText('Die Pflanzen im Beet sind noch klein. '+i,95,142+i*70);
  const shadow=g.createRadialGradient(40+4*dx,1530,180,95+3*dx,1390,655);
  shadow.addColorStop(0,'rgba(40,34,32,'+dim+')');shadow.addColorStop(1,'rgba(40,34,32,0)');
  g.fillStyle=shadow;g.fillRect(0,0,1260,1788);
  const p=createCanvas(384,512).getContext('2d');
  p.drawImage(shot,0,0,384,512);
  const im=gray(p.getImageData(0,0,384,512));
  return [im,borders(im),shot];
}

for(const dim of [.47,.56])test('lifting a shadow unlocks the last paper joins during a close pass '+dim,async ()=>{
  const first=shadowPass(0,dim);
  const photo=createCanvas(1,1),page=createPage(photo,first[0],first[1].H);
  for(const sample of [first,shadowPass(4,dim),shadowPass(-4,dim)])assert.ok(page.merge(...sample));
  assert.ok(page.progress>0&&!page.complete);
  assert.ok(page.merge(...shadowPass(0,.18,1.32)));
  assert.ok(!page.complete);
  assert.ok(page.merge(...shadowPass(4,.18,1.32)));
  assert.ok(page.complete);
  for(const shift of [-4,2])assert.ok(page.merge(...shadowPass(shift,.18)));
  assert.ok(page.complete);
  page.release();
  const g=photo.getContext('2d');
  g.drawImage(await loadImage(photo.toBuffer('image/jpeg',96)),0,0);
  const paper=gray(g.getImageData(154,1570,52,52)).values;
  assert.ok(Math.max(...paper)-Math.min(...paper)<12);
});
