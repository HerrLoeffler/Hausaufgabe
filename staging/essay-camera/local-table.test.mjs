import test from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas,loadImage} from '@napi-rs/canvas';
import {gray} from './page-mosaic.mjs';
import {N,borders,createPage} from './sheet-plane.mjs';

// A close pass can see the entire target and its surroundings even
// though the heading linked by neighbouring ink is outside the camera.
const W=1260,H=1788;
const lines=['Blumen und Bäume am Wegesrand','Die ersten Bienen kommen an und suchen Futter.','Die Blüten der Apfelbäume sind beinahe weiß.','Hinter der Brücke liegt der Garten der Schule.','Kleine Kartoffeln wachsen unter der Erde.','Auf dem Weg zur Schule hören wir Vögel singen.','Wir pflanzen die ersten bunten Blumen im Beet.']
function make(z,blur,erase=0){
 const shot=createCanvas(1536,2048); const g=shot.getContext('2d');
 g.fillStyle='#35312c';g.fillRect(0,0,1536,2048);
 g.translate(768,1024);g.scale(z,z);g.translate(z===1?-632:-510,-896);
 g.fillStyle='#eeeeee';g.fillRect(0,0,W,H);
 const write=(text,x,y,s=21,b=false)=>{g.fillStyle='#262524';g.font=(b?'bold ':'')+s+'px Arial';g.fillText(text,x,y)}
 write('Schulgarten',825,96,33,true);write('Eine Geschichte im Frühling',78,140,20);write('Klasse 4',78,164,20);write('Blatt 1',78,188,20);
 write('Rundgang durch den Garten am Dienstag vor den Ferien',74,330,24,true);
 write(lines[1]+' '+lines[2],74,392,22);write('Blumen und Bäume',74,420,22);
 write('Buch',74,475);write('Das Gartenjahr',215,475);write('Kapitel',74,502);write('März und April',215,502)
 write('Datum',72,580);write('Seite',247,580);write('Text',460,580);write('Punkte',1064,580);
 for(let i=0;i<15;i++){const y=607+i*25; if(i%3===0){write('7.'+(i+1),72,y,19);write('1',247,y,20);write('2',1065,y,20)}
 if(blur && i>=10&&i<=11)g.filter='blur(2px)';
 write(lines[(i*3+Math.floor(i/6))%lines.length],445+((i%3)*7),y,19);g.filter='none';
 }
 if(erase){g.fillStyle='#eee';g.fillRect(780,erase,15,19)}
 write('Bald ist Sommer',674,1050,24,true);write('22',1078,1050,24,true)
 write('Nach den Ferien sehen wir uns die Pflanzen noch einmal genau an.',75,1093,22)
 write('Im Herbst werden wir die Kartoffeln ausgraben und kochen.',75,1172,22)
 write('Natürlich essen wir sie alle zusammen.',75,1198,22);
 for(let i=0;i<23;i++)for(let j=0;j<23;j++)if(Math.sin(i*18+j*11+i*j)>0)g.fillRect(994+6*i,1102+6*j,6,6)
 write('Schulprojekt Gartenjahr – Gruppe Frühblüher',79,1727,15);write('Bienen und Insekten im Schulgarten',705,1727,15);
 const shadow=g.createLinearGradient(380,990,810,500)
 shadow.addColorStop(0,'rgba(40,34,32,.16)');shadow.addColorStop(1,'rgba(40,34,32,0)');g.fillStyle=shadow;g.fillRect(0,0,W,H)
 const p=createCanvas(384,512).getContext('2d');p.drawImage(shot,0,0,384,512)
 const im=gray(p.getImageData(0,0,384,512)),edge=borders(im)
 return [im,edge,shot];
}

async function check(photo){
 const g=createCanvas(W,H).getContext('2d');
 g.drawImage(await loadImage(photo.toBuffer('image/jpeg',93)),0,0);
 const result=gray(g.getImageData(0,0,W,H)).values;
 const reference=gray(make(1,false)[2].getContext('2d').getImageData(136,128,W,H)).values;
 let count=0,lost=0;
 for(let y=837;y<888;y++)for(let x=452;x<889;x++){
   const k=y*W+x;
   if(reference[k]>=90)continue;
   count++;
   if(Math.min(result[k-W],result[k+W],result[k-1],result[k+1],result[k])>140)lost++;
 }
 assert.ok(count>900);
 return lost/count;
}

for(const covered of [0,865,878])test('small table with a soft diagonal shadow, covered letters '+covered,async t=>{
 const first=make(1,true),near=make(1.65,false),photo=createCanvas(1,1);
 const page=createPage(photo,first[0],first[1].H);
 let time=0;
 function take(f,n){
   for(let j=0;j<n;j++)assert.ok(page.merge(...f,false,false,time+=450));
 }
 take(first,3);
 const partial=page.progress;
 assert.ok(partial>.9*N&&!page.complete);
 page.release();
 const before=await check(photo);
 time+=66000;
 if(covered){
   take(make(1.65,false,covered),12);
   assert.ok(!page.complete,'a repeated occlusion must not finish the scan');
 }
 take(near,1);
 assert.ok(!page.complete,'a single sharp close-up needs corroboration');
 take(near,11);
 page.release();
 const after=await check(photo);
 t.diagnostic(JSON.stringify({partial,before,after,final:page.progress,registered:page.registered,issue:page.targetReason}));
 assert.equal(page.progress,N);
 assert.ok(page.complete);
 assert.ok(before>.35&&after<.12,'missing characters in the encoded result');
});
