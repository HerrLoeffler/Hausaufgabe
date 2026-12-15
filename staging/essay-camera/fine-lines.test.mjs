import test from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas,loadImage} from '@napi-rs/canvas';
import {gray} from './page-mosaic.mjs';
import {borders,createPage} from './sheet-plane.mjs';
const W=1260,H=1788,x=417,y=638,w=472;
const small=[
 'Es gibt in unserem Garten einen Teich.',
 'Im Wasser schwimmen kleine Fische.',
 'Der Hund springt ins hohe Gras.',
 'Die Nachbarin winkt ihrem Enkel zu.',
 'Katze und Hund laufen um die Wette.',
 'Der Igel geht leise seiner Wege.',
 'Die Tiere schlafen im Schatten.'
];
function exposure(trail=1,shift=0,size=16,pitch=19,x0=x,y0=y){
 const shot=createCanvas(1536,2048),g=shot.getContext('2d');
 g.fillStyle='#35312c';g.fillRect(0,0,1536,2048);
 g.translate(136+shift,128);
 g.fillStyle='#f2f2f2';g.fillRect(0,0,W,H);
 g.fillStyle='#242424';g.font='bold 34px Arial';g.fillText('Ein Spaziergang im Garten',92,140);
 const lines=['Wir gehen jeden Morgen in den Garten und nehmen dazu unseren Hund mit.',
 'Ein rotes Blatt fällt aus dem Baum. Der kleine Igel läuft quer über den Weg.',
 'Ein kleiner Vogel sitzt hoch oben in der Eiche und sucht sein Nest.',
 'Die Vögel zwitschern und die Bienen summen. Alles ist so schön bunt.',
 'Als es langsam dunkel wird, gehe ich über den Hof zu meiner Mutter.'];
 g.font='24px Arial';
 for(let i=0;i<19;i++){if(i>=5&&i<=7)continue;g.fillText(lines[(i*3+Math.floor(i/5))%5],88+(i*61)%107,250+i*70);}
 g.font=size+'px Arial';
 for(let j=0;j<7;j++)g.fillText(small[j],x0,y0+pitch*(j-1));
 // Constant velocity during a finite exposure. Shift *the ink*, bounded
 // to three lines so other equally small print remains tack-sharp.
 if(trail>1){
   g.resetTransform();
   const X=136+shift+x0-10,Y=128+y0+pitch-size;
   const band=g.getImageData(X,Y,w,3*pitch),a=band.data,b=a.slice(),r=trail>>1;
   for(let j=0;j<3*pitch;j++)for(let i=r;i<w-r;i++){
     const k=4*(i+j*w);let s=0;
     for(let q=-r;q<=r;q++)s+=b[k+4*q];
     a[k]=a[k+1]=a[k+2]=s/trail;
   }
   g.putImageData(band,X,Y);
 }
 const probe=createCanvas(384,512).getContext('2d');
 probe.drawImage(shot,0,0,384,512);
 const im=gray(probe.getImageData(0,0,384,512));
 return [im,borders(im),shot];
}
function damage(a,t,x,y,pitch,size){
 let best=Infinity,detail;
 for(let dy=-2;dy<=2;dy++)for(let dx=-3;dx<=3;dx++){
 let lost=0,spurious=0,ink=0,err=0,n=0;
 for(let j=y+pitch-size;j<y+pitch*4-size;j++)for(let i=x-10;i<x+w-10;i++){
 const k=i+j*W,v=t[k],p=a[k+dx+dy*W];
 if(v<132){ink++;if(p>175)lost++;}
 if(v>222&&p<155)spurious++;
 if(v<215||p<215){err+=(v-p)**2;n++;}
 }
 const e=Math.sqrt(err/n);
 if(e<best){best=e;detail={ink,lost,spurious,rmse:+e.toFixed(2),dx,dy};}
 }
 return detail;
}
async function evaluate(trail,size=16,pitch=size+3,x0=x,y0=y){
 const view=(r,d=0)=>exposure(r,d,size,pitch,x0,y0);
 const first=view(trail),truth=gray(view(1)[2].getContext('2d').getImageData(136,128,W,H)).values;
 const photo=createCanvas(1,1),p=createPage(photo,first[0],first[1].H);
 const report=async()=>{
 p.release();
 const saved=await loadImage(photo.toBuffer('image/jpeg',93));
 const g=createCanvas(W,H).getContext('2d');g.drawImage(saved,0,0);
 return damage(gray(g.getImageData(0,0,W,H)).values,truth,x0,y0,pitch,size);
 };
 const checks=[];let now=0;
 const feed=shot=>{const h=p.merge(...shot,false,false,now+=360);checks.push([p.progress,p.complete,p.pendingText,p.targetReason,!!h]);};
 feed(first);feed(view(trail,4));feed(view(trail,-4));const three=await report();
 feed(view(1,0));feed(view(1,4));const clear=await report();
 return {size,trail,pitch,x0,y0,checks,three,clear};
}
for(const trail of [1,3,7])test('three fine lines, horizontal box support '+trail+' px',async t=>{
  const r=await evaluate(trail,12);
  t.diagnostic(JSON.stringify(r));
  const dmg=q=>q.lost+q.spurious, before=r.checks[2], after=r.checks.at(-1);
  assert.ok(r.three.ink>600);
  if(trail===1){
    assert.ok(before[1]&&dmg(r.three)<.02*r.three.ink,'sharp fine print should pass');
  }else{
    assert.ok(dmg(r.three)>.15*r.three.ink,'expected visible ink loss');
    assert.ok(!r.checks[1][1]&&!before[1],'the three smeared lines must keep the scan open');
    assert.ok(after[1]&&dmg(r.clear)<.05*r.clear.ink,'two sharp overviews should repair these lines');
  }
});
test('a somewhat larger three-line band must not survive sharp retries unchanged',async t=>{
  const r=await evaluate(5,22);
  t.diagnostic(JSON.stringify(r));
  assert.ok(r.three.ink>3000&&r.three.rmse>40,'expected a real, visible blur');
  assert.ok(!r.checks[1][1]&&!r.checks[2][1],'repeated movement yielded a false completion');
  assert.ok(r.checks.at(-1)[1]&&r.clear.rmse<10,'late sharp frames should repair the band');
});
for(const size of [20,22])test('short exposure smear in larger print '+size,async()=>{
  const r=await evaluate(3,size);
  assert.ok(r.three.rmse>35&&!r.checks[2][1],'blurred group reported complete');
  assert.ok(r.checks[4][1]&&r.clear.rmse<10);
});
