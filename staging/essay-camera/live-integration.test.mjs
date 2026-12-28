import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {gray,quality} from './build-green/scan/page-mosaic.mjs';
import {mountScan} from './build-green/scan/scan-ui.mjs';
import {guideScan,showEdges,sheetView} from './build-green/scan/essay-camera.mjs?v=20261228-17';

test('a cropped sheet does not trigger contradictory distance advice at 99%',()=>{
 const m={progress:15540,target:[.93,.77],reason:'focus',targetReason:'paper'};
 const guide=()=>guideScan(m,[690,0,-353,0,981,-480,0,0,1],384,512,false);
 assert.match(guide(),/Bleib kurz/);
 m.targetReason='focus';m.targetDensity=1.6;
 assert.match(guide(),/ruhig/);
 const retry=fast=>guideScan(m,[690,0,-353,0,981,-480,0,0,1],384,512,fast,5);
 assert.match(retry(false),/Schrift daneben/);
 assert.doesNotMatch(retry(true),/Schrift daneben/);
 m.targetDensity=.91;
 assert.doesNotMatch(retry(false),/Schrift daneben/);
 assert.match(guide(),/näher/);
 m.targetReason='detail';
 assert.match(guide(),/näher.*Kreis/);
 m.targetDensity=1.5;
 assert.match(guide(),/Bleib kurz/);
 m.targetReason='seam';assert.match(guide(),/Schrift neben dem Kreis/);assert.doesNotMatch(guide(),/zurück|ganze Blatt/);
 assert.match(guideScan(m,[310,0,36,0,451,29,0,0,1],384,512,false),/gerade/);
 m.targetReason='overview';assert.match(guide(),/Rand neben dem Kreis/);
 m.progress=15645;m.complete=false;m.pendingText=1;m.targetReason='focus';
 assert.doesNotMatch(guide(),/Fertig/);
 m.targetReason='light';
 assert.match(guide(),/Glanz/);
 m.target=[.1,.1];assert.match(guide(),/oben links/);
});
const require=createRequire(import.meta.url);
const {JSDOM}=require(process.env.JSDOM_PATH||'jsdom');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const wait=async cond=>{
 for(let i=0;i<320;i++){
  if(cond())return;
  await new Promise(resolve=>setTimeout(resolve,20));
 }
 throw Error('timeout '+document.body.textContent.slice(0,350));
};
function setup(mode){
 const dom=new JSDOM('<main class="essayScanArea"></main><textarea></textarea>',{pretendToBeVisual:true,url:'https://gradecrew-staging-2026.web.app/secure-student.html?test='+(mode==='manual'?'OTHER':process.env.TRIAL_CODE)});
 const win=dom.window;
 for(const key of ['window','location','document','navigator','Event','HTMLDialogElement','MutationObserver'])Object.defineProperty(globalThis,key,{value:win[key],configurable:true,writable:true});
 globalThis.FileReader=class{async readAsDataURL(f){this.result='data:image/jpeg;base64,'+Buffer.from(await f.arrayBuffer()).toString('base64');this.onload()}};
 win.HTMLDialogElement.prototype.showModal=function(){this.open=true};
 Object.defineProperties(win.HTMLVideoElement.prototype,{videoWidth:{get:()=>1536},videoHeight:{get:()=>2048},readyState:{get:()=>4},currentTime:{get:()=>performance.now()/1000}});
 let stream,stops=0,opens=0,frameReady=mode!=='vfc-first-frame';
 if(['vfc','vfc-stale','vfc-first-frame'].includes(mode)){
   let n=0;
   win.HTMLVideoElement.prototype.requestVideoFrameCallback=fn=>setTimeout(()=>{
     frameReady=true;
     fn(performance.now(),mode==='vfc-stale'?{mediaTime:0,presentedFrames:++n}:{mediaTime:++n/24,presentedFrames:n});
   },40);
   win.HTMLVideoElement.prototype.cancelVideoFrameCallback=id=>clearTimeout(id);
 }
 win.HTMLVideoElement.prototype.play=async function(){assert.equal(this.srcObject,stream);assert.ok(this.playsInline&&this.muted);};
 navigator.mediaDevices={getUserMedia:async()=>{
   opens++;if(mode==='deny')throw Error('refused');
   const track={stop(){stops++}};return stream={getTracks:()=>[track],getVideoTracks:()=>[track]};
 }};
 const sheet=createCanvas(1536,2048),ctx=sheet.getContext('2d');
 ctx.fillStyle='#324656';ctx.fillRect(0,0,1536,2048);
 ctx.fillStyle='#f0eee6';ctx.fillRect(184,176,1168,1680);ctx.fillStyle='#173653';ctx.font='48px Arial';
 for(let i=0;i<21;i++)ctx.fillText('Der Igel geht fort. Es wahr ein mal. '+i,238,270+i*73);
 const master=createCanvas(1536,2048);
 master.getContext('2d').drawImage(sheet,0,0);
 const move=y=>{ctx.fillStyle='#324656';ctx.fillRect(0,0,1536,2048);ctx.drawImage(master,0,y);};
 const backing=new WeakMap();
 function expose(blur='',zoom=1,tx=0,ty=0){
   ctx.save();ctx.translate(768+tx,1024+ty);ctx.scale(zoom,zoom);ctx.translate(-768,-1024);
   ctx.drawImage(master,0,0);
   if(blur){
     ctx.beginPath();ctx.rect(196,blur==='top'?193:1016,1144,815);
     ctx.clip();ctx.filter='blur(5px)';ctx.drawImage(master,0,0);
   }
   ctx.restore();
 }
 if(mode==='close')expose('',1.55,32,-368);
 if(mode==='split')expose('bottom');
 function bitmap(node){
   if(node instanceof win.HTMLVideoElement)return sheet;
   let c=backing.get(node);
   if(!c||node.width!==c.width||node.height!==c.height){
     c=createCanvas(node.width||1,node.height||1);backing.set(node,c);
   }
   return c;
 }
 win.HTMLCanvasElement.prototype.getContext=function(){
   return new Proxy({},{
      get:(_,key)=>(...args)=>{const a=bitmap(this).getContext('2d');if(key==='drawImage'){
        if(args[0] instanceof win.HTMLVideoElement&&!frameReady)throw new win.DOMException('No composited frame','InvalidStateError');
        args[0]=bitmap(args[0]);
      }return a[key](...args)},
      set:(_,key,v)=>{bitmap(this).getContext('2d')[key]=v;return true}
   });
 };
 win.HTMLCanvasElement.prototype.toBlob=function(fn){fn(new Blob([bitmap(this).toBuffer('image/jpeg',93)],{type:'image/jpeg'}))};
 const host=document.querySelector('main'),answer=document.querySelector('textarea');
 const state={revision:0,mode:'extend',pages:[]},calls=[];
 let img,checks=0;
 async function call(data){
   calls.push(data.action);
   if(data.action==='list'){
     if(state.pages.length&&state.pages[0].state==='ready'&&++checks>=3)state.pages[0].state='prepared';
     return structuredClone(state);
   }
   if(data.action==='add'){
     assert.equal(data.expectedRevision,state.revision);assert.equal(data.page,++state.revision);
     img=Buffer.from(data.original,'base64');
     const captureId='page'+state.revision,sha256=createHash('sha256').update(img).digest('hex');
     state.pages.push({captureId,original:{sha256:mode==='wrong'?'wrong':sha256},state:mode==='delayed'?'ready':'prepared'});
     return {captureId};
   }
   if(data.action==='recognize'){
     assert.equal(data.consent,true);
     if(mode==='error')throw Error('Fehler in der Verbindung');
     const p=state.pages.find(p=>p.captureId===data.captureId);p.firstTranscript={lines:[{text:'Der Igel'},{text:''},{text:'Ich wahr da.',uncertain:true}]};
     p.state='recognized';return;
   }
   if(data.action==='confirm'){
     return state.confirmation={revision:'a'.repeat(64),sourceRevision:state.revision,pageOrder:state.pages.map(p=>p.captureId),pages:data.texts.map((text,i)=>({captureId:state.pages[i].captureId,text})),text:data.texts.join('\n\n')};
   }
   throw Error(data.action);
 }
 const btn=t=>[...document.querySelectorAll('button')].find(x=>x.textContent===t);
 const click=async t=>{await wait(()=>btn(t)&&!btn(t).disabled);btn(t).click()};
 const ready=()=>wait(()=>!host.querySelector('[aria-busy]'));
 const dispose=mountScan(host,{call,answer});
 function pencil(soft){
   ctx.drawImage(master,0,0);
   ctx.save();ctx.fillStyle='#777';ctx.font='25px Arial';
   ctx.filter=soft?'blur(2px)':'none';ctx.fillText('Wolken',1190,1380);ctx.restore();
 }
 return {pencil,move,expose,bitmap,host,answer,click,btn,ready,dispose,calls,state,img:()=>img,stops:()=>stops,opens:()=>opens,close:()=>{dispose();win.close();}};
}
for(const mode of ['pilot','delayed','cancel','deny','manual','wrong','error']){
 test('live student '+mode,async t=>{
  const f=setup(mode);t.after(f.close);
  const {click,btn,calls,host,ready,answer}=f;
  if(mode==='manual'){await click('Handschrift erfassen');await ready();}
  await click('Aufsatz live scannen');
  await wait(()=>f.opens()===1);
  if(mode==='deny'){await ready();assert.ok(host.textContent.includes('Seite fotografieren'));assert.equal(document.querySelector('dialog'),null);return;}
  if(mode==='cancel'){await click('Abbrechen');await ready();assert.equal(f.stops(),1);assert.deepEqual(calls,['list']);return;}
  await click('Fertig');await wait(()=>btn('Noch mal'));assert.equal(f.stops(),1);
  assert.equal(document.querySelector('dialog span').textContent,'Vorschau');
  // Identical exposures confirm the single coherent page. Never blend
  // blank pixels just to increase a source counter.
  assert.match(document.querySelector('[data-scan-stats]').textContent,/^[3-9]\d* geprüft · \d+ zugeordnet · 1 im Ergebnis/);
  assert.deepEqual(calls,['list']);
  await click(mode==='manual'?'Seite speichern':'Speichern und lesen lassen');await ready();
  if(['wrong','manual'].includes(mode)){assert.ok(!calls.includes('recognize'));return;}
  if(mode==='error'){await f.dispose.refresh();assert.equal(calls.filter(v=>v==='recognize').length,1);return;}
  await wait(()=>host.querySelector('textarea'));await ready();
  assert.equal(calls.filter(v=>v==='recognize').length,1);
  const stored=await loadImage(f.img());assert.ok(stored.width>=1168&&stored.height>=1680);
  const copy=createCanvas(stored.width,stored.height),c=copy.getContext('2d');c.drawImage(stored,0,0);
  const bytes=c.getImageData(0,0,stored.width,stored.height).data;
  for(let i=0;i<bytes.length;i+=40)if(bytes[i+1]>bytes[i]+50&&bytes[i+1]>bytes[i+2]+30)assert.fail('overlay leaked into upload');
  const field=host.querySelector('textarea');
  assert.equal(field.value,'Der Igel\n\nIch wahr da.');
  field.value='Der Igel\n\nIch wahr hier.';field.dispatchEvent(new Event('input'));
  await click('Abschrift bestätigen');await ready();
  assert.equal(answer.value,'Der Igel\n\nIch wahr hier.');
  assert.equal(f.dispose.getLeaveState().hasDraft,false);
  assert.deepEqual(calls.filter(c=>c!=='list'),['add','recognize','confirm']);
 });
}
test('Scan 17 diagnostics use only counters on request, stay available in review and clear on restart',async t=>{
 const f=setup('split');t.after(f.close);
 const reports=[];
 Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>reports.push(text)}});
 await f.click('Aufsatz live scannen');
 await wait(()=>f.btn('Ansehen'));
 const dialog=document.querySelector('dialog'),info=dialog.querySelector('details');
 assert.match(dialog.querySelector('strong').textContent,/Scan 17/);
 assert.match(dialog.textContent,/○ Fehlt.*◐ Prüfen.*✓ Gesichert/);
 info.open=true;
 const secret='FAKE-SIGNATURE-42';
 dialog.querySelector('strong').textContent=secret;
 document.querySelector('[data-scan-stats]').textContent=secret;
 assert.equal(reports.length,0);
 await f.click('Diagnose kopieren');
 await wait(()=>info.textContent.includes('Kopiert.'));
 assert.match(reports[0],/Scan 17/);
 assert.match(reports[0],/Kamera 1536 × 2048 px/);
 assert.match(reports[0],/Ziel verbessert \d+ · Ergebnis geprüft \d+/);
 assert.match(reports[0],/Schrift offen [1-9]\d* · in Prüfung/);
 assert.equal(f.stops(),0);
 await f.click('Ansehen');
 await f.click('Diagnose kopieren');
 assert.equal(f.stops(),1);
 assert.equal(reports.length,2);
 for(const r of reports){
   assert.doesNotMatch(r,/FAKE|Igel|https|test=|base64|data:|JPEG|\.jpg/i);
   assert.ok(!r.includes(process.env.TRIAL_CODE||'unused-code'));
 }
 await f.click('Noch mal');
 assert.equal(info.open,false);
 assert.doesNotMatch(info.textContent,/Kopiert\./);
 await f.click('Abbrechen');await f.ready();
 assert.deepEqual(f.calls,['list']);
});

