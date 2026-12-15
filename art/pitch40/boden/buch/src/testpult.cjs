/* node src/testpult.cjs [output/GradeCrew-Regiebuch.html] — offline DOM and reference checks */
const fs=require('node:fs'),path=require('node:path'),A=require('node:assert/strict');
let lib;try{lib=require('jsdom')}catch{lib=require('../../../../math-classroom-learning-ux-20261016/tools/games/node_modules/jsdom')}
const {JSDOM,VirtualConsole}=lib;
const read=p=>fs.readFileSync(path.resolve(__dirname,p),'utf8');
let source=process.argv[2]?fs.readFileSync(process.argv[2],'utf8'):read('pult.html');
const demo=source.includes('__DATEN__');
const start=[1,121,271,421,601,781,931,1111,1201];
if(demo){
 for(const placeholder of ['__DATEN__','__MARKE__'])A.equal(source.split(placeholder).length,2);
 const spiel=JSON.parse(read('spiel.json')),ton=JSON.parse(read('ton.json'));
 const scenes=start.slice(0,-1).map((s,i)=>({id:i+1,title:'Szene '+(i+1),start:s,end:start[i+1]-1,goal:'Idee',cut:'Schnitt',light:'Licht'}));
 const seconds=read('sekunden.txt').trim().split('\n').filter(l=>l.trim()).map((line,i)=>{
  const [ref,title,action,optic,check]=line.split('|');
  return {...spiel[i],sec:i,scene:scenes.find(s=>s.start<=i*30+1&&i*30+1<=s.end).id,title,action,optic,check,ref:Number(ref),image:'data:image/jpeg;base64,QUJD'+String(i).padStart(4,'0')};
 });
 const frames=Array.from({length:1200},(_,i)=>({f:i+1,sec:Math.floor(i/30),cam:[-.1,.01,1.3,52,3.8,5.6,-.33],light:[501,110,220],blink:0,ink:0,boxes:[['Karte',i,201,620,560],['Kante',-50,10,440,280],['Außen',4580,5,50,45]]}));
 source=source.replace('__DATEN__',()=>JSON.stringify({scenes,seconds,frames,...ton}).replaceAll('<','\\u003c')).replace('__MARKE__','data:image/png;base64,QUJD');
}
const match=/<script type="application\/json" id="data">([\s\S]*?)<\/script>/.exec(source);A.ok(match);
const all=JSON.parse(match[1]);
A.equal(all.scenes.length,8);A.equal(all.seconds.length,40);A.equal(all.frames.length,1200);
let ids=new Set(),diff=new Set();
for(const [i,s] of all.seconds.entries()){
 A.equal(s.sec,i);A.ok(s.ref>=i*30+1&&s.ref<=i*30+30);
 A.equal(s.scene,all.scenes.find(sc=>sc.start<=s.ref&&s.ref<=sc.end).id);
 for(const t of ['title','action','optic','body','face','check','image'])A.ok(s[t],'Missing '+t+' in '+i);
 A.match(s.image,/^data:image\/(?:jpeg|png|webp);base64,/);
 diff.add(s.image);
}
for(const [i,fr] of all.frames.entries()){
 A.equal(fr.f,i+1);A.equal(fr.sec,Math.floor(i/30));
 A.equal(fr.cam.length,7);A.equal(fr.light.length,3);
 A.ok([...fr.cam,...fr.light,fr.blink,...fr.boxes.flatMap(box=>box.slice(1))].every(Number.isFinite));
 for(const b of fr.boxes){A.equal(b.length,5);A.ok(b[3]>=0&&b[4]>=0)}
}
for(const sc of all.scenes){A.equal(sc.start,start[sc.id-1]);A.equal(sc.end,start[sc.id]-1)}
let errors=[],clipboard='',downloaded=null;
const reduced={...all,seconds:all.seconds.map((s,i)=>({...s,image:'data:image/jpeg;base64,QkJC'+String(i).padStart(4,'0')}))};
const small=source.replace(match[1],()=>JSON.stringify(reduced).replaceAll('<','\\u003c')).replace(/src="data:image\/png;base64,[^"]+"/,'src="data:image/png;base64,QUJD"');
function init(storage,blocked=false,mobile=false){
 const vc=new VirtualConsole();vc.on('jsdomError',ev=>errors.push(String(ev)));
 const dom=new JSDOM(small,{runScripts:'dangerously',url:'https://example.invalid/',virtualConsole:vc,beforeParse(w){
  w.matchMedia=()=>({matches:mobile});
  w.HTMLElement.prototype.scrollIntoView=()=>{};
  w.navigator.clipboard={writeText:async value=>{clipboard=value}};
  w.URL.createObjectURL=x=>{downloaded=x;return 'blob:demo'};
  w.URL.revokeObjectURL=()=>{};
  w.HTMLAnchorElement.prototype.click=()=>{};
  if(blocked)Object.defineProperty(w,'localStorage',{get:()=>{throw new Error('No local storage')}});
  else if(storage)w.localStorage.setItem(storage[0],storage[1]);
 }});
 const w=dom.window,d=w.document,$=id=>d.getElementById(id);
 const evt=(id,name,val)=>{$(id).value=val;$(id).dispatchEvent(new w.Event(name))};
 const go=n=>evt('range','input',String(n));
 const press=(key,shift=false,t=d.body)=>t.dispatchEvent(new w.KeyboardEvent('keydown',{key,shiftKey:shift,bubbles:true}));
 const current=()=>+ $('number').value;
 A.deepEqual(errors,[]);
 return {w,d,$,evt,go,press,current};
}
async function run(){
 const {w,d,$,evt,go,press,current}=init();
 for(const node of d.querySelectorAll('[id]')){A.ok(!ids.has(node.id));ids.add(node.id)}
 A.equal(current(),1);A.equal($('tc').textContent,'00:00:00');
 A.equal($('marks').children.length,40);A.equal($('chapters').children.length,8);
 A.ok($('back').disabled);A.ok($('backSec').disabled);A.ok($('map').hasAttribute('hidden'));
 A.ok(!$('sheet').hidden);A.ok($('refLabel').textContent.includes('Referenz'));
 for(let i=0;i<8;i++){
  $('chapters').children[i].click();A.equal(current(),start[i]);
  evt('scene','change',8-i);A.equal(current(),start[7-i])
 }
 for(let i=0;i<40;i++){
  $('marks').children[i].click();A.equal(current(),1+i*30);A.equal($('title').textContent,all.seconds[i].title);
  A.equal($('sheet').src,reduced.seconds[i].image);$('gotoRef').click();A.equal(current(),all.seconds[i].ref);
  for(let tab=1;tab<4;tab++){
   $('tab'+tab).click();A.equal($('notebook').hidden,tab!==3);A.doesNotMatch($('book').textContent,/undefined|NaN|\[object Object\]/);
  }
  $('tab0').click();
 }
 evt('number','change',1240);A.equal(current(),1200);A.equal($('tc').textContent,'00:39:29');
 A.ok($('nextSec').disabled&&$('next').disabled);press('ArrowLeft');A.equal(current(),1199);
 press('ArrowLeft',true);A.equal(current(),1169);press('ArrowRight',true);A.equal(current(),1199);press('Home');A.equal(current(),1);
 evt('number','change',-1);A.equal(current(),1);evt('number','change',799);A.equal(current(),799);evt('number','change','');A.equal(current(),799);
 $('next').click();A.equal(current(),800);$('nextSec').click();A.equal(current(),830);
 $('back').click();A.equal(current(),829);$('backSec').click();A.equal(current(),799);
 $('mode').click();A.ok($('sheet').hidden);A.ok(!$('map').hasAttribute('hidden'));
 let rects=0;
 for(let f=1;f<=1200;f++){
  go(f);
  const boxes=all.frames[f-1].boxes;
  const visible=boxes.filter(([,x,y,a,b])=>x<3840&&x+a>0&&y<2160&&y+b>0);
  const drawn=$('map').querySelectorAll('rect');
  A.equal(drawn.length,visible.length,'Frame '+f+' SVG');
  A.equal($('boxList').children.length,boxes.length);
  drawn.forEach((rect,j)=>{const vals=['x','y','width','height'].map(k=>Number(rect.getAttribute(k)));A.deepEqual(vals,visible[j].slice(1));rects++});
 }
 go(842);if($('boxList').children.length){$('boxList').children[0].click();A.ok($('map').querySelectorAll('rect').length<=1)}
 $('gotoRef').click();A.equal(current(),all.seconds[28].ref);A.ok(!$('sheet').hidden);
 $('tab2').click();
 for(const cue of all.dialogue){
  go(cue.start);A.ok($('book').textContent.includes(cue.who));A.ok($('article').textContent.includes(cue.text));
  for(const beat of cue.beats){go(beat.start);A.ok($('article').textContent.includes(beat.pose))}
 }
 for(const fx of all.fx){go(fx.start);A.ok($('article').textContent.includes(fx.detail))}
 go(1091);$('notesTab').click();evt('comment','input','Zweiter Eintrag');press('ArrowRight',false,$('comment'));A.equal(current(),1091);
 go(636);evt('comment','input','Farben <img src=x onerror=alert()>');A.equal($('notelist').querySelectorAll('img').length,0);
 A.equal($('count').textContent,'2');$('copy').click();await new Promise(setImmediate);
 A.match(clipboard,/F0636/);A.ok(clipboard.includes('\nFarben '));A.ok(clipboard.indexOf('Farben')<clipboard.indexOf('Zweiter Eintrag'));
 $('export').click();A.ok(downloaded.size>clipboard.length);
 const storage=[w.localStorage.key(0),w.localStorage.getItem(w.localStorage.key(0))];
 const next=init(storage);next.$('notesTab').click();next.go(636);
 A.ok(next.$('comment').value.startsWith('Farben'));next.evt('comment','input','');A.equal(next.$('count').textContent,'1');next.w.close();
 const fallback=init(null,true,true);fallback.$('notesTab').click();fallback.evt('comment','input','Lokaler Eintrag');
 A.match(fallback.$('status').textContent,/Sitzung/);fallback.w.navigator.clipboard=undefined;fallback.$('copy').click();await new Promise(setImmediate);
 A.match(fallback.$('mantext').value,/Lokaler Eintrag/);fallback.$('dismiss').click();fallback.w.close();
 A.deepEqual(errors,[]);w.close();
 console.log('PASS '+(demo?'test rig':'embedded final data')+' | 8 scenes, 40 boards ('+diff.size+' distinct), 1200 frames, '+rects+' SVG positions, '+all.dialogue.length+' voice cues, '+all.fx.length+' FX. jsdom controls, note persistence, copy, export & blocked-storage fallback. No visual browser test.');
}
run().catch(e=>{console.error(e);process.exitCode=1});
