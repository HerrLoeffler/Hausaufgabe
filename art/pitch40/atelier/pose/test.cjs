/* Local verification without opening a browser. Real software rasterisation plus a WebGL command mock. */
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
let lib;try{lib=require('jsdom')}catch{lib=require('../../../math-classroom-learning-ux-20261016/tools/games/node_modules/jsdom')}
const input=fs.readFileSync(path.resolve(__dirname,'../output/GradeCrew-Figurenatelier.html'),'utf8');
const data=input.match(/<script id="data" type="application\/json">([^<]*)<\/script>/)[1];
const source=input.slice(input.lastIndexOf('<script>')+8,input.lastIndexOf('</script>'));
const shell=input.replace(data,'').replace(source,'');
A.ok(!/https?:\/\//.test(shell));A.ok(!source.includes('fetch('));
function test(software){
 let cb,frame,clock=0,count=0,drawCalls=0,selection=[],errors=[],vc=new lib.VirtualConsole();
 vc.on('jsdomError',e=>errors.push(String(e))).on('error',e=>errors.push(String(e)));
 let api=new Proxy({getProgramParameter:()=>1,getShaderParameter:()=>1,uniformMatrix4fv:(m,b,T)=>{A.ok(T.every(Number.isFinite));count++},drawElements:(m,c,i,k)=>{A.ok(c>0&&c%3===0&&k%4===0);drawCalls++}},{get:(x,k)=>x[k]||(()=>{})});
 let flat=new Proxy({createRadialGradient:()=>({addColorStop(){}}),createImageData:(width,height)=>({width,height,data:new Uint8ClampedArray(width*height*4)}),putImageData:f=>frame=f},{get:(x,k)=>x[k]||(()=>{})});
 let dom=new lib.JSDOM(shell,{runScripts:'outside-only',virtualConsole:vc});
 let w=dom.window,$=id=>w.document.getElementById(id);
 $('data').textContent=data;
 w.atob=s=>Buffer.from(s,'base64').toString('latin1');
 w.requestAnimationFrame=f=>cb=f;
 w.ResizeObserver=class{observe(){}};
 w.HTMLCanvasElement.prototype.getContext=function(k){if(k==='2d')return flat;return software?null:api};
 w.HTMLCanvasElement.prototype.getBoundingClientRect=()=>({width:512,height:512,left:0,top:0});
 w.HTMLMediaElement.prototype.play=async function(){this.onplay()};
 w.HTMLMediaElement.prototype.pause=function(){this.onpause()};
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true};
 w.HTMLDialogElement.prototype.close=function(){this.open=false};
 w.eval("const Math=window.Math;"+source+'\nwindow._qa={get:()=>({model,pose,actor,parts,effective,cam,line,clips,lip}),raster,draw,parsePose,makeStrip,drawStrip};');
 const {get,draw,raster}=w._qa;
 A.equal(typeof cb,'function');A.equal(get().clips.length,9);
 let tick=(t=.1)=>{clock+=t;cb(1000*clock)};
 $('idle').checked=false;$('idle').onchange();tick();
 let photos=(key,v)=>{
  if(!software)return;
  let coverage=0,xmin=frame.width,ymin=frame.height,xmax=0,ymax=0;
  for(let k=3;k<frame.data.length;k+=4)if(frame.data[k]){
   coverage++;let x=(k>>2)%frame.width,y=Math.floor((k>>2)/frame.width);
   xmin=Math.min(xmin,x);xmax=Math.max(xmax,x);ymin=Math.min(ymin,y);ymax=Math.max(ymax,y)
  }
  A.ok(coverage>10000);A.ok(xmin>0&&xmax<511&&ymin>0&&ymax<511,key+v+' clipped');
  if(process.env.POSE_QA)fs.writeFileSync(path.join(__dirname,key+'-'+v+'.rgba'),frame.data);
 };
 for(let btn of $('actors').children){
  btn.click();tick();let {actor,model}=get();
  A.equal(actor,btn.dataset.actor);A.ok($('joint').options.length>=20);
  photos(actor,0);
  if(software){
   let full=process.env.POSE_4K==='all'||process.env.POSE_4K===actor;
   let width=full?3840:384,height=full?2160:216,rows=full?135:27;
   let strip=w._qa.makeStrip(model,get().parts,1,width,height,rows);
   let result=Buffer.alloc(width*height*4),target=flat.createImageData(width,rows);
   for(let y=0;y<height;y+=rows){w._qa.drawStrip(strip,y,target);result.set(target.data,y*width*4)}
   let coverage=0,partial=0,first=height,last=0;
   for(let k=3;k<result.length;k+=4){
    if(result[k]===0)continue;
    let y=Math.floor((k>>2)/width);
    first=Math.min(first,y);last=Math.max(last,y);
    coverage++;if(result[k]<255)partial++
   }
   A.ok(coverage>width*height*.08);A.ok(partial>40);
   A.ok(first>=height*.027&&last<=height*.973);A.ok(last-first>height*.9);
   if(full)fs.writeFileSync(path.join(__dirname,actor+'-4k.rgba'),result);
   console.log(actor,width,height,'pixels',coverage,'partial alpha',partial)
  }
  let pick=raster(256,256);A.ok(pick);
  $('view').onpointerdown({pointerId:1,clientX:256,clientY:256});
  $('view').onpointerup({pointerId:1,clientX:256,clientY:256});A.equal($('joint').value,pick);
  let x=$('axes').querySelector('input');x.value=13;x.oninput();tick();
  A.equal(get().pose.bones[pick][0],13);$('jointReset').click();tick(.48);
  $('move').click();
  $('view').onpointerdown({pointerId:6,clientX:256,clientY:256});
  $('view').onpointermove({pointerId:6,clientX:278,clientY:263});
  $('view').onpointerup({pointerId:6,clientX:278,clientY:263});
  tick();A.equal(get().cam.yaw,0);A.ok(get().pose.bones[pick][2]!==0);
  $('orbit').click();$('reset').click();tick(.6);
  $('detail').click();tick();
  A.equal($('piece').options.length,model.part.length);
  $('move').click();
  $('view').onpointerdown({pointerId:6,clientX:256,clientY:256});
  $('view').onpointermove({pointerId:6,clientX:286,clientY:272});
  $('view').onpointerup({pointerId:6,clientX:286,clientY:272});
  let chosen=Number($('piece').value);
  let move=$('axes').querySelectorAll('input')[5];
  move.value=14;move.oninput();tick();
  let detail=get().pose.details[chosen];
  A.equal(detail.shift[2],.014);A.ok(detail.rotation[2]>0);A.equal(detail.name,model.part[chosen][0]);
  A.ok(get().parts['#'+chosen]);$('share').click();
  let json=$('code').value,corrupt=JSON.parse(json);corrupt.details[chosen].name='invalid';$('code').value=JSON.stringify(corrupt);
  $('apply').click();A.ok($('poses').open);$('code').value=json;$('apply').click();tick();
  A.equal(get().pose.details[chosen].shift[2],.014);
  $('detail').click();$('piece').value=String(chosen);$('piece').onchange();$('jointReset').click();tick();
  A.ok(!get().parts['#'+chosen]);$('orbit').click();$('reset').click();tick(.6);
  for(let [i,b] of Array.from($('gestures').children).entries()){
   b.click();tick([.69,.55,.31,.89][i]);photos(actor,i+1);
   A.ok(Object.values(get().parts).every(m=>m.every(Number.isFinite)));
   if(i===2){
    A.ok(get().effective.blink[0]>.7);
    $('hold').click();tick(2);
    A.ok(get().effective.blink[0]>.7);$('reset').click();tick()
   }
   tick(2)
  }
  $('view').onpointerdown({pointerId:2,clientX:4,clientY:18});
  $('view').onpointermove({pointerId:2,clientX:284,clientY:48});
  $('view').onpointerup({pointerId:2,clientX:284,clientY:48});
  tick();A.equal(get().cam.yaw,117.6);photos(actor,5);$('front').click();tick();
  $('zoomIn').click();tick();A.ok(get().cam.zoom>1);$('zoomOut').click();tick();
  $('pan').click();$('view').onpointerdown({pointerId:8,clientX:1,clientY:20});
  $('view').onpointermove({pointerId:8,clientX:51,clientY:40});
  $('view').onpointerup({pointerId:8,clientX:51,clientY:40});
  tick();A.equal(get().cam.pan[0],100/512);$('front').click();tick();
  $('view').onpointerdown({pointerId:8,clientX:100,clientY:100});
  $('view').onpointerdown({pointerId:9,clientX:200,clientY:100});
  $('view').onpointermove({pointerId:9,clientX:280,clientY:100});
  $('view').onpointerup({pointerId:9});$('view').onpointerup({pointerId:8});
  tick();A.equal(get().cam.zoom,1.8);$('front').click();tick();
  $('rate').value='0.75';$('rate').onchange();
  for(let op of $('line').options){
   $('line').value=op.value;$('line').onchange();let {line,lip}=get();
   A.equal($('clip').playbackRate,.75);A.equal($('wave').children.length,38);
   A.equal(line.speaker,actor);let wav=Buffer.from(line.wav,'base64');
   A.equal(wav.readUInt32LE(24),48000);A.equal(wav.length-44,Math.round(line.duration*48000)*2);
   A.equal(lip[actor].length,1200);
   let a=Math.ceil(line.start*30),b=Math.floor((line.start+line.duration)*30);
   let peak=Math.max(...lip[actor].slice(a,b)),k=lip[actor].indexOf(peak,a);
   A.ok(peak>.25);$('play').click();$('seek').value=(k/30-line.start);
   $('seek').oninput();tick(.12);A.ok(Math.abs(get().effective.talk-peak)<.01);
   if(op=== $('line').options[0])photos(actor,6);
   $('share').click();let snapshot=$('code').value;A.ok(JSON.parse(snapshot).talk>.25);
   if(process.env.POSE_VERGLEICH&&software&&op===$('line').options[0])fs.writeFileSync(path.join(__dirname,'..','proof','schnitt-'+actor+'.json'),snapshot);
   $('code').value='invalid JSON';$('apply').click();A.ok($('notice').textContent);
   $('code').value=snapshot;$('apply').click();tick();
   A.ok(!$('poses').open);A.equal(get().actor,actor);A.ok(Math.abs(get().effective.talk-peak)<.01);
   $('reset').click();tick()
  }
  selection.push([actor,model.pos.length/3,model.ind.length/3,Object.keys(model.p).length,model.part.length,pick].join(' '))
 }
 if(!software){A.equal(count,drawCalls);A.ok(count>1000)}
 A.deepEqual(errors,[]);console.log(software?'Software z-buffer':'WebGL draw mock',drawCalls,selection.join(' | '));dom.window.close()
}
test(false);test(true);
