import test from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas} from '@napi-rs/canvas';
import {gray} from './page-mosaic.mjs';
import {borders,point,tracker} from './sheet-plane.mjs';

// A narrow paragraph on the left leaves almost no measurable landmarks
// on the right. Check projections across the whole visible page, including
// the blank margin, not only where the matching algorithm found letters.
function paper(other){
  const g=createCanvas(1256,1776).getContext('2d');
  g.fillStyle='#efece5';g.fillRect(0,0,1256,1776);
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
  return g.canvas;
}
const original=paper(false),different=paper(true);
function shot(z,aim,tilt,source=original){
  const g=createCanvas(1536,2048).getContext('2d');
  g.fillStyle='#24282f';g.fillRect(0,0,1536,2048);
  g.translate(144-(z-1)*1256*aim[0],112-(z-1)*1776*aim[1]);
  g.rotate(tilt*(z-1));g.scale(z,z);g.drawImage(source,0,0);
  const m=g.getTransform();
  const expected=[m.a*314,m.c*444,m.e/4-.5,m.b*314,m.d*444,m.f/4-.5,0,0,1];
  const p=createCanvas(384,512).getContext('2d');p.drawImage(g.canvas,0,0,384,512);
  const im=gray(p.getImageData(0,0,384,512));
  return {im,edges:borders(im),expected};
}
function error(H,view){
  let e=0;
  for(let y=.04;y<1;y+=.06)for(let x=.05;x<1;x+=.07){
    const [u,v]=point(view.expected,x,y);
    if(u<8||u>=376||v<8||v>=504)continue;
    const [a,b]=point(H,x,y);
    e=Math.max(e,Math.hypot(u-a,v-b));
  }
  return e;
}
test('fast rotating approach and retreat keep the blank margin aligned',t=>{
  const aim=[.5,.5],ref=shot(1,aim,0),locate=tracker(ref.im,ref.edges.H);
  const distances=[];
  for(let z=1;z<3.25;z+=.159)distances.push(z);
  let count=0,total=0,worst=0;
  for(const z of distances.concat(distances.slice().reverse())){
    const view=shot(z,aim,.025),H=locate(view.im,view.edges,false,aim);
    if(view.edges.quad.some(Boolean))continue;
    total++;
    if(H){count++;worst=Math.max(worst,error(H,view));}
  }
  t.diagnostic(count+'/'+total+' registered, max error '+worst.toFixed(2));
  assert.ok(worst<5&&total>=24&&count>=total*.88);
});
test('jump straight into enlarged text with no corner, reject blank and replacement',t=>{
  let count=0,total=0,worst=0;
  for(const aim of [[.27,.64],[.4,.36],[.47,.84],[.5,.5]])for(const tilt of [0,.025]){
    const ref=shot(1,aim,0);
    for(const z of [1.45,1.6,2.2,2.65,2.8,3.1]){
      const locate=tracker(ref.im,ref.edges.H);
      const view=shot(z,aim,tilt);
      if(view.edges.quad.some(Boolean))continue;
      total++;
      const H=locate(view.im,view.edges,false,aim);
      if(H){count++;worst=Math.max(worst,error(H,view));}
      const wrong=shot(z,aim,tilt,different);
      assert.equal(locate(wrong.im,wrong.edges,false,aim),undefined);
      const blank={...ref.im,values:new Uint8Array(384*512).fill(230)};
      assert.equal(locate(blank,borders(blank),false,aim),undefined);
    }
  }
  t.diagnostic(count+'/'+total+' registered, max error '+worst.toFixed(2));
  assert.ok(worst<5&&total>=40&&count>=total*.85);
});

test('a change from 4:3 to 16:9 retains the page coordinate system at close range',()=>{
  const aim=[.4,.46],ref=shot(1,aim,0),locate=tracker(ref.im,ref.edges.H);
  const close=shot(1.8,aim,0);
  assert.ok(locate(close.im,close.edges,false,aim));
  function crop({im}){
    const values=new Uint8Array(288*512);
    for(let y=0;y<512;y++)values.set(im.values.subarray(y*384+48,y*384+336),y*288);
    return {width:288,height:512,values};
  }
  locate.discontinuity();
  const im=crop(close),H=locate(im,borders(im),false,aim);
  assert.ok(H);
  const [x,y]=point(H,...aim),[a,b]=point(close.expected,...aim);
  assert.ok(Math.hypot(x-a+48,y-b)<3);
  const other=crop(shot(1.8,aim,0,different));
  assert.equal(locate(other,borders(other),false,aim),undefined);
  assert.ok(locate(ref.im,ref.edges,false,aim));
});
