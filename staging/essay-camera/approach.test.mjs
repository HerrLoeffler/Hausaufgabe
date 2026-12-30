import test from 'node:test'
import assert from 'node:assert/strict'
import {createCanvas} from '@napi-rs/canvas'
import {gray} from './page-mosaic.mjs'
import {borders,createPage,N} from './sheet-plane.mjs'
function exposure(z,blur,tx=0){
  const shot=createCanvas(1536,2048),g=shot.getContext('2d');
  g.fillStyle='#24282f';g.fillRect(0,0,1536,2048);
  g.setTransform(z,0,0,z,768*(1-z)+tx,1024*(1-z));
  g.fillStyle='#eeeae5';g.fillRect(154,154,1228,1740);
  g.fillStyle='#242435';g.font='44px Arial';
  for(let i=0;i<19;i++){
    g.filter=i===10&&blur?'blur(5px)':'none';
    g.fillText('Ein Dachs fand drei Steine '+i,239+(i*113)%320,312+75*i);
  }
  const p=createCanvas(384,512).getContext('2d');
  p.drawImage(shot,0,0,384,512);
  const im=gray(p.getImageData(0,0,384,512));
  return [im,borders(im),shot];
}
for(const mode of ['clear','still blurred','lateral shake','fast approach']){
  test('a registered approach checks displacement at the actual word – '+mode,()=>{
    const first=exposure(1,true),page=createPage(createCanvas(1,1),first[0],first[1].H);
    let now=0;
    for(let i=0;i<3;i++)assert.ok(page.merge(...first,false,false,now+=160));
    const saved=page.progress,anchor=page.target;
    assert.ok(saved>.93*N&&saved<N&&anchor);
    for(const z of [1.2,1.4]){
      const shot=exposure(z,mode==='still blurred',mode==='lateral shake'?(z===1.2?144:-144):0);
      assert.ok(page.merge(...shot,false,false,now+=mode==='fast approach'?32:160));
      if(mode==='fast approach'||mode==='lateral shake')assert.ok(page.moving);
      if(z===1.2||mode!=='clear')assert.equal(page.progress,saved);
    }
    if(mode==='clear'){
      assert.ok(page.complete);
      assert.equal(page.audit.targetFixed,1);
      assert.equal(page.frames,5);
    }else{
      assert.equal(page.complete,false);
      assert.deepEqual(page.target,anchor);
    }
  });
}
