import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas} from '@napi-rs/canvas';
import {gray} from './page-mosaic.mjs';
import {borders,createPage,N} from './sheet-plane.mjs';

// Sparse text with a large blank lower half, a moving shadow and faint
// wrinkles. The edge can bow by six camera pixels (about 1 mm here).
const W=1260,H=1788;
const lines=[
  [85,108,17,'Die kleine Maus'],[80,169,16,'Mein Aufsaz'],[797,141,25,'Ein Frühlingsmorgen'],
  [75,405,20,'Das kleine Tütchen lag noch vor der Haustür und glitzerte in den ersten Sonnenstrahlen.'],
  [152,433,16,'Vor lauter Vorfreude vergas ich glatt, dass ich ja zur Schule gehen wollte.'],
  [118,465,18,'Wie sahen nur die anderen Blumen aus? Im Wald nebenan konnte ich die Farben gut sehen.'],
  [80,525,19,'Immerhin tobten die kleinen Hunde kreuz und quer zwischen den Kindern herum.'],
  [80,872,19,'Im Garten traf ich dann einen kleinen Mann mit einem großen Korb.'],
  [72,922,18,'Es war mein Grossvater. Und er kaufte mir noch ein Eis.'],
  [800,1624,17,'Meine kleine Geschichte. Ende.']
];

function exposure(seed,noise,edge,shadow,faint=false){
  const shot=createCanvas(1536,2048),g=shot.getContext('2d');
  g.fillStyle='#35312c';
  g.fillRect(0,0,1536,2048);
  g.translate(136,128);
  const grad=g.createLinearGradient(0,0,W,H);
  grad.addColorStop(0,'rgb('+Array(3).fill(210-shadow).join(',')+')');
  grad.addColorStop(.52,'#ededed');
  grad.addColorStop(1,'#c4c4c4');
  g.beginPath();
  for(let i=0;i<4;i++)for(let j=0;j<=32;j++){
    const t=j/32,s=Math.sin(6*Math.PI*t)*edge;
    const [x,y]=[[W*t,s],[W-s,H*t],[W*(1-t),H-s],[s,H*(1-t)]][i];
    g.lineTo(x,y);
  }
  g.fillStyle=grad;
  g.fill();
  g.fillStyle='#232323';
  for(const [x,y,size,line] of lines){
    if(faint&&y>250){
      g.fillStyle='rgba(20,20,20,0.26)';
      g.filter='blur(2px)';
    }
    g.font=size+'px Arial';
    g.fillText(line,x,y);
  }
  g.resetTransform();
  const pic=g.getImageData(136,128,W,H);
  // Repeatable, zero-centred noise bounded by ±10 luminance levels.
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)-.5;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const k=(y*W+x)*4;
    const variation=noise*(rand()+rand())+6*(Math.sin((x+y*.3)/29)+.6*Math.sin((x-y*.15)/17));
    for(let j=0;j<3;j++)pic.data[k+j]+=variation;
  }
  g.putImageData(pic,136,128);
  const p=createCanvas(384,512).getContext('2d');
  p.drawImage(shot,0,0,384,512);
  const im=gray(p.getImageData(0,0,384,512)),ed=borders(im);
  assert.ok(ed.H,'missing page boundary');
  return [im,ed,shot];
}

function sequence(edge,exposures,faint=false){
  let page;
  return exposures.map(([seed,noise,shadow])=>{
    const frame=exposure(seed,noise,edge,shadow,faint);
    page??=createPage(createCanvas(1,1),frame[0],frame[1].H);
    assert.ok(page.merge(...frame),'lost page pose');
    return page.progress/N;
  });
}

test('a sharp title cannot turn faint, blurred writing into blank paper',t=>{
  const progress=sequence(0,[[1,0,0],[2,0,4],[3,0,8]],true);
  t.diagnostic(JSON.stringify(progress));
  assert.ok(progress.at(-1)<.95,'blurred pencil strokes must still require focus');
});

test('a single noisy exposure cannot lock out clean views after ten seconds',t=>{
  const first=exposure(4,16,6,12);
  const page=createPage(createCanvas(1,1),first[0],first[1].H);
  assert.ok(page.merge(...first,false,false,100));
  const history=[];
  let ms=2000;
  for(const shadow of [0,4,8,2,6,3]){
    const sharp=exposure(history.length,0,6,shadow);
    assert.ok(page.merge(...sharp,false,false,ms+=3000));
    history.push(page.progress);
  }
  t.diagnostic(JSON.stringify({history,registered:page.registered,reason:page.targetReason}));
  assert.ok(history.every((p,i)=>!i||p>=history[i-1]),'lost confirmed areas');
  assert.equal(page.progress,N,'noise on blank paper still vetoes later sharp images');
  assert.ok(page.complete);
});

for(const edge of [0,6]){
  test('a noisy frame cannot permanently erase confirmed blank paper, edge bow '+edge+' px',t=>{
    const progress=sequence(edge,[[1,0,0],[2,0,4],[3,0,8],[4,10,12],[5,0,14],[6,0,16]]);
    t.diagnostic(JSON.stringify(progress));
    assert.equal(progress[0],0);
    assert.ok(progress[2]>=.95,'clean page should reach 95%');
    assert.ok(progress.at(-1)>=progress[2],'temporary noise erased some of the stored page');
  });

  test('clean views recover from a noisy initial exposure, edge bow '+edge+' px',t=>{
    const progress=sequence(edge,[[4,10,12],[1,0,0],[2,0,4],[3,0,8]]);
    t.diagnostic(JSON.stringify(progress));
    assert.equal(progress[0],0);
    assert.ok(progress.at(-1)>=.95,'isolated initial noise permanently classified as writing');
  });
}
