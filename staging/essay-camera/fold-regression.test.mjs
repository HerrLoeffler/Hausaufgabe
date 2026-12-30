import test from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas,loadImage} from '@napi-rs/canvas';
import {gray} from './page-mosaic.mjs';
import {borders,createPage,N} from './sheet-plane.mjs';

const W=1260,D=1788;
function exposure(shift,slope,bend,mark,shade,secondFold=false){
  const canvas=createCanvas(1536,2048),g=canvas.getContext('2d');
  g.fillStyle='#24282f';g.fillRect(0,0,1536,2048);
  g.translate(136+shift,128);
  g.fillStyle='#ededed';g.fillRect(0,0,W,D);
  g.fillStyle='#222';g.font='24px Arial';
  for(let i=0;i<17;i++)if(i<4||i>6)g.fillText('Ein Dachs malt drei Bäume und ein Haus. '+i,85+(i*97)%245,135+85*i);
  g.font='bold 27px Arial';g.fillText('Die Wiese am Wald',94,578);
  // A real crease can be tilted relative to the edges of the sheet.
  g.filter='blur(3px)';g.strokeStyle='rgba(62,62,62,.32)';g.lineWidth=12;
  g.beginPath();g.moveTo(-20,525);g.quadraticCurveTo(W/2,525+slope/2+2*bend,W+20,525+slope);g.stroke();
  if(secondFold){
    g.beginPath();g.moveTo(-20,1195);g.lineTo(W+20,1195);g.stroke();
  }
  const y=525+slope/2+bend;
  if(mark){
    g.fillStyle='#777';g.filter=mark==='sharp'?'none':'blur(1.7px)';
    if(mark==='dot'){g.beginPath();g.arc(W/2,y,3,0,2*Math.PI);g.fill();}
    else {g.font='21px Arial';g.fillText('Tal',W/2-9,y+7);}
  }
  g.filter='none';
  if(shade){
    const gradient=g.createLinearGradient(0,0,W,0);
    gradient.addColorStop(0,'rgba(0,0,0,.13)');gradient.addColorStop(1,'rgba(0,0,0,0)');
    g.fillStyle=gradient;g.fillRect(0,0,W,D);
  }
  const p=createCanvas(384,512).getContext('2d');
  p.drawImage(canvas,0,0,384,512);
  const im=gray(p.getImageData(0,0,384,512)),ed=borders(im);
  assert.ok(ed.H);
  return [im,ed,canvas];
}
test('a later sharp view must repair the word on one of two folds in the JPEG',async()=>{
  const out=createCanvas(1,1);
  let page;
  const darkest=async()=>{
    page.release();
    const jpeg=await loadImage(out.toBuffer('image/jpeg',93));
    const g=createCanvas(W,D).getContext('2d');
    g.drawImage(jpeg,0,0);
    return Math.min(...gray(g.getImageData(W/2-12,518,42,26)).values);
  };
  for(const shift of [0,4,-4]){
    const frame=exposure(shift,14,0,'word',false,true);
    page??=createPage(out,frame[0],frame[1].H);
    assert.ok(page.merge(...frame));
    assert.ok(!page.complete);
  }
  const before=await darkest();
  for(const shift of [-8,0,4,-4])assert.ok(page.merge(...exposure(shift,14,0,'sharp',false,true)));
  const after=await darkest();
  assert.ok(page.complete);
  assert.ok(after<before-12,'the recovered strokes must actually reach the exported image');
});
for(const [slope,bend,shade] of [[14,0,false],[-10,7,true],[0,0,true]])for(const mark of [null,'word','dot','sharp']){
  test('crease with tilt '+slope+', curvature '+bend+', shade '+shade+', mark '+mark,async t=>{
    const out=createCanvas(1,1);
    let page;
    const history=[];
    for(const shift of [0,4,-4,8]){
      const frame=exposure(shift,slope,bend,mark,shade);
      page??=createPage(out,frame[0],frame[1].H);
      assert.ok(page.merge(...frame));
      history.push(page.progress);
    }
    t.diagnostic(JSON.stringify({history,target:page.target,reason:page.targetReason,pending:page.pendingText}));
    page.release();
    const jpeg=await loadImage(out.toBuffer('image/jpeg',93));
    const g=createCanvas(W,D).getContext('2d');
    g.drawImage(jpeg,0,0);
    const pixels=gray(g.getImageData(0,0,W,D)).values,y=Math.round(525+slope/2+bend);
    assert.ok(pixels[y*W+W/2+35]<pixels[(y+24)*W+W/2+35]-15,'the saved pixels must keep the original fold');
    assert.equal(page.complete,!mark||mark==='sharp');
    if(mark&&mark!=='sharp')assert.ok(page.pendingText>0&&history.every(v=>v<N));
  });
}
