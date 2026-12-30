import test from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas} from '@napi-rs/canvas';
import {borders,point,tracker,createPage,N} from './sheet-plane.mjs';
import {gray,soften} from './page-mosaic.mjs';

// Invented sparse text with a shared heading and very little desk visible.
const width=384,height=512,W=1256,D=1776;
function sheet(other){
  const c=createCanvas(W,D),g=c.getContext('2d');
  g.fillStyle='#efece5';g.fillRect(0,0,W,D);
  g.fillStyle='#27272b';g.font='13px Arial';
  g.fillText('Schreibwerkstatt | Eine Erfindung aus Papier und Holz',96,221);
  g.font='20px Arial';
  const lines=other?['Der Frühling','Im tiefen Wald','Unter Tannen','Nr. 17']:['Der Herbst','Auf dem Berg','Über Wolken','Nr. 34'];
  lines.forEach((s,i)=>g.fillText(s,97,294+i*23));
  g.font='bold 22px Arial';g.fillText(other?'Wundersame Geschichte aus den Alpen':'Eine lange Reise beginnt im Frühling',70,604);
  g.font='22px Arial';
  for(let i=0;i<14;i++)g.fillText(lines[(i+2)%4]+' '+lines[i%4]+' '+lines[(i+1)%4]+' '+i,74+i*17%91,655+52*i);
  g.font='19px Arial';
  g.fillText(other?'Und so erzählte er mir die Geschichte vom Wald.':'Am Ende befand ich mich wieder ganz am Anfang.',68,1520);
  g.fillText(other?'Mein bester Freund und ich gingen ins Bett.':'Nach drei Wochen konnte ich wieder laufen.',68,1548);
  return c;
}
const sheets=[sheet(false),sheet(true)];
function render({z=1,x=36,y=28,angle=0,other=false,blur=0,paper=sheets[+other],shadow=0,stretch=1}={}){
  const g=createCanvas(1536,2048).getContext('2d');
  g.fillStyle='#24282f';g.fillRect(0,0,1536,2048);
  g.translate(x*4,y*4);g.rotate(angle);g.scale(z,z*stretch);g.drawImage(paper,0,0);
  const m=g.getTransform();
  const H=[m.a*W/4,m.c*D/4,m.e/4-.5,m.b*W/4,m.d*D/4,m.f/4-.5,0,0,1];
  if(shadow){
    g.resetTransform();
    const c=g.createLinearGradient(0,400,860,1650);
    for(const [f,v] of [[0,0],[.27,0],[.38,1],[.71,1],[.82,0],[1,0]])
      c.addColorStop(f,'rgba(24,22,18,'+v*shadow+')');
    g.fillStyle=c;g.fillRect(0,0,1536,2048);
  }
  const p=createCanvas(width,height).getContext('2d');
  p.drawImage(g.canvas,0,0,width,height);
  let im=gray(p.getImageData(0,0,width,height));
  while(blur-->0)im=soften(im);
  return {im,edges:borders(im),H,shot:g.canvas};
}
function maxError(v,H){
  let worst=0;
  for(let y=.04;y<1;y+=.06)for(let x=.05;x<1;x+=.07){
    const [u,w]=point(v.H,x,y);
    if(u<8||u>=width-8||w<8||w>=height-8)continue;
    const [a,b]=point(H,x,y);
    worst=Math.max(worst,Math.hypot(u-a,w-b));
  }
  return worst;
}

