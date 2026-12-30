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
function maxError(v,H){
  assert.ok(H,'sheet not registered');
  let worst=0;
  for(let y=.12;y<1;y+=.1)for(let x=.1;x<1;x+=.12){
    const [u,vv]=point(v.H,x,y);
    if(u<8||u>=width-8||vv<8||vv>=height-8)continue;
    const [a,b]=point(H,x,y);
    worst=Math.max(worst,Math.hypot(u-a,vv-b));
  }
  return worst;
}
function verify(v,H,epsilon=2.3){
  const error=maxError(v,H);
  assert.ok(error<epsilon,'bad position, error '+error);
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
test('one visible corner on a tilted close-up constrains the lettering, then the whole sheet returns',()=>{
  for(const quad of [
    [[63,-442],[710,-391],[729,494],[46,468]],
    [[64,-491],[769,-480],[776,496],[60,474]]
  ]){
    const locate=tracker(ref.im,ref.edges.H),v=render(quad);
    assert.deepEqual(v.edges.quad.map(Boolean),[false,false,false,true]);
    verify(v,locate(v.im,v.edges),3);
    const other=render(quad,{other:true});
    assert.equal(locate(other.im,other.edges),undefined);
    const back=render(tilted);
    verify(back,locate(back.im,back.edges));
  }
});
test('independent angled corner views recover the same paper and reject the other text',t=>{
  let assigned=0,accurate=0,rejected=0,worst=0;
  for(let corner=0;corner<4;corner++)for(let j=0;j<20;j++){
    const zoom=1.38+j*.046,a=Math.sin(j*.5)*.084,c=Math.cos(a),s=Math.sin(a);
    const quad=full.map(([x,y])=>{
      const u=x*zoom+((corner===0||corner===3)?-5:width*(1-zoom))-width/2;
      const v=y*zoom+(corner<2?0:height*(1-zoom))-height/2;
      return [width/2+c*u-s*v,height/2+c*v+s*u];
    });
    const v=render(quad),other=render(quad,{other:true});
    const H=tracker(ref.im,ref.edges.H)(v.im,v.edges);
    if(H){
      assigned++;
      const error=maxError(v,H);
      if(error<3.8)accurate++;
      worst=Math.max(worst,error);
    }
    assert.equal(tracker(ref.im,ref.edges.H)(other.im,other.edges),undefined);
    rejected++;
  }
  t.diagnostic('80 views, '+assigned+' registered, '+accurate+' within tolerance, '+
    rejected+' mismatches rejected, maximum error '+worst.toFixed(2)+' px at 384 × 512');
  assert.ok(accurate>=65);
  assert.ok(assigned-accurate<=4);
  assert.ok(worst<7);
});
test('reject other pages even when the heading and line heights match',()=>{
  const locate=tracker(ref.im,ref.edges.H);
  for(const quad of [full,tilted,inside]){
    const v=render(quad,{other:true,shade:true});
    assert.equal(locate(v.im,v.edges),undefined);
  }
  verify(ref,locate(ref.im,ref.edges));
});
