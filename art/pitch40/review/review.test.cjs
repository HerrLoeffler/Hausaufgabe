const assert=require('node:assert/strict'),fs=require('node:fs');
let jsdom;try{jsdom=require('jsdom')}catch{jsdom=require('../../math-classroom-learning-ux-20261016/tools/games/node_modules/jsdom')}
const {JSDOM,VirtualConsole}=jsdom;
let raw=fs.readFileSync(process.argv[2]||'template.html','utf-8'),messages=[],storage,pass=0,problems=[],needConfirm=true;
let existing=!raw.includes('__VIDEO_DATA__');
if(existing){
 // Inspect the entire embedded web stream, but keep mocked DOM copies small.
 const hash=require('node:crypto').createHash('sha256');
 const tag='data:video/mp4;base64,',pos=raw.indexOf(tag)+tag.length,stop=raw.indexOf('<',pos);
 assert.ok(pos>=tag.length && stop>pos);
 for(let i=pos;i<stop;i+=65536)hash.update(Buffer.from(raw.slice(i,Math.min(stop,i+65536)),'base64'));
 const id=hash.digest('hex').slice(0,12);
 assert.ok(raw.includes("const cutId='"+id+"';"),'Embedded video fingerprint');
 console.log('Verified embedded preview, cut',id);
 raw=raw.slice(0,pos)+'AABBCCDD'+raw.slice(stop);
}
if(!existing){
 for(const name of ['BRAND_DATA','VIDEO_DATA',...Array.from({length:12},(_,i)=>'THUMB'+i)])assert.equal(raw.split('__'+name+'__').length,2);
 raw=raw.replace('__VIDEO_DATA__','data:video/mp4;base64,AABBCCDD');
}
function start(data){
 const c=new VirtualConsole();c.on('jsdomError',e=>problems.push(e.message));
 let sizes=[],url=0,files=[],tracks=[];
 const dom=new JSDOM(raw,{url:'https://demo.invalid/',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:c,beforeParse(w){
 w.URL.createObjectURL=b=>{sizes.push(b.size);files.push(b);return 'blob:test-'+(++url)};
 w.HTMLAnchorElement.prototype.click=function(){};
 w.VTTCue=class {constructor(startTime,endTime,text){Object.assign(this,{startTime,endTime,text})}};
 w.HTMLMediaElement.prototype.addTextTrack=function(kind,label,lang){const t={kind,label,lang,mode:'disabled',cues:[],addCue(c){this.cues.push(c)}};tracks.push(t);return t};
 w.URL.revokeObjectURL=()=>{};
 w.confirm=()=>needConfirm;
 Object.defineProperty(w.HTMLMediaElement.prototype,'paused',{get(){return !this.playing}});
 w.HTMLMediaElement.prototype.pause=function(){if(this.playing){this.playing=false;this.dispatchEvent(new w.Event('pause'))}};
 w.HTMLMediaElement.prototype.play=function(){this.playing=true;this.dispatchEvent(new w.Event('play'));return Promise.resolve()};
 w.HTMLDialogElement.prototype.showModal=function(){this.setAttribute('open','')};
 w.HTMLDialogElement.prototype.close=function(){this.removeAttribute('open')};
 w.navigator.clipboard={writeText:s=>{messages.push(s);return Promise.resolve()}};
 if(data)w.localStorage.setItem('gradecrew.pitch40.v2',data);
 }});
 const w=dom.window,d=w.document,$=sel=>d.querySelector(sel),get=id=>d.getElementById(id);
 assert.deepEqual(problems,[]);assert.ok(sizes[0]>0);console.log('Blob',sizes[0]);
 return {w,d,$,get,tracks,files,shot:()=>JSON.parse(w.localStorage.getItem('gradecrew.pitch40.v2')),poke:(id,value)=>{get(id).value=value;get(id).dispatchEvent(new w.Event('input'))}}
}
(async()=>{
 let {w,d,$,get,shot,poke,tracks,files}=start();let media=get('film');
 assert.equal(d.querySelectorAll('.scene').length,12);
 assert.equal(get('copy').disabled,true);
 assert.equal(get('time').textContent,'00:00,000');assert.equal(get('reader').hidden,true);
 get('play').click();assert.equal(media.paused,false);
 get('loop').click();assert.equal(get('loop').getAttribute('aria-pressed'),'true');
 media.currentTime=3.6;media.dispatchEvent(new w.Event('timeupdate'));assert.equal(media.currentTime,0);
 get('loop').click();get('play').click();assert.ok(media.paused);pass+=4;
 const clicks=[2, 4.9, 8.95, 11.5, 17.68, 20.25, 22, 25.55, 28.5, 31.18, 35.6, 39.05];
 d.querySelectorAll('.scene').forEach((e,i)=>{e.click();assert.equal(Math.floor(media.currentTime*30),Math.round(clicks[i]*30));assert.equal(e.getAttribute('aria-pressed'),'true')});pass+=24;
 const cuts=[105,180,300,420,570,630,690,780,870,960,1110];
 const buttons=[...d.querySelectorAll('.scene')];
 for(const [i,n] of cuts.entries()){
   poke('seek',n-1);assert.equal(buttons[i].getAttribute('aria-pressed'),'true');
   poke('seek',n);assert.equal(buttons[i+1].getAttribute('aria-pressed'),'true');
   pass+=2;
 }
 poke('seek',454);assert.equal(get('time').textContent,'00:15,133');get('forward').click();assert.equal(get('time').textContent,'00:15,167');
 get('back').click();get('viewer').getBoundingClientRect=()=>({left:0,top:0,width:1600,height:900});
 media.dispatchEvent(new w.MouseEvent('click',{clientX:650,clientY:280}));
 assert.equal(get('unpin').hidden,false);poke('comment','Antwort etwas länger zeigen');get('add').click();
 assert.match(get('toast').textContent,/Für ChatGPT kopieren/);assert.equal(shot().duration,40);assert.equal(w.localStorage.getItem('gradecrew.pitch30.v1'),null);pass+=3;
 assert.equal(shot().notes[0].frame,454);assert.equal(shot().notes[0].pin.x,.40625);assert.equal(get('count').textContent,'1');assert.equal(get('pins').children.length,1);pass+=6;
 $('.pin').click();assert.equal(get('editing').textContent,'Bearbeiten');
 poke('comment','Antwort <b>länger</b> zeigen');get('add').click();assert.equal($('.noteContent').children.length,0);assert.equal(shot().notes.length,1);pass+=3;
 get('magnify').click();poke('zoom',140);assert.equal(shot().zooms[4].z,1.4);
 media.dispatchEvent(new w.MouseEvent('click',{clientX:600,clientY:400}));assert.equal(get('zoomChip').hidden,false);
 get('doneZoom').click();assert.equal(get('count').textContent,'2');pass+=3;
 poke('seek',4);assert.equal(get('zoomChip').hidden,true);poke('comment','Intro kürzen');await get('copy').onclick();
 assert.match(messages[0],/40-sekündigen GradeCrew-Pitchfilm V2/);assert.ok(messages[0].includes('Schulglocke (00:00–00:03,5)'));assert.ok(messages[0].includes('Emmi (00:14–00:19)'));pass+=3;
 assert.equal(messages.length,1);assert.ok(messages[0].includes('Bild 455 von 1200'));assert.ok(messages[0].includes('Zoomwunsch'));assert.ok(messages[0].indexOf('Intro kürzen')<messages[0].indexOf('Antwort'));pass+=5;
 if(existing){
   media.dispatchEvent(new w.Event('loadedmetadata'));
   assert.equal(tracks.length,1);assert.equal(tracks[0].lang,'de');
   assert.equal(tracks[0].cues.length,3);assert.match(tracks[0].cues[0].text,/Remy/);
   get('subtitle').click();assert.equal(tracks[0].mode,'showing');assert.equal(get('subtitle').getAttribute('aria-pressed'),'true');
   poke('seek',Math.ceil(tracks[0].cues[1].startTime*30));assert.equal(tracks[0].mode,'disabled');assert.match(get('captionText').textContent,/Emmi/);assert.ok(!get('captionText').hidden);
   get('subtitle').click();assert.equal(get('captionText').hidden,true);pass+=10;
   assert.equal(get('reader').hidden,true);
   const lastText=()=>new Promise((resolve,reject)=>{const reader=new w.FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error);reader.readAsText(files.at(-1))});
   get('options').click();get('downloadText').click();const txt=await lastText();assert.equal(txt,messages[0]);
   get('options').click();get('download').click();const doc=JSON.parse(await lastText());assert.deepEqual(doc,shot());
   const tricky='Überarbeiten & öffnen <Notiz> „🙂“';poke('comment',tricky);get('add').click();
   get('options').click();get('shareDocument').click();const copied=await lastText();
   assert.ok(copied.startsWith('<!doctype html>'));assert.equal(copied.split('id="source"').length,2);
   assert.equal(copied.split('id="boot"').length,2);assert.equal(copied.split('id="review"').length,2);
   const original=raw;raw=copied;const copy=start();raw=original;
   assert.equal(copy.get('count').textContent,'4');assert.ok(copy.get('items').textContent.includes(tricky));
   assert.equal(copy.files[0].size,files[0].size);
   assert.equal(copy.d.querySelectorAll('.scene').length,12);
   copy.w.close();pass+=11;
   [...d.querySelectorAll('li')].find(row=>row.textContent.includes(tricky)).querySelector('[title="Notiz löschen"]').click();
 }
 storage=w.localStorage.getItem('gradecrew.pitch40.v2');w.close();
 ({w,d,$,get,shot,poke}=start(storage));assert.equal(get('count').textContent,'3');pass++;
 get('options').click();assert.ok(get('archive').open);
 $('button[data-close]').click();assert.ok(!get('archive').open);
 $('[title="Notiz löschen"]').click();assert.equal(get('count').textContent,'2');pass+=3;
 delete w.navigator.clipboard;await get('copy').onclick();assert.ok(get('manual').open);assert.ok(get('handoff').value.includes('00:15,133'));get('manual').close();pass+=2;
 async function load(t){Object.defineProperty(get('import'),'files',{value:[{size:t.length,text:()=>Promise.resolve(t)}],configurable:true});await get('import').onchange({target:get('import')})}
 await load(storage);assert.equal(get('count').textContent,'3');await load(storage);assert.equal(get('count').textContent,'3');await load('{"project":"other"}');assert.equal(get('count').textContent,'3');assert.ok(get('toast').textContent.includes('JSON'));
 pass+=4;
 poke('seek',1200);assert.equal(get('time').textContent,'00:39,967');
 get('play').click();get('comment').focus();assert.ok(get('film').paused);get('cancel').click();
 pass+=2;
 assert.deepEqual(problems,[]);
 console.log('PASS',pass,'DOM checks with mocked media, clipboard, dialog, and blob URLs');w.close()
})().catch(err=>{console.error(err,problems);process.exit(1)})
