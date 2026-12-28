'use strict';
// Reframe the successful test, preserving the pixels of all controls and inputs.
// No DOM reconstruction, remote assets, external services or server data.
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');

const [shots,assets,voice,target,mode]=process.argv.slice(2);
const data=JSON.parse(fs.readFileSync(path.join(shots,'timeline.json')));
const second=data.report.original===true;
const guide=second?require('./original-scenes.cjs'):null;
const script=second?require('./original.json'):require('./story.json');
const heading=second?'Alte Probe digitalisieren':'Mit Remy eine Probe erstellen';
const disclosure=second?'Lokaler Test mit Beispielkonto':'Demo mit simulierter KI-Antwort';
assert(data.report.preview && !data.report.published && !data.report.errors.length);
if(second){
  assert(data.report.simulation&&data.report.blank&&data.report.corrected);
  assert.deepEqual(data.report.counts,[18,6,4,7,4,4,4,4,3]);
  assert.deepEqual(data.report.scores,[6,2,2,3,3,3,3,3,4]);
}else assert(data.report.actualRequestChecked);
assert.deepEqual(data.screen,{width:1440,height:960});
const W=1920,H=1080,FPS=30,end=second?64.5:54;
const canvas=createCanvas(W,H),c=canvas.getContext('2d');
const card={x:56,y:116,w:1808,h:804};
const navy='#122349',blue='#2756CB',light='#ECF3FF',muted='#465D7B',white='#FFFFFF';
const action=Object.fromEntries(data.actions.map(a=>[a.key,a]));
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
let remy,home,result;
function brand(x,y,scale){
  c.save();c.translate(x,y);c.scale(scale,scale);
  c.globalCompositeOperation='multiply';
  c.drawImage(home,84,24,90,94,0,0,61,64);
  c.restore();
  label('GradeCrew',x+74*scale,y+32*scale,39*scale,750,navy);
}
function title(t){
  gradient();
  for(let x=915;x<W;x+=40)for(let y=14;y<H;y+=40)circle(x,y,1.9,'#C9DBF8');
  circle(1486,539,450,'#D6E4FF');
  circle(1486,539,399,'#BDD5FF');
  circle(1486,539,428,null,white,2);
  if(second){
    brand(121,98,1.2);
    const shift=12*(1-mix(t,0,.54));
    label('Alte Probe',116,436+shift,137,750,blue);
    label('digitalisieren',116,588+shift,126,750);
    rect(123,754,70,6,3,blue);
    label('Preisrechnung   /   Klasse 7',216,758,40,600,muted);
    label('Lokaler Bedienungstest mit Beispielkonto',124,994,27,550,muted);
    const r=data.marks.result;
    c.save();c.translate(1427,532);c.rotate(-.05+.028*mix(t,.1,4));
    const w=812,h=w*r.height/r.width;
    shadow(35,14,'rgba(24,47,94,.22)');rect(-w/2-24,-h/2-24,w+48,h+48,25,white);
    shadow(0,0,'transparent');
    c.drawImage(result,r.x*2,r.y*2,r.width*2,r.height*2,-w/2,-h/2,w,h);
    c.restore();
    return;
  }
  const a=mix(t,0,.49);
  brand(121,98,1.2);
  ink(.65+.35*a,()=>{
    const shift=15*(1-a);
    label('Mit Remy',114,363+shift,151,800,blue);
    label('eine Probe',114,522+shift,148,800);
    label('erstellen',114,679+shift,148,800);
    rect(123,820,70,6,3,blue);
    label('Mathematik   /   Klasse 7',216,825,42,600,muted);
  });
  const w=746;
  c.drawImage(remy,1095,107,w,w*remy.height/remy.width);
  ink(.88,()=>label('Bedienungstest mit simulierter KI-Antwort',124,995,27,550,muted));
}
const steps=guide?.steps||[
  [3.65,1,'Remy öffnen','Klicke in „Meine Tests“ auf „Mit Remy erstellen“.'],
  [8.52,2,'Probe festlegen','Wähle Mathematik und Klasse 7.'],
  [13.63,2,'Probe festlegen','Gib als Thema „Rabatt beim Einkaufen“ ein.'],
  [17.71,2,'Probe festlegen','Stelle 3 Aufgaben und 6 Gesamtpunkte ein.'],
  [22.65,3,'Wünsche ergänzen','Öffne „Aufgabentypen und Wünsche“.'],
  [27,3,'Wünsche ergänzen','Gib Remy ein konkretes Beispiel mit Preis und Rabatt.'],
  [32.76,4,'Entwurf erstellen','Klicke auf „Test erstellen“.'],
  [34.89,4,'Entwurf erstellen','Unter „Meine Tests“ siehst du den Fortschritt.'],
  [38.24,4,'Entwurf erstellen','Öffne den fertigen Entwurf mit „Bearbeiten“.'],
  [43.04,5,'Probe prüfen','Prüfe den Aufgabentext und die Punkte.'],
  [45.27,5,'Probe prüfen','Öffne die „Schüleransicht“.'],
  [47.85,5,'Probe prüfen','Probiere die Aufgaben selbst aus.'],
  [50.62,5,'Probe prüfen','Die Probe bleibt bis zur Veröffentlichung privat.']
];
// A track for each actual scroll or view change, in CSS pixels. x, y, width.
const track=guide?.track||[
  [0,0,0,1440],[4.32,0,0,1440],[5.6,15,85,852],[7.54,15,85,852],
  [7.56,0,82,1072],[8.95,0,111,1014],[9.39,0,280,950],
  [9.4,0,84,875],[10.49,10,180,773],[13.46,10,180,773],
  [14.2,6,263,778],[17.31,6,263,778],[18.38,8,372,770],[22.75,8,372,770],
  [23.38,7,533,770],[23.4,7,355,770],[25.82,7,355,770],[26.66,11,558,762],
  [31.78,11,558,762],[32.96,9,382,777],[34.25,9,382,777],
  [34.26,0,20,1440],[34.95,0,20,1440],[36.3,0,241,932],[37.93,0,241,932],
  [37.94,0,65,1440],[38.83,0,65,1440],[39.78,21,229,1399],[40.6,550,353,848],[42.2,550,353,848],
  [42.22,0,55,1440],[43.41,0,55,1440],[43.43,264,103,1176],[44.91,277,113,1163],
  [45.16,277,35,1163],[45.85,621,47,805],[46.94,621,47,805],
  [46.95,121,43,1198],[48.4,182,71,1076],[48.42,182,50,1076],[49.26,217,112,1005],
  [51.1,217,112,1005],[53.72,146,101,1148]
];
function camera(t){
  let i=track.findLastIndex(([time])=>time<=t);
  const a=track[i],b=track[i+1]||a;
  const k=a===b?0:mix(t,a[0],b[0]);
  const [x,y,w]=a.slice(1).map((n,j)=>lerp(n,b[j+1],k));
  return {x,y,w,h:w*card.h/card.w,scale:card.w/w};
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
function point(a){
  const r=a.rect;
  return {x:r.x+r.w/2,y:r.y+r.h/2};
}
function highlight(a,t,cam){
  const dt=t-a.time;
  if(dt<-.86 || dt>.53||a.until)return;
  if(second&&dt>.12)return;
  const r=a.rect;
  const x=(r.x-cam.x)*cam.scale,y=(r.y-cam.y)*cam.scale,w=r.w*cam.scale,h=r.h*cam.scale;
  const alpha=mix(dt,-.86,-.39)*(1-mix(dt,.02,.45));
  ink(alpha,()=>{
    rect(x-7,y-7,w+14,h+14,18,null,'#FFFFFFE8',10);
    rect(x-7,y-7,w+14,h+14,18,null,'#2370EA',5);
  });
}
function pointer(t,cam){
  const active=data.actions.findLast(a=>a.time-.98<=t);
  if(!active)return;
  const dt=t-active.time;
  const p=point(active);
  if(active.until&&dt>=0){
    const u=Math.min(1,dt/(active.until-active.time));
    p.x+=u*active.dx;p.y+=u*active.dy;
  }
  const start=p.x>840?-96:88;
  const u=1-mix(dt,-.98,-.10);
  const x=(p.x-cam.x)*cam.scale+u*start;
  const y=(p.y-cam.y)*cam.scale+100*u-19*Math.sin(Math.PI*u);
  const viewChange=['open','generate','edit','preview'].includes(active.key);
  const hold=active.until?active.until-active.time+.15:(second||viewChange) ? .14 : .43;
  if(dt>hold)return;
  ink(mix(dt,-.98,-.70)*(1-mix(dt,hold*.55,hold)),()=>{
    const tap=mix(dt,-.13,0)*(1-mix(dt,0,.13));
    circle(x,y,24,'#FFD26680');
    if(dt>=0)circle(x,y,23+(active.until?10:55)*mix(dt,0,.45),null,'#F49A19',4);
    drawPointer(x,y,tap);
  });
}
function compose(t,img){
  gradient();
  const [,step,chapter,tip]=steps.findLast(([at])=>at<=t)||steps[0];
  brand(53,26,.88);
  rect(330,37,2,36,1,'#B6C7E4');
  label(heading,368,55,33,600);
  circle(1473,54,7,blue);
  label(disclosure,1494,55,24,550,muted);
  c.save();shadow(37,13,'rgba(20,50,99,.13)');rect(card.x,card.y,card.w,card.h,29,white);c.restore();
  const cam=camera(t);
  c.save();rect(card.x,card.y,card.w,card.h,29);c.clip();c.translate(card.x,card.y);
  c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
  c.drawImage(img,cam.x*2,cam.y*2,cam.w*2,cam.h*2,0,0,card.w,card.h);
  for(const a of data.actions)highlight(a,t,cam);
  pointer(t,cam);
  c.restore();
  rect(card.x,card.y,card.w,card.h,29,null,'#C6D5EE',1.8);
  circle(89,991,33,blue);
  label(String(step),89,992,34,760,white,'center');
  label(chapter,145,992,35,740);
  rect(511,969,2,44,1,'#B4C4E1');
  label(tip,551,993,37,550,navy);
  const chapterTimes=guide?.chapterTimes||[3.65,8.52,22.65,32.76,43.04,end];
  for(let i=0;i<5;i++){
    const x=56+i*364, len=352;
    rect(x,1050,len,6,3,'#C3D2F0');
    const f=cap((t-chapterTimes[i])/(chapterTimes[i+1]-chapterTimes[i]));
    if(f>0)rect(x,1050,len*f,6,3,blue);
  }
  if(t<4.2)ink(1-mix(t,3.54,4.2),()=>title(t));
}
let img,prev;
async function frame(t){
  if(t<3.54)return title(t);
  const f=data.frames.findLast(k=>k.time<=t);
  if(prev!==f.file){
    img=await loadImage(path.join(shots,f.file));prev=f.file;
    assert(img.width===2880 && img.height===1920,'Unexpected screen scale');
  }
  compose(t,img);
}
function time(t){return new Date(t*1000).toISOString().slice(11,23);}
async function main(){
  if(second)result=await loadImage(path.join(shots,'result.png'));
  else remy=await loadImage(path.join(assets,'assets/gradecrew/remy-test-creation-typewriter.png'));
  home=await loadImage(path.join(shots,'home.png'));
  const vtt=target+'.vtt';
  fs.writeFileSync(vtt,'WEBVTT\n\n'+script.map(([a,b,text])=>time(a)+' --> '+time(b)+'\n'+text+'\n').join('\n'));
  if(mode==='proof'){
    for(const t of guide?.proof||[2,4.7,7.27,8.31,10.32,13.43,16.98,21.04,25.58,31.9,33.88,36.55,39.6,41.92,44.33,46.54,47.87,50.06,52.4]){
      await frame(t);
      fs.writeFileSync(target+'-'+t+'.png',canvas.toBuffer('image/png'));
    }
    return;
  }
  const ff=spawn(process.env.FFMPEG||'ffmpeg',['-hide_banner','-loglevel','error','-n',
    '-f','rawvideo','-s',W+'x'+H,'-r',String(FPS),'-pix_fmt','rgba','-i','pipe:0',
    '-i',voice,'-i',vtt,'-map','0:v','-map','1:a','-map','2:s','-c:v','libx264','-preset','fast',
    '-crf','16','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
    '-vf','scale=out_color_matrix=bt709','-c:a','aac','-af','loudnorm=I=-16:LRA=9:TP=-1.5','-b:a','192k','-ar','48000',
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