test('keep a sparse page after a direct jump toward either left corner',t=>{
  const ref=render({blur:3,angle:-.05,x:11,y:40});
  let worst=0;
  for(const bottom of [false,true])for(const z of [1.85,2.1,2.27,2.45,2.62,2.75]){
    const opts={z,x:bottom?28:7,y:bottom?480-z*D/4:19,angle:bottom? .018:.041};
    const v=render(opts),other=render({...opts,other:true});
    const label=(bottom?'lower':'upper')+' left, zoom '+z;
    assert.ok(v.edges.quad[bottom?3:0],label+' missing corner');
    const locate=tracker(ref.im,ref.edges.H);
    const H=locate(v.im,v.edges);
    assert.ok(H,label+' missed');
    const error=maxError(v,H);
    worst=Math.max(worst,error);
    assert.ok(error<5,label+' projected error '+error);
    assert.equal(locate(other.im,other.edges),undefined,label+' wrong page after move');
    assert.equal(tracker(ref.im,ref.edges.H)(other.im,other.edges),undefined,label+' wrong page after jump');
  }
  t.diagnostic('12 direct jumps, maximum error '+worst.toFixed(2)+' px at 384 × 512');
});

test('2.45x upper-left view actually replaces the tiny top line in the scan',t=>{
  const soft=render({x:11,y:40,angle:-.05}),near=render({x:7,y:19,angle:.041,z:2.45});
  const g=soft.shot.getContext('2d');
  g.resetTransform();
  const temp=createCanvas(1536,2048);
  temp.getContext('2d').drawImage(g.canvas,0,0);
  g.filter='blur(3px)';g.drawImage(temp,100,302,535,213,100,302,535,213);
  const a=createCanvas(width,height).getContext('2d');
  a.drawImage(g.canvas,0,0,width,height);
  soft.im=gray(a.getImageData(0,0,width,height));
  soft.edges=borders(soft.im);
  const dst=createCanvas(1,1);
  const m=createPage(dst,soft.im,soft.edges.H);
  function scan(v){
    assert.ok(m.merge(v.im,v.edges,v.shot));
    assert.equal(m.progress,m.mask.reduce((n,k)=>n+k,0));
    return Math.floor(100*m.progress/N);
  }
  function strokes(){
    m.release();
    const pix=gray(dst.getContext('2d').getImageData(88,202,240,33)).values;
    return pix.reduce((sum,c)=>sum+(c<130),0);
  }
  const initial=[scan(soft),scan(soft),scan(soft)],before=strokes();
  const next=[scan(near),scan(near),scan(near)],after=strokes();
  t.diagnostic(JSON.stringify({initial,before,next,after}));
  assert.ok(before<70,'early thin line not actually blurred');
  assert.ok(after>200,'registered but not improved');
  assert.ok(Math.min(...next)>=initial.at(-1));
});

test('a false edge at the viewport rim cannot pin an off-screen corner',t=>{
  const ref=render({x:34,y:32});
  const locate=tracker(ref.im,ref.edges.H);
  let worst=0;
  for(const y of [-2,3])for(const x of [12,13,11,14,10,12]){
    const opts={z:1.55,x,y};
    const near=render(opts),other=render({...opts,other:true});
    // A row of ink at the lower image rim can appear to be a paper
    // boundary. The physical bottom of the sheet is well below the crop.
    const edge={lines:[y>0?[0,y-.5]:undefined,undefined,[0,508],[0,x-.5]],
      quad:[y>0?[x-.5,y-.5]:undefined,undefined,undefined,[x-.5,508]],cut:near.edges.cut};
    const H=locate(near.im,edge);
    assert.ok(H,'rejected close-up at x='+x);
    worst=Math.max(worst,maxError(near,H));
    assert.equal(locate(other.im,edge),undefined,'unrelated lettering after a match');
    assert.equal(tracker(ref.im,ref.edges.H)(other.im,edge),undefined,'unrelated lettering after a jump');
  }
  assert.ok(worst<4,'projected error '+worst);
  t.diagnostic('12 rim crops, maximum error '+worst.toFixed(2)+' px at 384 × 512');
});

