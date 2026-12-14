import {test} from 'node:test';
import assert from 'node:assert/strict';
import {borders,corners,solve,point,inverse,paint,NX,NY,N,tracker} from './sheet-plane.mjs';
import {gray} from './page-mosaic.mjs';
import {createCanvas} from '@napi-rs/canvas';

const width=384,height=512;
const page=[[43,32],[349,21],[358,488],[26,479]];
const corner=[[32,-301],[550,-287],[552,462],[24,477]];
const unit=[[0,0],[1,0],[1,1],[0,1]];
const transform=q=>solve(q.map((p,i)=>[...unit[i],...p]));
function fake(quad,other=false){
  const c=createCanvas(640,904),g=c.getContext('2d');
  g.fillStyle='#efece6';g.fillRect(0,0,640,904);
  g.fillStyle='#243141';g.font='23px Arial';
  for(let i=0;i<24;i++){
    const s=other?'Andere Seite zur Kontrolle':'Am Bach fand der kleine Fuchs ';
    g.fillText(s.slice(i%7)+(i*231+14),28+i*7%83,62+i*34);
  }
  const src=g.getImageData(0,0,640,904).data,inv=inverse(transform(quad));
  const values=new Uint8Array(width*height).fill(35);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const [u,v]=point(inv,x,y);
    if(u>=0&&v>=0&&u<1&&v<1)values[y*width+x]=src[((v*904|0)*640+(u*640|0))*4+1];
  }
  return {values,width,height};
}
const ref=fake(page),start=borders(ref);
test('projective paper fit on four tilted sides',()=>{
  corners(start.H).forEach(([x,y],i)=>assert.ok(Math.hypot(x-page[i][0],y-page[i][1])<1.6));
});
test('green follows the physical sheet and agrees with all visible map coordinates',()=>{
  const H=start.H,inv=inverse(H);
  const mask=Uint8Array.from({length:N},(_,i)=>Number(i%NX<NX*.52&&i>N*.57));
  const pixels={width,height,data:new Uint8ClampedArray(width*height*4)};
  const map={data:new Uint8ClampedArray(N*4)};
  paint(pixels,map,mask,H,start);
  let green=0;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const [u,v]=point(inv,x,y),isGreen=pixels.data[(y*width+x)*4+1]>90;
    if(isGreen){green++;assert.ok(u>=0&&v>=0&&u<1&&v<1&&ref.values[y*width+x]!==35);}
    if(u>.008&&v>.008&&u<.992&&v<.992)
      assert.equal(isGreen,map.data[4*((v*NY|0)*NX+(u*NX|0))]===36);
  }
  assert.ok(green>22000);
  pixels.data.fill(0);paint(pixels,map,mask,undefined,start);
  assert.ok(pixels.data.every(v=>v===0));assert.equal(map.data[4*(N-NX)],36);
});
test('reject other page, return to overview',()=>{
  const locate=tracker(ref,start.H),other=fake(page,true);
  assert.equal(locate(other,borders(other)),undefined);
  assert.ok(locate(ref,start));
});
test('zoom to lower left with only two visible borders',()=>{
  const im=fake(corner),e=borders(im);
  assert.equal(e.H,undefined);
  assert.ok(e.quad[3]);
  const locate=tracker(ref,start.H),H=locate(im,e);
  assert.ok(H,'bottom left reacquired');
  for(const [x,y] of [[0,1],[.18,.79],[.42,.83],[.4,.51]]){
    const [u,v]=point(H,x,y),[a,b]=point(transform(corner),x,y);
    assert.ok(Math.hypot(u-a,v-b)<3);
  }
});

import {createPage} from './sheet-plane.mjs';
function exposure(zoom=1,tx=0,ty=0,shadow=false){
  const shot=createCanvas(1536,2048),g=shot.getContext('2d');
  g.fillStyle='#24282f';g.fillRect(0,0,1536,2048);
  g.setTransform(zoom,0,0,zoom,tx,ty);
  g.fillStyle='#eeeae5';g.fillRect(154,154,1228,1740);
  g.fillStyle='#242435';g.font='44px Arial';
  for(let i=0;i<19;i++)g.fillText('Ein Dachs fand drei Steine '+i,239+(i*113)%320,312+75*i);
  if(shadow){
    g.fillStyle='#696969';g.fillRect(154,1800,128,94);
  }
  const p=createCanvas(width,height).getContext('2d');
  p.drawImage(shot,0,0,width,height);
  const im=gray(p.getImageData(0,0,width,height));
  return [im,borders(im),shot];
}
test('real lower left coverage changes only from a successfully located brighter exposure',()=>{
  const initial=exposure(1,0,0,true),m=createPage(createCanvas(1,1),initial[0],initial[1].H);
  m.merge(...initial);assert.equal(m.count,0);
  m.merge(...initial);
  const i=N-NX,prev=m.count;
  assert.ok(prev>N*.75);assert.equal(m.mask[i],0);
  const wrong=fake(page,true);
  assert.equal(m.merge(wrong,borders(wrong),initial[2]),undefined);
  assert.equal(m.count,prev);
  const near=exposure(1.55,-119,-980);
  const H=m.merge(...near);
  assert.ok(H,'bottom left must be registered');
  assert.equal(m.mask[i],1);assert.ok(m.count>prev);
  assert.equal(m.owner[i],3);
  assert.equal(m.owner[0],2);
});
