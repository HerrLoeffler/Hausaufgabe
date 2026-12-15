import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {scanPage} from './live-camera.mjs';

const require=createRequire(import.meta.url);
const {JSDOM}=require(process.env.JSDOM_PATH||'jsdom');

const wait=async condition=>{
  for(let i=0;i<80;i++){
    if(condition())return;
    await new Promise(resolve=>setTimeout(resolve,20));
  }
  throw Error('timeout '+document.body.textContent);
};

function setup(waitForFirstFrame=false){
  const dom=new JSDOM('<body></body>',{pretendToBeVisual:true,url:'https://gradecrew-staging-2026.web.app/'});
  const win=dom.window;
  for(const key of ['window','document','navigator','HTMLDialogElement','DOMException'])
    Object.defineProperty(globalThis,key,{value:win[key],configurable:true,writable:true});
  win.HTMLDialogElement.prototype.showModal=function(){this.open=true;};
  let presented=0,stops=0,frameReady=!waitForFirstFrame;
  Object.defineProperties(win.HTMLVideoElement.prototype,{
    videoWidth:{get:()=>768},videoHeight:{get:()=>1024},readyState:{get:()=>4},currentTime:{get:()=>presented/24}
  });
  win.HTMLVideoElement.prototype.play=async()=>{};
  win.HTMLVideoElement.prototype.requestVideoFrameCallback=fn=>setTimeout(()=>{
    frameReady=true;
    fn(performance.now(),{mediaTime:0,presentedFrames:++presented});
  },25);
  win.HTMLVideoElement.prototype.cancelVideoFrameCallback=id=>clearTimeout(id);
  const track={stop(){stops++;}};
  Object.defineProperty(navigator,'mediaDevices',{value:{getUserMedia:async()=>({
    getTracks:()=>[track],getVideoTracks:()=>[track]
  })},configurable:true});
  const contexts=new WeakMap();
  win.HTMLCanvasElement.prototype.getContext=function(){
    if(contexts.has(this))return contexts.get(this);
    const canvas=this,context={
      drawImage(source){
        if(source instanceof win.HTMLVideoElement&&!frameReady)
          throw new win.DOMException('No composited frame','InvalidStateError');
      },
      getImageData(_x,_y,width,height){return {width,height,data:new Uint8ClampedArray(width*height*4)};},
      createImageData(width,height){return {width,height,data:new Uint8ClampedArray(width*height*4)};},
      putImageData(){},clearRect(){},save(){},restore(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},stroke(){},
      canvas
    };
    contexts.set(this,context);return context;
  };
  return {dom,track,stops:()=>stops};
}

for(const waitForFirstFrame of [false,true])test(
  waitForFirstFrame?'Safari waits for a composited first frame':'Safari live stream advances when mediaTime stays zero',
  async()=>{
    const env=setup(waitForFirstFrame),abort=new AbortController();
    const result=scanPage({number:1,signal:abort.signal,practice:true});
    await wait(()=>Number(document.querySelector('[data-scan-stats]')?.textContent.match(/(\d+) geprüft/)?.[1]||0)>3);
    assert.ok(document.querySelector('dialog'));
    assert.equal(document.querySelector('[data-scan-stats]').dataset.scanError,undefined);
    abort.abort();
    assert.equal(await result,null);
    assert.equal(env.stops(),1);
    env.dom.window.close();
  }
);

for(const blocked of [true,false])test('copy without clipboard access offers a local selectable report '+blocked,async t=>{
  const {dom,stops}=setup(),abort=new AbortController();
  t.after(()=>{abort.abort();dom.window.close();});
  if(blocked)Object.defineProperty(navigator,'clipboard',{value:{writeText:async()=>{throw Error('private-error');}}});
  const result=scanPage({number:1,signal:abort.signal,practice:true});
  await wait(()=>/LIVE/.test(document.body.textContent));
  const info=document.querySelector('dialog details');
  info.open=true;
  const report=info.querySelector('textarea');
  assert.ok(report.hidden);
  info.querySelector('button').click();
  await wait(()=>!report.hidden);
  assert.ok(report.readOnly);
  assert.match(report.value,/GradeCrew · Scan 9\.1/);
  assert.doesNotMatch(report.value,/private-error|https|gradecrew-staging/);
  assert.equal(report.selectionEnd,report.value.length);
  assert.equal(stops(),0);
  abort.abort();assert.equal(await result,null);
});

