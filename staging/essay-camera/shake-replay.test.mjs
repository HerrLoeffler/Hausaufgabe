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

function frame(dx,dy,shift){
  const shot=createCanvas(1536,2048),ctx=shot.getContext('2d');
  ctx.fillStyle='#30291a';ctx.fillRect(0,0,1536,2048);
  ctx.save();ctx.translate(136+shift,128);
  ctx.fillStyle='#ececec';ctx.fillRect(0,0,W,H);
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
    const n=Math.max(Math.abs(dx),Math.abs(dy));
    for(let i=-n;i<=n;i++){
      g.globalAlpha=1/(i+n+1);
      g.drawImage(shot,Math.round(dx*i/n),Math.round(dy*i/n));
    }
    ctx.drawImage(blend,0,0);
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
