import {createCanvas,loadImage} from '@napi-rs/canvas'
import {gray} from './page-mosaic.mjs'
import test from 'node:test';
import assert from 'node:assert/strict';
import {N,borders,createPage} from './sheet-plane.mjs';
const W=1260,H=1788
const lines=['Blumen und Bäume am Wegesrand','Die ersten Bienen kommen an und suchen Futter.','Die Blüten der Apfelbäume sind beinahe weiß.','Hinter der Brücke liegt der Garten der Schule.','Kleine Kartoffeln wachsen unter der Erde.','Auf dem Weg zur Schule hören wir Vögel singen.','Wir pflanzen die ersten bunten Blumen im Beet.']
function make(z,blur,dx,k,aim,dim,mode,lift){
 const shot=createCanvas(1536,2048); let g=shot.getContext('2d')
 g.fillStyle='#35312c';g.fillRect(0,0,1536,2048);
 const shiftX=768+dx,shiftY=1024+Math.floor(dx*.35);
 const theta=(k%3-1)*.025+.0006*dx+(z-1)*.019;
 const shear=(k%4-2)*.008;
 g.translate(shiftX,shiftY);g.rotate(theta);g.transform(z,.002,z*shear,z,0,0);
 const pr=Math.min(1,(z-1)/.22);
 const ax=(.5+pr*(aim[0]-.5))*W, ay=(.5+pr*(aim[1]-.5))*H;
 g.translate(-ax,-ay);
 const dest=g,sheet=createCanvas(2*W,2*H);g=sheet.getContext('2d');g.scale(2,2);
 const paper=g.createLinearGradient(0,H, W,H/3);paper.addColorStop(0,'#c7b08c');paper.addColorStop(.38,'#e1ccac');paper.addColorStop(1,'#eee0c7');
 g.fillStyle=paper;g.fillRect(0,0,W,H);
 const write=(text,x,y,s=21,b=false)=>{g.fillStyle='#262524';g.font=(b?'bold ':'')+s+'px Arial';g.fillText(text,x,y)}
 write('Schulgarten',825,96,33,true);write('Eine Geschichte im Frühling',78,140,20);write('Klasse 4',78,164,20);write('Blatt 1',78,188,20);
 write('Rundgang durch den Garten am Dienstag vor den Ferien',74,330,24,true);
 write(lines[1]+' '+lines[2],74,392,22);write('Blumen und Bäume',74,420,22);
 write('Buch',74,475);write('Das Gartenjahr',215,475);write('Kapitel',74,502);write('März und April',215,502)
 write('Datum',72,580);write('Seite',247,580);write('Text',460,580);write('Punkte',1064,580);
 for(let i=0;i<11;i++){const y=607+i*25; if(i%3===0){write('7.'+(i+1),72,y,19);write('1',247,y,20);write('2',1065,y,20)}
 if((blur||mode==='blur')&&i>=5&&i<=8)g.filter='blur('+2.5+'px)';
 write(lines[(i*3+Math.floor(i/6))%lines.length],445+((i%3)*7),y,18+(k%2));g.filter='none';
 }
 write('Bald ist Sommer',674,976,24,true);write('22',1078,976,24,true)
 g.save();
 write('Nach den Ferien sehen wir uns die Pflanzen noch einmal genau an.',75,1093,22)
 write('Im Herbst werden wir die Kartoffeln ausgraben und kochen.',75,1172,22)
 write('Natürlich essen wir sie alle zusammen.',75,1198,22);
 g.restore();g.filter='none'
 for(let i=0;i<23;i++)for(let j=0;j<23;j++)if(Math.sin(i*18+j*11+i*j)>0)g.fillRect(994+6*i,1102+6*j,6,6)
 write('Schulprojekt Gartenjahr – Gruppe Frühblüher',79,1727,15);write('Bienen und Insekten im Schulgarten',705,1727,15);
 if(!blur&&mode==='paper'){
    g.fillStyle=paper;g.fillRect(566,769,44,40);
 }
 if(!blur&&mode==='covered'){
    g.fillStyle='#322e24';g.fillRect(566,769,44,40);
 }
 if(!blur&&mode==='letter'){
    g.fillStyle=paper;g.fillRect(566,769,12,16);
 }
 if(!blur&&mode==='reference')return sheet;
 const shadow=g.createRadialGradient(612+dx*4,772,79,623+dx*3,770,380)
 shadow.addColorStop(0,'rgba(40,34,32,'+(lift?(blur?dim:.23):(blur?0.25:dim))+')');shadow.addColorStop(1,'rgba(40,34,32,0)');g.fillStyle=shadow;g.fillRect(0,0,W,H)
 g=dest;g.drawImage(sheet,0,0,W,H)
 const p=createCanvas(384,512).getContext('2d');p.drawImage(shot,0,0,384,512)
 const im=gray(p.getImageData(0,0,384,512)),edge=borders(im)
 return [im,edge,shot];
}

