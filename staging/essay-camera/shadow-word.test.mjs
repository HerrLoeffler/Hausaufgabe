import test from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas} from '@napi-rs/canvas';
import {gray} from './page-mosaic.mjs';
import {borders,createPage} from './sheet-plane.mjs';

function litPage(dx,shadow=.21,blur=false){
  const shot=createCanvas(1536,2048),g=shot.getContext('2d');
  g.fillStyle='#35312c';g.fillRect(0,0,1536,2048);
  g.translate(768+dx,1024+Math.floor(dx*.35));
  g.rotate(.0006*dx);g.transform(1,.002,-.016,1,0,0);g.translate(-630,-894);
  const sheet=createCanvas(2520,3576),c=sheet.getContext('2d');
  c.scale(2,2);
  const paper=c.createLinearGradient(0,1788,1260,596);
  paper.addColorStop(0,'#c7b08c');paper.addColorStop(.38,'#e1ccac');paper.addColorStop(1,'#eee0c7');
  c.fillStyle=paper;c.fillRect(0,0,1260,1788);
  const write=(text,x,y,s=21,b=false)=>{c.fillStyle='#262524';c.font=(b?'bold ':'')+s+'px Arial';c.fillText(text,x,y)};
  const lines=['Blumen und Bäume am Wegesrand','Die ersten Bienen kommen an und suchen Futter.','Die Blüten der Apfelbäume sind beinahe weiß.','Hinter der Brücke liegt der Garten der Schule.','Kleine Kartoffeln wachsen unter der Erde.','Auf dem Weg zur Schule hören wir Vögel singen.','Wir pflanzen die ersten bunten Blumen im Beet.'];

  write('Schulgarten',825,96,33,true);
  write('Eine Geschichte im Frühling',78,140,20);
  write('Klasse 4',78,164,20);
  write('Blatt 1',78,188,20);
  write('Rundgang durch den Garten am Dienstag vor den Ferien',74,330,24,true);
  write(lines[1]+' '+lines[2],74,392,22);
  write('Blumen und Bäume',74,420,22);
  write('Buch',74,475);write('Das Gartenjahr',215,475);
  write('Kapitel',74,502);write('März und April',215,502);
  write('Datum',72,580);write('Seite',247,580);write('Text',460,580);write('Punkte',1064,580);
  for(let i=0;i<11;i++){
    const y=607+i*25;
    if(i%3===0){write('7.'+(i+1),72,y,19);write('1',247,y,20);write('2',1065,y,20);}
    if(blur&&i>=5&&i<=8)c.filter='blur(3px)';
    write(lines[(i*3+Math.floor(i/6))%lines.length],445+((i%3)*7),y,15);
    c.filter='none';
  }
  write('Bald ist Sommer',674,976,24,true);write('22',1078,976,24,true);
  write('Nach den Ferien sehen wir uns die Pflanzen noch einmal genau an.',75,1093,22);
  write('Im Herbst werden wir die Kartoffeln ausgraben und kochen.',75,1172,22);
  write('Natürlich essen wir sie alle zusammen.',75,1198,22);
  for(let i=0;i<23;i++)for(let j=0;j<23;j++)
    if(Math.sin(i*18+j*11+i*j)>0)c.fillRect(994+6*i,1102+6*j,6,6);
  write('Schulprojekt Gartenjahr – Gruppe Frühblüher',79,1727,15);
  write('Bienen und Insekten im Schulgarten',705,1727,15);
  const shade=c.createRadialGradient(612+dx*4,772,79,623+dx*3,770,380);
  shade.addColorStop(0,'rgba(40,34,32,'+shadow+')');
  shade.addColorStop(1,'rgba(40,34,32,0)');
  c.fillStyle=shade;c.fillRect(0,0,1260,1788);
  g.drawImage(sheet,0,0,1260,1788);
  const p=createCanvas(384,512).getContext('2d');p.drawImage(shot,0,0,384,512);
  const im=gray(p.getImageData(0,0,384,512));
  return [im,borders(im),shot];
}

for(const blur of [false,true])test(blur?'a shadow must not rescue a blurred table':'small sharp type in partial shade is not a short motion smear',()=>{
  const first=litPage(0,.21,blur),second=litPage(4,.21,blur);
  const page=createPage(createCanvas(1,1),first[0],first[1].H);
  for(let i=0;i<6;i++)assert.ok(page.merge(...(i%2?second:first),false,false,i*280));
  assert.equal(page.complete,!blur);
});
