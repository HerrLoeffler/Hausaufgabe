import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas,loadImage} from '@napi-rs/canvas';
import {gray} from './page-mosaic.mjs';
import {borders,createPage,N} from './sheet-plane.mjs';

const W=1260,H=1788;
const lines=[
  'Erst blies der Wind durch die Gräser.',
  'Die kleine Maus hörte es rascheln.',
  'Unter dem Busch lagen drei rote Nüsse.',
  'Sie rollten immer weiter, bis zum Teich.',
  'Mutig lief die Maus zum Wasser.',
  'Schon sprang der Frosch vom Blatt!',
  'Er lachte und schwamm zurück.'
];
// The first two small lines can disappear into a soft background while
// the larger heading and part of the body remain perfectly sharp.
function shot(shift,blur,last,{allSoft=false,shadow=false,pencil=false,sparse=false,small=0}={}){
  const photo=createCanvas(1536,2048),g=photo.getContext('2d');
  g.fillStyle='#322e24';g.fillRect(0,0,1536,2048);
  g.translate(136+shift,128);
  g.fillStyle='#e7e7e7';g.fillRect(0,0,W,H);
  if(allSoft)g.filter='blur(3px)';
  g.fillStyle='#222';g.font='bold 34px Arial';g.fillText('Ein Windstoß',674,122);
  const write=(text,x,y,soft)=>{
    g.filter=soft?'blur('+soft+'px)':'none';g.fillText(text,x,y);
  };
  if(small){
    g.fillText('MAUS',17,122);
    g.font='16px Arial';
    write('Tag',122,122,small.blur);
  }else{
    g.font='16px Arial';
    write('Der Weg',70,122,blur);
  }
  write('Die Maus',76,208,blur);
  g.font='27px Arial';
  lines.forEach((s,i)=>write(s,104+i*29,394+i*111,(allSoft||i%3)?Math.min(blur,4):0));
  write('Ein Sprung!',sparse?250:914,sparse?1200:1518,last);
  // A soft shadow across a fold on unmarked paper can look like faint ink.
  if(shadow){
    g.fillStyle='rgba(125,125,125,.32)';
    g.filter='blur(1.7px)';
    g.fillRect(1120,sparse?1695:1380,94,5);
  }
  if(pencil){
    g.fillStyle='#777';
    g.font='20px Arial';
    write('Wolken',1113,sparse?1702:1387,pencil==='sharp'?0:2);
  }
  const probe=createCanvas(384,512).getContext('2d');
  probe.drawImage(photo,0,0,384,512);
  const im=gray(probe.getImageData(0,0,384,512)),ed=borders(im);
  assert.ok(ed.H);
  return [im,ed,photo];
}
async function result(page,photo){
  page.release();
  const saved=await loadImage(photo.toBuffer('image/jpeg',93));
  const g=createCanvas(W,H).getContext('2d');
  g.drawImage(saved,0,0);
  return gray(g.getImageData(0,0,W,H)).values;
}
// Count missing and displaced strokes per complete line, allowing a single
// small translation of the line to account for edge-finding differences.
function damage(actual,truth,x,y,w){
  let best=Infinity;
  for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){
    let lost=0,extra=0,ink=0;
    for(let j=y-30;j<y+9;j++)for(let i=x-10;i<x+w;i++){
      const k=i+j*W,v=truth[k],a=actual[k+dx+dy*W];
      if(v<115){ink++;if(a>165)lost++;}
      if(v>215&&a<125)extra++;
    }
    assert.ok(ink>80);
    best=Math.min(best,(lost+extra)/ink);
  }
  return +best.toFixed(3);
}

test('a later pass repairs small letters while another part of the sheet remains soft',async t=>{
  const reference=shot(0,0,0)[2].getContext('2d').getImageData(136,128,W,H);
  const truth=gray(reference).values;
  const anchor=shot(0,9,3),photo=createCanvas(1,1);
  const page=createPage(photo,anchor[0],anchor[1].H);
  const measure=f=>{
    assert.ok(page.merge(...f),'same sheet must register');
    return page.progress;
  };
  const damageByLine=async()=>{
    const pixels=await result(page,photo);
    const bad=(...r)=>damage(pixels,truth,...r);
    return [bad(70,122,108),bad(76,208,108),bad(133,505,535),bad(914,1518,180)];
  };
  const start=[measure(anchor),measure(anchor),measure(anchor)];
  const before=await damageByLine();
  // Four distinct exposures. The last line stays blurred, so no whole-page
  // replacement can mask a failed repair elsewhere on the sheet.
  const next=[4,8,-4,-8].map(x=>measure(shot(x,0,3)));
  const after=await damageByLine();
  // Finally make the last line sharp while the first two become soft again.
  const finish=[4,-4,8,-8].map(x=>measure(shot(x,3,0)));
  const final=await damageByLine();
  t.diagnostic(JSON.stringify({start,before,next,after,finish,final}));
  assert.ok(start.every(v=>v<N)&&next.every(v=>v<N),'blurred last word credited');
  assert.ok(before.every(v=>v>.5),'initial strokes should actually be lost');
  assert.ok(after[3]>.5,'the last line was never in focus');
  assert.ok(after.slice(0,3).every(v=>v<.10),'repeated clear views failed to repair the saved JPEG');
  assert.equal(finish.at(-1),N,'every area has now been seen sharply');
  assert.ok(final.every(v=>v<.10),'focus moving elsewhere must preserve the recovered letters');
});

