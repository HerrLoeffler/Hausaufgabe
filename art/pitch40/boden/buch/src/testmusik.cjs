/* node testmusik.cjs [path/to/GradeCrew-Regiepult.html]
   Checks the inline script against a deterministic media clock. No browser, decoder or network. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),A=require('node:assert/strict');
let lib;try{lib=require('jsdom')}catch{lib=require('../../../../math-classroom-learning-ux-20261016/tools/games/node_modules/jsdom')}
const {JSDOM,VirtualConsole}=lib;
const read=p=>fs.readFileSync(path.resolve(__dirname,p),'utf8');
const embedded=Boolean(process.argv[2]);
const template=embedded?fs.readFileSync(process.argv[2],'utf8'):read('pult.html');
const patt=/<script type="application\/json" id="data">([\s\S]*?)<\/script>/;
const data=JSON.parse(patt.exec(embedded?template:read('../../../regie/output/GradeCrew-Regiepult.html'))[1]);
const tiny='data:image/jpeg;base64,QUJD';
data.seconds.forEach((s,i)=>s.image=tiny+String(i).padStart(4,'0'));
A.match(template,/media-src data:/);A.match(template,/Bildfolge · keine Filmwiedergabe/);
A.match(template,/Regiebuch · V3\.1/);A.equal(data.seconds.length,40);A.equal(data.frames.length,1200);
for(const [id,key] of Object.entries({mix:'MIX',score:'SCORE',foley:'FOLEY',model:'MODELL'})){
 const src=new RegExp('id="'+id+'".*?src="([^"]+)"').exec(template)[1];
 if(embedded){
  A.match(src,id==='model'?/^data:image\/jpeg;base64,/:/^data:audio\/(mp4|m4a|x-m4a|aac);base64,/);
  A.ok(src.length>10000);
 }else A.equal(src,'__'+key+'__');
}
const source=template.replace(patt,()=>'<script type="application/json" id="data">'+JSON.stringify(data).replaceAll('<','\\u003c')+'</script>')
 .replace(/src="(?:data:image\/[^"]+|__MARKE__|__MODELL__)"/g,'src="'+tiny+'"')
 .replace(/src="(?:data:audio\/[^"]+|__MIX__|__SCORE__|__FOLEY__)"/g,'src="data:audio/mp4;base64,QUJD"');
const errors=[],starts=[],active=new Set(),tasks=new Map();
const key='gc-design-05.1200f.ich-uebernehme.V3.notes.1';
const vc=new VirtualConsole();vc.on('jsdomError',ev=>errors.push(String(ev)));
let serial=0,now=0,refuse=false;
const d=new JSDOM(source,{runScripts:'dangerously',url:'https://example.invalid/',virtualConsole:vc,beforeParse(w){
 w.localStorage.setItem(key,JSON.stringify({682:'Notiz aus V3'}));
 w.matchMedia=()=>({matches:false});
 w.performance.now=()=>now;
 w.requestAnimationFrame=cb=>{tasks.set(++serial,cb);return serial};
 w.cancelAnimationFrame=token=>tasks.delete(token);
 const media=w.HTMLMediaElement.prototype;
 Object.defineProperty(media,'paused',{get(){return !active.has(this.id)}});
 media.play=function(){
  starts.push(this.id);
  if(refuse)return Promise.reject(Error('Test'));
  active.add(this.id);A.equal(active.size,1);return Promise.resolve();
 };
 media.pause=function(){active.delete(this.id);this.dispatchEvent(new w.Event('pause'))};
}});
const w=d.window,$=id=>w.document.getElementById(id);
const change=(id,value,event='change')=>{$(id).value=value;$(id).dispatchEvent(new w.Event(event))};
const scrub=f=>change('range',f,'input'),select=t=>change('track',t),play=()=>$('play').click();
const step=()=>{A.equal(tasks.size,1);const [id,cb]=tasks.entries().next().value;tasks.delete(id);cb(now)};
const frame=()=>Number($('number').value);
const checkActive=t=>A.deepEqual([...active],t?[t]:[]);
const at=(t,n)=>A.ok(Math.abs($(t).currentTime-n)<1e-6);
async function test(){
 A.deepEqual(errors,[]);A.equal(tasks.size,0);A.equal(starts.length,0);A.equal(frame(),1);
 A.equal($('count').textContent,'1');A.equal($('track').value,'mix');
 play();A.equal(starts[0],'mix');checkActive('mix');
 for(let n=1;n<=1200;n++){
  $('mix').currentTime=(n-1)/30;step();
  const cue=data.dialogue.find(k=>n>=k.start&&n<=k.end),i=Math.floor((n-1)/30);
  A.equal(frame(),n);A.equal(+$('range').value,n);
  A.equal($('sheet').src,data.seconds[i].image);
  A.equal($('title').textContent,data.seconds[i].title);
  A.equal($('speaker').textContent,cue?cue.who+(cue.off?' · Off':''):'');
  A.equal($('captionText').textContent,cue?cue.text:'Geplanter Dialog · ohne Sprachaufnahme');
 }
 $('mix').currentTime=40;step();A.equal(frame(),1200);A.equal(tasks.size,0);checkActive();
 A.match($('play').title,/vorn/);play();at('mix',0);A.equal(frame(),1);
 scrub(616);at('mix',20.5);$('mix').currentTime=20.506;select('score');checkActive('score');at('score',20.506);
 select('foley');checkActive('foley');at('foley',20.506);
 select('silent');checkActive();now+=1000;step();A.equal(frame(),646);
 select('score');at('score',21.506);checkActive('score');
 $('notesTab').click();checkActive();A.equal(tasks.size,0);A.equal(frame(),646);
 change('comment','Zeile 2','input');scrub(682);A.equal($('comment').value,'Notiz aus V3');
 A.deepEqual(JSON.parse(w.localStorage.getItem(key)),{646:'Zeile 2',682:'Notiz aus V3'});
 play();checkActive('score');at('score',681/30);
 $('showModel').click();checkActive();A.ok($('modelViewer').hasAttribute('open'));
 A.equal($('downloadModel').href,$('model').src);A.match($('downloadModel').download,/4K\.jpg$/);
 $('zoom').click();A.ok($('detail').classList.contains('zoomed'));$('zoom').click();
 A.ok(!$('detail').classList.contains('zoomed'));$('closeModel').click();
 A.ok(!$('modelViewer').hasAttribute('open'));A.equal(frame(),682);
 play();$('mode').click();checkActive();A.ok($('sheet').hidden);play();A.ok(!$('sheet').hidden);
 $('back').click();checkActive();A.equal(frame(),681);
 refuse=true;play();refuse=false;select('mix');await new Promise(setImmediate);checkActive('mix');A.ok($('soundAlert').hidden);
 play();refuse=true;play();await new Promise(setImmediate);checkActive();A.ok(!$('soundAlert').hidden);
 select('silent');play();now+=41000;step();A.equal(frame(),1200);A.equal(tasks.size,0);
 A.deepEqual(errors,[]);w.close();
 console.log('PASS '+(embedded?'embedded data':'fixture')+' | 1200 caption and board frames, track sync, scrubbing, pause, replay, V3 notes, 4K controls, failed/pending play. jsdom with simulated clocks. No AV decoding or visual browser check.');
}
test().catch(e=>{console.error(e);w.close();process.exitCode=1});
