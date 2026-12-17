import {test} from 'node:test';
import assert from 'node:assert/strict';
import {borders,corners,solve,point,inverse,paint,outline,NX,NY,N,tracker} from './sheet-plane.mjs';
import {gray,quality} from './page-mosaic.mjs';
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
function desk(quad,level,shadow=false){
  const im=fake(quad);
  for(let i=0;i<im.values.length;i++){
    const x=i%width,y=Math.floor(i/width),v=im.values[i];
    const shade=shadow?Math.min(1,.54+Math.max(0,x+y*.3-200)/160):1;
    im.values[i]=Math.round((v===35?level:v)*shade+2*Math.sin(i*37));
  }
  return im;
}
for(const [name,q,level,shadow] of [
  ['light desk',page,202,false],
  ['deep diagonal shadow',page,54,true],
  ['narrow margin',[[19,3],[365,4],[365,508],[18,508]],45,false]
])test('full paper boundary on '+name,()=>{
  const im=desk(q,level,shadow),edge=borders(im);
  assert.ok(edge.H,'four edges missing');
  corners(edge.H).forEach(([x,y],i)=>assert.ok(Math.hypot(x-q[i][0],y-q[i][1])<2));
  assert.ok(tracker(im,edge.H)(im,edge),'same sheet must register twice');
});
test('do not mistake cropped text or plain tabletop for a full sheet',()=>{
  for(const im of [desk(corner,202),desk([[-30,-14],[413,-17],[424,535],[-28,529]],206)]){
    assert.equal(borders(im).H,undefined);
  }
  const plain=desk(page,201);
  plain.values.fill(207);assert.equal(borders(plain).H,undefined);
});
test('a sheet without resolved text has only a tentative outline',()=>{
  const im=fake(page);
  for(let i=0;i<im.values.length;i++)if(im.values[i]!==35)im.values[i]=230;
  const edges=borders(im);
  assert.equal(edges.H,undefined);
  assert.ok(edges.candidate);
  corners(edges.candidate).forEach(([x,y],i)=>assert.ok(Math.hypot(x-page[i][0],y-page[i][1])<2));
});
test('a zoomed corner still registers on a light desk',()=>{
  const first=desk(page,201),H=borders(first).H;
  assert.ok(H,'initial full page');
  const im=desk(corner,201),edges=borders(im);
  assert.ok(edges.quad[3],'corner must be visible');
  const pose=tracker(first,H)(im,edges);
  assert.ok(pose,'corner not recognised');
  const [x,y]=point(pose,0,1);
  assert.ok(Math.hypot(x-corner[3][0],y-corner[3][1])<3);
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
  assert.equal(m.mask[i],0,'one bright view is not confirmation');
  assert.ok(m.merge(...near));
  assert.equal(m.mask[i],1);assert.ok(m.count>prev);
  assert.equal(m.owner[i],4);
  assert.equal(m.owner[0],2);
});

// Unique synthetic words, grey shadow and fine print. No user images.
function passage(){
  const sheet=createCanvas(1256,1776),g=sheet.getContext('2d');
  g.fillStyle='#efe8d9';g.fillRect(0,0,sheet.width,sheet.height);
  const words='Eine kleine Wolke schwamm durch den Garten und schaute staunend auf die bunten Farben der Welt unter ihr'.split(' ');
  let seed=139;
  const choose=()=>words[(seed=seed*16807%2147483647)%words.length];
  g.fillStyle='#2d302f';
  for(let i=0;i<34;i++){
    if(i===4||i===14||i===22)continue;
    g.font=i%7?'26px Arial':'bold 30px Arial';
    g.fillText(Array.from({length:i%7?9:4},choose).join(' '),73,145+43*i);
  }
  return sheet;
}
const master=passage();
function view(z=1,tx=0,ty=0,angle=0,blur=false,shade=false){
  const shot=createCanvas(1536,2048),g=shot.getContext('2d');
  g.fillStyle='#30373b';g.fillRect(0,0,1536,2048);
  g.save();g.translate(768+tx,1024+ty);g.rotate(angle);g.scale(z,z);g.translate(-628,-888);
  const m=g.getTransform();
  if(blur)g.filter='blur(3px)';
  g.drawImage(master,0,0);
  g.restore();
  if(shade){
    const c=g.createLinearGradient(0,0,1200,1800);
    c.addColorStop(.4,'rgba(24,22,18,.28)');c.addColorStop(.53,'rgba(24,22,18,.04)');
    g.fillStyle=c;g.fillRect(0,0,1536,2048);
  }
  const p=createCanvas(width,height).getContext('2d');
  p.drawImage(shot,0,0,width,height);
  const im=gray(p.getImageData(0,0,width,height));
  return {im,e:borders(im),shot,expected:(x,y)=>[(m.a*x*1256+m.c*y*1776+m.e)/4-.5,(m.b*x*1256+m.d*y*1776+m.f)/4-.5]};
}
function checkPosition(H,v,label){
  assert.ok(H,'no registered sheet '+label);
  let worst=0,n=0;
  for(let y=.04;y<1;y+=.06)for(let x=.05;x<1;x+=.07){
    const [u,w]=v.expected(x,y);
    if(u<10||w<10||u>374||w>502)continue;
    const [a,b]=point(H,x,y);
    worst=Math.max(worst,Math.hypot(u-a,w-b));n++;
  }
  assert.ok(n>12&&worst<4,label+' error '+worst);
}
test('recover a tilted close-up without any visible corner after a tracking gap',()=>{
  const base=view(1,0,0,-.021,true,true),locate=tracker(base.im,base.e.H);
  for(const z of [1.73,2.12]){
    const v=view(z,128,-275,.04,false,true);
    assert.ok(!v.e.quad.some(Boolean));
    checkPosition(locate(v.im,v.e),v,'zoom '+z);
  }
});
test('keep the physical page aligned through continuous zoom and pan',()=>{
  const base=view(1,0,0,0,false,true),locate=tracker(base.im,base.e.H);
  let failures=[];
  for(let i=1;i<=29;i++){
    const v=view(1+Math.min(i,20)*.048,i*7,-i*14,i*.002,false,i%2===0);
    const H=locate(v.im,v.e);
    if(H)checkPosition(H,v,'moving frame '+i);else failures.push(i);
  }
  assert.deepEqual(failures,[]);
});
test('late sharp exposure replaces blurred text and stays sharp during another bad pass',()=>{
  const base=view(1,0,0,0,true,true),photo=createCanvas(1,1);
  const m=createPage(photo,base.im,base.e.H);
  for(let i=0;i<5;i++)m.merge(base.im,base.e,base.shot);
  const count=m.count;
  const close=view(1.86,90,-130,.052,false,true);
  checkPosition(m.merge(close.im,close.e,close.shot),close,'late');
  assert.equal(m.count,count,'require two focused observations');
  checkPosition(m.merge(close.im,close.e,close.shot),close,'repeat');
  assert.ok(m.count>count);
  assert.ok(m.owner.filter(i=>i===7).length>300);
  m.merge(base.im,base.e,base.shot);
  m.release();
  const g=photo.getContext('2d');
  const q=quality(gray(g.getImageData(350,760,485,300)),[0,0,485,300]);
  assert.ok(q.focused,'missing text '+q.detail);
});

