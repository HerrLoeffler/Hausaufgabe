'use strict';
// Reframe the successful test, preserving the pixels of all controls and inputs.
// No DOM reconstruction, remote assets, external services or server data.
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');


const [shots,voice,target,mode]=process.argv.slice(2);
const marks=JSON.parse(fs.readFileSync(path.join(shots,'marks.json')));
const proof=JSON.parse(fs.readFileSync(path.join(shots,'report.json')));
const script=require('./convert.json');
const heading='Vom Original zur Remy-Aufgabe';
const disclosure='Lokaler Test mit Beispielkonto';
assert(proof.simulatedAuth&&proof.simulatedSave&&!proof.published&&proof.shots===78);
assert(proof.images===9&&proof.points===29&&proof.originalInputs===54&&proof.retained===47);
assert(proof.acceptance.native.restored&&proof.acceptance.restored===46);
assert.deepEqual(proof.acceptance.native.points,[3,4]);
assert.deepEqual([proof.blocked,proof.errors,proof.calls],[[],[],[]]);
const W=1920,H=1080,FPS=30,end=66.5;
const canvas=createCanvas(W,H),c=canvas.getContext('2d');
const card={x:56,y:116,w:1808,h:804};
const navy='#122349',blue='#2756CB',light='#ECF3FF',muted='#465D7B',white='#FFFFFF';
const cap=x=>Math.min(1,Math.max(0,x));
const ease=t=>cap(t)**2*(3-2*cap(t));
const lerp=(a,b,t)=>a+(b-a)*t;
const mix=(t,a,b)=>ease((t-a)/(b-a));
const font=process.env.GC_FONT||'Avenir Next';
function label(text,x,y,size,weight=600,color=navy,align='left'){
  c.font=(weight>=700?700:weight>=600?600:500)+' '+size+'px "'+font+'", Arial, sans-serif';
  c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;
  const w=c.measureText(text).width;
  assert(w < W-40 && (align!=='left'||w+x<W), 'Text wider than available area '+text+' '+w);
  c.fillText(text,x,y);
  return w;
}
function rect(x,y,w,h,r,fill,stroke,width=1){
  c.beginPath();c.roundRect(x,y,w,h,r);
  if(fill){c.fillStyle=fill;c.fill();}
  if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke();}
}
function circle(x,y,r,fill,stroke,width=1){
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);
  if(fill){c.fillStyle=fill;c.fill();}
  if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke();}
}
function shadow(blur,offset,color){c.shadowColor=color;c.shadowBlur=blur;c.shadowOffsetY=offset;}
function ink(a,fn){c.save();c.globalAlpha*=cap(a);fn();c.restore();}
function gradient(){
  const g=c.createLinearGradient(0,0,W,H);g.addColorStop(0,'#F9FCFF');g.addColorStop(.64,'#ECF3FF');g.addColorStop(1,'#E0EBFF');
  c.fillStyle=g;c.fillRect(0,0,W,H);
}
let home,quiz,headphones,helmet;
function brand(x,y,scale){
  c.save();c.translate(x,y);c.scale(scale,scale);
  c.globalCompositeOperation='multiply';
  c.drawImage(home,84,24,90,94,0,0,61,64);
  c.restore();
  label('GradeCrew',x+74*scale,y+32*scale,39*scale,750,navy);
}
function drawPointer(x,y,tap){
  c.save();c.translate(x,y);
  c.scale(1.09-.12*tap,1.09-.12*tap);
  shadow(6,2,'rgba(9,24,49,.33)');c.beginPath();
  c.moveTo(0,0);c.lineTo(7,44);c.lineTo(16.4,34);c.lineTo(26,52);
  c.lineTo(35,47);c.lineTo(25.5,29.4);c.lineTo(40,28);c.closePath();
  c.fillStyle='#13294B';c.fill();shadow(0,0,'transparent');
  c.lineJoin='round';c.lineWidth=3.8;c.strokeStyle=white;c.stroke();
  c.restore();
}

