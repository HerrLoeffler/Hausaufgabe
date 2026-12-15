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
function render({z=1,x=36,y=28,angle=0,other=false,blur=0}={}){
  const g=createCanvas(1536,2048).getContext('2d');
  g.fillStyle='#24282f';g.fillRect(0,0,1536,2048);
  g.translate(x*4,y*4);g.rotate(angle);g.scale(z,z);g.drawImage(sheets[+other],0,0);
  const m=g.getTransform();
  const H=[m.a*W/4,m.c*D/4,m.e/4-.5,m.b*W/4,m.d*D/4,m.f/4-.5,0,0,1];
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
