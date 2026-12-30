import test from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas} from '@napi-rs/canvas';
import {gray} from './page-mosaic.mjs';
import {borders,tracker,point} from './sheet-plane.mjs';

function frame({other=false,moved=false,shake}={}){
  const g=createCanvas(1536,2048).getContext('2d');
  g.fillStyle='#242627';g.fillRect(0,0,1536,2048);
  g.translate(moved?216:132,moved?82:118);g.rotate(moved?.054:0);
  g.fillStyle='#eeede6';g.fillRect(0,0,1260,1788);
  g.fillStyle='#282933';g.font='bold 34px Arial';g.fillText('Die Schreibwerkstatt',780,164);
  g.font='28px Arial';
  const lines=other?
    ['Ein leises Flattern am Fenster.','Der Wind wehte die Kirschblüten ins Haus.','Die Blume in der Vase fiel um.']:
    ['Auf dem Baum vor dem Haus','Ich sah einen Vogel neben dem alten Nest.','Gleich hüpfte er zum Zaun.'];
  for(let i=0;i<17;i++)g.fillText(lines[i%3]+' '+i,67+i*23%210,353+i*65);
  g.fillText('Geschichten aus der Klasse 4',332,1620);
  const p=createCanvas(384,512).getContext('2d');
  p.drawImage(g.canvas,0,0,384,512);
  const im=gray(p.getImageData(0,0,384,512));
  if(shake){
    const [dx,dy,r]=shake,src=im.values.slice();
    for(let i=r*385;i<src.length-r*385;i++){
      let total=0;
      for(let j=-r;j<=r;j++)total+=src[i+j*(dx+dy*384)];
      im.values[i]=Math.round(total/(2*r+1));
    }
  }
  const edges=borders(im);
  assert.ok(edges.H,'test needs a detected sheet');
  return {im,edges};
}

for(const shake of [[1,0,5],[0,1,4],[1,1,3],[1,-1,3]])test('recover full paper after a moving anchor '+shake,()=>{
  const ref=frame({shake}),same=frame({moved:true}),different=frame({moved:true,other:true});
  const locate=tracker(ref.im,ref.edges.H);
  for(let i=0;i<3;i++)assert.equal(locate(different.im,different.edges),undefined,'same heading and spacing but different writing');
  for(let i=0;i<3;i++){
    const pose=locate(same.im,same.edges);
    assert.ok(pose,'steady page must relock');
    for(const [x,y] of [[.1,.1],[.5,.5],[.9,.9]]){
      const [u,v]=point(pose,x,y),[a,b]=point(same.edges.H,x,y);
      assert.ok(Math.hypot(u-a,v-b)<1.5);
    }
  }
  assert.equal(locate(different.im,different.edges),undefined,'different page after recovery');
});
