import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas} from '@napi-rs/canvas';
import {gray} from './page-mosaic.mjs';
import {borders,createPage,N} from './sheet-plane.mjs';

// A fixed, flat sheet, aligned to the 4:1 camera-to-probe ratio. The
// focal plane, illumination and small horizontal offset can vary. The result can be
// compared to the known glyphs and blank paper without another registration.
const W=1260,H=1788;
const lines=[
  'Am Bach. Ein kleines Wunder!',
  'Hinter dem Apfelbaum war ein kleiner Frosch.',
  'Wiso sitz du hier? fragte ich leise.',
  'Ich wart auf mein Freund, rief er.',
  'Und schon hüpfte ein zweiter aus dem Gras.',
  'Miteinander sprangen sie zurück ins Wasser.'
];
function exposure(light,soft,dx=0){
  const shot=createCanvas(1536,2048),g=shot.getContext('2d');
  g.fillStyle='#35312c';g.fillRect(0,0,1536,2048);
  g.translate(136,128);
  g.fillStyle='rgb('+[light,light,light].join(',')+')';g.fillRect(0,0,W,H);
  g.fillStyle='#232323';
  for(let i=0;i<18;i++){
    g.font=i%6===0?'bold 36px Arial':'30px Arial';
    g.filter=soft&&i%6!==0?'blur(2px)':'none';
    g.fillText(lines[i%6],90+dx+i*19%62,132+i*83);
  }
  const p=createCanvas(384,512).getContext('2d');
  p.drawImage(shot,0,0,384,512);
  const im=gray(p.getImageData(0,0,384,512)),edge=borders(im);
  assert.ok(edge.H);
  return [im,edge,shot];
}
function compare(actual,truth){
  // The number of straight abrupt changes on genuinely blank paper is
  // independent of the algorithm's progress estimate or owner counters.
  let steps=0,missed=0,added=0,ink=0;
  for(let y=20;y<H-20;y++)for(let x=20;x<W-20;x++){
    const k=x+y*W;
    if(truth[k]<123)ink++;
    if(truth[k]<95&&actual[k]>150)missed++;
    if(truth[k]>205&&actual[k]<144)added++;
    for(const d of [1,W]){
      if(truth[k]<235||truth[k-d]<235||truth[k+d]<235||truth[k-2*d]<235)continue;
      if(Math.abs(actual[k]-actual[k-d])>14)steps++;
    }
  }
  return {steps,missed,added,ink,damage:(missed+added)/ink};
}
function scan(light,shift){
  const soft=exposure(light,true),sharp=exposure(240,false,shift);
  const photo=createCanvas(1,1),page=createPage(photo,soft[0],soft[1].H);
  for(let i=0;i<3;i++)assert.ok(page.merge(...soft));
  const before=page.count/N;
  for(let i=0;i<3;i++)assert.ok(page.merge(...sharp));
  page.release();
  const actual=gray(photo.getContext('2d').getImageData(0,0,W,H)).values;
  const truth=gray(sharp[2].getContext('2d').getImageData(136,128,W,H)).values;
  return {actual,truth,before,after:page.count/N};
}
test('focus recovery preserves small letters without paper blocks after exposure changes',t=>{
  const {actual,truth,before,after}=scan(196,0);
  const stats=compare(actual,truth);
  t.diagnostic(JSON.stringify({before,after,...stats}));
  assert.ok(after>before,'sharp text should add coverage');
  assert.ok(stats.steps<100,'visible brightness steps on unmarked paper: '+stats.steps);
  assert.ok(stats.damage<.02,'missing or displaced ink: '+stats.damage);
});

// A small lateral shift in the writing relative to the predicted edges can
// arise from page curl. Either whole word position is fine. Never splice
// the two positions through a glyph. Score each line at its best offset.
test('a slight sheet displacement must not splice letters from incompatible positions',t=>{
  const {actual,truth,before,after}=scan(240,3);
  let worst=0,mean=0;
  for(let row=0;row<18;row++){
    const baseline=132+row*83;
    let best=Infinity;
    for(let dx=-5;dx<=2;dx++){
      let error=0,ink=0;
      for(let y=baseline-40;y<baseline+15;y++)for(let x=45;x<W-40;x++){
        const k=y*W+x;
        if(truth[k]<123)ink++;
        if((truth[k]<95&&actual[k+dx]>150)||(truth[k]>205&&actual[k+dx]<144))error++;
      }
      best=Math.min(best,error/ink);
    }
    worst=Math.max(worst,best);
    mean+=best/18;
  }
  t.diagnostic(JSON.stringify({before,after,worst,mean}));
  assert.ok(after>before,'sharp text should add coverage');
  assert.ok(worst<.04,'letter damage on worst line: '+worst);
});

test('one good exposure followed by a well lit blur cannot confirm the writing',()=>{
  const sharp=exposure(240,false),blur=exposure(240,true);
  const page=createPage(createCanvas(1,1),sharp[0],sharp[1].H);
  page.merge(...sharp);
  assert.equal(page.progress,0);
  assert.ok(page.merge(...blur));
  assert.ok(page.progress<N*.35,'white margins must not dominate');
  assert.ok(page.merge(...sharp));
  assert.ok(page.progress<N,'the interrupted streak cannot turn green');
  assert.ok(page.merge(...sharp));
  assert.equal(page.progress,N);
  assert.equal(page.count,N);
});

test('enlarging a small source cannot earn full resolution',()=>{
  const [im,edge,original]=exposure(240,false),small=createCanvas(768,1024);
  small.getContext('2d').drawImage(original,0,0,768,1024);
  const page=createPage(createCanvas(1,1),im,edge.H);
  for(let i=0;i<3;i++)assert.ok(page.merge(im,edge,small));
  assert.equal(page.progress,0);
  assert.equal(page.reason,'distance');
  page.merge(im,edge,original);
  assert.equal(page.progress,0);
  page.merge(im,edge,original);
  assert.equal(page.progress,N);
});
