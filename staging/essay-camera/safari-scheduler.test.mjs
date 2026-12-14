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
  return {dom,stops:()=>stops};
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
