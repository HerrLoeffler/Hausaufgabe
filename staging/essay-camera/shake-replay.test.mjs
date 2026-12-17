import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas,loadImage} from '@napi-rs/canvas';
import {gray} from './page-mosaic.mjs';
import {borders,createPage,N} from './sheet-plane.mjs';

const W=1260,H=1788;
const fine=['Ein Tag im Schnee','Der Weg zum Eis','Es war ganz still.'];
const lines=[
  'Ich wolte gerade meine Schuhe anziehen, da hörte ich ein Geräusch.',
  'Es war ein leises Klopfen, dann rief jemand von draußen.',
  'Gleich sprang ich zur Tür und machte sie auf.',
  'Der Garten war voller Schnee. Auf dem Weg waren viele kleine Spuren.',
  'Eine nach der anderen verschwand im hohen Gras.',
  'Ich lief zum Zaun. Zwischen den Zweigen sah ich zwei kleine Ohren.',
  'Ein Hase! Er hoppelte zum Tor. Die Spuren blieben im Schnee zurück.'
];

function frame(dx,dy,shift,strip,paper='#ececec',scale=1,angle=0,fractional=false){
  const shot=createCanvas(1536,2048),ctx=shot.getContext('2d');
  ctx.fillStyle='#30291a';ctx.fillRect(0,0,1536,2048);
  ctx.save();ctx.translate(766+shift,1022);ctx.rotate(angle*Math.PI/180);
  ctx.scale(scale,scale);ctx.translate(-W*.5,-H*.5);
  ctx.fillStyle=paper;ctx.fillRect(0,0,W,H);
  ctx.fillStyle='#202025';ctx.font='16px Arial';
  fine.forEach((s,i)=>ctx.fillText(s,87,136+i*37));
  ctx.font='bold 34px Arial';ctx.fillText('Ein Wintermorgen',659,138);
  lines.forEach((s,i)=>{
    ctx.font=i===0?'bold 29px Arial':'26px Arial';
    ctx.fillText(s,88+(i*61)%107,380+i*104);
  });
  ctx.font='italic 22px Arial';ctx.fillText('Das war ein Abenteuer!',710,1542);
  ctx.restore();
  if(dx||dy){
    // Integrate an exposure along one motion path. Include the paper edges.
    const blend=createCanvas(1536,2048),g=blend.getContext('2d');
    const n=fractional?6:Math.max(Math.abs(dx),Math.abs(dy));
    for(let i=-n;i<=n;i++){
      g.globalAlpha=1/(i+n+1);
      g.drawImage(shot,fractional?dx*i/n:Math.round(dx*i/n),fractional?dy*i/n:Math.round(dy*i/n));
    }
    // A mosaic can retain just a strip of a moving exposure.
    if(strip)ctx.drawImage(blend,...strip,...strip);
    else ctx.drawImage(blend,0,0);
  }
  const probe=createCanvas(384,512).getContext('2d');
  probe.drawImage(shot,0,0,384,512);
  const im=gray(probe.getImageData(0,0,384,512));
  const edges=borders(im);
  assert.ok(edges.H,'page must be visible to exercise fusion');
  return [im,edges,shot];
}

// Measure restored strokes and displaced ink in the JPEG, allowing one
// translation of each complete line (no independent alignment per word).
async function damage(page,photo,truth){
  page.release();
  const saved=await loadImage(photo.toBuffer('image/jpeg',93));
  const ctx=createCanvas(W,H).getContext('2d');
  ctx.drawImage(saved,0,0);
  const actual=gray(ctx.getImageData(0,0,W,H)).values;
  const line=(y0,y1,x1)=>{
    let best=Infinity;
    for(let j=-4;j<=4;j++)for(let i=-4;i<=4;i++){
      let total=0,bad=0;
      for(let y=y0;y<y1;y++)for(let x=45;x<x1;x++){
        const k=y*W+x,a=actual[k+i+j*W],v=truth[k];
        if(v<115){total++;if(a>165)bad++;}
        else if(v>215&&a<125)bad++;
      }
      assert.ok(total>90);
      best=Math.min(best,bad/total);
    }
    return Number(best.toFixed(3));
  };
  return {corner:fine.map((_,i)=>line(116+i*37,144+i*37,305)),
    body:lines.map((_,i)=>line(342+i*104,395+i*104,1210))};
}