for(const load of [62,145])test('slow full frames retain map and recover tint '+load,async t=>{
 const f=setup('split');t.after(f.close);
 let now=1000,receive,index=0,cost=load;
 t.mock.method(performance,'now',()=>now);
 const video=window.HTMLVideoElement.prototype,canvas=window.HTMLCanvasElement.prototype;
 video.requestVideoFrameCallback=fn=>{receive=fn;return 1;};
 video.cancelVideoFrameCallback=()=>{receive=null;};
 const original=canvas.getContext;
 canvas.getContext=function(...args){
   const ctx=original.apply(this,args);
   if(!this.hasAttribute('data-scan-exposure'))return ctx;
   return new Proxy(ctx,{get:(target,key)=>key==='getImageData'?
     (...a)=>{now+=cost;return target.getImageData(...a);}:target[key]});
 };
 const step=(ms=500)=>{
   now+=ms;
   const fn=receive;receive=null;
   assert.ok(fn);
   fn(now,{mediaTime:0,presentedFrames:++index});
 };
 await f.click('Aufsatz live scannen');await wait(()=>receive);
 const shot=document.querySelector('dialog canvas[data-scan-exposure]');
 const overlay=document.querySelector('dialog video + canvas');
 const map=document.querySelector('dialog canvas[width="105"]');
 for(let i=0;i<5;i++)step();
 assert.equal(shot.style.visibility,'hidden');
 assert.ok(!map.hidden);
 const tint=()=>f.bitmap(overlay).getContext('2d').getImageData(0,0,overlay.width,overlay.height).data;
 const green=tint();
 assert.ok(green.some((v,i)=>i%4===3&&v===90&&green[i-2]===224));
 assert.equal(green[3],0,'no paint on desk');
 const before=document.querySelector('progress').value;
 f.move(144);step(60);
 const warning=document.querySelector('[data-scan-warning]');
 assert.ok(warning.hidden);
 const moving=tint();
 assert.ok(moving.some((v,i)=>i%4===3&&v===90&&moving[i-2]===224));
 assert.equal(shot.style.visibility,'hidden');
 assert.equal(document.querySelector('progress').value,before);
 f.expose('bottom');
 step(30);step(30);
 assert.equal(document.querySelector('progress').value,before);
 cost=10;f.expose('top');
 for(let i=0;i<6;i++)step();
 assert.equal(shot.style.visibility,'visible');
 assert.ok(f.btn('Fertig'));
 assert.equal(f.stops(),0);
 await f.click('Abbrechen');await f.ready();
 assert.deepEqual(f.calls,['list']);
});