// Views and click cues refer to the CSS coordinates recorded by the test.
function view(t){
  const scene=(key,box,focus=null,click=null,drag=null)=>({key,box,focus,click,drag});
  const move=(a,b,start,end)=>a.map((v,i)=>lerp(v,b[i],mix(t,start,end)));
  const tap=(k,b,time)=>({r:marks[k][b],time});
  function crop(key,start,finish,box){
    const from=marks[key+'-area'].s,to=marks[key+'-area'].e;
    const a=cap((t-start)/(finish-start));
    const i=Math.round(a*16);
    const xy=i?marks[key+'-move'+i].xy:from;
    return scene(i?key+'-move'+i:key+'-area',box,null,null,{xy,from,to,start,finish});
  }
  if(t<9.91){
    const f=t<7.82?'paper':t<8.03?'write0':t<8.26?'write1':'write2';
    return scene(f,move([228,391,896,500],[228,396,896,494],5,7.3),t>6.85?marks.paper.answer:null,tap('paper','answer',7.72));
  }
  const action='pack-start';
  if(t<14.91)return scene(action,move([299,352,1047,244],[800,357,542,235],10.9,12.5),t>12?marks[action].button:null,tap(action,'button',14.82));
  if(t<17.45)return scene('pack-dialog',move([150,171,1075,412],[692,234,531,287],15.45,16.33),t>16?marks['pack-dialog'].format:null,tap('pack-dialog','format',17.37));
  if(t<19.59)return scene('pack-type',[693,166,530,283],marks['pack-type'].format);
  if(t<21.38)return scene('pack-type',[150,181,533,420],marks['pack-type'].media,tap('pack-type','media',21.30));
  if(t<25.26)return crop('pack',22.68,24.78,move([151,90,532,427],[151,111,532,312],21.89,22.53));
  if(t<29.59)return scene('pack-crop',[151,417,532,427],marks['pack-crop'].thumb);
  if(t<32.44){
    const key=t<30?'pack-crop':'text'+Math.min(8,Math.floor((t-30)/.22));
    return scene(key,[692,173,531,245],null,tap('pack-crop','prompt',29.95));
  }
  if(t<35.18)return scene('selected',[692,173,531,245],t>33.34?marks.selected.mark:null,tap('selected','mark',35.10));
  if(t<38.86)return scene('marked',move([692,173,531,245],[692,356,531,269],35.77,36.64),t>36.45?marks.marked.prev:null);
  if(t<40.50)return scene('gap-final',[515,778,709,244],marks.marked.take,tap('marked','take',40.39));
  if(t<42.50)return scene('bikes-start',[302,432,1041,407],marks['bikes-start'].button,tap('bikes-start','button',42.41));
  if(t<45.12)return scene('bikes-dialog',[151,142,1074,457],marks['bikes-dialog'].format,tap('bikes-dialog','format',44.65));
  if(t<46.09)return scene('bikes-type',[151,227,531,466],marks['bikes-type'].media,tap('bikes-type','media',46.01));
  if(t<48.44)return crop('bikes',46.48,47.91,[151,93,533,348]);
  if(t<50.98){
    const key=t<49.30?'options':t<50.28?'right1':'right3';
    return scene(key,[692,357,531,259],null,tap('options',t<49.55?'c1':'c3',t<49.55?49.24:50.22));
  }
  if(t<51.73)return scene('right3',[515,778,709,244],marks.options.take,tap('options','take',51.66));
  if(t<55.25){
    const key=t<52.83?'save':'saved',focus=t<53.32?'save':'test';
    return scene(key,[763,92,592,245],marks[key][focus],tap(key,focus,focus==='save'?52.74:55.16));
  }
  if(t<58.42){
    const key=t<56.57?'pupil-gap':t<57.12?'num0':t<57.64?'num1':'num2';
    const target=t<56.75?'gap1':t<57.27?'gap2':'gap3';
    return scene(key,[222,318,913,437],null,tap('pupil-gap',target,{gap1:56.50,gap2:57.05,gap3:57.58}[target]));
  }
  const key=t<59.38?'pupil-bikes':t<60.29?'tick1':'tick3';
  return scene(key,[224,285,905,514],null,tap('pupil-bikes',t<59.66?'c1':'c3',t<59.66?59.31:60.22));
}
const tips=[
  [4.42,1,'Original','Die Kinder schreiben direkt auf das Blatt.'],
  [9.91,2,'Bearbeiten','Wähle die Aufgabe im Lehrereditor aus.'],
  [14.91,2,'Bearbeiten','Wähle als Antwortformat „Lückentext“.'],
  [19.59,3,'Bild und Text','Wähle „Eigener Bildausschnitt“.'],
  [21.38,3,'Bild und Text','Ziehe einen Rahmen um das ganze Angebot.'],
  [25.26,3,'Bild und Text','Prüfe, ob Preis und Rabatt gut lesbar sind.'],
  [29.59,3,'Bild und Text','Schreibe den Text mit den richtigen Zahlen.'],
  [32.44,3,'Bild und Text','Markiere die 65 und klicke auf „Lücke markieren“.'],
  [35.78,3,'Bild und Text','Prüfe den Text für die Klasse.'],
  [38.86,3,'Bild und Text','Übernimm die Aufgabe.'],
  [40.50,4,'Auswahl','Öffne Aufgabe 9 mit den beiden Fahrrädern.'],
  [42.50,4,'Auswahl','Wähle „Mehrfachauswahl“.'],
  [45.12,4,'Auswahl','Nimm beide Preise und Rabatte ins Bild.'],
  [48.44,4,'Auswahl','Markiere die beiden richtigen Aussagen.'],
  [50.98,4,'Auswahl','Übernimm die Aufgabe.'],
  [51.73,5,'Prüfen','Speichere deinen Entwurf.'],
  [53.32,5,'Prüfen','Öffne die Schüleransicht.'],
  [55.25,5,'Prüfen','Fülle die drei Lücken aus.'],
  [58.42,5,'Prüfen','Kreuze zwei Aussagen an.']
];