function twoLines(other){
  const c=createCanvas(W,D),g=c.getContext('2d');
  g.fillStyle='#efece5';g.fillRect(0,0,W,D);
  g.fillStyle='#27272b';g.font='13px Arial';
  g.fillText('Schreibwerkstatt | Eine Erfindung aus Papier und Holz',96,221);
  g.font='20px Arial';
  for(let i=0;i<5;i++)g.fillText('Heute malte ich einen kleinen Vogel auf das Blatt. '+i,95,i*35+336);
  if(other!==2){
    g.fillText(other?'Und so erzählte er mir die Geschichte vom Wald.':'Am Ende befand ich mich wieder ganz am Anfang.',68,1278);
    g.fillText(other?'Mein bester Freund und ich gingen ins Bett.':'Nach drei Wochen konnte ich wieder laufen.',68,1306);
  }
  g.font='15px Arial';g.fillStyle='#939393';g.fillText('Schreibwerkstatt · Seite 2',934,1708);
  return c;
}

test('two lines above a real corner in a diagonal shadow need their own ink match',t=>{
  const [paper,other,blank]=[0,1,2].map(twoLines);
  const ref=render({x:35,y:33,paper});
  let worst=0,accepted=0;
  for(const z of [1.4,1.53,1.65,1.8,1.94,2])for(const angle of [-.023,.032]){
    const stretch=z===1.65?1.01:1,depth=z*stretch*D/4;
    const opts={z,angle,stretch,shadow:.35,x:19+Math.sin(angle)*depth,y:481-depth*Math.cos(angle)};
    const near=render({...opts,paper});
    assert.ok(near.edges.quad[3]);
    const locate=tracker(ref.im,ref.edges.H),H=locate(near.im,near.edges);
    if(H){
      accepted++;
      worst=Math.max(worst,maxError(near,H));
    }
    for(const different of [other,blank]){
      const wrong=render({...opts,paper:different});
      assert.equal(locate(wrong.im,wrong.edges),undefined,'unrelated local text');
      assert.equal(tracker(ref.im,ref.edges.H)(wrong.im,wrong.edges),undefined,'shared heading after jump');
    }
  }
  t.diagnostic(accepted+'/12 sparse corners, maximum error '+worst.toFixed(2)+' px at 384 × 512');
  assert.ok(accepted>=11&&worst<4);
});

test('sparse crop after weak initial contrast uses independent letters and can refresh from a sharper overview',t=>{
  const [paper,other,blank]=[0,1,2].map(twoLines);
  const soft=render({x:35,y:33,paper,blur:2}),sharp=render({x:35,y:33,paper});
  let found=0,recovered=0;
  for(const z of [1.4,1.5,1.6,1.7,1.8,1.9,2]){
    const opts={z,shadow:.28,x:19,y:481-z*D/4};
    const near=render({...opts,paper}),locate=tracker(soft.im,soft.edges.H);
    const H=locate(near.im,near.edges);
    if(H){
      found++;
      assert.ok(maxError(near,H)<3);
    }
    for(const different of [other,blank]){
      const wrong=render({...opts,paper:different});
      assert.equal(tracker(soft.im,soft.edges.H)(wrong.im,wrong.edges),undefined);
    }
    assert.ok(locate(sharp.im,sharp.edges));
    if(locate(near.im,near.edges))recovered++;
  }
  t.diagnostic('accepted before/after sharper overview '+found+'/7 and '+recovered+'/7');
  assert.ok(found>=6&&recovered===7);
});

test('1.65x approach in a moving shadow keeps three or four visible sides and rejects identical shading on another page',t=>{
  let good=0,bad=0,worst=0;
  for(const z0 of [.67,.71])for(const blur of [0,2]){
    const ref=render({z:z0,x:192-W*z0/8,y:256-D*z0/8,angle:-.01,blur});
    const z=z0*1.65,aim=[.09,.72];
    for(const shadow of [.49,.58]){
      const locate=tracker(ref.im,ref.edges.H);
      for(const dx of [0,-5,4,0]){
        const opts={z,shadow,x:17+dx,y:492-D*z/4,angle:.024+.0005*dx};
        const v=render(opts);
        assert.equal(v.edges.lines.filter(Boolean).length,z0===.67?4:3);
        const H=locate(v.im,v.edges,false,aim);
        if(H){good++;worst=Math.max(worst,maxError(v,H));}
        if(dx===4){
          const wrong=render({...opts,other:true});
          if(locate(wrong.im,wrong.edges,false,aim))bad++;
        }
      }
    }
  }
  t.diagnostic(good+'/32 recognised, '+bad+'/8 other pages accepted, maximum error '+worst.toFixed(2)+' px at 384 × 512');
  assert.equal(bad,0);
  assert.equal(good,32);
  assert.ok(worst<4);
});