test('review fits the whole page, local zoom and resume reset only the picture frame',async t=>{
 const f=setup('pilot');t.after(f.close);
 await f.click('Aufsatz live scannen');
 await wait(()=>f.btn('Fertig'));
 const video=document.querySelector('dialog video'),frame=video.parentElement;
 const liveHeight=video.style.height;
 await f.click('Fertig');
 const photo=frame.querySelector('canvas'),fit=photo.style.height;
 assert.equal(fit,'54dvh');
 assert.equal(frame.style.maxHeight,'54dvh');
 assert.equal(photo.style.objectFit,'contain');
 await f.click('Größer');
 assert.equal(photo.style.width,'200%');
 assert.equal(photo.style.height,'auto');
 frame.scrollLeft=100;frame.scrollTop=90;
 await f.click('Kleiner');
 assert.equal(photo.style.height,fit);
 assert.equal(photo.style.width,'100%');
 assert.equal(frame.scrollLeft+frame.scrollTop,0);
 await f.click('Größer');
 frame.scrollLeft=100;frame.scrollTop=90;
 await f.click('Weiter scannen');
 assert.equal(frame.style.maxHeight,'');
 assert.equal(frame.scrollLeft+frame.scrollTop,0);
 assert.equal(video.style.height,liveHeight);
 await f.click('Fertig');
 assert.equal(photo.style.height,fit);
 assert.equal(photo.style.width,'100%');
 await f.click('Abbrechen');await f.ready();
 assert.deepEqual(f.calls,['list']);
});

test('page map stays visible during a long sweep after full green, finish only opens preview',async t=>{
 const f=setup('pilot');t.after(f.close);
 await f.click('Aufsatz live scannen');
 await wait(()=>f.btn('Fertig'));
 const map=document.querySelector('dialog canvas[aria-hidden=true][width="105"]');
 assert.ok(map&&!map.hidden);
 for(let i=1;i<=16;i++){
   f.move(-i*24);
   await new Promise(resolve=>setTimeout(resolve,177));
 }
 assert.equal(f.stops(),0);assert.ok(!map.hidden);
 assert.equal(document.querySelector('dialog span').textContent,'100 % gescannt');
 await f.click('Fertig');await wait(()=>f.btn('Speichern und lesen lassen'));
 assert.equal(f.stops(),1);assert.ok(map.hidden);
 await f.click('Abbrechen');await f.ready();
 assert.deepEqual(f.calls,['list']);
});
for(const mode of ['split','close']){
 test('green ink is on the live page and the final JPEG retains complementary strokes: '+mode,async t=>{
  const f=setup(mode);t.after(f.close);
  await f.click('Aufsatz live scannen');
  const label=()=>document.querySelector('dialog span')?.textContent||'';
  await wait(()=>mode==='close'?label()==='Blatt gesucht':/^[1-9]\d? % gescannt/.test(label()));
  const overlay=document.querySelector('dialog video + canvas');
  assert.ok(overlay&&overlay.style.position==='absolute'&&overlay.style.zIndex==='4');
  const b=f.bitmap(overlay),ctx=b.getContext('2d');
  const pixels=ctx.getImageData(0,0,b.width,b.height).data;
  assert.equal(pixels[3],0,'native video is obscured by the low-resolution analysis on the desk');
  // The ink and desk must stay visible. A narrow outline may be opaque.
  let opaque=0;
  for(let i=3;i<pixels.length;i+=4)if(pixels[i]>=220)opaque++;
  assert.ok(opaque<b.width*b.height*.05,'opaque thumbnail is covering the native video');
  let green=0,lower=0;
  for(let i=0;i<pixels.length;i+=4){
    if(pixels[i+1]>pixels[i]+60&&pixels[i+3]>35){
      green++;if(i>pixels.length*.6)lower++;
    }
  }
  if(mode==='close')assert.equal(green,0,'unregistered tint');
  else assert.ok(green>30000,'green missing on actual camera overlay');
  if(mode==='split')assert.ok(lower<green*.29,'blur painted green '+lower+'/'+green);
  assert.equal(f.stops(),0);assert.deepEqual(f.calls,['list']);
  if(mode==='split')f.expose('top');
  else{
    // Pan left as well: the first close-up could only see the centre.
    await new Promise(resolve=>setTimeout(resolve,400));
    f.expose('',1.55,310,-368);
    await new Promise(resolve=>setTimeout(resolve,540));
    f.expose('bottom');
  }
  await wait(()=>label()==='100 % gescannt');
  await f.click('Fertig');
  await wait(()=>f.btn('Speichern und lesen lassen'));
  assert.match(document.querySelector('[data-scan-stats]').textContent,/[2-9] im Ergebnis/);
  assert.deepEqual(f.calls,['list']);
  await f.click('Speichern und lesen lassen');await f.ready();
  const jpeg=await loadImage(f.img()),c=createCanvas(jpeg.width,jpeg.height),g=c.getContext('2d');
  g.drawImage(jpeg,0,0);
  for(const y of [180,1220]){
    const p=g.getImageData(370,y,375,290);
    assert.ok(quality(gray(p),[0,0,375,290]).focused,'JPEG missing strokes at '+y);
    for(let i=0;i<p.data.length;i+=40)assert.ok(p.data[i+1]<p.data[i]+60,'green leaked into JPEG');
  }
 });
}

