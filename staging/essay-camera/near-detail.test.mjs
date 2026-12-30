import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas,loadImage} from '@napi-rs/canvas';
import {gray} from './page-mosaic.mjs';
import {borders,createPage} from './sheet-plane.mjs';

const W=1260,H=1788;
const fine=['Der winzige Schlüssel','Fundort: Am alten Steg, 7 Uhr','Drei Zähne und ein grünes Band'];
const story=[
  'Als ich am frühen Morgen aus dem Fenster sah, war der See so glatt wie ein Spiegel.',
  'Dicht am Schilf schwammen zwei kleine Enten. Zwischen ihnen glitzerte etwas.',
  'Mit Anlauf sprang ich in die Stiefel und stapfte über den feuchten Weg zum Steg.',
  'War das etwa ein Ring? Vorsichtig schob ich die letzten Halme zur Seite.',
  'Da lag ein winziger Schlüssel! Ich hob ihn auf und betrachtete die drei Zähne.',
  'Vielleicht passte er zu der Kiste auf dem Dachboden meiner Großeltern?',
  'Auf dem Rückweg hörte ich ein seltsames Knarren aus dem Bootshaus.',
  'Im Schatten der Boote sah ich eine schmale Tür, die mir nie aufgefallen war.',
  'Auf dem Schild stand in grüner Schrift ein einziger Satz.',
  'Nur wer die Sprache der Fische versteht, darf eintreten.',
  'Ich holte tief Luft und probierte das Schloss. Es knackte leise.',
  'Hinter der Tür wartete eine Überraschung auf mich.'
];

function frame(zoom,paper,soft=0){
  const shot=createCanvas(1536,2048),g=shot.getContext('2d');
  g.fillStyle='#36322e';
  g.fillRect(0,0,shot.width,shot.height);
  g.translate(136,128);
  g.scale(zoom,zoom);
  g.fillStyle='rgb('+Array(3).fill(paper).join(',')+')';
  g.fillRect(0,0,W,H);
  g.fillStyle='#212121';
  g.font='16px Arial';
  if(soft)g.filter='blur('+soft+'px)';
  fine.forEach((s,i)=>g.fillText(s,78,112+i*26));
  g.filter='none';
  g.font='bold 34px Arial';
  g.fillText('Ein Rätsel am See',620,132);
  story.forEach((s,i)=>{
    g.font=i===5?'italic 22px Arial':'23px Arial';
    g.fillText(s,i%4?77:106,316+i*78);
  });
  const p=createCanvas(384,512).getContext('2d');
  p.drawImage(shot,0,0,384,512);
  const im=gray(p.getImageData(0,0,384,512));
  return [im,borders(im),shot];
}

// Use the exported image pixels. Compare every line against an independently
// drawn sharp reference, allowing one small translation of the entire line.
// Count missing dark ink and spurious ink on unmarked paper separately.
function damage(actual,truth){
  return fine.map((_,line)=>{
    let best=Infinity;
    for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++){
      let lost=0,added=0,ink=0;
      const baseline=112+line*26;
      for(let y=baseline-17;y<baseline+7;y++)for(let x=65;x<345;x++){
        const k=x+y*W,a=actual[k+dx+dy*W],v=truth[k];
        if(v<115){ink++;if(a>165)lost++;}
        if(v>215&&a<125)added++;
      }
      assert.ok(ink>100);
      best=Math.min(best,(lost+added)/ink);
    }
    return best;
  });
}

for(const blur of [2,4])test('recover fine print in JPEG after '+blur+' px of initial blur',async t=>{
  const base=frame(1,212,blur),photo=createCanvas(1,1);
  const ref=frame(1,242)[2].getContext('2d').getImageData(136,128,W,H);
  const page=createPage(photo,base[0],base[1].H);
  const result=async()=>{
    page.release();
    // Same nominal quality as the upload. Exercise decoding too, so no
    // perfect in-memory result can hide damage in the final JPEG.
    const saved=await loadImage(photo.toBuffer('image/jpeg',93));
    const ctx=createCanvas(W,H).getContext('2d');
    ctx.drawImage(saved,0,0);
    return damage(gray(ctx.getImageData(0,0,W,H)).values,gray(ref).values);
  };
  for(let i=0;i<3;i++)page.merge(...base);
  const before=await result();
  for(const z of [1.12,1.24,1.36,1.48,1.55,1.55,1.55]){
    page.merge(...frame(z,Math.round(222+20*(z-1))));
  }
  const after=await result();
  t.diagnostic(JSON.stringify({before,after}));
  assert.ok(before.every(v=>v>.5),'initial text must actually be blurred');
  assert.ok(after.every(v=>v<.3),'a line remains damaged in the final image');
});