for(const [dx,dy] of [[11,0],[0,12],[16,5],[12,12]])test('steady page after motion smear '+dx+','+dy,async t=>{
  const blurred=frame(dx,dy,0),stable=frame(0,0,4);
  const truth=gray(stable[2].getContext('2d').getImageData(140,128,W,H)).values;
  const photo=createCanvas(1,1),page=createPage(photo,blurred[0],blurred[1].H);
  // Same motion profile across exposures, as when rapidly panning the phone.
  const run=(source,n)=>Array.from({length:n},()=>{
    const ok=page.merge(...source);
    return ok?Math.round(100*page.progress/N):null;
  });
  const shake=run(blurred,3);
  const before=await damage(page,photo,truth);
  const rest=run(stable,4);
  const after=await damage(page,photo,truth);
  t.diagnostic(JSON.stringify({shake,before,rest,after}));
  assert.ok(before.corner.every(v=>v>.5),'the early reference must actually lose strokes');
  assert.ok(shake.every(p=>p===null||p<35),'directional smear was credited as sharp writing');
  assert.ok(rest.at(-1)>=95,'the stationary page did not recover');
  assert.ok(after.corner.every(v=>v<.10),'fine text still missing from corner');
  assert.ok(after.body.every(v=>v<.05),'a smeared line is still in the JPEG');
});

// Motion in one line must not be hidden by good contrast in its neighbours.
// The last two samples cover only the middle of two lines, with sharp text
// on either side of the blurred words. Rectangles refer to the camera frame.
const oneLine=[136,685,W,60],partial=[498,685,214,164];
const streaks=[
  [7,7],[5,5],[0,9],[7,-7],[0,12],[12,0],[11,0],[0,7],
  [9,0],[12,12],[16,5],[5,16],[4,9,partial],[7,-7,partial]
];
for(const [dx,dy,strip=oneLine] of [[0,0],...streaks]){
  const control=!dx&&!dy;
  const area=strip===partial?'partial words':'one line';
  test('late sharp return after '+(control?'clear control':area+' smeared '+dx+','+dy),async t=>{
    const first=frame(dx,dy,0,strip);
    const photo=createCanvas(1,1),page=createPage(photo,first[0],first[1].H);
    const early=[];
    for(let i=0;i<3;i++){
      page.merge(...first,false,false,100+250*i);
      early.push(page.complete);
    }
    const truth=gray(frame(0,0,0)[2].getContext('2d').getImageData(136,128,W,H)).values;
    const before=await damage(page,photo,truth);
    const initial=page.progress;
    const shifts=[4,2,-2,0,3];
    let firstReady;
    for(const [i,shift] of shifts.entries()){
      page.merge(...frame(0,0,shift),false,false,22000+250*i);
      // The child can tap Finish as soon as the first green signal appears.
      if(page.complete&&!firstReady)firstReady=await damage(page,photo,truth);
    }
    const after=await damage(page,photo,truth);
    t.diagnostic(JSON.stringify({early,initial,before:before.body,registered:page.registered,
      progress:page.progress,complete:page.complete,after:after.body}));
    if(control){
      assert.equal(early.at(-1),true,'clear page stalled before the gap');
      assert.ok(before.body.every(v=>v<.05));
    }else{
      assert.ok(before.body[2]>.1,'fixture did not damage the third line');
      if(strip===partial)assert.ok(before.body[3]>.1,'fixture did not damage the fourth line');
      assert.ok(!early.includes(true),'reported ready with unreadable text');
    }
    assert.ok(page.complete,'still stalled after five clear views');
    for(const jpeg of [firstReady,after]){
      assert.ok(jpeg.body.every(v=>v<.05),'damaged line in a confirmed JPEG');
      assert.ok(jpeg.corner.every(v=>v<.10),'fine print lost during repair');
    }
  });
}