test('actual orange contour follows all four inclined edges even with floor under desk',()=>{
  const q=[[70,62],[353,69],[353,450],[18,424]];
  const im=fake(q);
  im.values.fill(186,478*width);
  const e=borders(im);
  assert.ok(e.H);
  const ctx=createCanvas(width,height).getContext('2d');
  outline(ctx,e.H);
  const pixels=ctx.getImageData(0,0,width,height).data;
  for(let i=0;i<4;i++){
    const [x,y]=q[i],[u,v]=q[(i+1)%4];
    for(let j=1;j<10;j++){
      const n=4*(Math.round(x+(u-x)*j/10)+width*Math.round(y+(v-y)*j/10));
      assert.ok(pixels[n]>230&&pixels[n+1]>100&&pixels[n+1]<170&&pixels[n+3]>100);
    }
  }
  assert.equal(pixels[(100*width+5)*4+3],0);
  assert.equal(pixels[(250*width+200)*4+3],0);
});
test('a later, closer sighting improves already green lettering without control input',()=>{
  const v=exposure(),m=createPage(createCanvas(1,1),v[0],v[1].H);
  for(let i=0;i<4;i++)m.merge(...v);
  assert.equal(m.count,N);
  const before=m.improvements,near=exposure(1.55,-119,-980);
  assert.ok(m.merge(...near));
  assert.ok(m.improvements>before);
  assert.ok(m.owner.filter(a=>a===5).length>20);
  assert.equal(m.count,N);
});

test('whip pan keeps registration but cannot confirm new content until two steady views',()=>{
  const base=exposure(),m=createPage(createCanvas(1,1),base[0],base[1].H);
  const next=exposure(1,0,125);
  m.merge(...base,false,false,5);
  assert.ok(m.merge(...next,false,false,38));
  assert.equal(m.moving,true);
  assert.equal(m.frames,1);
  assert.equal(m.progress,0);
  assert.ok(m.merge(...next,false,false,200));
  assert.equal(m.moving,false);
  assert.equal(m.progress,0);
  assert.ok(m.merge(...next,false,false,400));
  assert.ok(m.progress>0);
});

test('a broad warm obstruction is not stamped green and cannot block subsequent paper',()=>{
  const v=exposure(),b=exposure();
  const g=b[2].getContext('2d');
  g.fillStyle='#cc7853';g.fillRect(190,1824,60,55);
  const probe=createCanvas(width,height).getContext('2d');
  probe.drawImage(b[2],0,0,width,height);
  const pixels=probe.getImageData(0,0,width,height);
  b[0]=gray(pixels);b[1]=borders(b[0]);
  const m=createPage(createCanvas(1,1),b[0],b[1].H);
  m.merge(...b);m.merge(...b);
  assert.equal(m.mask[N-NX],0);
  m.merge(...v);m.merge(...v);
  assert.equal(m.mask[N-NX],1);
  const map={data:new Uint8ClampedArray(N*4)};
  paint(pixels,map,m.mask,b[1].H,b[1],true);
  assert.equal(pixels.data[4*(55+463*width)+3],0,'overlay on obstruction');
  assert.ok(pixels.data[4*(77+463*width)+3]>0,'adjacent paper');
});
