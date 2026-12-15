import {createCanvas,loadImage} from '@napi-rs/canvas';
import {gray} from './page-mosaic.mjs';
import {borders,createPage,N} from './sheet-plane.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
const W=1260,H=1788;
// Printed four-line footer with a local warp below the main text.
// The high-contrast block is a deterministic texture, not an actual code.
function view(first,dx,dy=0,grid=true,cover=false,softHeading=!grid,long=false){
 const shot=createCanvas(1536,2048),g=shot.getContext('2d');
 g.fillStyle='#35312c';g.fillRect(0,0,1536,2048);g.translate(136,128);
 g.fillStyle='#eeeeee';g.fillRect(0,0,W,H);g.fillStyle='#222';
 g.font='bold 34px Arial';g.fillText('Der Herbstwind',156,170);
 g.font='26px Arial';
 for(let i=0;i<(long?10:15);i++)g.fillText(i+1+'    Unsere Blätter rascheln laut und leise. Ein kleiner Vogel fliegt davon.',105,300+63*i);
 const marks=createCanvas(W,H),q=marks.getContext('2d');
 q.fillStyle='#212121';q.font='18px Arial';
 for(let i=0;i<(long?15:4);i++)q.fillText('Mein Klassenzimmer im Dezember. Die warme Sonne wärmt die Blumen im Topf.  Ende der Geschichte.',210+dx,(long?1395:1662)+i*24+dy);
 if(grid)for(let y=0;y<35;y++)for(let x=0;x<35;x++){
   if(((x*13+y*51+x*y+3*x*x+y*y*7)%29)<15)q.fillRect(903+x*6+dx,1288+y*6+dy,6,6);
 }
 g.save();g.filter='blur(3px)';g.drawImage(marks,0,0);g.restore();
 g.save();g.beginPath();if(first){g.rect(0,long?1300:1600,624,H);g.rect(850,1260,147,270);}
 else g.rect(0,1260,W,H-1260);g.clip();g.fillStyle='#eee';g.fillRect(0,1260,W,H-1260);g.drawImage(marks,0,0);g.restore();
 // A different area is now out of focus. Replacing the complete page
 // would destroy the top line, so the repair has to be regional.
 if(softHeading&&!first){
   g.save();g.fillStyle='#eee';g.fillRect(100,109,907,100);
   g.filter='blur(4px)';g.fillStyle='#222';g.font='bold 34px Arial';
   g.fillText('Der Herbstwind',156,170);g.restore();
 }
 if(cover){
   g.fillStyle='#eee';if(cover==='letter')g.fillRect(240+dx,1642+dy,7,24);
   else g.fillRect(214+dx,1642+dy,146,119);
 }
 const p=createCanvas(384,512).getContext('2d');p.drawImage(shot,0,0,384,512);
 const im=gray(p.getImageData(0,0,384,512)),ed=borders(im);
 assert.ok(ed.H);
 return [im,ed,shot];
}

// A dense block with paper between black marks must not be classified
// as insufficient light forever, or accepted while blurred.
test('a late focused matrix is distinguished from a dark shadow',async t=>{
  const soft=view(true,0),sharp=view(false,0),photo=createCanvas(1,1);
  const page=createPage(photo,soft[0],soft[1].H);
  for(let i=0;i<4;i++)assert.ok(page.merge(...soft));
  const before=page.progress;
  const dark=view(false,0),g=dark[2].getContext('2d');
  g.resetTransform();g.fillStyle='#4b4b4b';g.fillRect(136+875,128+1270,277,236);
  const probe=createCanvas(384,512).getContext('2d');
  probe.drawImage(dark[2],0,0,384,512);
  dark[0]=gray(probe.getImageData(0,0,384,512));dark[1]=borders(dark[0]);
  for(let i=0;i<3;i++)assert.ok(page.merge(...dark));
  assert.ok(page.progress<N&&page.mask[110*105+87]===0);
  for(let i=0;i<4;i++)assert.ok(page.merge(...sharp,false,false,22000+i*225));
  t.diagnostic(JSON.stringify({before,after:page.progress,issue:page.targetReason}));
  assert.ok(page.complete);
  page.release();
  const g2=createCanvas(W,H).getContext('2d');
  g2.drawImage(await loadImage(photo.toBuffer('image/jpeg',93)),0,0);
  const pixels=gray(g2.getImageData(903,1288,210,210)).values;
  const actual=gray(sharp[2].getContext('2d').getImageData(903+136,1288+128,210,210)).values;
  let errors=0;
  for(let y=3;y<210;y+=6)for(let x=3;x<210;x+=6){
    const k=x+210*y;
    if(Math.abs(actual[k]-pixels[k])>50)errors++;
  }
  assert.ok(errors<5,'matrix is still illegible in saved JPEG: '+errors);
});