test('frame callbacks stay live beyond 100%, permit preview/resume and end only on request',async t=>{
  const f=setup('vfc');t.after(f.close);
  const stats=()=>document.querySelector('[data-scan-stats]').textContent;
  const measured=()=>Number(stats().match(/(\d+) geprüft/)?.[1]);
  await f.click('Aufsatz live scannen');
  await wait(()=>f.btn('Fertig'));
  const early=measured();
  await new Promise(resolve=>setTimeout(resolve,3550));
  assert.equal(f.stops(),0);assert.ok(measured()>early+10);
  assert.equal(document.querySelector('progress').value,15645);
  assert.deepEqual(f.calls,['list']);
  await f.click('Fertig');
  assert.equal(f.stops(),1);
  const paused=measured();
  await f.click('Weiter scannen');
  await wait(()=>measured()>paused);
  assert.equal(f.opens(),2);
  assert.equal(document.querySelector('progress').value,15645);
  await f.click('Abbrechen');await f.ready();
  assert.equal(f.stops(),2);assert.deepEqual(f.calls,['list']);
});
test('Safari duplicate mediaTime still processes newly presented video frames',async t=>{
  const f=setup('vfc-stale');t.after(f.close);
  const measured=()=>Number(document.querySelector('[data-scan-stats]')?.textContent.match(/(\d+) geprüft/)?.[1]||0);
  await f.click('Aufsatz live scannen');
  await wait(()=>measured()>0);
  const early=measured();
  await new Promise(resolve=>setTimeout(resolve,650));
  assert.ok(measured()>early+2,'Safari presented new frames but duplicate mediaTime froze analysis');
  assert.equal(f.stops(),0);
  assert.ok(document.querySelector('dialog'));
  await f.click('Abbrechen');await f.ready();
});
test('Safari waits for the first composited video frame before drawing',async t=>{
  const f=setup('vfc-first-frame');t.after(f.close);
  const measured=()=>Number(document.querySelector('[data-scan-stats]')?.textContent.match(/(\d+) geprüft/)?.[1]||0);
  await f.click('Aufsatz live scannen');
  await wait(()=>measured()>0);
  assert.equal(document.querySelector('[data-scan-stats]').dataset.scanError,undefined);
  assert.equal(f.stops(),0);
  assert.ok(document.querySelector('dialog'));
  await f.click('Abbrechen');await f.ready();
});
test('late strokes improve incomplete preview after resume without losing the first half',async t=>{
  const f=setup('split');t.after(f.close);
  await f.click('Aufsatz live scannen');await f.click('Ansehen');
  const ring=document.querySelector('[data-scan-review-target]');
  assert.ok(ring);
  const photo=ring.previousElementSibling,frame=ring.parentElement;
  assert.equal(ring.width*photo.height,ring.height*photo.width);
  const pixels=f.bitmap(ring).getContext('2d').getImageData(0,0,ring.width,ring.height).data;
  const ringPixels=pixels.filter((x,i)=>i%4===3&&x>100).length;
  assert.ok(ringPixels>200&&ringPixels<3000);
  assert.match(document.querySelector('dialog small').textContent,/gelben Kreis/);
  Object.defineProperties(photo,{offsetHeight:{value:1020},offsetWidth:{value:720}});
  Object.defineProperties(frame,{clientHeight:{value:400},clientWidth:{value:360}});
  await f.click('Größer');
  assert.equal(ring.style.width,'200%');
  assert.ok(frame.scrollTop>200,'zoom should reveal the open part of the lower half');
  await f.click('Kleiner');assert.equal(frame.scrollTop,0);
  assert.equal(f.btn('Fertig'),undefined);
  assert.equal(f.btn('Speichern und lesen lassen'),undefined);
  assert.ok(f.btn('Ich kann alles lesen'));
  await f.click('Ich kann alles lesen');
  assert.ok(f.btn('Speichern und lesen lassen'));
  assert.deepEqual(f.calls,['list']);
  assert.ok(document.querySelector('dialog summary').textContent.includes('Scan 17'));
  assert.ok(f.btn('Weiter scannen'));
  const count=document.querySelector('progress').value;
  assert.ok(count>0&&count<15645);
  f.expose('top');
  await f.click('Weiter scannen');
  assert.equal(document.querySelector('[data-scan-review-target]'),null);
  await wait(()=>document.querySelector('progress').value===15645);
  await f.click('Fertig');
  assert.equal(document.querySelector('[data-scan-review-target]'),null);
  assert.match(document.querySelector('[data-scan-stats]').textContent,/[2-9] im Ergebnis/);
  assert.deepEqual(f.calls,['list']);
  await f.click('Abbrechen');await f.ready();
});

