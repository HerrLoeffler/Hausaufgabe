import test from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas,loadImage} from '@napi-rs/canvas';
import {gray} from './page-mosaic.mjs';
import {borders,createPage,N} from './sheet-plane.mjs';

const W=1260,H=1788;
function exposure(grid,blur,shift=0,letters=true){
  const shot=createCanvas(1536,2048),g=shot.getContext('2d');
  g.fillStyle='#35312c';g.fillRect(0,0,1536,2048);
  g.translate(136+shift,128);
  g.fillStyle='#ededed';g.fillRect(0,0,W,H);
  g.fillStyle='#91a5bd';
  for(let y=21;y<H-9;y+=30)g.fillRect(0,y,W,1.4);
  if(grid)for(let x=14;x<W-8;x+=30)g.fillRect(x,0,1.4,H);
  if(letters){
    g.fillStyle='#121534';g.font='bold 34px Arial';g.fillText('Ein Tag am See',85,145);
    g.strokeStyle='#626262';g.lineWidth=3;g.lineJoin='round';
    g.filter=blur?'blur('+blur+'px)':'none';
    g.beginPath();g.moveTo(238,748);
    for(let i=0;i<11;i++){
      const x=238+i*41,h=14+i*7%25;
      g.bezierCurveTo(x+21,735,x+24,748-h,x+15,748-h);
      g.bezierCurveTo(x+4,748-h,x+10,753,x+41,748);
    }
    g.stroke();
    g.fillStyle='#6d6d6d';g.font='italic 22px Arial';g.fillText('Ein Schif.  3,5',237,808);
  }
  const p=createCanvas(384,512).getContext('2d');
  p.drawImage(shot,0,0,384,512);
  const im=gray(p.getImageData(0,0,384,512)),ed=borders(im);
  assert.ok(ed.H);
  return [im,ed,shot];
}
for(const grid of [true,false]){
  const type=grid?'squared':'ruled';
  test(type+' paper alone cannot prove focus',()=>{
    const first=exposure(grid,0,0,false);
    const page=createPage(createCanvas(1,1),first[0],first[1].H);
    for(let i=0;i<3;i++)page.merge(...first);
    assert.equal(page.progress,0);
  });
  test(type+' lines cannot certify a blurred loop and small writing',async t=>{
    const first=exposure(grid,2),photo=createCanvas(1,1);
    const page=createPage(photo,first[0],first[1].H);
    for(const dx of [0,4,-4])assert.ok(page.merge(...exposure(grid,2,dx)));
    const soft=page.progress,missing=page.pendingText;
    const loopOpen=page.mask[61*105+28]===0;
    const textOpen=page.mask[66*105+23]===0;
    for(const dx of [0,4,-4,0])assert.ok(page.merge(...exposure(grid,0,dx)));
    page.release();
    const rec=await loadImage(photo.toBuffer('image/jpeg',93));
    const g=createCanvas(W,H).getContext('2d');g.drawImage(rec,0,0);
    const src=gray(exposure(grid,0)[2].getContext('2d').getImageData(136,128,W,H)).values;
    const jpeg=gray(g.getImageData(0,0,W,H)).values;
    // A detected corner can shift a stroke by a fraction of a pixel.
    // Compare to an equally rectified clean frame, independent of fusion.
    const reference=exposure(grid,0),expected=createCanvas(W,H).getContext('2d');
    const [a,b,c,d,e,f]=reference[1].H;
    assert.ok(Math.abs(b)+Math.abs(d)<.01&&Math.abs(a*4-W)<.1);
    expected.drawImage(reference[2],4*(c+.5),4*(f+.5),4*a,4*e,0,0,W,H);
    const clean=gray(expected.getImageData(0,0,W,H)).values;
    const losses=[ [706,760],[770,824] ].map(([top,bottom])=>{
      let n=0,missing=0;
      for(let y=top;y<bottom;y++)for(let x=210;x<700;x++){
        const k=y*W+x;
        if(src[k]<123&&clean[k]<132){n++;if(jpeg[k]>156)missing++;}
      }
      assert.ok(n>100);
      return missing/n;
    });
    t.diagnostic(JSON.stringify({type,soft,missing,final:page.progress,reason:page.targetReason,losses}));
    assert.ok(soft<N&&missing>0&&loopOpen&&textOpen,'the grid dominated focus');
    assert.ok(jpeg[21*W+104]<220,'the horizontal ruling was erased');
    if(grid)assert.ok(jpeg[14+97*W]<220,'the vertical ruling was erased');
    assert.ok(page.complete,'a clean return should finish the page');
    assert.ok(losses.every(x=>x<.04),'pencil strokes lost in JPEG');
  });
}