test('a bold sharp title cannot hide a soft short word in the same patch',async t=>{
  const view=(x,blur)=>shot(x,0,0,{small:{blur}});
  const ref=view(0,0),photo=createCanvas(1,1);
  const truth=gray(ref[2].getContext('2d').getImageData(136,128,W,H)).values;
  const start=view(0,2),page=createPage(photo,start[0],start[1].H);
  const error=async()=>damage(await result(page,photo),truth,122,122,42);
  for(const x of [0,4,8])assert.ok(page.merge(...view(x,2)));
  const before=await error(),coverage=page.progress;
  for(const x of [0,-4,4])assert.ok(page.merge(...view(x,0)));
  const after=await error();
  t.diagnostic(JSON.stringify({before,coverage,after,final:page.progress}));
  assert.ok(before>.5&&coverage<N,'sharp title hid the soft word');
  assert.equal(page.progress,N);
  assert.ok(after<.10,'word not restored in the JPEG');
});

test('more blurry exposures cannot finish the sheet',()=>{
  let page;
  for(const x of [0,4,-4,8,-8,0]){
    const f=shot(x,3,3,{allSoft:true});
    page??=createPage(createCanvas(1,1),f[0],f[1].H);
    assert.ok(page.merge(...f),'same blurred sheet must register');
    assert.ok(page.progress<N,'blur alone cannot earn full coverage');
  }
});

for(const sparse of [false,true])for(const pencil of [false,true])test((sparse?'sparse footer ':'' )+(pencil?
  'repeated soft pencil writing must remain open':
  'one passing shadow cannot pin the last target on blank paper'),async t=>{
  const first=shot(0,0,0,{shadow:true,pencil,sparse}),photo=createCanvas(1,1);
  const page=createPage(photo,first[0],first[1].H);
  assert.ok(page.merge(...first));
  const history=[4,8,-4,-8,4,0].map(x=>{
    assert.ok(page.merge(...shot(x,0,0,{pencil,sparse})));
    return page.progress;
  });
  const image=await result(page,photo);
  let min=255;
  for(let y=sparse?1675:1360;y<(sparse?1713:1398);y++)for(let x=1105;x<1220;x++)min=Math.min(min,image[x+y*W]);
  t.diagnostic(JSON.stringify({history,target:page.target,min}));
  if(pencil){
    assert.ok(history.every(v=>v<N),'blurred writing counted as blank paper');
    assert.ok(page.pendingText>0);
    assert.ok(min<210,'blurred pencil should remain visible in the partial preview');
  }else{
    assert.equal(page.progress,N,'confirmed blank area remains stuck');
    assert.equal(page.pendingText,0);
    assert.ok(min>225,'the shadow is still present in the JPEG');
  }
});
test('a later white occlusion may not erase low-contrast pencil strokes',async t=>{
  const first=shot(0,0,0,{pencil:true}),photo=createCanvas(1,1);
  const page=createPage(photo,first[0],first[1].H);
  assert.ok(page.merge(...first));
  for (const x of [4,8,-4,-8])assert.ok(page.merge(...shot(x,0,0)));
  const pixels=await result(page,photo);
  let min=255;
  for(let y=1360;y<1398;y++)for(let x=1105;x<1220;x++)min=Math.min(min,pixels[x+y*W]);
  t.diagnostic(JSON.stringify({progress:page.progress,reason:page.targetReason,min}));
  assert.ok(page.progress<N&&page.pendingText>0&&min<210);
});
test('a late faint word on an initially covered white region needs confirmation', async t=>{
  const first=shot(0,0,0),photo=createCanvas(1,1);
  const page=createPage(photo,first[0],first[1].H);
  for(const x of [0,4])assert.ok(page.merge(...shot(x,0,0)));
  assert.equal(page.progress,N);
  for(const x of [4,8,-4,-8])assert.ok(page.merge(...shot(x,0,0,{pencil:true})));
  t.diagnostic(JSON.stringify({progress:page.progress,reason:page.targetReason,pending:page.pendingText}));
  assert.ok(page.target&&page.pendingText>0);
  assert.equal(page.complete,false);
  assert.ok(page.mask.includes(0),'pending word should be orange');
  for(const x of [4,8,-4,-8])assert.ok(page.merge(...shot(x,0,0,{pencil:'sharp'})));
  const pixels=await result(page,photo);
  let min=255;
  for(let y=1360;y<1398;y++)for(let x=1105;x<1220;x++)min=Math.min(min,pixels[x+y*W]);
  t.diagnostic(JSON.stringify({progress:page.progress,reason:page.targetReason,pending:page.pendingText,min}));
  assert.ok(page.progress===N&&page.pendingText===0&&min<180);
  assert.equal(page.complete,true);
  assert.ok(page.mask.every(Boolean));
});