test('a late focused exposure still changes the page after twelve seconds with a constant Safari mediaTime',async t=>{
  const f=setup('vfc-stale');t.after(f.close);
  f.expose('bottom');
  await f.click('Aufsatz live scannen');
  await wait(()=>f.btn('Ansehen'));
  assert.equal(f.btn('Fertig'),undefined);
  const measured=()=>Number(document.querySelector('[data-scan-stats]').textContent.match(/(\d+) geprüft/)?.[1]);
  const coverage=()=>document.querySelector('progress').value;
  const initial=coverage(),start=measured();
  assert.ok(initial>0&&initial<15645);
  await new Promise(resolve=>setTimeout(resolve,12000));
  assert.equal(coverage(),initial,'unchanged soft text must stay incomplete');
  assert.ok(measured()>start+12);
  f.expose('top');
  await wait(()=>coverage()===15645);
  t.diagnostic('12 s synthetic loop: '+start+' → '+measured()+' analysed, '+initial+' → '+coverage()+' saved cells');
  assert.equal(f.stops(),0);assert.deepEqual(f.calls,['list']);
  await f.click('Fertig');await f.click('Speichern und lesen lassen');await f.ready();
  const jpeg=await loadImage(f.img()),g=createCanvas(jpeg.width,jpeg.height).getContext('2d');
  g.drawImage(jpeg,0,0);
  for(const y of [180,1220])assert.ok(quality(gray(g.getImageData(370,y,375,290)),[0,0,375,290]).focused);
});

// Feed the real student dialog one camera exposure at a time. Only the
// presentation clock is virtual. Each image still goes through the full
// rendering, registration, focus and JPEG paths.
for(const dropout of [false,true])test(dropout?
  'one dropped tracking frame between sharp views cannot starve the scan':
  'after a minute a brief recurring focus window still reaches the saved JPEG',async t=>{
  const f=setup('split');t.after(f.close);
  let now=1000,receive,index=0;
  t.mock.method(performance,'now',()=>now);
  const video=window.HTMLVideoElement.prototype;
  video.requestVideoFrameCallback=fn=>{receive=fn;return 1;};
  video.cancelVideoFrameCallback=()=>{receive=null;};
  const step=ms=>{
    now=ms;
    const fn=receive;receive=null;
    assert.ok(fn,'camera loop stopped');
    fn(now,{mediaTime:0,presentedFrames:++index});
  };
  await f.click('Aufsatz live scannen');
  await wait(()=>receive);
  const coverage=()=>document.querySelector('progress').value;
  for(let i=0;i<4;i++)step(1000+i*200);
  const initial=coverage();
  assert.ok(initial>0&&initial<15645);
  if(!dropout){
    for(let ms=2000;ms<65000;ms+=500)step(ms);
    assert.equal(coverage(),initial,'elapsed time cannot certify a blurry region');
    assert.match(document.querySelector('dialog small').textContent,/Ich prüfe weiter · [0-9]+ Bilder/);
    assert.match(document.querySelector('[data-scan-stats]').textContent,/\d+ in voller Auflösung/);
    assert.equal(f.btn('Fertig'),undefined);
  }
  for(let i=0;i<12&&!f.btn('Fertig');i++){
    const at=(dropout?2000:65000)+i*200;
    if(dropout){
      f.expose('top');step(at);
      if(f.btn('Fertig'))break;
      const saved=coverage();
      f.move(3000);step(at+40);
      assert.equal(coverage(),saved,'a lost frame must not change stored area');
    }else{
      f.expose('bottom');step(at);
      f.expose('top');
      for(const dt of [40,80,120])step(at+dt);
    }
  }
  t.diagnostic('virtual ms '+now+', presented '+index+', stored '+initial+' → '+coverage());
  assert.equal(coverage(),15645);
  assert.ok(f.btn('Fertig'));
  assert.equal(f.opens(),1);assert.equal(f.stops(),0);assert.deepEqual(f.calls,['list']);
  await f.click('Fertig');
  assert.equal(f.stops(),1);assert.deepEqual(f.calls,['list']);
  await f.click('Speichern und lesen lassen');await f.ready();
  const jpeg=await loadImage(f.img()),g=createCanvas(jpeg.width,jpeg.height).getContext('2d');
  g.drawImage(jpeg,0,0);
  for(const y of [180,1220])assert.ok(quality(gray(g.getImageData(370,y,375,290)),[0,0,375,290]).focused);
});

test('synchronise five moving exposures and hide all tint when registration is lost',async t=>{
  const f=setup('vfc');t.after(f.close);
  // This checks the synchronized path. The native fallback has its own
  // 62/145 ms test and must not depend on concurrent test-runner load.
  const {active,step}=controlledFrames(t);
  await f.click('Aufsatz live scannen');await active();
  const stats=()=>document.querySelector('[data-scan-stats]');
  const measured=()=>Number(stats()?.textContent.match(/(\d+) geprüft/)?.[1]||0);
  for(let i=0;i<4;i++)step(250);
  assert.ok(measured()>=4);
  const shot=document.querySelector('dialog canvas[data-scan-exposure]');
  const overlay=document.querySelector('dialog video + canvas');
  assert.equal(shot.width,1536);assert.equal(shot.height,2048);
  assert.equal(shot.style.visibility,'visible');
  assert.match(stats().title,/1536 × 2048/);
  const bmp=f.bitmap(shot).getContext('2d'),tint=f.bitmap(overlay).getContext('2d');
  const pix=(ctx,x,y)=>ctx.getImageData(x,y,1,1).data;
  for(let i=1;i<=5;i++){
    const before=measured();f.move(i*28);
    step(250);assert.ok(measured()>before);
    const top=176+i*28;
    // A one-frame lag of 28 pixels would tint the desk above this edge.
    assert.equal(shot.style.visibility,'visible');
    assert.ok(pix(bmp,560,top+14)[0]>200);
    assert.ok(pix(bmp,560,top-14)[0]<100);
    assert.ok(pix(tint,140,(top+14)/4)[3]>30);
    assert.equal(pix(tint,140,(top-14)/4)[3],0);
  }
  f.move(3000);step(250);assert.equal(shot.style.visibility,'hidden');
  assert.equal(document.querySelector('dialog span').textContent,'100 % gescannt');
  assert.equal(tint.getImageData(0,0,overlay.width,overlay.height).data.some(Boolean),false);
  f.move(0);step(250);assert.equal(shot.style.visibility,'visible');
  assert.ok(pix(tint,140,110)[3]>30);
  assert.equal(f.stops(),0);assert.deepEqual(f.calls,['list']);
  await f.click('Abbrechen');await f.ready();
});

test('a lost unconfirmed first view automatically starts again on a stable sheet',async t=>{
  const f=setup('vfc');t.after(f.close);
  const start=f.bitmap(document.createElement('video')).getContext('2d');
  start.fillStyle='#f0eee6';start.fillRect(184,176,1168,1680);
  start.fillStyle='#232323';start.font='46px Arial';
  for(let i=0;i<12;i++)start.fillText('Wolken auf der Wiese '+i,460,250+i*82);
  await f.click('Aufsatz live scannen');
  await wait(()=>document.querySelector('dialog span')?.textContent==='Blatt gefunden');
  f.move(3000);
  await wait(()=>document.querySelector('dialog span').textContent==='Blatt gesucht');
  await new Promise(resolve=>setTimeout(resolve,350));
  f.move(0);
  await wait(()=>document.querySelector('progress').value===15645);
  assert.equal(f.opens(),1);assert.equal(f.stops(),0);
  assert.deepEqual(f.calls,['list']);
  await f.click('Abbrechen');await f.ready();
});

