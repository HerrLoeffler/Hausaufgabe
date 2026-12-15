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
 store='gradecrew.garten.studio.v1.'+id;console.log('Verified embedded preview, cut',id);
 raw=raw.slice(0,pos)+'AABBCCDD'+raw.slice(stop);
}
if(!existing)throw Error('Aufruf mit der erzeugten HTML-Datei.');
assert.equal(/<script[^>]+src=|<link\b|<iframe\b|<img[^>]+src=["']https?:/i.test(raw),false,'No external assets');
assert.match(raw,/connect-src 'none'/);
const starts=[1,51,132,168,304,348,481,523,691,811,906,955,1111];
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
 assert.deepEqual(problems,[]);assert.ok(sizes[0]>0);
 return {w,d,$,get,tracks,files,shot:()=>JSON.parse(w.localStorage.getItem(store)),poke:(id,value)=>{get(id).value=value;get(id).dispatchEvent(new w.Event('input'))}}
}
(async()=>{
 let {w,d,$,get,shot,poke,tracks,files}=start();let media=get('film');
 assert.equal(d.querySelectorAll('.scene').length,13);
 const ids=Array.from(d.querySelectorAll('[id]'),e=>e.id);assert.equal(ids.length,new Set(ids).size);
 for(const u of d.querySelectorAll('use'))assert.ok(get(u.getAttribute('href').slice(1)),'Missing symbol');
 assert.equal(d.querySelectorAll('.scene img[src^="data:image/jpeg"]').length,13);
 assert.equal(get('film').poster.slice(0,23),'data:image/jpeg;base64,');
 assert.equal(get('copy').disabled,true);
 assert.equal(get('time').textContent,'00:00,000');assert.equal(get('reader').hidden,true);
 assert.ok(media.paused&&!get('hero').hidden);get('hero').click();assert.ok(get('hero').hidden);assert.equal(media.paused,false);
 get('loop').click();assert.equal(get('loop').getAttribute('aria-pressed'),'true');
 media.currentTime=1.7;media.dispatchEvent(new w.Event('timeupdate'));assert.equal(media.currentTime,0);
 get('loop').click();get('play').click();assert.ok(media.paused);pass+=4;
 runGarden({d,w,get,media,poke,$,shot});
 d.querySelectorAll('.scene').forEach((e,i)=>{e.click();assert.equal(Math.floor(media.currentTime*30)+1,starts[i]);assert.equal(e.getAttribute('aria-pressed'),'true')});pass+=26;
 const buttons=[...d.querySelectorAll('.scene')];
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
 assert.match(get('toast').textContent,/Für ChatGPT kopieren/);assert.equal(shot().duration,40);assert.equal(w.localStorage.getItem('gradecrew.pitch30.v1'),null);assert.equal(get('notes').hidden,false);pass+=3;
 assert.equal(shot().notes[0].frame,355);assert.equal(shot().notes[0].pin.x,.40625);assert.deepEqual(shot().notes[0].pixel,{x:1560,y:672});assert.equal(get('count').textContent,'1');assert.equal(get('pins').children.length,1);pass+=6;
 $('.pin').click();assert.equal(get('editing').textContent,'Bearbeiten');
 poke('comment','Antwort <b>länger</b> zeigen');get('add').click();assert.equal($('.noteContent').children.length,0);assert.equal(shot().notes.length,1);pass+=3;
 get('magnify').click();poke('zoom',140);assert.equal(shot().zooms[5].z,1.4);
 media.dispatchEvent(new w.MouseEvent('click',{clientX:600,clientY:400}));assert.equal(get('zoomChip').hidden,false);
 get('doneZoom').click();assert.equal(get('count').textContent,'2');pass+=3;
 poke('seek',4);assert.equal(get('zoomChip').hidden,true);poke('comment','Intro kürzen');await get('copy').onclick();
 assert.match(messages[0],/40-sekündigen GradeCrew-Schulgartenfilm/);assert.ok(messages[0].includes('Coco begrüßt dich (00:00–00:01,667)'));assert.ok(messages[0].includes('Emmi formuliert die Gartenfrage (00:11,567–00:16)'));pass+=3;
 assert.equal(messages.length,1);assert.ok(messages[0].includes('Bild 355 von 1200'));assert.ok(messages[0].includes('Zoomwunsch'));assert.ok(messages[0].includes('X 1560 · Y 672 px'));assert.ok(messages[0].indexOf('Intro kürzen')<messages[0].indexOf('Antwort'));pass+=5;
 if(existing){
   media.dispatchEvent(new w.Event('loadedmetadata'));
   const captions=JSON.parse(get('transcript').textContent);
   assert.ok(captions.length);if(captions.length){
    assert.equal(tracks.length,1);assert.equal(tracks[0].lang,'de');
    assert.equal(tracks[0].cues.length,captions.length);
    assert.deepEqual(tracks[0].cues.map(c=>[c.startTime,c.endTime,c.text]),captions);
    get('subtitle').click();assert.equal(tracks[0].mode,'showing');assert.equal(get('subtitle').getAttribute('aria-pressed'),'true');
    const t=captions.find(c=>c[0]>11.58&&c[0]<15.75&&c[1]-c[0]>.1);
    if(t){poke('seek',Math.ceil(t[0]*30)+1);assert.equal(tracks[0].mode,'disabled');assert.ok(!get('captionText').hidden)}
    get('subtitle').click();assert.equal(get('captionText').hidden,true);pass+=8;
   }else{assert.ok(get('subtitle').hidden);assert.equal(tracks.length,0);pass+=2}
   assert.equal(get('reader').hidden,true);
   const lastText=()=>new Promise((resolve,reject)=>{const reader=new w.FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error);reader.readAsText(files.at(-1))});
   get('options').click();get('downloadText').click();const txt=await lastText();assert.equal(txt,messages[0]);
   get('options').click();get('download').click();const doc=JSON.parse(await lastText());assert.deepEqual(doc,shot());
   const tricky='Überarbeiten & öffnen <Notiz> „🙂“';poke('comment',tricky);get('add').click();
   get('tryMode').click();get('begin').click();get('progress').children[2].click();poke('reason','Meine Geheimantwort');get('leave').click();get('options').click();get('shareDocument').click();const copied=await lastText();
   assert.ok(copied.startsWith('<!doctype html>'));assert.equal(copied.split('id="source"').length,2);
   assert.equal(copied.split('id="boot"').length,2);assert.equal(copied.split('id="review"').length,2);
   const original=raw;raw=copied;const copy=start();raw=original;
   assert.equal(copy.get('count').textContent,'4');assert.ok(copy.get('items').textContent.includes(tricky));
   assert.equal(copy.files[0].size,files[0].size);assert.ok(!copied.includes('Meine Geheimantwort'));assert.equal(copy.get('reason').value,'');
   assert.equal(copy.d.querySelectorAll('.scene').length,13);
   copy.w.close();pass+=11;
   [...d.querySelectorAll('li')].find(row=>row.textContent.includes(tricky)).querySelector('[title="Notiz löschen"]').click();
 }
 storage=w.localStorage.getItem(store);w.close();
 ({w,d,$,get,shot,poke}=start(storage));assert.equal(get('count').textContent,'3');pass++;
 get('options').click();assert.ok(get('archive').open);
 $('button[data-close]').click();assert.ok(!get('archive').open);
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
function runGarden({d,w,get,media,poke,$,shot}){
 const all=q=>[...d.querySelectorAll(q)];
 const tap=(id,i)=>get(id).children[i].click();
 const hit=k=>$('.cell[data-position="'+k+'"]').click();
 const stage=id=>assert.equal(get(id).hidden,false);
 const on=el=>assert.equal(el.getAttribute('aria-pressed'),'true');
 const clear=()=>{get('approve').click();get('newRound').click();assert.equal(get('reason').value,'');get('leave').click()};
 assert.equal(all('.cell').length,35);
 assert.equal(all('.taskLink').length,3);stage('live');assert.equal(get('now').hidden,true);
 for(let i=0;i<3;i++){
  tap('links',i);assert.equal(+get('frameNo').value,starts[7+i]);assert.ok(media.paused);assert.ok(get('exercise').open);
  stage(['words','plants','water'][i]);get('resume').click();assert.equal(get('exercise').open,false);assert.equal(media.paused,false);
  media.currentTime=(starts[7+i]+9)/30;media.dispatchEvent(new w.Event('timeupdate'));const original=media.currentTime;stage('now');
  get('now').click();assert.ok(get('exercise').open);assert.ok(media.paused);get('resume').click();assert.equal(media.currentTime,original);assert.equal(media.paused,false);
  pass+=13
 }
 get('begin').click();tap('progress',0);tap('sentence',3);assert.equal(get('sentence').children[3].dataset.color,'0');
 tap('paints',0);tap('sentence',3);tap('sentence',5);tap('sentence',5);assert.equal(get('sentence').children[5].dataset.color,'0');tap('sentence',5);
 tap('paints',1);tap('sentence',1);tap('sentence',6);tap('sentence',3);assert.equal(get('sentence').children[3].dataset.color,'2');tap('paints',0);tap('sentence',3);
 assert.deepEqual(all('.word').map(x=>Number(x.dataset.color)),[0,2,0,1,0,1,2,0]);assert.ok(get('assessment').hidden);
 get('nextTask').click();stage('plants');hit('2|3');assert.equal(all('.seed').length,0);
 tap('seeds',0);hit('0|0');tap('seeds',1);hit('0|0');assert.equal(all('.seed').length,2);assert.equal($('.cell[data-position="0|0"]').dataset.letters,'AB');
 hit('5|1');tap('seeds',0);hit('2|3');assert.equal($('.cell[data-position="2|3"]').dataset.letters,'A');assert.equal($('.cell[data-position="5|1"]').dataset.letters,'B');
 assert.ok(get('assessment').hidden);get('nextTask').click();stage('water');tap('choice',1);on(get('choice').children[1]);
 poke('reason','6 × 4 = 24 Liter, also fehlen 4 Liter.');get('nextTask').click();stage('submitPage');assert.ok(get('assessment').hidden);assert.ok(!get('results').textContent);get('submitWork').click();stage('assessment');
 assert.match(get('auto').textContent,/6 von 6/);assert.match(get('state').textContent,/Noch nicht/);assert.ok(get('finish').hidden);
 get('teacher2').value='1.5';get('teacher2').dispatchEvent(new w.Event('change'));assert.match(get('auto').textContent,/6 von 6/);assert.match(get('teacherTotal').textContent,/5,5/);
 get('leave').click();get('begin').click();assert.equal(get('teacher2').value,'1.5');get('approve').click();stage('finish');assert.match(get('finalScore').textContent,/5,5/);
 get('seeResults').click();assert.equal(get('teacher2').disabled,true);assert.match(get('auto').textContent,/6 von 6/);
 get('approve').click();get('newRound').click();stage('words');assert.ok(all('.word').every(x=>x.dataset.color==='0'));get('nextTask').click();assert.equal(all('.seed').length,0);
 tap('seeds',0);hit('6|4');tap('seeds',1);hit('5|1');tap('progress',0);tap('paints',1);tap('sentence',3);tap('progress',2);
 tap('choice',0);poke('reason','<img src=x onerror=alert()> Das sind nicht 24 Liter.');
 get('nextTask').click();get('submitWork').click();assert.equal(get('teacher0').value,'0');assert.equal(get('teacher1').value,'1');assert.equal(get('teacher2').value,'0');
 assert.equal(all('#results img').length,0);assert.match(get('auto').textContent,/1 von 6/);assert.equal(shot(),null);clear();pass+=35;
 poke('seek',960);stage('now');get('now').click();stage('assessment');assert.equal(get('teacher2').value,'1');assert.match(get('results').textContent,/Begründung fehlt/);assert.match(get('auto').textContent,/5 von 6/);clear();pass+=5;
 get('begin').click();tap('progress',2);poke('reason','Nein.');get('nextTask').click();get('submitWork').click();assert.equal(get('teacher2').value,'1');assert.match(get('results').textContent,/Begründung fehlt/);clear();pass+=2;
 const rec=[['6 x 4 = 24',1],['Es fehlen vier Liter.',1],['Man braucht vierundzwanzig Liter.',1],['20 < 24',1],['4 Liter fehlen.',1],['20 Liter reichen',0],['6 × 4 = 20',0],['Sieben.',0],['24 - 20 = 4',1],['',0],['vier Liter zu wenig',1],['Es fehlen noch 4L.',1],['Noch 4 Beete.',0],['6 mal 4 ist 24',1],['Wir brauchen 24 Bienen.',0],['Wir brauchen 24L.',1]];
 for(const [text,score] of rec){assert.equal(w.assess(text).point,score,'Reason '+text);pass++}
}

// Audience presentation. Run through all four real pauses using the same displayed media clock.
function tourChecks(){
 const {w,d,get,poke,shot}=start();
 const media=get('film');
 const hit=(id,j)=>get(id).children[j].click(), cell=xy=>d.querySelector('.cell[data-position="'+xy+'"]').click();
 const at=t=>{media.currentTime=t;media.dispatchEvent(new w.Event('timeupdate'))};
 const step=(f,id)=>{
  assert.equal(media.paused,false);
  at((f-1)/30);
  assert.equal(media.paused,false);assert.equal(get('exercise').open,false);
  at((f+.005)/30);
  assert.ok(media.paused&&get('exercise').open);assert.equal(get(id).hidden,false)
 };
 get('guided').click();assert.ok(get('full').disabled);
 step(527,'words');hit('paints',0);hit('sentence',3);hit('sentence',5);hit('paints',1);hit('sentence',1);hit('sentence',6);
 get('nextTask').click();step(695,'plants');
 hit('seeds',0);cell('2|3');hit('seeds',1);cell('5|1');
 get('nextTask').click();step(816,'water');hit('choice',1);poke('reason','Es fehlen vier Liter.');
 get('nextTask').click();assert.equal(get('submitPage').hidden,false);get('submitWork').click();
 assert.ok(!get('exercise').open&&!media.paused);
 step(958,'assessment');assert.match(get('auto').textContent,/6 von 6/);
 get('approve').click();assert.equal(get('finish').hidden,false);get('resume').click();
 assert.equal(media.paused,false);assert.equal(get('guided').getAttribute('aria-pressed'),'false');
 assert.ok(!get('full').disabled);assert.equal(shot(),null);
 get('guided').click();step(527,'words');get('leave').click();assert.ok(!get('exercise').open);
 assert.equal(get('guided').getAttribute('aria-pressed'),'false');
 get('play').click();at(695/30);assert.ok(!media.paused&&!get('exercise').open);
 w.close();console.log('PASS guided film, 4 automatic pauses, personal grading, continuation, stop and privacy')
}
tourChecks();