test('later shake cannot displace stored sharp ink', async t=>{
  const stable=frame(0,0,4);
  const truth=gray(stable[2].getContext('2d').getImageData(140,128,W,H)).values;
  const photo=createCanvas(1,1),page=createPage(photo,stable[0],stable[1].H);
  for(let i=0;i<3;i++)page.merge(...stable);
  const progress=page.progress,history=[];
  assert.equal(progress,N);
  const green=page.mask.slice();
  const before=await damage(page,photo,truth);
  const improved=page.improvements;
  for(const [x,y] of [[11,0],[0,12],[16,5],[12,12]]){
    const shot=frame(x,y,-4);
    for(let i=0;i<3;i++)page.merge(...shot);
    history.push([Math.round(100*page.progress/N),page.improvements]);
  }
  const after=await damage(page,photo,truth);
  t.diagnostic(JSON.stringify({progress,before,history,after}));
  assert.ok(history.every(([v])=>v===100),'progress fell after a completed scan');
  assert.equal(page.progress,progress);
  assert.deepEqual(page.mask,green);
  assert.equal(page.improvements,improved);
  assert.deepEqual(after,before);
});

test('stationary dark school ruling is not directional motion',()=>{
  const shot=createCanvas(1536,2048),g=shot.getContext('2d');
  g.fillStyle='#35312c';g.fillRect(0,0,1536,2048);
  g.fillStyle='#efefef';g.fillRect(136,128,W,H);
  g.fillStyle='#67677f';
  for(let y=228;y<1860;y+=42)g.fillRect(173,y,1180,2);
  g.fillStyle='#202025';g.font='29px Arial';g.fillText('Der erste Schnee fiel heute.',206,308);
  const p=createCanvas(384,512).getContext('2d');
  p.drawImage(shot,0,0,384,512);
  const im=gray(p.getImageData(0,0,384,512)),edge=borders(im);
  assert.ok(edge.H);
  const m=createPage(createCanvas(1,1),im,edge.H);
  for(let i=0;i<3;i++)assert.ok(m.merge(im,edge,shot));
  assert.equal(m.moving,false);
  assert.ok(m.progress>N*.9);
});

test('short streaks next to sharp words need a fresh shot, even after 22 seconds',async()=>{
  const clear=frame(0,0,0);
  const truth=gray(clear[2].getContext('2d').getImageData(136,128,W,H)).values;
  const shots=[4,2,-2,0,3].map(sh=>frame(0,0,sh));
  for(const [dx,dy] of [[7,7],[0,9],[9,0],[4,9],[4,4],[3,0],[12,12],[5,1],[0,3]]){
    for(const width of [64,96,132,180,228]){
      const label=JSON.stringify({dx,dy,width});
      const bad=frame(dx,dy,0,[498,685,width,60]),photo=createCanvas(1,1);
      const page=createPage(photo,bad[0],bad[1].H);
      for(let i=0;i<3;i++){
        page.merge(...bad,false,false,200*i);
        assert.equal(page.complete,false,label);
      }
      assert.ok(page.uncertain.some(Boolean),label);
      let first;
      for(let i=0;i<shots.length;i++){
        page.merge(...shots[i],false,false,22000+i*250);
        if(page.complete&&!first)first=await damage(page,photo,truth);
      }
      assert.ok(page.complete&&page.audit.outputChecks>0,label);
      assert.ok(first.body[2]<.05,label+' on first confirmation');
      assert.ok((await damage(page,photo,truth)).body[2]<.05,label+' on export');
    }
  }
});

test('dark paper needs the same motion test before and after brightness correction',async()=>{
  for(const [dx,dy] of [[5,1],[12,12],[0,9],[3,0]]){
    const first=frame(dx,dy,0,[498,685,64,60],'#a0a0a0');
    const photo=createCanvas(1,1),page=createPage(photo,first[0],first[1].H);
    for(let i=0;i<3;i++){
      page.merge(...first,false,false,200*i);
      assert.equal(page.complete,false);
    }
    const sharp=frame(0,0,0);
    page.merge(...sharp,false,false,62000);
    page.merge(...frame(0,0,4),false,false,62500);
    assert.ok(page.complete,JSON.stringify([dx,dy]));
    const truth=gray(sharp[2].getContext('2d').getImageData(136,128,W,H)).values;
    assert.ok((await damage(page,photo,truth)).body[2]<.05);
  }
});