// When a shadow lifts, the first clear view may hide a whole word
// or a single letter precisely across the horizontal and vertical cuts.
for(const [k,dim,mode,lift] of [
  // Vary the viewing angle at fixed stronger shadow. Check the exported
  // JPEG as well as negative controls with a missing character or blur.
  [0,.52],[1,.52],[2,.52],[3,.52],[4,.52],[5,.52],
  [0,.52,'letter'],[0,.52,'paper'],[0,.52,'covered'],[0,.52,'blur'],
  [0,.56],[1,.56],[2,.56],[3,.56],[4,.56],[5,.56],
  [0,.56,'letter'],[0,.56,'blur'],[1,.56,'letter'],[1,.56,'covered'],
  [0,.45,null,true],[0,.45,'paper',true],[0,.45,'letter',true],
  [2,.35],[0,.35],[2,.45],[1,.35],[5,.45],[0,.45,'paper'],[0,.45,'covered'],[0,.45,'blur'],[0,.71,'dark'],[0,.45,'letter']])
test('table in phone shadow '+dim+' '+k+' '+(mode||'sharp')+(lift?' with improving light':''),async t=>{
  const out=createCanvas(1,1);
  let page,initial,at=0;
  const sequence=[[1,true,0],[1,true,4],[1,true,-4]];
  for(let cycle=0;cycle<2;cycle++){
    for(const dx of [0,4,-4,8,-8,2])sequence.push([1.65,false,dx]);
    for(const dx of [0,4,-4,8])sequence.push([1,false,dx]);
  }
  for(const [j,[z,blur,dx]] of sequence.entries()){
    const frame=make(z,blur,dx,k,page?.target||[.5,.5],dim,mode,lift);
    page??=createPage(out,frame[0],frame[1].H);
    page.merge(...frame,false,false,at+=(j===3||j===9)?600:j===13?65000:200);
    if(j===2)initial=page.progress;
    if(page.complete)break;
  }
  page.release();
  const g=createCanvas(W,H).getContext('2d');
  g.drawImage(make(1,false,0,k,[.5,.5],dim,'reference'),0,0,W,H);
  const truth=gray(g.getImageData(0,0,W,H)).values;
  g.drawImage(await loadImage(out.toBuffer('image/jpeg',93)),0,0);
  const actual=gray(g.getImageData(0,0,W,H)).values;
  const losses=[];
  for(const yy of [732,757,782,807]){
    let best=Infinity;
    for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++){
      let loss=0,n=0;
      for(let y=yy-18;y<=yy+3;y++)for(let x=495;x<750;x++){
        const i=y*W+x,p=actual[i+dy*W+dx];
        if(truth[i]<112){n++;if(p>175)loss++;}
        if(truth[i]>198&&p<110)loss++;
      }
      best=Math.min(best,loss/n);
    }
    losses.push(+best.toFixed(3));
  }
  t.diagnostic(JSON.stringify({initial,end:page.progress,registered:page.registered,losses,why:page.targetReason}));
  assert.ok(initial>0&&initial<N);
  assert.equal(page.complete,!mode);
  if(!mode)assert.ok(losses.every(x=>x<.14));
});