test('with no corners the circle can guide search but cannot confirm the picture',t=>{
  const ref=render({x:34,y:32,angle:-.01,blur:2});
  const aim=[.067,.56],z=2.3;
  const locate=tracker(ref.im,ref.edges.H);
  let good=0,worst=0;
  for(const dx of [0,-5,4,0]){
    const angle=.024+.0005*dx,ax=aim[0]*z*W/4,ay=aim[1]*z*D/4;
    const opts={z,x:192+dx-ax*Math.cos(angle)+ay*Math.sin(angle),y:256-ax*Math.sin(angle)-ay*Math.cos(angle),angle};
    const near=render(opts);
    assert.ok(!near.edges.quad.some(Boolean));
    const H=locate(near.im,near.edges,false,aim);
    if(H){good++;worst=Math.max(worst,maxError(near,H));}
    if(dx===4){
      const wrong=render({...opts,other:true});
      assert.equal(locate(wrong.im,wrong.edges,false,aim),undefined);
    }
  }
  t.diagnostic(good+'/4 recognised, maximum error '+worst.toFixed(2)+' px at 384 × 512');
  assert.equal(good,4);
  assert.ok(worst<3);
  assert.ok(locate(ref.im,ref.edges,false,aim));
});

test('ink at the image rim cannot misdirect the zoom search away from the circle',t=>{
  for(const z of [1.85,2.55]){
    const ref=render({x:34,y:32,angle:-.01,blur:2});
    const aim=[.067,.56],locate=tracker(ref.im,ref.edges.H);
    let good=0,worst=0;
    for(const dx of [0,-5,4,0]){
      const angle=.024+.0005*dx,ax=aim[0]*z*W/4,ay=aim[1]*z*D/4;
      const opts={z,x:192+dx-ax*Math.cos(angle)+ay*Math.sin(angle),y:256-ax*Math.sin(angle)-ay*Math.cos(angle),angle};
      const near=render(opts);
      assert.ok(near.H[5]<-100);
      if(z>2)assert.ok(near.edges.quad[0]);
      const H=locate(near.im,near.edges,false,aim);
      if(H){good++;worst=Math.max(worst,maxError(near,H));}
      const wrong=render({...opts,other:true});
      assert.equal(locate(wrong.im,wrong.edges,false,aim),undefined);
    }
    t.diagnostic(z+'×, '+good+'/4 recognised, maximum error '+worst.toFixed(2)+' px at 384 × 512');
    assert.equal(good,4);
    assert.ok(worst<3);
  }
});

test('a corner alone is insufficient when the words in the same layout differ',()=>{
  for(const [x,y,z,dx,blur] of [[.24,.05,1.7,-5,0],[.21,.94,1.6,-5,0],[.21,.94,1.55,0,2]]){
    const ref=render({x:34,y:32,angle:-.01,blur}),aim=[x,y];
    const angle=.024+.0005*dx,ax=x*z*W/4,ay=y*z*D/4;
    const opts={z,x:192+dx-ax*Math.cos(angle)+ay*Math.sin(angle),y:256-ax*Math.sin(angle)-ay*Math.cos(angle),angle};
    const near=render(opts),wrong=render({...opts,other:true});
    const locate=tracker(ref.im,ref.edges.H);
    assert.ok(locate(near.im,near.edges,false,aim));
    assert.equal(tracker(ref.im,ref.edges.H)(wrong.im,wrong.edges,false,aim),undefined);
    assert.equal(locate(wrong.im,wrong.edges,false,aim),undefined);
  }
});

