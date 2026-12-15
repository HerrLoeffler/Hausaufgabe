import test from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas,loadImage} from '@napi-rs/canvas';
import {gray} from './page-mosaic.mjs';
import {borders,createPage,N} from './sheet-plane.mjs';

const W=1260,H=1788;
const rows=[389,550,727,886,1049,1221];
function frame(pass,dx=0,dy=0){
  const shot=createCanvas(1536,2048),g=shot.getContext('2d');
  g.fillStyle='#35312c';g.fillRect(0,0,1536,2048);
  g.translate(136,128);
  g.fillStyle='#e8e8e8';g.fillRect(0,0,W,H);
  g.fillStyle='#17203f';
  g.font='27px Arial';
  g.fillText('Der erste Frühlingstag',149,122);
  g.fillText('Vor meinem Fenster saß ein kleiner Vogel.',193,185);
  g.fillText('Dann flog er mit einem Mal in den Garten.',142,1445);
  g.fillText('Er war schneller als ich!',318,1510);
  // One continuous pen stroke per line. Vary ascenders, tilt and spacing
  // so a repeated pattern is not enough to register a different line.
  const pen=createCanvas(W,H),p=pen.getContext('2d');
  p.strokeStyle='#182560';p.lineWidth=3;p.lineCap='round';p.lineJoin='round';
  for(const [i,y] of rows.entries()){
    // Sample a shallow wave in the sheet at alternating crests/troughs.
    // The following pass has up to 5 px of local parallax (<1 mm on A4).
    const side=i%2?1:-1;
    p.save();p.translate(dx*side,dy*side);
    p.beginPath();p.moveTo(117,y);
    for(let j=0,x=117;x<1110;j++){
      const n=(j*19+i*11+j*i*3)%29;
      const w=30+n/2,h=n<11?32+n:12+n/3;
      p.bezierCurveTo(x+10,y-4,x+w*.89,y-h,x+w*.56,y-h);
      p.bezierCurveTo(x+4,y-h,x+15,y+9,x+w,y);
      x+=w;
    }
    p.stroke();p.restore();
  }
  g.save();
  g.filter='blur(4px)';
  g.drawImage(pen,0,0);
  g.restore();
  // Neither exposure has a complete sharp line. The views overlap.
  g.beginPath();g.rect(pass===1?0:430,300,pass===1?817:W-430,1000);g.clip();
  g.fillStyle='#e8e8e8';g.fillRect(0,300,W,1000);
  g.drawImage(pen,0,0);
  const probe=createCanvas(384,512).getContext('2d');
  probe.drawImage(shot,0,0,384,512);
  const im=gray(probe.getImageData(0,0,384,512)),ed=borders(im);
  assert.ok(ed.H);
  return {args:[im,ed,shot],truth:gray(p.getImageData(0,0,W,H)).values};
}

// Count lines with a connected path between margins, independently of
// the scanner's internal grid, percent display and position estimates.
function connected(pixels){
  return rows.filter(y=>{
    const start=(y-55)*W, stop=(y+24)*W;
    const visited=new Uint8Array(stop-start),stack=[];
    for(let i=112;i<visited.length;i+=W)
      for(let j=0;j<20;j++)if(pixels[i+j+start]<145)stack.push(i+j);
    while(stack.length){
      const k=stack.pop();
      if(visited[k])continue;
      visited[k]=1;
      if(k%W>=1095)return true;
      for(let v=-1;v<=1;v++)for(let u=-1;u<=1;u++){
        const next=k+v*W+u;
        if(!visited[next]&&next>0&&next<visited.length&&pixels[start+next]<145)stack.push(next);
      }
    }
    return false;
  }).length;
}

async function result(page,photo){
  page.release();
  const saved=await loadImage(photo.toBuffer('image/jpeg',93));
  const g=createCanvas(W,H).getContext('2d');
  g.drawImage(saved,0,0);
  return connected(gray(g.getImageData(0,0,W,H)).values);
}

for(const [dx,dy] of [[0,0],[2,5]])test('joined script in overlapping exposures with local shift '+[dx,dy],async t=>{
  const first=frame(1),second=frame(2,dx,dy),photo=createCanvas(1,1);
  // Both independent source paths are intact before defocus.
  for(const frame of [first,second])assert.equal(connected(frame.truth),rows.length);
  const page=createPage(photo,first.args[0],first.args[1].H);
  const scan=f=>{
    for(let i=0;i<3;i++)assert.ok(page.merge(...f.args),'same sheet must register');
  };
  scan(first);
  const partial=page.progress,before=await result(page,photo);
  scan(second);
  const after=await result(page,photo);
  t.diagnostic(JSON.stringify({dx,dy,partial,final:page.progress,before,after}));
  assert.ok(partial>0&&partial<N,'first pass alone cannot confirm both halves');
  assert.equal(before,0,'fixture must actually lose continuity before repair');
  assert.equal(page.progress,N,'both halves should now have a sharp exposure');
  assert.equal(after,rows.length,'a seam broke connected strokes in the final JPEG');
});

