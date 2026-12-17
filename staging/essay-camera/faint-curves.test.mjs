import test from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas} from '@napi-rs/canvas';
import {gray} from './page-mosaic.mjs';
import {borders,createPage} from './sheet-plane.mjs';
function exposure(size,type,angle,shift){
 const shot=createCanvas(1536,2048),g=shot.getContext('2d');g.fillStyle='#35312c';g.fillRect(0,0,1536,2048);
 g.translate(136+shift,128);
 const W=1260,H=1788;
 const lines=['Im Wasser schwimmen kleine Fische.', 'Der Hund springt ins hohe Gras.','Die Nachbarin winkt ihrem Enkel zu.', 'Katze und Hund laufen um die Wette.','Der Igel geht leise seiner Wege.'];
 g.fillStyle='#f2f2f2';g.fillRect(0,0,W,H);
 g.fillStyle='#242424';g.font='24px Arial';
 for(let i=0;i<19;i++){if(i>=4&&i<=10)continue;g.fillText(lines[(i*3+Math.floor(i/5))%5],88+(i*61)%107,250+i*70);}
 g.translate(600,730);g.rotate(angle);g.font=(type==='italic'?'italic ':'')+size+'px Arial';
 if(type==='faint')g.fillStyle='#999';
 if(type==='loops'){
  g.strokeStyle='#888';g.lineWidth=1.7;
  for(let i=-1;i<=1;i++){
   const h=i*size*2;g.beginPath();g.moveTo(-180,h);
   for(let x=-180;x<180;x+=size){
    g.bezierCurveTo(x+size*1.1,h-size*2,x+size*.5,h+size*.7,x+size,h);
   }
   g.stroke();
  }
 }else for(let i=-1;i<=1;i++)g.fillText(lines[i+2],-180,(size+3)*i);
 g.resetTransform();
 const probe=createCanvas(384,512).getContext('2d');
 probe.drawImage(shot,0,0,384,512);
 const im=gray(probe.getImageData(0,0,384,512));
 return [im,borders(im),shot];
}
for(const [size,type,angle] of [[16,'faint',0],[18,'faint',.14],[20,'loops',-.27],[22,'loops',-.27]])test('sharp faint ink '+type+' '+size,()=>{
 const view=s=>exposure(size,type,angle,s),first=view(0),p=createPage(createCanvas(1,1),first[0],first[1].H);
 const checks=[];let now=0;
 for(const f of [first,view(4),view(-4)]){p.merge(...f,false,false,now+=360);checks.push([p.progress,p.complete,p.pendingText,p.targetReason]);}
 assert.ok(checks.at(-1)[1],JSON.stringify(checks));
});
