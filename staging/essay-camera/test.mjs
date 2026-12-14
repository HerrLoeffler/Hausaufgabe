import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {inspect,stability,similar} from './essay-camera.mjs';
const {JSDOM}=createRequire(import.meta.url)(process.env.JSDOM_PATH||'jsdom');
function sample({x=46,y=44,w=292,h=420,light=232,background=58,blank=false,covered=false}={}){
  const width=384,height=512,data=new Uint8ClampedArray(width*height*4);
  for(let j=0;j<height;j++)for(let i=0;i<width;i++){
    const paper=i>=x&&i<x+w&&j>=y&&j<y+h&&!(covered&&i<x+55&&j<y+55);
    const ink=!blank&&i>x+26&&i<x+w-30&&(j-y)%21<3&&j>y+40&&j<y+h-40;
    const k=4*(j*width+i);data.fill(paper?ink?70:light:background,k,k+3);
  }
  return {data,width,height};
}
const frame=inspect(sample());
test('single page',()=>assert.ok(frame.box));
for(const [name,opts] of Object.entries({dark:{light:90},clipped:{y:-15},blank:{blank:true},corner:{covered:true},lowContrast:{background:225},small:{w:122,h:171},spread:{w:330,h:295}})){
  test(name,()=>assert.ok(inspect(sample(opts)).hint));
}
test('motion, interruption, duplicate',()=>{
  const hold=stability();
  assert.equal(hold(frame,0),1);
  assert.equal(hold(frame,260),2);
  assert.equal(hold(inspect(sample({x:58})),440),1);
  assert.equal(hold({},650),0);
  for(let i=0;i<6;i++)assert.equal(hold(frame,900+i*180),i+1);
  assert.ok(similar(frame.signature,frame.signature));
});
const wait=async cond=>{
  for(let i=0;i<220;i++){
    if(cond())return;
    await new Promise(resolve=>setTimeout(resolve,15));
  }
  throw Error('Timeout: '+document.body.textContent.slice(0,350));
};
for(const dir of process.argv.slice(2)){
 test(dir+': camera to original, correction and confirmed answer',async()=>{
  const dom=new JSDOM('<main></main><textarea></textarea>',{pretendToBeVisual:true,url:'https://example.invalid'});
  const win=dom.window;
  for(const key of ['window','document','navigator','Event','HTMLDialogElement','FileReader'])Object.defineProperty(globalThis,key,{value:win[key],configurable:true,writable:true});
  // FileReader bridge for Node File.
  globalThis.FileReader=class{async readAsDataURL(f){this.result='data:image/jpeg;base64,'+Buffer.from(await f.arrayBuffer()).toString('base64');this.onload()}};
  win.HTMLDialogElement.prototype.showModal=function(){this.open=true};
  Object.defineProperties(win.HTMLVideoElement.prototype,{videoWidth:{get:()=>1536},videoHeight:{get:()=>2048},readyState:{get:()=>4},currentTime:{get:()=>performance.now()/1000}});
  let currentStream;
  win.HTMLVideoElement.prototype.play=async function(){
    assert.ok(currentStream && this.srcObject===currentStream,'A real preview needs the current MediaStream');
  };
  let stops=0,opens=0;
  navigator.mediaDevices={getUserMedia:async()=>{
    opens++;const track={stop(){stops++}};
    return currentStream={getTracks:()=>[track],getVideoTracks:()=>[track]};
  }};
  win.HTMLCanvasElement.prototype.getContext=()=>({drawImage(){},getImageData:()=>sample()});
  win.HTMLCanvasElement.prototype.toBlob=fn=>fn(new Blob(['page'+opens],{type:'image/jpeg'}));
  const {mountScan}=await import('./'+dir+'/scan/scan-ui.mjs');
  const host=document.querySelector('main'),answer=document.querySelector('textarea');
  const state={revision:0,mode:'correct',pages:[]},calls=[];
  async function call(data){
    calls.push(data.action);
    if(data.action==='list')return structuredClone(state);
    if(data.action==='add'){
      assert.equal(data.expectedRevision,state.revision);
      assert.equal(data.page,++state.revision);
      const captureId='page'+state.revision,sha256=createHash('sha256').update(Buffer.from(data.original,'base64')).digest('hex');
      state.pages.push({captureId,original:{sha256},state:'prepared'});
      return {captureId};
    }
    if(data.action==='original')return {base64:btoa('image'),contentType:'image/jpeg'};
    if(data.action==='recognize'){
      assert.equal(data.consent,true);
      state.pages.find(p=>p.captureId===data.captureId).firstTranscript={lines:[{text:'Der Wald'},{text:''},{text:'Ich wahr da.',uncertain:true}]};
      return;
    }
    if(data.action==='confirm'){
      return state.confirmation={revision:'a'.repeat(64),sourceRevision:state.revision,pageOrder:state.pages.map(p=>p.captureId),pages:data.texts.map((text,i)=>({captureId:state.pages[i].captureId,text})),text:data.texts.join('\n\n')};
    }
    throw Error(data.action);
  }
  const btn=t=>[...document.querySelectorAll('button')].find(x=>x.textContent===t);
  const click=async t=>{await wait(()=>btn(t));btn(t).click()};
  const ready=()=>wait(()=>!host.querySelector('[aria-busy]'));
  const dispose=mountScan(host,{call,answer});
  await click('Handschrift erfassen');await ready();
  await click('Aufsatz live scannen');await wait(()=>btn('Noch mal'));
  assert.equal(stops,1);assert.deepEqual(calls,['list']);
  await click('Noch mal');await click('Speichern & nächste Seite');
  await click('Es ist eine andere Seite');await click('Seite speichern');await ready();
  assert.equal(state.pages.length,2);assert.ok(!calls.includes('recognize'));
  await click('Texterkennung für diese Seite starten');await ready();
  await click('Original ansehen');await ready();await click('Foto vergrößern');
  const field=host.querySelector('textarea');assert.equal(field.value,'Der Wald\n\nIch wahr da.');
  assert.equal(field.getAttribute('autocorrect'),'off');
  field.value='Der Wald\n\nIch wahr dort.';field.dispatchEvent(new Event('input'));
  await click('1');await click('Texterkennung für diese Seite starten');await ready();
  await click('Abschrift bestätigen');await ready();
  assert.equal(answer.value,'Der Wald\n\nIch wahr da.\n\nDer Wald\n\nIch wahr dort.');
  await click('Nächste Seite scannen');await wait(()=>opens===4);dispose();await wait(()=>stops===4);
  assert.equal(document.querySelector('dialog'),null);
  assert.equal(calls.filter(x=>x==='add').length,2);
  const cleanup=mountScan(host,{call,teacher:true});
  assert.ok(!btn('Aufsatz live scannen'));cleanup();win.close();
 });
}