for(const dot of [false,true])test('a passing fold crossing a tile boundary, separate pencil mark '+dot, async()=>{
  const first=shot(0,0,0),photo=createCanvas(1,1);
  const g=first[2].getContext('2d');
  g.resetTransform();g.translate(136,128);
  g.strokeStyle='rgba(54,54,54,.4)';g.filter='blur(1.7px)';g.lineWidth=6;
  g.beginPath();g.moveTo(712,194);g.quadraticCurveTo(778,199,822,216);g.stroke();
  if(dot){
    g.fillStyle='#777';
    g.beginPath();g.arc(697,194,3,0,2*Math.PI);g.fill();
  }
  const probe=createCanvas(384,512).getContext('2d');
  probe.drawImage(first[2],0,0,384,512);
  first[0]=gray(probe.getImageData(0,0,384,512));first[1]=borders(first[0]);
  const page=createPage(photo,first[0],first[1].H);
  assert.ok(page.merge(...first));
  for(const [i,x] of [-4,0,4,8].entries()){
    assert.ok(page.merge(...shot(x,0,0),false,false,22000+i*250));
    if(i<2)assert.ok(!page.complete);
  }
  const pixels=await result(page,photo);
  let min=255;
  for(let y=184;y<221;y++)for(let x=684;x<823;x++)min=Math.min(min,pixels[x+y*W]);
  assert.equal(page.complete,!dot);
  if(dot)assert.ok(min<190,'a covered pencil dot was erased');
  else assert.ok(min>222,'fold still in saved image');
});

// A turned-up strip casts a low-contrast wedge that ends at the paper
// boundary. At the same spot a pencil word must never be treated as shade.
function footer(dx,depth,pencil=0){
  const [,,photo]=shot(dx,0,0,{sparse:true});
  const g=photo.getContext('2d');
  g.save();g.resetTransform();g.translate(136+dx,128);
  g.filter='blur(3px)';g.fillStyle='#acb1bc';
  g.beginPath();g.moveTo(143,H);g.lineTo(186,H-depth);g.lineTo(267,H);g.fill();
  if(pencil){
    g.fillStyle='#555';g.font='17px Arial';
    g.filter='blur('+pencil+'px)';g.fillText('Oma',210,H-30);
  }
  g.restore();
  const probe=createCanvas(384,512).getContext('2d');
  probe.drawImage(photo,0,0,384,512);
  const im=gray(probe.getImageData(0,0,384,512)),ed=borders(im);
  assert.ok(ed.H);
  return [im,ed,photo];
}
for(const depth of [17,24,38])for(const ink of [0,1.8])test('bottom edge shadow '+depth+' px, pencil blur '+ink,t=>{
  const first=footer(0,depth,ink),page=createPage(createCanvas(1,1),first[0],first[1].H);
  const history=[];
  for(const exposure of [first,footer(4,depth,ink),footer(-4,depth,ink),footer(8,depth,ink)]){
    assert.ok(page.merge(...exposure));
    history.push(page.progress);
  }
  t.diagnostic(JSON.stringify({history,target:page.target,reason:page.targetReason}));
  assert.ok(history[1]<N);
  if(ink)assert.ok(page.pendingText>0&&history.every(v=>v<N));
  else assert.ok(page.complete,'a featureless shadow requested focus forever');
});

// The paper crease runs underneath a sharp heading and across otherwise
// blank cells. A faint, defocused pencil dot still vetoes completion.
function folded(x,strength=.32,dot=false){
 const f=shot(x,0,0),g=f[2].getContext('2d')
 g.resetTransform();g.translate(136+x,128)
 g.fillStyle='rgba(75,75,75,'+strength+')';g.filter='blur(3px)';g.fillRect(0,142,W,12)
 if(dot){g.fillStyle='#777';g.filter='blur(1.7px)';g.beginPath();g.arc(1040,146,3,0,2*Math.PI);g.fill()}
 const probe=createCanvas(384,512).getContext('2d')
 probe.drawImage(f[2],0,0,384,512)
 f[0]=gray(probe.getImageData(0,0,384,512));f[1]=borders(f[0])
 return f
}
for(const strength of [.18,.27,.32,.4])for(const dot of [false,true])
test('persistent horizontal fold near bold type '+strength+', soft pencil '+dot, async()=>{
  let page;
  const photo=createCanvas(1,1);
  for(const x of [0,4,-4,8,-8]){
    const frame=folded(x,strength,dot);
    page??=createPage(photo,frame[0],frame[1].H);
    page.merge(...frame);
  }
  assert.equal(page.complete,!dot);
  const a=await result(page,photo);
  // A crease is not digitally erased from the photo.
  assert.ok(a[148*W+1040]<a[175*W+1040]-12);
});