test('a fragment of sharp text is a local preview only and the camera can recover',async t=>{
  const f=setup('vfc');t.after(f.close);
  const target=f.bitmap(document.createElement('video')),g=target.getContext('2d');
  const copy=createCanvas(1536,2048);
  copy.getContext('2d').drawImage(target,0,0);
  g.save();g.beginPath();g.rect(198,370,1135,1468);g.clip();
  g.filter='blur(4px)';g.drawImage(copy,0,0);g.restore();
  await f.click('Aufsatz live scannen');
  await f.click('Ansehen');
  const fraction=document.querySelector('progress').value/15645;
  assert.ok(fraction>0&&fraction<.35,'expected just a fragment, got '+fraction);
  assert.equal(f.btn('Fertig'),undefined);
  assert.equal(f.btn('Ich kann alles lesen'),undefined);
  assert.equal(f.btn('Speichern und lesen lassen'),undefined);
  f.expose('');
  await f.click('Weiter scannen');
  await f.click('Fertig');
  assert.equal(document.querySelector('progress').value,15645);
  assert.ok(f.btn('Speichern und lesen lassen'));
  assert.deepEqual(f.calls,['list']);
  await f.click('Abbrechen');await f.ready();
});

test('late pencil word replaces the finish button with a check, then a sharp view resolves it',async t=>{
  const f=setup('pilot');t.after(f.close);
  await f.click('Aufsatz live scannen');
  await wait(()=>f.btn('Fertig'));
  f.pencil(true);
  await wait(()=>f.btn('Ansehen'));
  assert.equal(f.btn('Fertig'),undefined);
  assert.equal(document.querySelector('dialog span').textContent,'Schrift prüfen');
  assert.ok(document.querySelector('progress').value<15645);
  assert.equal(f.stops(),0);
  assert.deepEqual(f.calls,['list']);
  f.pencil(false);
  await wait(()=>f.btn('Fertig'));
  assert.equal(document.querySelector('dialog span').textContent,'100 % gescannt');
  await f.click('Fertig');await wait(()=>f.btn('Speichern und lesen lassen'));
  assert.deepEqual(f.calls,['list']);
  await f.click('Abbrechen');await f.ready();
});

test('shaking advice waits for sustained motion and never overrides completed evidence',async t=>{
  const f=setup('pilot');t.after(f.close);
  let now=1000,receive,index=0;
  t.mock.method(performance,'now',()=>now);
  const video=window.HTMLVideoElement.prototype;
  video.requestVideoFrameCallback=fn=>{receive=fn;return 1;};
  video.cancelVideoFrameCallback=()=>{receive=null;};
  const step=(ms,y)=>{
    f.move(y);now+=ms;
    const fn=receive;receive=null;
    assert.ok(fn);
    fn(now,{mediaTime:0,presentedFrames:++index});
    assert.equal(document.querySelector('[data-scan-stats]').dataset.scanError,undefined);
  };
  await f.click('Aufsatz live scannen');await wait(()=>receive);
  const warning=document.querySelector('[data-scan-warning]');
  const overlay=document.querySelector('dialog video + canvas');
  const map=document.querySelector('dialog canvas[width="105"]');
  const coverage=()=>document.querySelector('progress').value;
  const pixel=(node,x,y)=>Array.from(f.bitmap(node).getContext('2d').getImageData(x,y,1,1).data);
  const yellow=()=>{const [r,g,b,a]=pixel(overlay,170,152);assert.ok(r>250&&g>215&&g<228&&b<5&&a>=120);};
  step(150,-80);
  assert.equal(coverage(),0);
  assert.equal(warning.hidden,false);assert.match(warning.textContent,/prüfe/);
  assert.equal(map.hidden,false);yellow();
  for(const [i,y] of [80,-80,80,-80,80].entries()){
    step(150,y);
    assert.equal(coverage(),0);assert.equal(f.btn('Fertig'),undefined);
    if(i<2)assert.doesNotMatch(warning.textContent,/stillhalten/);
    else assert.match(warning.textContent,/stillhalten/);
    yellow();
  }
  step(150,80);
  assert.equal(coverage(),0);yellow();
  step(250,80);
  assert.equal(coverage(),15645);assert.equal(warning.hidden,true);
  assert.ok(f.btn('Fertig'));
  const stored=pixel(map,34,52);
  assert.ok(stored[1]>stored[0]+120);
  step(150,-80);
  assert.ok(warning.hidden);
  assert.ok(pixel(overlay,170,152)[1]>200);
  assert.deepEqual(pixel(map,34,52),stored);
  assert.equal(coverage(),15645);
  assert.match(document.querySelector('dialog [role="status"]').textContent,/Fertig/);
  step(35,-80);assert.ok(warning.hidden);
  step(40,3000);
  assert.ok(warning.hidden);
  assert.equal(document.querySelector('dialog span').textContent,'100 % gescannt');
  assert.equal(pixel(overlay,170,152)[3],0,'no projection without registration');
  step(1200,0);
  assert.ok(warning.hidden);
  assert.ok(pixel(overlay,170,152)[1]>200);
  assert.equal(coverage(),15645);
  await f.click('Fertig');
  assert.equal(document.querySelector('[data-scan-warning]'),null);
  assert.deepEqual(f.calls,['list']);
  await f.click('Abbrechen');await f.ready();
});

test('an isolated corner keeps a completed scan actionable without asking for more writing',async t=>{
  const f=setup('vfc');t.after(f.close);
  const {active,step}=controlledFrames(t);
  await f.click('Aufsatz live scannen');await active();
  for(let i=0;i<5&&document.querySelector('progress').value<15645;i++)step(200);
  assert.equal(document.querySelector('progress').value,15645);
  const c=f.bitmap(document.createElement('video')).getContext('2d');
  c.fillStyle='#324656';c.fillRect(0,0,1536,2048);
  c.fillStyle='#f0eee6';c.fillRect(0,0,1328,1100);
  step(600);step(800);
  assert.equal(document.querySelector('dialog span').textContent,'100 % gescannt');
  assert.match(document.querySelector('dialog [role="status"]').textContent,/Fertig/);
  assert.ok(f.btn('Fertig'));
  assert.ok(document.querySelector('[data-scan-warning]').hidden);
  assert.equal(document.querySelector('progress').value,15645);
  await f.click('Abbrechen');await f.ready();
});

