import test from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas} from '@napi-rs/canvas';
import {borders,solve,point,inverse,tracker} from './sheet-plane.mjs';
import {soften} from './page-mosaic.mjs';

const width=384,height=512;
const full=[[36,28],[349,22],[360,483],[25,477]];
const tilted=[[28,18],[351,27],[359,492],[39,479]];
const inside=[[-88,-136],[490,-167],[536,657],[-128,687]];
const unit=[[0,0],[1,0],[1,1],[0,1]];
// Invented printed pages share the same heading, footer, and line spacing.
function sheet(other){
  const g=createCanvas(1256,1776).getContext('2d');
  g.fillStyle='#efece5';g.fillRect(0,0,1256,1776);
  g.fillStyle='#27272b';g.font='bold 32px Arial';
  g.fillText('SCHREIBWERKSTATT',797,153);
  g.font='20px Arial';g.fillText('Unser Klassenbuch · Ausgabe 4',90,156);
  g.font='26px Arial';
  const lines=other?
    ['Der letzte Regenbogen','Einmal stand vor unserer Schule ein Fuchs.','Bald bellte ein kleiner Hund im Garten.','Der Fuchs sprang schnell aus dem Gebüsch.','Über ihm leuchtete ein Regenbogen.','Als die Sonne kam, war er schon weg.']:
    ['Ein Tag am Strand','Am Morgen war die Luft noch kühl.','Zwei Kinder fanden eine große Muschel am Strand.','Auf dem Heimweg malten sie Bilder in den Sand.','Da kam eine Welle und alles war weg!','Trotzdem gingen beide glücklich nach Hause.'];
  for(let i=0;i<17;i++){
    if(i===2||i===9||i===15)continue;
    g.fillText(lines[(i*5)%6]+' '+i,75+(i*83%240),396+i*53);
  }
  g.font='19px Arial';g.fillText('Ende des Beitrags · vierte Klasse',784,1650);
  return g.getImageData(0,0,1256,1776).data;
}
const sheets=[sheet(false),sheet(true)];
function render(quad,{shade=false,other=false,blur=0}={}){
  const src=sheets[+other],H=solve(unit.map((p,i)=>[...p,...quad[i]])),inv=inverse(H);
  const values=new Uint8Array(width*height).fill(42);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const [u,v]=point(inv,x,y);
    if(u<0||v<0||u>=1||v>=1)continue;
    const k=4*(Math.min(1774,v*1776|0)*1256+Math.min(1254,u*1256|0));
    const bright=shade?Math.min(1,.68+Math.max(0,x-y*.36)/310):1;
    values[y*width+x]=Math.round((src[k]+src[k+4]+src[k+5024]+src[k+5028])*.25*bright);
  }
  let im={width,height,values};
  while(blur-->0)im=soften(im);
  return {im,edges:borders(im),H};
}
function verify(v,H,epsilon=2.3){
  assert.ok(H,'sheet not registered');
  for(let y=.12;y<1;y+=.1)for(let x=.1;x<1;x+=.12){
    const [u,vv]=point(v.H,x,y);
    if(u<8||u>=width-8||vv<8||vv>=height-8)continue;
    const [a,b]=point(H,x,y);
    assert.ok(Math.hypot(u-a,vv-b)<epsilon,'bad position '+[a-u,b-vv]);
  }
}
const ref=render(full,{shade:true,blur:2});
test('recover full paper under changed light, focus, perspective and narrow edge error',()=>{
  const locate=tracker(ref.im,ref.edges.H);
  const v=render(tilted);
  assert.ok(v.edges.H);
  verify(v,locate(v.im,v.edges));
});
test('a shadow shifts all four measured corners by two pixels, then the correct edges return',()=>{
  const locate=tracker(ref.im,ref.edges.H);
  const moved=render(tilted),offset=render(tilted.map(([x,y])=>[x,y+2]));
  assert.ok(offset.edges.H);
  verify(moved,locate(moved.im,offset.edges),1.6);
  verify(moved,locate(moved.im,moved.edges),1.6);
});
test('recover interior after a jump, then reacquire full page',()=>{
  const locate=tracker(ref.im,ref.edges.H);
  const close=render(inside);
  assert.equal(close.edges.quad.filter(Boolean).length,0);
  verify(close,locate(close.im,close.edges),3.7);
  const v=render(tilted);
  verify(v,locate(v.im,v.edges));
});
test('focus improves after the reference image, then the camera moves close and back',()=>{
  const first=render(full,{shade:true,blur:4});
  const locate=tracker(first.im,first.edges.H);
  for(let i=0;i<21;i++){
    const t=Math.min(i,20-i)/10;
    const v=render(full.map(([x,y],j)=>[x+(inside[j][0]-x)*t,y+(inside[j][1]-y)*t]),{shade:i%2===0});
    verify(v,locate(v.im,v.edges),3.7);
  }
});
test('reject other pages even when the heading and line heights match',()=>{
  const locate=tracker(ref.im,ref.edges.H);
  for(const quad of [full,tilted,inside]){
    const v=render(quad,{other:true,shade:true});
    assert.equal(locate(v.im,v.edges),undefined);
  }
  verify(ref,locate(ref.im,ref.edges));
});