function placed(img,box,x,y,w,rotation=0){
  const [u,v,a,b]=box,h=w*b/a;
  c.save();
  c.translate(x,y);c.rotate(rotation);
  shadow(30,10,'rgba(39,66,119,.19)');rect(-w/2-18,-h/2-18,w+36,h+36,23,white);
  shadow(0,0,'transparent');
  c.drawImage(img,u*2,v*2,a*2,b*2,-w/2,-h/2,w,h);
  c.restore();
}
function cover(t,last=false){
  gradient();c.imageSmoothingQuality='high';
  for(let x=983;x<W;x+=37)for(let y=10;y<H;y+=37)circle(x,y,1.9,'#C6DAF6');
  circle(1460,550,428,'#D6E4FF');
  circle(1460,550,383,'#BDD5FF');
  circle(1460,550,408,null,white,2);
  brand(103,93,1.2);
  label(disclosure,108,990,28,550,muted);
  if(last){
    const u=mix(t,61.2,62.2);
    label('9 Aufgaben',102,398,122,750,navy);
    label('29 Punkte',102,542,122,750,blue);
    rect(109,661,76,6,3,blue);
    label('7 Aufgaben im Original',110,735,45,600);
    label('1 Lückentext',110,795,45,600);
    label('1 Mehrfachauswahl',110,855,45,600);
    placed(helmet,marks.old6.img,1310,343,826,-.058+.016*u);
    placed(headphones,marks.old8.img,1424,724+18*(1-u),821,.039-.012*u);
    return;
  }
  const u=mix(t,0,.7),shift=12*(1-u);
  label('Vom Original',99,389+shift,117,750,blue);
  label('zur Remy-Aufgabe',99,527+shift,88,750);
  rect(106,670,69,6,3,blue);
  label('Preisrechnung   /   Klasse 7',199,673,40,600,muted);
  placed(quiz,[223,309,910,453],1410,520,863,-.046+.036*mix(t,.05,4.1));
}
function cue(v,cam,t){
  const {x,y,z}=cam,point=([u,v,w=0,h=0])=>[x+(u+w/2)*z,y+(v+h/2)*z];
  if(v.focus){
    const [u,h,w,k]=v.focus;
    const rx=x+u*z-7,ry=y+h*z-7,rw=w*z+14,rh=k*z+14;
    rect(rx,ry,rw,rh,18,null,'#FFFFFFE8',10);
    rect(rx,ry,rw,rh,18,null,'#2370EA',5);
  }
  if(v.drag){
    const {xy,from,start,finish}=v.drag;
    const [u,h]=point(xy),k=1-mix(t,start-.51,start);
    ink(mix(t,start-.57,start-.35)*(1-mix(t,finish+.04,finish+.32)),()=>{
      const dx=u+(from[0]<300?85:-100)*k,dy=h+64*k;
      circle(dx,dy,21,'#FFD26687','#F4A219',2.2);drawPointer(dx,dy,(t>start&&t<finish) ? .9 : 0);
    });
  }
  if(v.click){
    const d=t-v.click.time;
    if(d<-.80||d>.27)return;
    const [u,h]=point(v.click.r),k=1-mix(d,-.72,-.08);
    const dx=u+(u>990?-92:92)*k,dy=h+82*k-18*Math.sin(Math.PI*k);
    ink(mix(d,-.73,-.42)*(1-mix(d,.10,.26)),()=>{
      circle(dx,dy,23,'#FFD26685');
      if(d>-.10)circle(dx,dy,20+32*mix(d,-.1,.22),null,'#F49A19',4);
      drawPointer(dx,dy,mix(d,-.1,0)*(1-mix(d,0,.12)));
    });
  }
}
function compose(t,v,img){
  gradient();
  const [,step,chapter,tip]=tips.findLast(([at])=>at<=t)||tips[0];
  brand(53,26,.88);
  rect(330,37,2,36,1,'#B6C7E4');
  label(heading,368,55,33,600);
  circle(1473,54,7,blue);
  label(disclosure,1494,55,24,550,muted);
  // In the two confirmations, omit only the blank column between the unchanged content and footer.
  const confirm=v.key==='gap-final'||(v.key==='right3'&&t>=50.98);
  const [u,b,a,h]=confirm?[692,936,531,86]:v.box;
  const top=confirm?(v.key==='gap-final'?[469,158]:[357,259]):null;
  assert(u>=0&&b>=0&&u+a<=1376.1&&b+h<=1040.1);
  const z=Math.min(card.w/a,card.h/(h+(top?.[1]||0)),2.85);
  const extra=(top?.[1]||0)*z,dw=z*a,dh=z*h+extra,dx=(W-dw)/2,dy=card.y+(card.h-dh)/2;
  c.save();shadow(37,13,'rgba(20,50,99,.13)');rect(dx-5,dy-5,dw+10,dh+10,28,white);c.restore();
  c.save();rect(dx,dy,dw,dh,23);c.clip();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
  if(top)c.drawImage(img,u*2,top[0]*2,a*2,top[1]*2,dx,dy,dw,extra);
  c.drawImage(img,u*2,b*2,a*2,h*2,dx,dy+extra,dw,z*h);
  cue(v,{x:dx-u*z,y:dy+extra-b*z,z},t);
  c.restore();
  rect(dx-5,dy-5,dw+10,dh+10,28,null,'#C6D5EE',1.8);
  circle(89,991,33,blue);
  label(String(step),89,992,34,760,white,'center');
  label(chapter,145,992,35,740);
  rect(501,969,2,44,1,'#B4C4E1');
  label(tip,541,993,37,550,navy);
  const times=[4.42,9.91,19.59,40.5,51.73,61.4];
  for(let i=0;i<5;i++){
    const x=56+i*364, len=352;
    rect(x,1050,len,6,3,'#C3D2F0');
    const f=cap((t-times[i])/(times[i+1]-times[i]));
    if(f>0)rect(x,1050,len*f,6,3,blue);
  }
  if(t<4.8)ink(1-mix(t,4.22,4.8),()=>cover(t));
  if(t>=61.09)ink(mix(t,61.09,61.62),()=>cover(t,true));
}
const read=async n=>{
  const img=await loadImage(path.join(shots,n+'.png'));
  assert(img.width===2752&&img.height===2080,'Unexpected screen scale');return img;
};
let img,prev;
async function frame(t){
  if(t<4.22)return cover(t);
  if(t>=61.62)return cover(t,true);
  const v=view(t);
  if(prev!==v.key){img=await read(v.key);prev=v.key}
  compose(t,v,img);
}
function time(t){return new Date(t*1000).toISOString().slice(11,23);}
async function main(){
  home=await read('paper');quiz=await read('pupil-gap');
  headphones=await read('old8');helmet=await read('old6');
  const vtt=target+'.vtt';
  fs.writeFileSync(vtt,'WEBVTT\n\n'+script.map(([a,b,text])=>time(a)+' --> '+time(b)+'\n'+text+'\n').join('\n'));
  if(mode==='proof'){
    for(const t of [2,5,8.5,10.5,13.4,15.2,16.9,18.3,20,21.6,23.7,27,31.9,33.6,35.6,37.25,39.6,41.2,43.62,45.68,47.73,49.94,50.7,51.46,52.4,54.46,56,57.88,59.2,60.87,64]){
      await frame(t);
      fs.writeFileSync(target+'-'+t+'.png',canvas.toBuffer('image/png'));
    }
    return;
  }
  const ff=spawn(process.env.FFMPEG||'ffmpeg',['-hide_banner','-loglevel','error','-n',
    '-f','rawvideo','-s',W+'x'+H,'-r',String(FPS),'-pix_fmt','rgba','-i','pipe:0',
    '-i',voice,'-i',vtt,'-map','0:v','-map','1:a','-map','2:s','-c:v','libx264','-preset','fast',
    '-crf','16','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
    '-vf','scale=out_color_matrix=bt709','-c:a','aac','-af','afade=t=in:st=0.16:d=0.12,afade=t=out:st=66.1:d=0.38,loudnorm=I=-16:LRA=9:TP=-1.5','-b:a','192k','-ar','48000',
    '-c:s','mov_text','-metadata:s:s:0','language=deu','-metadata:s:a:0','language=deu',
    '-metadata','title='+heading,'-metadata','comment=GradeCrew • Automatischer Bedienungstest • '+disclosure,
    '-movflags','+faststart',target+'.mp4'],{stdio:['pipe','ignore','inherit']});
  const done=once(ff,'close');
  try{
    for(let i=0;i<end*FPS;i++){
      await frame(i/FPS);
      if(!ff.stdin.write(canvas.data()))await once(ff.stdin,'drain');
    }
  }finally{ff.stdin.end();}
  assert.equal((await done)[0],0);
}
main().catch(e=>{console.error(e);process.exitCode=1;});