test('approaching a target on a partial page does not trigger a shake warning',async t=>{
  const f=setup('split');t.after(f.close);
  const {active,step}=controlledFrames(t);
  await f.click('Aufsatz live scannen');await active();
  for(let i=0;i<5;i++)step(180);
  const before=document.querySelector('progress').value;
  assert.ok(before>0&&before<15645);
  for(const z of [1.12,1.26,1.42,1.58,1.76,1.95]){
    f.expose('bottom',z);step(160);
    assert.doesNotMatch(document.querySelector('[data-scan-warning]').textContent,/stillhalten/);
    assert.ok(document.querySelector('progress').value>=before);
    assert.equal(document.querySelector('dialog canvas[width="105"]').hidden,false);
  }
  f.expose('top');for(let i=0;i<7;i++)step(200);
  assert.ok(f.btn('Fertig'));
  await f.click('Abbrechen');await f.ready();
});

test('a late close-up keeps its page percentage and immediately drops a stale search instruction',async t=>{
  const f=setup('split');t.after(f.close);
  let now=1000,receive,index=0;
  t.mock.method(performance,'now',()=>now);
  const video=window.HTMLVideoElement.prototype;
  video.requestVideoFrameCallback=fn=>{receive=fn;return 1;};
  video.cancelVideoFrameCallback=()=>{receive=null;};
  const step=ms=>{
    now+=ms;
    const fn=receive;receive=null;
    assert.ok(fn);
    fn(now,{mediaTime:0,presentedFrames:++index});
  };
  await f.click('Aufsatz live scannen');await wait(()=>receive);
  const hint=()=>document.querySelector('dialog [role="status"]').textContent;
  const label=()=>document.querySelector('dialog span').textContent;
  for(let i=0;i<5;i++)step(200);
  const saved=label();
  assert.match(saved,/% gescannt/);
  const g=f.bitmap(document.createElement('video')).getContext('2d');
  // A different passage has no pose, even with clear letters and light paper.
  g.fillStyle='#eee';g.fillRect(0,0,1536,2048);
  g.fillStyle='#444';g.font='46px Arial';
  for(let j=0;j<4;j++)g.fillText('Ein anderer Satz zum Testen.',170,530+j*80);
  for(let j=0;j<8;j++)step(400);
  assert.equal(label(),saved);
  assert.match(hint(),/Wörter/);
  assert.doesNotMatch(hint(),/ganze Blatt|zurück|still/);
  assert.equal(document.querySelector('dialog canvas[data-scan-exposure]').style.visibility,'hidden');
  f.expose('bottom');step(50);
  assert.equal(label(),saved);
  assert.doesNotMatch(hint(),/Wörter|gesucht|zurück|ganze Blatt/);
  f.expose('top');step(60000);step(200);step(200);
  assert.ok(f.btn('Fertig'));
  assert.equal(f.stops(),0);assert.deepEqual(f.calls,['list']);
  await f.click('Abbrechen');await f.ready();
});

function controlledFrames(t){
  let now=1000,receive,index=0;
  t.mock.method(performance,'now',()=>now);
  const video=window.HTMLVideoElement.prototype;
  video.requestVideoFrameCallback=fn=>{receive=fn;return 1;};
  video.cancelVideoFrameCallback=()=>{receive=null;};
  return {
    active:()=>wait(()=>receive),
    step(ms=200){
      now+=ms;
      const fn=receive;receive=null;
      assert.ok(fn,'missing live callback');
      fn(now,{mediaTime:0,presentedFrames:++index});
      assert.equal(document.querySelector('[data-scan-stats]').dataset.scanError,undefined);
    }
  };
}

test('third attempt keeps its goal across brief registration gaps, a review and a late sharp pass',async t=>{
  const f=setup('pilot');t.after(f.close);
  const {active,step}=controlledFrames(t);
  await f.click('Aufsatz live scannen');
  const label=()=>document.querySelector('dialog span').textContent;
  const hint=()=>document.querySelector('dialog [role="status"]').textContent;
  const badge=()=>document.querySelector('[data-scan-warning]');
  for(let n=0;n<2;n++){
    await active();
    for(let i=0;i<5;i++)step();
    assert.equal(label(),'100 % gescannt');
    await f.click('Fertig');
    assert.equal(f.stops(),n+1);
    await f.click('Noch mal');
  }
  f.expose('bottom');await active();
  for(let i=0;i<5;i++)step();
  const saved=label();
  assert.match(saved,/^[1-9]\d? % gescannt/);
  await f.click('Ansehen');await f.click('Weiter scannen');await active();
  for(let i=0;i<4;i++)step();
  const instruction=hint();
  for(let i=0;i<4;i++){
    f.move(3000);step(95);
    assert.ok(badge().hidden,'an isolated registration miss flashed a search banner');
    assert.equal(hint(),instruction);
    assert.equal(document.querySelector('[data-scan-exposure]').style.visibility,'hidden');
    assert.equal(label(),saved);
    f.expose('bottom');step(160);
  }
  f.move(3000);step(140);step(500);
  assert.match(badge().textContent,/gesucht/);
  assert.equal(label(),saved);
  f.expose('bottom');step(150);
  assert.doesNotMatch(hint(),/Wörter|gesucht/);
  for(let i=0;i<10;i++)step(500);
  step(120000);
  assert.equal(label(),saved);
  f.expose('top');for(let i=0;i<6;i++)step();
  assert.equal(label(),'100 % gescannt');
  await f.click('Fertig');
  assert.equal(f.opens(),4);assert.equal(f.stops(),4);
  assert.deepEqual(f.calls,['list']);
  await f.click('Abbrechen');await f.ready();
});

