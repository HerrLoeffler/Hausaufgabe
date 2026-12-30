import test from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas,loadImage} from '@napi-rs/canvas';
import {gray} from './page-mosaic.mjs';
import {borders,createPage} from './sheet-plane.mjs';
const W=1260,H=1788;
function exposure(blur=0,z=1,shift=0,x=494,size=17,text='blüht',color='#242424',y=670,options={}){
 const shot=createCanvas(1536,2048),g=shot.getContext('2d');
 g.fillStyle='#35312c';g.fillRect(0,0,1536,2048);
 const {angle=0,white=242,face='Arial'}=options;
 if(angle||options.subpixel){g.translate(766+shift,1022);g.rotate(angle);g.scale(z,z);g.translate(-630,-894);}
 else{g.translate(Math.round(766-z*630)+shift,Math.round(1022-z*894));g.scale(z,z);}
 g.fillStyle='rgb('+[white,white,white]+')';g.fillRect(0,0,W,H);
 g.fillStyle='#242424';g.font='bold 34px Arial';g.fillText('Ein Spaziergang im Garten',92,140);
 const lines=['Wir gehen jeden Morgen in den Garten und nehmen dazu unseren Hund mit.',
 'Ein rotes Blatt fällt aus dem Baum. Der kleine Igel läuft quer über den Weg.',
 'Ein kleiner Vogel sitzt hoch oben in der Eiche und sucht sein Nest.',
 'Die Vögel zwitschern und die Bienen summen. Alles ist so schön bunt.',
 'Als es langsam dunkel wird, gehe ich über den Hof zu meiner Mutter.'];
 g.font='24px '+face;
 for(let i=0;i<19;i++){if(i===(options.line??6))continue;g.fillText(lines[(i*3+Math.floor(i/5))%5],88+(i*61)%107,250+i*70);}
 g.font='20px Arial';g.fillText('Die Wiese vor dem Haus',x-242,y);g.fillText('im Frühling und im Sommer.',x+(options.gap||96),y);
 g.font=size+'px '+face;g.fillStyle=color;
 if(blur)g.filter='blur('+blur+'px)';
 g.fillText(text,x,y);
 if(z>1&&options.gapInWord){
   g.fillStyle='rgb('+[white,white,white]+')';
   g.fillRect(x+11,y-size,8,size+6);
 }
 const probe=createCanvas(384,512).getContext('2d');
 probe.drawImage(shot,0,0,384,512);
 const im=gray(probe.getImageData(0,0,384,512));
 return [im,borders(im),shot];
}
function damage(a,t,x,y){
 let best=Infinity,detail;
 for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++){
 let lost=0,spurious=0,ink=0,err=0,n=0;
 for(let j=y-19;j<=y+5;j++)for(let i=x-3;i<x+78;i++){
 const k=i+j*W,v=t[k],p=a[k+dx+dy*W];
 if(v<132){ink++;if(p>175)lost++;}
 if(v>222&&p<155)spurious++;
 if(v<215||p<215){err+=(v-p)**2;n++;}
 }
 const e=Math.sqrt(err/n);
 if(e<best){best=e;detail={ink,lost,spurious,rmse:+e.toFixed(2),dx,dy};}
 }
 return detail;
}
async function evaluate(blur,x=575,size=16,text='blüht',color='#242424',y=670,near=1.5,options={}){
 const view=(b,z=1,d=0)=>exposure(b,z,d,x,size,text,color,y,options);
 const first=view(blur),truth=gray(exposure(0,1,0,x,size,text,color,y,{...options,angle:0})[2].getContext('2d').getImageData(136,128,W,H)).values;
 const photo=createCanvas(1,1),p=createPage(photo,first[0],first[1].H);
 const report=async()=>{
 p.release();
 const saved=await loadImage(photo.toBuffer('image/jpeg',93));
 const g=createCanvas(W,H).getContext('2d');g.drawImage(saved,0,0);
 return damage(gray(g.getImageData(0,0,W,H)).values,truth,x,y);
 };
 const checks=[];let now=0;
 const feed=shot=>{const h=p.merge(...shot,false,false,now+=360);checks.push([p.progress,p.complete,p.pendingText,p.targetReason,!!h]);};
 feed(first);feed(view(blur,1,4));
 const two=await report();feed(view(blur,1,-4));const three=await report();
 feed(view(0,near,0));feed(view(0,near,4));const close=await report();
 return {blur,x,size,y,color,near,checks,two,three,close};
}
// One word is affected while all neighbouring print stays in focus.
// Re-render at the actual new sampling scale instead of resizing a saved image.
// Decode the JPEG for each check. A dark reference pixel <132 counts as lost
// if it appears above 175; compare the entire word with one common shift.
test('a third soft overview cannot confirm a missing stroke, a sharp close view can',async t=>{
  const r=await evaluate(1.5);
  t.diagnostic(JSON.stringify(r));
  assert.ok(r.two.ink>70&&r.two.lost>.25*r.two.ink,'expected a real local loss');
  assert.equal(r.three.lost,r.two.lost,'a translated repeat cannot reveal new detail');
  assert.ok(!r.checks[1][1]&&!r.checks[2][1],'repeated blur yielded false completion');
  assert.ok(!r.checks[3][1],'a single new sighting must wait for confirmation');
  assert.ok(r.checks.at(-1)[1]&&r.close.lost+r.close.spurious<.10*r.close.ink,
    'late close view failed to restore the word');
});
test('a sharp fine word does not require an extra pass just for its size',async t=>{
  const r=await evaluate(0);
  t.diagnostic(JSON.stringify(r));
  assert.ok(r.checks[1][1]&&r.three.lost+r.three.spurious<.10*r.three.ink);
  assert.deepEqual(r.close,r.three,'zoom alone displaced already crisp strokes');
});
test('a nearby cut can be aligned without leaving a blurry word behind',async()=>{
  const r=await evaluate(1.3,494,14);
  assert.ok(!r.checks[2][1]&&!r.checks[3][1]);
  assert.ok(r.checks[4][1]&&r.close.lost+r.close.spurious<r.three.lost);
});
test('refocusing the overview itself can supply the missing detail',async()=>{
  const r=await evaluate(1.3,494,21,'blüht','#242424',670,1);
  assert.ok(!r.checks[2][1]&&!r.checks[3][1]);
  assert.ok(r.checks[4][1]&&r.close.lost+r.close.spurious<.05*r.close.ink);
});
test('a failed output check cannot serve as the first sharp observation',async()=>{
  const r=await evaluate(1.55,679,15,'Tiere','#202020',669,1,
    {face:'Times New Roman',angle:-.027,white:226,gap:132});
  assert.ok(!r.checks[2][1]&&!r.checks[3][1]&&r.checks[4][1],JSON.stringify(r.checks));
});