for(const softHeading of [true,false])test('a displaced footer keeps its first word, soft heading '+softHeading,async t=>{
  const soft=view(true,0,0,false),sharp=view(false,0,11,false,false,softHeading),photo=createCanvas(1,1);
  const page=createPage(photo,soft[0],soft[1].H);
  for(let i=0;i<3;i++)assert.ok(page.merge(...soft));
  const before=page.progress;
  assert.ok(before>0&&before<N);
  const covered=view(false,0,11,false,true,softHeading);
  for(let i=0;i<5;i++)assert.ok(page.merge(...covered,false,false,8000+i*200));
  const blocked=page.progress;
  assert.ok(!page.complete,'a missing word must not unlock an unverified join');
  for(let i=0;i<6;i++)assert.ok(page.merge(...sharp,false,false,45000+i*200));
  t.diagnostic(JSON.stringify({before,blocked,after:page.progress,issue:page.targetReason}));
  assert.ok(page.complete);
  page.release();
  const g=createCanvas(W,H).getContext('2d');
  g.drawImage(await loadImage(photo.toBuffer('image/jpeg',93)),0,0);
  const actual=gray(g.getImageData(0,0,W,H)).values;
  const truth=gray(sharp[2].getContext('2d').getImageData(136,128,W,H)).values;
  const heading=gray(soft[2].getContext('2d').getImageData(136,128,W,H)).values;
  let alive=0,letters=0;
  for(let y=126;y<180;y++)for(let x=150;x<520;x++){
    const k=x+y*W;
    if(heading[k]<100){letters++;if(actual[k]<140)alive++;}
  }
  assert.ok(letters>600&&alive>letters*.91,'the sharp heading was lost');
  let min=Infinity;
  for(let dy=-14;dy<=14;dy++){
    let lost=0,ink=0;
    for(let y=1655;y<1750;y++)for(let x=200;x<1090;x++){
      const k=x+y*W;
      if(truth[k]<100){ink++;if(actual[k+dy*W]>150)lost++;}
    }
    min=Math.min(min,lost/ink);
  }
  assert.ok(min<.08,'the footer has a split, missing or blurry word: '+min);
});

test('a displaced paragraph can be rechecked even when it spans more than 24 patches',()=>{
  const a=view(true,0,0,false,false,true,true),b=view(false,0,11,false,false,true,true);
  const page=createPage(createCanvas(1,1),a[0],a[1].H);
  for(let i=0;i<3;i++)assert.ok(page.merge(...a));
  assert.ok(page.progress>0&&!page.complete);
  for(let i=0;i<6;i++)assert.ok(page.merge(...b,false,false,30000+i*200));
  assert.ok(page.complete);
});

for(const softHeading of [true,false])test('one occluded letter blocks replacement, soft heading '+softHeading,()=>{
  const a=view(true,0,0,false),bad=view(false,0,11,false,'letter',softHeading);
  const good=view(false,0,11,false,false,softHeading),photo=createCanvas(1,1);
  const page=createPage(photo,a[0],a[1].H);
  for(let i=0;i<3;i++)assert.ok(page.merge(...a));
  const ink=()=>{
    page.release();
    // Allow translation but not erasure of the small printed letter.
    return gray(photo.getContext('2d').getImageData(240,1644,7,32)).values.filter(x=>x<120).length;
  };
  assert.ok(ink()>20);
  for(let i=0;i<5;i++)assert.ok(page.merge(...bad,false,false,9000+i*200));
  assert.ok(ink()>20,'one letter was erased');
  assert.ok(!page.complete);
  for(let i=0;i<5;i++)assert.ok(page.merge(...good,false,false,45000+i*200));
  assert.ok(page.complete&&ink()>20);
});