test('one or two returning corners can register the first close-up after a gap',t=>{
  const ref=render(),blank={...ref.im,values:new Uint8Array(width*height).fill(222)};
  let worst=0;
  for(const bottom of [false,true])for(const z of [1.12,1.35,1.75,2.1,2.54,2.8]){
    const opts={z,x:bottom?28:20,y:bottom?480-z*D/4:19,angle:bottom ? .018 : .041};
    const v=render(opts),other=render({...opts,other:true}),aim=[.19,bottom ? .85 : .19];
    const count=v.edges.quad.filter(Boolean).length;
    assert.ok(count===1||count===2);
    const locate=tracker(ref.im,ref.edges.H);
    assert.equal(locate(blank,borders(blank),false,aim),undefined);
    const H=locate(v.im,v.edges,false,aim);
    assert.ok(H,'first cropped view missed at '+z);
    worst=Math.max(worst,maxError(v,H));
    assert.equal(locate(other.im,other.edges,false,aim),undefined);
    const wrong=tracker(ref.im,ref.edges.H);
    assert.equal(wrong(blank,borders(blank),false,aim),undefined);
    assert.equal(wrong(other.im,other.edges,false,aim),undefined);
  }
  t.diagnostic('12 first views, maximum error '+worst.toFixed(2)+' px at 384 × 512');
  assert.ok(worst<2.5);
});

test('approach with all corners gone refits the original letters and refuses a replacement',t=>{
  let count=0,total=0,worst=0;
  for(const speed of [.088,.124,.159])for(const tilt of [0,.025]){
    const ref=render(),locate=tracker(ref.im,ref.edges.H),aim=[.27,.64];
    let last;
    for(let z=1;z<3.25;z+=speed){
      const opts={z,x:36-(z-1)*W*aim[0]/4,y:28-(z-1)*D*aim[1]/4,angle:(z-1)*tilt};
      const view=render(opts),H=locate(view.im,view.edges,false,aim);
      if(view.edges.quad.some(Boolean))continue;
      total++;last=opts;
      if(H){count++;worst=Math.max(worst,maxError(view,H));}
    }
    const other=render({...last,other:true}),blank={...ref.im,values:new Uint8Array(width*height).fill(222)};
    assert.equal(locate(other.im,other.edges,false,aim),undefined);
    assert.equal(locate(blank,borders(blank),false,aim),undefined);
  }
  t.diagnostic(count+'/'+total+' close-ups with no corners, max error '+worst.toFixed(2)+' px');
  assert.ok(total>=100&&count>=total*.97&&worst<3);
});

test('intermediate optical keyframe follows the lower paragraph without corners',t=>{
  let count=0,total=0,worst=0;
  for(const aim of [[.5,.5],[.47,.84]])for(const tilt of [0,.025]){
    const ref=render(),locate=tracker(ref.im,ref.edges.H);
    let last;
    for(let z=1;z<3.25;z+=.088){
      const opts={z,x:36-(z-1)*W*aim[0]/4,y:28-(z-1)*D*aim[1]/4,angle:(z-1)*tilt};
      const view=render(opts),H=locate(view.im,view.edges,false,aim);
      if(view.edges.quad.some(Boolean))continue;
      total++;last=opts;
      if(H){count++;worst=Math.max(worst,maxError(view,H));}
    }
    const other=render({...last,other:true}),blank={...ref.im,values:new Uint8Array(width*height).fill(222)};
    assert.equal(locate(other.im,other.edges,false,aim),undefined);
    assert.equal(locate(blank,borders(blank),false,aim),undefined);
  }
  t.diagnostic(count+'/'+total+' close-ups, max error '+worst.toFixed(2)+' px');
  assert.ok(total>=90&&count>=total*.95&&worst<5);
});
