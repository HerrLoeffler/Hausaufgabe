import test from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas} from '@napi-rs/canvas';
import {gray} from './page-mosaic.mjs';
import {borders,createPage} from './sheet-plane.mjs';

function practiceLoops(rows,blur=0,scale=2.6,colour='#757575',dx=.25){
  const sheet=createCanvas(Math.ceil(595.276*scale),Math.ceil(841.89*scale)),g=sheet.getContext('2d');
  g.fillStyle='white';g.fillRect(0,0,sheet.width,sheet.height);
  g.scale(scale,scale);
  g.fillStyle='#17283c';
  // Dark printed marks provide contrast for the softer graphite.
  for(let i=0;i<rows;i++){
    const y=70+i*21;
    for(let j=0;j<62;j++){
      const x=35+j*8;
      g.fillRect(x,y,1.8,7+j%5);
      g.fillRect(x,y+j%8,5.5,1.7);
      if(j%3)g.fillRect(x+4,y,1.6,6+i%4);
    }
  }
  g.lineWidth=.5;g.strokeStyle='#a8bfd7';
  const step=72*5/25.4;
  g.beginPath();
  for(let i=0;i<=20;i++){
    g.moveTo(250+i*step,289);g.lineTo(250+i*step,289+8*step);
  }
  for(let i=0;i<=8;i++){
    g.moveTo(250,289+i*step);g.lineTo(250+20*step,289+i*step);
  }
  g.stroke();
  g.translate(dx,0);
  if(blur)g.filter='blur('+blur+'px)';
  g.strokeStyle=colour;g.lineWidth=1.35;g.lineJoin='round';
  g.beginPath();g.moveTo(50,358);
  for(let i=0;i<22;i++){
    const x=50+i*22,h=13+i*11%16;
    g.bezierCurveTo(x+10,356,x+17,358-h,x+10,358-h);
    g.bezierCurveTo(x+4,358-h,x+3,361,x+22,358);
  }
  g.stroke();
  const shot=createCanvas(1536,2048),ctx=shot.getContext('2d');
  ctx.fillStyle='#35312c';ctx.fillRect(0,0,1536,2048);
  ctx.drawImage(sheet,136,128,1260,1788);
  const p=createCanvas(384,512).getContext('2d');
  p.drawImage(shot,0,0,384,512);
  const im=gray(p.getImageData(0,0,384,512)),ed=borders(im);
  assert.ok(ed.H);
  return [im,ed,shot];
}

for(const rows of [5,7])test('sharp loops on a small grid, printed rows '+rows,t=>{
  const first=practiceLoops(rows,2.4),clear=practiceLoops(rows);
  const photo=createCanvas(1,1),page=createPage(photo,first[0],first[1].H);
  for(const ms of [100,350,12000,15000])assert.ok(page.merge(...first,false,false,ms));
  assert.ok(!page.complete,'the clear printed marks and grid certified soft loops');
  assert.ok(page.pendingText>0);
  for(const ms of [70000,70250,70500,70750])assert.ok(page.merge(...clear,false,false,ms));
  t.diagnostic(JSON.stringify({progress:page.progress,reason:page.targetReason,pending:page.pendingText,target:page.target}));
  assert.ok(page.complete,'a stationary line of sharp loops remained open');
  page.release();
  const ctx=photo.getContext('2d');
  const strip=gray(ctx.getImageData(540,665,548,102));
  assert.ok(strip.values.filter(v=>v<155).length>500,'missing loop strokes');
  const cells=ctx.getImageData(560,624,520,14).data;
  let blue=0;
  for(let i=0;i<cells.length;i+=4)if(cells[i+2]-cells[i]>14)blue++;
  assert.ok(blue>80,'the analysis removed the printed grid from the export');
});

for(const [scale,colour,dx] of [[3.2,'#757575',0],[4,'#959595',.5]]){
  test('diffuse pencil must not become blank paper on a sharp form '+scale,()=>{
    const first=practiceLoops(7,scale*1.15,scale,colour,dx);
    const clear=practiceLoops(7,0,scale,colour,dx);
    const photo=createCanvas(1,1),page=createPage(photo,first[0],first[1].H);
    for(const ms of [100,350,12000,15000]){
      assert.ok(page.merge(...first,false,false,ms));
      assert.ok(!page.complete&&page.pendingText>0);
    }
    const cells=page.progress;
    assert.ok(cells>0&&page.uncertain.some(Boolean));
    for(const ms of [71000,71200,71400,71600]){
      assert.ok(page.merge(...clear,false,false,ms));
      assert.ok(page.progress>=cells);
      if(ms===71000)assert.equal(page.complete,false);
    }
    assert.ok(page.complete);
    page.release();
    // Check recovered pencil before the grid begins, independent of status.
    const sample=gray(photo.getContext('2d').getImageData(120,682,355,90));
    assert.ok(sample.values.filter(x=>x<170).length>600);
  });
}