for(const [x,y,size,face,white,line,color] of [
  [362,596,13,'Arial',242,5,'#202020'],[487,673,20,'Times New Roman',209,6,'#383838']
])test('one close view across a cut needs matching evidence on both sides '+size,async t=>{
  const r=await evaluate(1.4,x,size,'Mond',color,y,1.45,{face,white,line,gap:132,subpixel:true});
  t.diagnostic(JSON.stringify(r));
  assert.ok(r.checks.every(c=>c[4]),'the page was tracked in all frames');
  assert.ok(r.checks.slice(0,4).every(c=>!c[1]),'blur or a single close view confirmed the word');
  assert.ok(r.checks[4][1]&&r.close.lost+r.close.spurious<.16*r.close.ink&&
    r.close.lost+r.close.spurious<r.three.lost/2,'a single half remained blurred');
});

test('two matching close shots with a missing letter cannot confirm the word',async()=>{
  const r=await evaluate(1.4,362,13,'Mond','#202020',596,1.45,
    {face:'Arial',white:242,line:5,gap:132,subpixel:true,gapInWord:true});
  assert.ok(r.checks.every(c=>c[4]&&!c[1]),JSON.stringify(r.checks));
  assert.deepEqual(r.close,r.three,'a bad close shot overwrote the missing word');
});

// A pose miss between full-resolution calls can reset the same pending
// word indefinitely on a slow phone. The missed frame supplies no pixels.
for(const mode of ['full','preview','different word','missing letter','blur','second miss','expired'])
test('one missed pose during a late close-up, '+mode,async t=>{
  const view=(blur,z=1,dx=0,bad=false)=>exposure(blur,z,dx,575,16,
    bad&&mode==='different word'?'Kraft':'blüht','#242424',670,{gapInWord:bad&&mode==='missing letter'});
  const first=view(1.5),photo=createCanvas(1,1);
  const page=createPage(photo,first[0],first[1].H);
  const noPose=gray(createCanvas(384,512).getContext('2d').getImageData(0,0,384,512));
  for(const x of [0,4,-4])assert.ok(page.merge(...view(1.5,1,x)));
  const start=page.progress,good=mode==='full'||mode==='preview';
  assert.ok(start>0&&!page.complete);
  const gap=mode==='preview'?180:mode==='full'?360:200;
  for(const [i,x] of [0,4,-4,8].entries()){
    const at=65000+i*(mode==='expired'?1000:gap*2);
    const bad=i%2;
    assert.ok(page.merge(...view(bad&&mode==='blur'?1.5:0,1.5,x,bad),false,false,at));
    if(i===0||!good)assert.equal(page.progress,start);
    const progress=page.progress;
    assert.equal(page.merge(noPose,borders(noPose),null,false,mode==='preview',at+gap),undefined);
    if(mode==='second miss')assert.equal(page.merge(noPose,borders(noPose),null,false,false,at+gap+40),undefined);
    assert.equal(page.progress,progress);
  }
  page.release();
  const g=createCanvas(W,H).getContext('2d');
  g.drawImage(await loadImage(photo.toBuffer('image/jpeg',93)),0,0);
  const truth=gray(view(0)[2].getContext('2d').getImageData(136,128,W,H)).values;
  const stats=damage(gray(g.getImageData(0,0,W,H)).values,truth,575,670);
  t.diagnostic(JSON.stringify({start,end:page.progress,stats}));
  assert.equal(page.complete,good);
  if(good)assert.ok(stats.lost+stats.spurious<stats.ink*.10);
  else assert.ok(page.pendingText&&stats.spurious===0);
});