for (const w of [100,180]) test('bright paper veto '+w,async()=>{
  const bad=frame(0,3,0,[498,685,w,60],'#ffffff'),photo=createCanvas(1,1);
  const m=createPage(photo,bad[0],bad[1].H);
  m.merge(...bad);m.merge(...bad);
  assert.equal(m.progress,N);
  assert.ok(m.audit.outputChecks>0&&!m.complete&&m.pendingText);
  const cover=frame(0,0,0),ctx=cover[2].getContext('2d');
  ctx.fillStyle='#ececec';ctx.fillRect(136+435,128+555,12,43);
  const probe=createCanvas(384,512).getContext('2d');
  probe.drawImage(cover[2],0,0,384,512);
  cover[0]=gray(probe.getImageData(0,0,384,512));cover[1]=borders(cover[0]);
  for(let i=0;i<4;i++){m.merge(...cover,false,false,2000+i*500);assert.ok(!m.complete);}
  const clear=frame(0,0,0);
  for(const [i,x] of [0,4,-4,0].entries())m.merge(...frame(0,0,x),false,false,44000+i*500);
  assert.ok(m.complete);
  const truth=gray(clear[2].getContext('2d').getImageData(136,128,W,H)).values;
  assert.ok((await damage(m,photo,truth)).body[2]<.05);
});
for(const [dx,dy] of [[5,2],[5,-2],[5,1],[0,2],[0,3],[3,0]])test('small smear after alternating displacement '+dx+','+dy,async()=>{
  const moving=[-80,80].map(x=>frame(dx,dy,x)),photo=createCanvas(1,1);
  const page=createPage(photo,moving[0][0],moving[0][1].H);
  for(let i=0;i<4;i++){
    assert.ok(page.merge(...moving[i%2],false,false,10+i*150));
    assert.equal(page.progress,0);
    assert.ok(!page.complete);
  }
  for(const [i,x] of [0,4,-4,0].entries())page.merge(...frame(0,0,x),false,false,22000+i*250);
  assert.ok(page.complete);
  const truth=gray(frame(0,0,0)[2].getContext('2d').getImageData(136,128,W,H)).values;
  const jpeg=await damage(page,photo,truth);
  assert.ok(jpeg.body.every(x=>x<.05)&&jpeg.corner.every(x=>x<.10));
});

for(const [scale,angle,dx,dy,partial] of [
  [.95,3,5,1,false],[1,2.4,4,0,false],[1.04,-3.3,1,2,false],
  [.95,0,3,1,true],[.95,3,2,2,true],[.95,3,4,-1,true]
])test('no false finish after rectification '+[scale,angle,dx,dy,partial],async()=>{
  const take=(x,y)=>frame(x,y,0,partial?[188,612,1080,180]:null,'#ececec',scale,angle,partial);
  const a=take(dx,dy),b=take(0,0),photo=createCanvas(1,1);
  const page=createPage(photo,a[0],a[1].H);
  for(const ms of [100,250,400]){
    assert.ok(page.merge(...a,false,false,ms));
    assert.ok(!page.complete);
  }
  const ref=createCanvas(1,1),base=createPage(ref,b[0],b[1].H);
  for(const ms of [100,250])base.merge(...b,false,false,ms);
  assert.ok(base.complete);
  base.release();
  const truth=gray(ref.getContext('2d').getImageData(0,0,W,H)).values;
  for(const ms of [22000,22200,22400,22600]){
    page.merge(...b,false,false,ms);
    if(page.complete)break;
  }
  assert.ok(page.complete);
  const jpeg=await damage(page,photo,truth);
  assert.ok(jpeg.body.every(x=>x<=.05)&&jpeg.corner.every(x=>x<=.10));
});
