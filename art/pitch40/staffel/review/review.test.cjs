const assert=require('node:assert/strict'),fs=require('node:fs');
let jsdom;try{jsdom=require('jsdom')}catch{jsdom=require('../../../math-classroom-learning-ux-20261016/tools/games/node_modules/jsdom')}
const {JSDOM,VirtualConsole}=jsdom;
let raw=fs.readFileSync(process.argv[2]||'template.html','utf-8'),messages=[],storage,pass=0,problems=[],needConfirm=true;
let store='';
let existing=!raw.includes('__VIDEO_DATA__');
if(existing){
 // Inspect the entire embedded web stream, but keep mocked DOM copies small.
 const hash=require('node:crypto').createHash('sha256');
 const tag='data:video/mp4;base64,',pos=raw.indexOf(tag)+tag.length,stop=raw.indexOf('<',pos);
 assert.ok(pos>=tag.length && stop>pos);
 for(let i=pos;i<stop;i+=65536)hash.update(Buffer.from(raw.slice(i,Math.min(stop,i+65536)),'base64'));
 const id=hash.digest('hex').slice(0,12);
 assert.ok(raw.includes("const cutId='"+id+"';"),'Embedded video fingerprint');
 store='gradecrew.staffel40.v1.'+id;console.log('Verified embedded preview, cut',id);
 raw=raw.slice(0,pos)+'AABBCCDD'+raw.slice(stop);
}
if(!existing)throw Error('Aufruf mit der erzeugten HTML-Datei.');
const starts=[1,166,211,316,361,511,556,721,841,916,961,1126];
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
 if(data)w.localStorage.setItem(store,data);
 }});
 const w=dom.window,d=w.document,$=sel=>d.querySelector(sel),get=id=>d.getElementById(id);
 assert.deepEqual(problems,[]);assert.ok(sizes[0]>0);console.log('Blob',sizes[0]);
 return {w,d,$,get,tracks,files,shot:()=>JSON.parse(w.localStorage.getItem(store)),poke:(id,value)=>{get(id).value=value;get(id).dispatchEvent(new w.Event('input'))}}
}
(async()=>{
 let {w,d,$,get,shot,poke,tracks,files}=start();let media=get('film');
 assert.equal(d.querySelectorAll('.scene').length,12);
 assert.equal(get('copy').disabled,true);
 assert.equal(get('time').textContent,'00:00,000');assert.equal(get('reader').hidden,true);
 assert.ok(media.paused&&!get('hero').hidden);get('hero').click();assert.ok(get('hero').hidden);assert.equal(media.paused,false);
 get('loop').click();assert.equal(get('loop').getAttribute('aria-pressed'),'true');
 media.currentTime=5.6;media.dispatchEvent(new w.Event('timeupdate'));assert.equal(media.currentTime,0);
 get('loop').click();get('play').click();assert.ok(media.paused);pass+=4;
 const buttons=[...d.querySelectorAll('.scene')].sort((a,b)=>a.dataset.scene-b.dataset.scene);
 buttons.forEach((e,i)=>{e.click();assert.equal(Math.floor(media.currentTime*30)+1,starts[i]);assert.equal(e.getAttribute('aria-pressed'),'true')});pass+=24;
 const hands=[1,3,5,9];
 assert.equal(d.querySelectorAll('.pass').length,4);
 for(const index of hands){
  buttons[index].click();
  assert.ok(!media.paused);
  assert.equal(get('loop').getAttribute('aria-pressed'),'true');
  assert.equal(media.playbackRate,.5);
  assert.equal(+get('frameNo').value,starts[index]);
  assert.match(get('frameTitle').textContent,/Anreichen/);
  for (let j=0;j<45;j++){
    media.currentTime=(starts[index]-1+j)/30;media.dispatchEvent(new w.Event('timeupdate'));
    assert.equal(+get('frameNo').value,starts[index]+j);
    assert.ok(get('frameTitle').textContent.endsWith(j<17?'Anreichen':j<30?'Doppelgriff':'Übernahme'));
    pass+=2;
  }
  media.currentTime=(starts[index]+21)/30;media.dispatchEvent(new w.Event('timeupdate'));assert.match(get('frameTitle').textContent,/Doppelgriff/);
  media.currentTime=(starts[index]+39)/30;media.dispatchEvent(new w.Event('timeupdate'));assert.match(get('frameTitle').textContent,/Übernahme/);
  media.currentTime=(starts[index+1]-1)/30;media.dispatchEvent(new w.Event('timeupdate'));
  assert.equal(+get('frameNo').value,starts[index]);
  get('restart').click();assert.ok(!media.paused);assert.equal(media.playbackRate,1);assert.equal(get('loop').getAttribute('aria-pressed'),'false');assert.equal(+get('frameNo').value,1);
  pass+=12;
 }
 buttons[1].click();get('speed').value='1';get('speed').dispatchEvent(new w.Event('change'));assert.equal(get('loop').getAttribute('aria-pressed'),'false');assert.equal(media.playbackRate,1);
 buttons[1].click();get('loop').click();assert.equal(media.playbackRate,1);assert.equal(get('loop').getAttribute('aria-pressed'),'false');
 get('details').click();assert.ok(get('info').open);assert.ok(media.paused);get('info').querySelector('[data-close]').click();assert.ok(!get('info').open);pass+=7;
 for(let n=1;n<=1200;n++){
  poke('seek',n);
  const scene=starts.filter(k=>k<=n).length-1;
  assert.equal(buttons[scene].getAttribute('aria-pressed'),'true');
  assert.equal(+get('frameNo').value,n);
  assert.equal(get('time').textContent,'00:'+String(Math.floor((n-1)/30)).padStart(2,'0')+','+String(Math.round((n-1)%30*1000/30)).padStart(3,'0'));
  pass+=3;
 }
 get('frameNo').value='85';get('frameNo').onchange();assert.equal(+get('seek').value,85);
 get('mobileBack').click();assert.equal(+get('seek').value,84);get('mobileNext').click();assert.equal(+get('seek').value,85);
 if(get('frameNo').value!=='85')throw Error('mobile stepping');
 poke('seek',355);assert.equal(get('time').textContent,'00:11,800');get('forward').click();assert.equal(get('time').textContent,'00:11,833');
 get('back').click();get('viewer').getBoundingClientRect=()=>({left:0,top:0,width:1600,height:900});
 media.dispatchEvent(new w.MouseEvent('click',{clientX:650,clientY:280}));
 assert.equal(get('unpin').hidden,false);poke('comment','Antwort etwas länger zeigen');get('add').click();
 assert.match(get('toast').textContent,/Für ChatGPT kopieren/);assert.equal(shot().duration,40);assert.equal(w.localStorage.getItem('gradecrew.pitch30.v1'),null);pass+=3;
 assert.equal(shot().notes[0].frame,355);assert.equal(shot().notes[0].pin.x,.40625);assert.deepEqual(shot().notes[0].pixel,{x:1560,y:672});assert.equal(get('count').textContent,'1');assert.equal(get('pins').children.length,1);pass+=6;
 $('.pin').click();assert.equal(get('editing').textContent,'Bearbeiten');
 poke('comment','Antwort <b>länger</b> zeigen');get('add').click();assert.equal($('.noteContent').children.length,0);assert.equal(shot().notes.length,1);pass+=3;
 get('magnify').click();poke('zoom',140);assert.equal(shot().zooms[3].z,1.4);
 media.dispatchEvent(new w.MouseEvent('click',{clientX:600,clientY:400}));assert.equal(get('zoomChip').hidden,false);
 get('doneZoom').click();assert.equal(get('count').textContent,'2');pass+=3;
 poke('seek',4);assert.equal(get('zoomChip').hidden,true);poke('comment','Intro kürzen');await get('copy').onclick();
 assert.match(messages[0],/40-sekündige GradeCrew-Spielprobe/);assert.ok(messages[0].includes('Coco stellt die Crew vor (00:00–00:05,5)'));assert.ok(messages[0].includes('Remy → Emmi (00:10,5–00:12)'));pass+=3;
 assert.equal(messages.length,1);assert.ok(messages[0].includes('Bild 355 von 1200'));assert.ok(messages[0].includes('Zoomwunsch'));assert.ok(messages[0].includes('X 1560 · Y 672 px'));assert.ok(messages[0].indexOf('Intro kürzen')<messages[0].indexOf('Antwort'));pass+=5;
 if(existing){
   media.dispatchEvent(new w.Event('loadedmetadata'));
   const captions=JSON.parse(get('transcript').textContent);
   if(captions.length){
    assert.equal(tracks.length,1);assert.equal(tracks[0].lang,'de');
    assert.equal(tracks[0].cues.length,captions.length);
    assert.deepEqual(tracks[0].cues.map(c=>[c.startTime,c.endTime,c.text]),captions);
    get('subtitle').click();assert.equal(tracks[0].mode,'showing');assert.equal(get('subtitle').getAttribute('aria-pressed'),'true');
    const t=captions.find(c=>c[0]>10.3&&c[0]<14.4&&c[1]-c[0]>.1);
    if(t){poke('seek',Math.ceil(t[0]*30)+1);assert.equal(tracks[0].mode,'disabled');assert.ok(!get('captionText').hidden)}
    get('subtitle').click();assert.equal(get('captionText').hidden,true);pass+=8;
   }else{assert.ok(get('subtitle').hidden);assert.equal(tracks.length,0);pass+=2}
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
 storage=w.localStorage.getItem(store);w.close();
 ({w,d,$,get,shot,poke}=start(storage));assert.equal(get('count').textContent,'3');pass++;
 get('options').click();assert.ok(get('archive').open);
 $('#archive button[data-close]').click();assert.ok(!get('archive').open);
 $('[title="Notiz löschen"]').click();assert.equal(get('count').textContent,'2');pass+=3;
 delete w.navigator.clipboard;await get('copy').onclick();assert.ok(get('manual').open);assert.ok(get('handoff').value.includes('00:11,800'));get('manual').close();pass+=2;
 async function load(t){Object.defineProperty(get('import'),'files',{value:[{size:t.length,text:()=>Promise.resolve(t)}],configurable:true});await get('import').onchange({target:get('import')})}
 await load(storage);assert.equal(get('count').textContent,'3');await load(storage);assert.equal(get('count').textContent,'3');await load('{"project":"other"}');assert.equal(get('count').textContent,'3');assert.ok(get('toast').textContent.includes('JSON'));
 pass+=4;
 poke('seek',1200);assert.equal(get('time').textContent,'00:39,967');
 get('play').click();get('comment').focus();assert.ok(get('film').paused);get('cancel').click();
 pass+=2;
 media=get('film');get('viewer').getBoundingClientRect=()=>({left:0,top:0,width:1600,height:900});poke('seek',616);media.dispatchEvent(new w.MouseEvent('click',{clientX:1600,clientY:900}));
 poke('comment','Test am Rand');get('add').click();
 assert.equal(shot().notes.at(-1).time,'00:20,500');assert.equal(shot().notes.at(-1).frame,616);
 assert.deepEqual(shot().notes.at(-1).pixel,{x:3839,y:2159});
 media.currentTime=40;media.dispatchEvent(new w.Event('ended'));get('play').click();assert.ok(media.currentTime<.001);
 assert.deepEqual(problems,[]);
 console.log('PASS',pass,'DOM checks with mocked media, clipboard, dialog, and blob URLs');w.close()
})().catch(err=>{console.error(err,problems);process.exit(1)})