for(const mode of ['continuous','blocked','automatic'])test('camera focus: '+mode,async t=>{
  const {dom,track}=setup(),abort=new AbortController();
  t.after(()=>{abort.abort();dom.window.close();});
  let applied=0,focus='manual';
  if(mode!=='automatic'){
    track.getCapabilities=()=>({focusMode:['manual','continuous']});
    track.getSettings=()=>({focusMode:focus});
    track.applyConstraints=async c=>{
      applied++;
      if(mode==='blocked')throw Error('device busy');
      focus=c.advanced[0].focusMode;
    };
  }
  const result=scanPage({number:1,signal:abort.signal,practice:true});
  await wait(()=>/\d+ geprüft/.test(document.body.textContent));
  assert.equal(applied,mode==='automatic'?0:1);
  if(mode==='continuous')assert.equal(focus,'continuous');
  assert.ok(document.querySelector('dialog'));
  abort.abort();assert.equal(await result,null);
});

test('a paused camera resumes even when the first play retry is rejected',async t=>{
  const {dom,stops}=setup(),abort=new AbortController(),win=dom.window;
  t.after(()=>{abort.abort();win.close();});
  const video=win.HTMLVideoElement.prototype;
  let now=1000,plays=0,paused=false,frames=0;
  t.mock.method(performance,'now',()=>now);
  t.mock.timers.enable({apis:['setTimeout']});
  Object.defineProperty(video,'paused',{get:()=>paused});
  video.play=async()=>{
    if(++plays===2)throw new win.DOMException('temporary interruption','AbortError');
    paused=false;
  };
  video.requestVideoFrameCallback=fn=>setTimeout(()=>{
    if(!paused)fn(now,{mediaTime:0,presentedFrames:++frames});
  },25);
  const result=scanPage({number:1,signal:abort.signal,practice:true});
  const advance=async ms=>{
    for(let i=0;i<ms;i+=50){
      now+=50;t.mock.timers.tick(50);
      await Promise.resolve();await Promise.resolve();
    }
  };
  await advance(500);
  assert.ok(frames>2);assert.equal(plays,1);
  paused=true;
  const before=frames;
  await advance(6000);
  assert.equal(plays,3,'retry a transient rejection without reopening the camera');
  assert.ok(frames>before);
  assert.match(document.querySelector('[data-scan-stats]').textContent,/LIVE/);
  assert.equal(stops(),0);
  abort.abort();assert.equal(await result,null);assert.equal(stops(),1);
  const end=frames;
  await advance(1500);
  assert.equal(frames,end);assert.equal(plays,3);
});

test('a changing image restarts stalled callbacks with a frozen clock, a still does not count again', async t=>{
  const {dom}=setup(),abort=new AbortController(),win=dom.window;
  t.after(()=>{abort.abort();win.close();});
  win.HTMLVideoElement.prototype.requestVideoFrameCallback=()=>1234;
  const original=win.HTMLCanvasElement.prototype.getContext;
  let level=30;
  win.HTMLCanvasElement.prototype.getContext=function(){
    const ctx=original.call(this);
    ctx.getImageData=(_x,_y,width,height)=>({width,height,data:new Uint8ClampedArray(width*height*4).fill(level)});
    return ctx;
  };
  const result=scanPage({number:1,signal:abort.signal,practice:true});
  const n=()=>Number(document.querySelector('[data-scan-stats]')?.textContent.match(/(\d+) geprüft/)?.[1]||0);
  await wait(()=>n()===1);
  await new Promise(resolve=>setTimeout(resolve,560));
  assert.ok(n()<=1);
  level=130;
  await wait(()=>n()>=2);
  abort.abort();assert.equal(await result,null);
});