for(const grant of [true,false])test('optional rotation advice is local and cannot register a missing sheet, permission '+grant,async t=>{
  const f=setup('split');t.after(f.close);
  const {active,step}=controlledFrames(t);
  let prompts=0,live=0;
  window.DeviceMotionEvent={requestPermission:async()=>{prompts++;return grant?'granted':'denied';}};
  for(const [method,change] of [['addEventListener',1],['removeEventListener',-1]]){
    const orig=window[method];
    t.mock.method(window,method,function(name,...args){
      if(name==='devicemotion')live+=change;
      return orig.call(this,name,...args);
    });
  }
  await f.click('Aufsatz live scannen');await active();
  for(let i=0;i<5;i++)step();
  assert.equal(prompts,0);
  assert.ok(f.btn('Bewegungshilfe einschalten'));
  await f.click('Bewegungshilfe einschalten');
  await wait(()=>prompts===1);
  assert.equal(live,+grant);
  const before=document.querySelector('progress').value;
  f.move(3000);
  const rotate=(a,b,c)=>window.dispatchEvent(Object.assign(new window.Event('devicemotion'),{rotationRate:{alpha:a,beta:b,gamma:c}}));
  rotate(null,null,null);
  for(const rates of [[42,0,0],[0,42,0],[0,0,42]]){
    rotate(...rates);step(100);
    assert.equal(document.querySelector('dialog [role=status]').textContent.includes('Dreh'),grant);
    assert.equal(document.querySelector('progress').value,before);
    assert.equal(document.querySelector('[data-scan-exposure]').style.visibility,'hidden');
  }
  step(900);
  assert.doesNotMatch(document.querySelector('dialog [role=status]').textContent,/Dreh/);
  await f.click('Ansehen');assert.equal(live,0);
  await f.click('Weiter scannen');await active();
  assert.equal(prompts,1);
  assert.equal(live,+grant);
  f.expose('top');for(let i=0;i<6;i++)step();
  assert.ok(f.btn('Fertig'));
  await f.click('Abbrechen');await f.ready();
  assert.equal(live,0);assert.deepEqual(f.calls,['list']);
});

test('one and two measured corners outline only visible edges',()=>{
 const ctx=createCanvas(200,200).getContext('2d');
 const alpha=(x,y)=>ctx.getImageData(x,y,1,1).data[3];
 for(const right of [null,[0,175]]){
   ctx.clearRect(0,0,200,200);
   assert.ok(showEdges(ctx,{lines:[[0,30],right,null,[0,20]],quad:[[20,30],right&&[175,30],null,null]},200,200));
   assert.ok(alpha(20,155)&&alpha(140,30));
   assert.equal(!!alpha(175,160),!!right);
   assert.equal(alpha(100,110),0);
   assert.equal(alpha(20,10),0);
 }
});

for(const grant of [true,false])test('orientation fallback respects permission, wrap and gaps '+grant,async t=>{
  const f=setup('split');t.after(f.close);
  const {active,step}=controlledFrames(t);
  let prompts=0;
  window.DeviceMotionEvent=undefined;
  window.DeviceOrientationEvent={requestPermission:async()=>{prompts++;return grant?'granted':'denied';}};
  await f.click('Aufsatz live scannen');await active();
  for(let i=0;i<5;i++)step();
  const before=document.querySelector('progress').value;
  assert.equal(prompts,0);
  await f.click('Bewegungshilfe einschalten');
  await wait(()=>prompts===1);
  const rotate=(alpha,beta=0,gamma=0)=>window.dispatchEvent(Object.assign(new window.Event('deviceorientation'),{alpha,beta,gamma}));
  const cue=()=>document.querySelector('dialog [role=status]').textContent.includes('Dreh');
  f.move(3000);step(700);
  rotate(359.8);step(60);rotate(.2);step(80);
  assert.equal(cue(),false);
  for(const sample of [[6,0,0],[6,6,0],[6,6,6]]){
    rotate(...sample);step(80);
    assert.equal(cue(),grant);
    assert.equal(document.querySelector('progress').value,before);
  }
  step(1200);rotate(55);step(90);
  assert.equal(cue(),false);
  await f.click('Abbrechen');await f.ready();
  assert.deepEqual(f.calls,['list']);
});

test('the viewport stays inside a cropped sheet and clips at edges without inferring registration',()=>{
 const view=sheetView([600,0,-100,0,800,-100,0,0,1],300,400);
 assert.ok(view.inside);
 assert.equal(view.overlap,1);
 assert.equal(sheetView([300,0,150,0,400,0,0,0,1],300,400).overlap,.5);
 assert.equal(sheetView([300,0,301,0,400,0,0,0,1],300,400).overlap,0);
 assert.equal(sheetView([0,0,0,0,0,0,0,0,1],300,400),undefined);
 assert.equal(sheetView([300,0,0,0,400,0,-2,0,1],300,400),undefined);
});

test('resolution changes, rotation and a suspended tab retain the accepted half and require a fresh registration',async t=>{
  const f=setup('split');t.after(f.close);
  const {active,step}=controlledFrames(t);
  await f.click('Aufsatz live scannen');await active();
  const video=document.querySelector('dialog video'),bar=document.querySelector('dialog progress');
  const resize=(w,h)=>Object.defineProperties(video,{
    videoWidth:{value:w,configurable:true},videoHeight:{value:h,configurable:true}
  });
  for(let i=0;i<5;i++)step();
  const saved=bar.value;
  assert.ok(saved>3000&&saved<15645);
  f.move(3000);resize(1920,2560);step();
  assert.equal(bar.value,saved);
  assert.ok(f.btn('Ansehen'));
  assert.equal(document.querySelector('[data-scan-exposure]').style.visibility,'hidden');
  resize(2560,1920);step();step();
  assert.match(document.querySelector('dialog').textContent,/wieder hochkant/);
  assert.equal(bar.value,saved);
  resize(1536,2048);step();
  assert.equal(bar.value,saved);
  Object.defineProperty(document,'hidden',{value:true,configurable:true});
  document.dispatchEvent(new window.Event('visibilitychange'));
  assert.equal(f.stops(),1);
  assert.ok(f.btn('Weiter scannen'));
  Object.defineProperty(document,'hidden',{value:false,configurable:true});
  await f.click('Weiter scannen');await active();
  resize(1920,2560);step(30000);
  assert.equal(bar.value,saved);
  assert.ok(!f.btn('Fertig'));
  resize(1536,2048);f.move(0);f.expose('top');
  for(let i=0;i<7;i++)step();
  assert.ok(f.btn('Fertig'));assert.equal(bar.value,15645);
  assert.deepEqual(f.calls,['list']);
});

test('one frame cannot vote twice when the media clock advances without a new presentation',async t=>{
  const f=setup('pilot');t.after(f.close);
  let fn,now=1000;
  t.mock.method(performance,'now',()=>now);
  const video=window.HTMLVideoElement.prototype;
  video.requestVideoFrameCallback=callback=>{fn=callback;return 1;};
  video.cancelVideoFrameCallback=()=>{fn=null;};
  await f.click('Aufsatz live scannen');await wait(()=>fn);
  const step=(id,time)=>{now+=250;fn(now,{mediaTime:time,presentedFrames:id});};
  const progress=()=>document.querySelector('dialog progress').value;
  step(7,1);
  for(let i=0;i<5;i++)step(7,1+i/24);
  assert.equal(progress(),0);assert.ok(!f.btn('Fertig'));
  step(8,2);step(9,2);step(10,2);
  assert.equal(progress(),15645);
  assert.ok(f.btn('Fertig'));assert.deepEqual(f.calls,['list']);
});
