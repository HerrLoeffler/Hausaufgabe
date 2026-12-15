
'use strict';
const pristine=document.documentElement.cloneNode(true);
const by=id=>document.getElementById(id);
const art={
 caption:'<rect x="2.5" y="4.5" width="19" height="15" rx="3"/><path d="M6 11h2m3 0h7M6 15h7m3 0h2"/>',
 play:'<path d="M6 4v16l13-8z"/>',pause:'<path d="M6 4h3v16H6zM15 4h3v16h-3z"/>',
 prev:'<path d="M5 5v14m14 0L9 12l10-7z"/>',next:'<path d="M19 5v14M5 5l10 7-10 7z"/>',
 repeat:'<path d="M16 2l4 4-4 4M20 6H8a5 5 0 0 0-5 5M8 22l-4-4 4-4M4 18h12a5 5 0 0 0 5-5"/>',
 sound:'<path d="M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8m3-11q7 7 0 14"/>',
 silent:'<path d="M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6"/>',
 full:'<path d="M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5"/>',
 time:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 plus:'<path d="M5 12h14M12 5v14"/>',x:'<path d="M6 6l12 12M6 18 18 6"/>',
 zoom:'<circle cx="10" cy="10" r="7"/><path d="M15 15l6 6M7 10h6m-3-3v6"/>',
 copy:'<rect x="8" y="8" width="13" height="13" rx="3"/><path d="M15 5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2"/>',
 folder:'<path d="M3 17V6a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v8a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3Z"/><path d="M3 11h18"/>',
 down:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v2a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3v-2"/>',
 note:'<path d="M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-9l-5 4v-4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM8 9h8m-8 4h5"/>',
 edit:'<path d="M4 16l12-12a2.8 2.8 0 0 1 4 4L8 20l-5 1zM14 6l4 4"/>',
 trash:'<path d="M4 6h16M9 6V3h6v3m-9 0 1 14h10l1-14m-8 4v6m4-6v6"/>'
};
function icon(name){return '<svg aria-hidden="true" viewBox="0 0 24 24">'+art[name]+'</svg>'}
document.querySelectorAll('[data-icon]').forEach(n=>n.insertAdjacentHTML('afterbegin',icon(n.dataset.icon)));
const video=by('film'),comment=by('comment'),fps=30,total=1200,key='gradecrew.garten.studio.v1';
const names=['Coco','Die Crew','Zu Remy','Testidee','Zu Emmi','Gartenfrage','Zur Klasse','Wortarten','Pflanzplan','Wasser','Zu Wilma','Bewertung','Finale'];
const fullNames=['Coco begrüßt dich','Die Crew','Coco → Remy','Remy erstellt den Test','Remy → Emmi','Emmi formuliert die Gartenfrage','Emmi → Klasse','Wortarten markieren','Pflanzplan anlegen','Reicht das Wasser?','Klasse → Wilma','Wilma schlägt vor','Zurück zu Martin'];
const cutId='__CUT_ID__';
const clips=(()=>{try{return JSON.parse(by('transcript').textContent)}catch{return []}})();
const snapshot=(()=>{try{return JSON.parse(by('snapshot').textContent)}catch{return {}}})();
const storeKey=snapshot?.snapshotId&&/^[a-z0-9]{5,48}$/.test(snapshot.snapshotId)?key+'.'+cutId+'.'+snapshot.snapshotId:key+'.'+cutId;
let subtitles=false,track;
by('subtitle').hidden=!clips.length;
function prepareTrack(){
 if(!video.addTextTrack||!window.VTTCue||!clips.length)return;
 try{
  track=video.addTextTrack('captions','Deutsch','de');
  for(const [a,b,t] of clips)track.addCue(new VTTCue(a,b,t));
  track.mode='disabled'
 }catch{if(track)track.mode='disabled';track=null}
}
function showCaptions(){
 const alternate=by('captionText'),outside=!by('zoomChip').hidden&&!document.fullscreenElement;
 const mode=subtitles&&!outside?'showing':'disabled';if(track&&track.mode!==mode)track.mode=mode;
 alternate.hidden=true;
 if(subtitles&&(outside||!track)){
 const t=video.currentTime,cue=clips.find(([a,b])=>t>=a&&t<b);
 if(cue){alternate.textContent=cue[2];alternate.hidden=false}}
}
by('subtitle').onclick=()=>{subtitles=!subtitles;by('subtitle').setAttribute('aria-pressed',String(subtitles));showCaptions()};
const starts=__STARTS__;
const cuts=[...starts.map(n=>n-1),total],anchors=cuts.slice(0,-1);
const thumbs=['__THUMB0__','__THUMB1__','__THUMB2__','__THUMB3__','__THUMB4__','__THUMB5__','__THUMB6__','__THUMB7__','__THUMB8__','__THUMB9__','__THUMB10__','__THUMB11__','__THUMB12__'];
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
const here=()=>clamp(Math.floor(video.currentTime*fps+0.0001)||0,0,total-1);
const scene=f=>cuts.findIndex(t=>t>f)-1;
function clock(f,short=false){
 const whole='00:'+String(Math.floor(f/fps)).padStart(2,'0');
 let ms=String(Math.round(f%fps*1000/fps)).padStart(3,'0');
 if(short)ms=ms.replace(/0+$/,'');
 return whole+(ms?','+ms:'')
}
const sceneName=s=>fullNames[s]+' ('+clock(cuts[s],true)+'–'+clock(cuts[s+1],true)+')';
const fresh=()=>({z:1,x:.5,y:.5});
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2);
let notes=[],zooms=names.map(fresh),draft=null,active=-1,loop=-1,wasPlaying=false,idle=0,raf=0,pinKey='',tempUrl='',local=true;
function say(msg){clearTimeout(idle);by('toast').textContent=msg;by('toast').hidden=false;idle=setTimeout(()=>by('toast').hidden=true,3400)}
function unavailable(){local=false;by('saved').textContent='Nur für diese Sitzung';by('location').textContent='Der Browser blockiert die lokale Speicherung. Sichere die Notizen als JSON, bevor du den Tab schließt.';by('help').textContent='Sichere vor dem Schließen unter „Datei“ eine JSON-Kopie. Füge deine Wünsche im Chat zum Pitchfilm ein.'}
function pixel(p){return {x:Math.min(3839,Math.floor(p.x*3840)),y:Math.min(2159,Math.floor(p.y*2160))}}
function payload(){return {project:key,cutId,fps,duration:40,frameBase:1,pixelOrigin:'top-left',reference:[3840,2160],scenes:fullNames,starts,
 notes:notes.map(n=>({...n,frame:n.frame+1,time:clock(n.frame),scene:fullNames[scene(n.frame)],pixel:n.pin?pixel(n.pin):null})),zooms}}

function save(){try{localStorage.setItem(storeKey,JSON.stringify(payload()));by('saved').textContent='Lokal gespeichert'}catch{unavailable()}}
function safe(data){
 const unit=v=>typeof v==='number'&&v>=0&&v<=1;
 if(!data||data.project!==key||data.frameBase!==1||data.duration!==40||data.fps!==fps||!Array.isArray(data.notes)||data.notes.length>2000||!Array.isArray(data.zooms)||data.zooms.length!==names.length)throw Error();
 const items=data.notes.map(({id,frame,text,pin})=>{
 if(!Number.isInteger(frame)||frame<1||frame>total||typeof text!=='string'||!text.trim()||text.length>1600||!(pin===null||pin&&unit(pin.x)&&unit(pin.y)))throw Error();
 return {id:typeof id==='string'&&/^[a-z0-9]{5,48}$/.test(id)?id:uid(),frame:frame-1,text:text.trim(),pin:pin?{x:pin.x,y:pin.y}:null}});
 const lens=data.zooms.map(({z,x,y})=>{if(typeof z!=='number'||!(z>=1&&z<=2)||!unit(x)||!unit(y))throw Error();return {z,x,y}});
 return {items,lens}
}
if(snapshot?.snapshotId){try{const x=safe(snapshot);notes=x.items;zooms=x.lens;by('saved').textContent='Notizen aus der Datei'}catch{say('Die eingebetteten Notizen konnten nicht gelesen werden.')}}
try{const loaded=localStorage.getItem(storeKey);if(loaded){const x=safe(JSON.parse(loaded));notes=x.items;zooms=x.lens}}catch{unavailable()}
function node(tag,cls='',txt=''){const e=document.createElement(tag);e.className=cls;e.textContent=txt;return e}
function action(cls,label,handler,artName){const b=node('button',cls);b.type='button';b.title=label;b.setAttribute('aria-label',label);if(artName)b.innerHTML=icon(artName);b.onclick=handler;return b}
const sceneButtons=names.map((name,i)=>{
 const b=action('scene',sceneName(i),()=>{
   if(loop!==-1)loop=i;
   seek(anchors[i],true);
   const v=by('viewer');
   if(v.getBoundingClientRect().top<0)v.scrollIntoView({block:'nearest'});
 });
 const t=node('time','',clock(cuts[i],true)),label=node('span','',name),img=node('img');img.src=thumbs[i];img.alt='';t.append(node('b'));label.append(t);b.append(img,label);by('scenes').append(b);
 if(i){let line=node('span');line.style.left=100*cuts[i]/(total-1)+'%';by('track').append(line)}return b
});
function setIcon(id,glyph,label){const b=by(id);b.innerHTML=icon(glyph);b.title=label;b.setAttribute('aria-label',label)}
function view(){
 const a=zooms[Math.max(active,0)],x=clamp(.5-a.x*a.z,1-a.z,0),y=clamp(.5-a.y*a.z,1-a.z,0);
 return {...a,tx:x,ty:y}
}
function displayZoom(){
 const a=view();video.style.transform='translate('+100*a.tx+'%,'+100*a.ty+'%) scale('+a.z+')';
 by('zoomLevel').textContent=Math.round(a.z*100)+' %';by('zoom').value=Math.round(a.z*100);
 by('zoomName').textContent='Zoom · '+names[active];by('zoomChip').hidden=a.z===1;by('zoomChip').querySelector('span').textContent='Vorschau · '+Math.round(a.z*100)+' %';
 pinKey='';showCaptions()
}
function showZoom(open){by('preview').hidden=!open;by('magnify').setAttribute('aria-pressed',String(open));if(open){video.pause();displayZoom()}}
function updateZoom(a){zooms[active]=a;displayZoom();refresh();save()}
function timeNote(){const f=draft?draft.frame:here();by('when').textContent='Bild '+(f+1)+' · '+clock(f)}
function syncExports(){by('copy').disabled=by('downloadText').disabled=by('download').disabled=Number(by('count').textContent)===0&&!comment.value.trim()}
function syncDraft(){
 by('editing').textContent=draft&&draft.id?'Bearbeiten':'Änderung';
 by('draftHint').textContent=!draft?'Per Klick ins Bild pausieren und eine Stelle markieren. Für eine allgemeine Notiz direkt schreiben.':draft.pin?'4K-Punkt bei '+describe(draft.pin)+'. Erneut klicken, um ihn zu verschieben.':'Zeitmarke gesetzt. Ein Klick ins Bild ergänzt einen Punkt und aktualisiert die Zeit.';
 by('add').querySelector('span').textContent=draft&&draft.id?'Speichern':'Notiz sichern';
 by('add').disabled=!comment.value.trim();by('cancel').hidden=!draft;by('jump').hidden=!draft;by('unpin').hidden=!draft||!draft.pin;timeNote();pinKey='';drawPins()
}
function clearDraft(){draft=null;comment.value='';syncDraft();syncExports()}
function noteFocus(){try{comment.focus({preventScroll:innerWidth>720})}catch{comment.focus()}}
function moveTo(n){seek(n.frame,true);const s=scene(n.frame);if(n.pin&&zooms[s].z>1){let a=view();const x=n.pin.x*a.z+a.tx,y=n.pin.y*a.z+a.ty;if(x<0||x>1||y<0||y>1)say('Der Bildpunkt liegt außerhalb der Zoomvorschau. Setze den Zoom zurück, um ihn zu sehen.')} }
function edit(n){
 if(draft&&draft.id!==n.id&&comment.value.trim()&&!confirm('Aktuellen Entwurf verwerfen?'))return;
 railMode(true);showZoom(false);moveTo(n);draft={...n};comment.value=n.text;syncDraft();noteFocus()
}
function remove(n){if(!confirm('Diese Notiz löschen?'))return;notes=notes.filter(x=>x.id!==n.id);if(draft&&draft.id===n.id)clearDraft();refresh();save()}
function drawPins(){
 const f=here(),d=draft&&draft.pin&&draft.frame===f;
 const visible=notes.filter(n=>n.pin&&n.frame===f&&(!draft||draft.id!==n.id));
 const token=visible.map(n=>n.id).join()+':'+(d?'1':'0');
 if(token===pinKey)return;
 pinKey=token;by('pins').replaceChildren();const a=view();
 function put(pin,b){
 const px=pin.x*a.z+a.tx,py=pin.y*a.z+a.ty;if(px<0||px>1||py<0||py>1)return;
 b.style.left='clamp(15px,'+100*px+'%,100% - 15px)';b.style.top='clamp(15px,'+100*py+'%,100% - 15px)';by('pins').append(b)}
 visible.forEach(n=>{const el=action('pin','Notiz bearbeiten · '+n.text,()=>edit(n));el.textContent=notes.indexOf(n)+1;put(n.pin,el)});
 if(d)put(draft.pin,node('div','pin draft'))
}
function refresh(){
 notes.sort((a,b)=>a.frame-b.frame);
 const list=by('items');list.replaceChildren();by('marks').replaceChildren();
 const entries=notes.map((n,i)=>({n,i,f:n.frame}));zooms.forEach((v,s)=>{if(v.z>1)entries.push({s,v,f:cuts[s]})});entries.sort((a,b)=>a.f-b.f);
 entries.forEach(({n,i,f,s,v})=>{
 const row=node('li'),head=node('div','noteHead'),actions=node('div','group'),label=clock(f)+' · '+names[scene(f)],go=()=>{if(n)moveTo(n);else{seek(anchors[s],true);showZoom(true)}};
 const link=action('noteTime','Zu '+label,go);
 if(n)link.append(node('span','dot',i+1));else link.innerHTML=icon('zoom');
 link.append(document.createTextNode(label));
 if(n)actions.append(action('icon','Notiz bearbeiten',()=>edit(n),'edit'));
 actions.append(action('icon',n?'Notiz löschen':'Zoom zurücksetzen',()=>{if(n)remove(n);else{zooms[s]=fresh();displayZoom();refresh();save()}},'trash'));
 const content=action('noteContent','Zeige '+label,go);content.textContent=n?n.text:'Zoom auf '+Math.round(v.z*100)+' % als Vorschau';
 head.append(link,actions);row.append(head,content);list.append(row);
 row.dataset.at=f;const mark=node('span');mark.style.left=100*f/(total-1)+'%';by('marks').append(mark)
 });
 sceneButtons.forEach((b,s)=>{const count=entries.filter(e=>scene(e.f)===s).length;b.querySelector('b').textContent=count?String(count):''});
 lastMarked=-1;markNotes(here());by('count').textContent=entries.length;by('badge').textContent=entries.length||'';list.hidden=!entries.length;by('empty').hidden=!!entries.length;syncExports();
 pinKey='';drawPins()
}
function add(){
 if(!comment.value.trim())return false;
 const n={...(draft||{frame:here(),pin:null}),text:comment.value.trim()};if(n.id)notes=notes.filter(a=>a.id!==n.id);else n.id=uid();
 notes.push(n);clearDraft();refresh();save();
 const rows=Array.from(by('items').children),el=rows.find(x=>x.querySelector('.dot')?.textContent===String(notes.indexOf(n)+1));
 if(el){const list=by('items');list.scrollTop+=el.getBoundingClientRect().top-list.getBoundingClientRect().top-6}
 if(local)say('Lokal gespeichert. Wähle „Für ChatGPT kopieren“ und füge den Text in den Chat ein.');else say('Notiz erfasst. Kopiere sie für ChatGPT und sichere vor dem Schließen eine JSON-Kopie.');return true
}
let lastMarked=-1;
function markNotes(f){
 if(lastMarked===f)return;
 lastMarked=f;
 for(const row of by('items').children)row.classList.toggle('current',Number(row.dataset.at)===f)
}
function tick(){
 if(!video.paused)guidedFrame(here());
 if(loop!==-1&&!video.paused&&video.currentTime*fps>=cuts[loop+1]-.02)video.currentTime=cuts[loop]/fps;
 const f=here(),s=scene(f),display=video.currentTime>=40?total:f;
 if(active!==s){active=s;cueTask(s);
 by('frameTitle').textContent=fullNames[s];
 by('frameTitle').title=fullNames[s];
 by('sceneIndex').textContent=String(s+1).padStart(2,'0')+' / '+names.length;
 sceneButtons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===s)));displayZoom();
 const strip=by('scenes'),b=sceneButtons[s];if(strip.scrollWidth>strip.clientWidth){const box=b.getBoundingClientRect(),outer=strip.getBoundingClientRect();if(box.left<outer.left||box.right>outer.right)strip.scrollLeft+=box.left-outer.left-(outer.width-box.width)/2}}
 by('time').textContent=clock(display);by('seek').value=f+1;by('seek').setAttribute('aria-valuetext',names[s]+' · Bild '+(f+1)+' · '+clock(f));
 if(document.activeElement!==by('frameNo'))by('frameNo').value=f+1;
 by('back').disabled=by('mobileBack').disabled=f===0;by('forward').disabled=by('mobileNext').disabled=f===total-1;
 by('scrub').style.setProperty('--pos',100*f/(total-1)+'%');markNotes(f);timeNote();drawPins();showCaptions()
}
function seek(f,pause=false){by('hero').hidden=true;if(pause)video.pause();f=clamp(f,0,total-1);if(loop!==-1)loop=scene(f);video.currentTime=(f+.01)/fps;tick()}
function frameLoop(){tick();if(!video.paused)raf=requestAnimationFrame(frameLoop)}
function play(){if(video.ended||video.currentTime>=40)seek(loop===-1?0:cuts[loop]);video.play().catch(()=>{if(video.error)by('reader').hidden=false})}
function toggle(){if(video.paused)play();else video.pause()}
video.onplay=()=>{by('hero').hidden=true;setIcon('play','pause','Pause (Leertaste)');cancelAnimationFrame(raf);frameLoop()};
video.onpause=()=>{setIcon('play','play','Abspielen (Leertaste)');cancelAnimationFrame(raf);tick()};
video.onended=()=>{if(loop!==-1){seek(cuts[loop]);play()}else tick()};
video.ontimeupdate=video.onseeked=tick;
video.onerror=()=>{by('hero').hidden=true;by('reader').hidden=false};
video.onloadedmetadata=()=>{by('reader').hidden=true;if(!track)prepareTrack();tick()};
video.onloadeddata=tick;
video.onclick=event=>{
 if(document.fullscreenElement||video.webkitDisplayingFullscreen)return;
 by('hero').hidden=true;video.pause();const box=by('viewer').getBoundingClientRect(),a=view(),p={x:clamp(((event.clientX-box.left)/box.width-a.tx)/a.z,0,1),y:clamp(((event.clientY-box.top)/box.height-a.ty)/a.z,0,1)};
 if(!by('preview').hidden){updateZoom({...p,z:a.z===1?1.25:a.z});return}
 railMode(true);draft={id:draft?.id,frame:here(),pin:p};syncDraft();noteFocus()
};
comment.oninput=()=>{if(!draft){video.pause();draft={frame:here(),pin:null}}if(!comment.value&&!draft.pin&&!draft.id)draft=null;syncDraft();syncExports()};
comment.onfocus=()=>{video.pause();showZoom(false)};
comment.onkeydown=e=>{if((e.metaKey||e.ctrlKey)&&e.key==='Enter'){e.preventDefault();add()}};
by('jump').onclick=()=>{if(draft)moveTo(draft)};
by('add').onclick=add;by('cancel').onclick=clearDraft;
by('unpin').onclick=()=>{if(draft){draft.pin=null;syncDraft()}};
by('hero').onclick=by('play').onclick=toggle;
by('back').onclick=by('mobileBack').onclick=()=>seek(here()-1,true);
by('forward').onclick=by('mobileNext').onclick=()=>seek(here()+1,true);
const inputFrame=by('frameNo');
inputFrame.onfocus=()=>{video.pause();inputFrame.select()};
inputFrame.onchange=()=>{
 const valid=Number.isFinite(inputFrame.valueAsNumber);
 const f=valid?clamp(Math.round(inputFrame.valueAsNumber),1,total):here()+1;
 inputFrame.value=f;seek(f-1,true);
};
inputFrame.onblur=()=>inputFrame.value=here()+1;
inputFrame.onkeydown=e=>{
 if(e.key==='Enter'){e.preventDefault();inputFrame.onchange();inputFrame.blur()}
 if(e.key==='Escape'){inputFrame.value=here()+1;inputFrame.blur()}
};
window.addEventListener('pagehide',()=>video.pause());

by('speed').onchange=e=>video.playbackRate=Number(e.target.value);
by('mute').onclick=()=>video.muted=!video.muted;
video.onvolumechange=()=>setIcon('mute',video.muted?'silent':'sound',video.muted?'Ton einschalten':'Stummschalten');
by('loop').onclick=()=>{loop=loop===-1?active:-1;by('loop').setAttribute('aria-pressed',String(loop!==-1));if(loop!==-1){seek(cuts[loop]);play()}};
by('magnify').onclick=()=>showZoom(by('preview').hidden);
by('doneZoom').onclick=()=>showZoom(false);by('resetZoom').onclick=()=>updateZoom(fresh());
by('zoom').oninput=e=>{video.pause();updateZoom({...zooms[active],z:Number(e.target.value)/100})};
by('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(video.requestFullscreen){video.controls=true;await video.requestFullscreen()}else if(video.webkitEnterFullscreen)video.webkitEnterFullscreen();else say('Vollbild ist hier nicht verfügbar.')}catch{video.controls=false;say('Öffne die Datei für Vollbild direkt im Browser.')}};
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)video.controls=false;showCaptions()});
by('seek').onpointerdown=()=>{wasPlaying=!video.paused;video.pause()};
by('seek').oninput=e=>seek(Number(e.target.value)-1,true);
by('seek').onchange=by('seek').onpointerup=by('seek').onpointercancel=()=>{if(wasPlaying)play();wasPlaying=false};
document.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey||document.querySelector('dialog[open]')||e.target.closest('input,textarea,select'))return;
 if(e.code==='KeyU'&&clips.length){e.preventDefault();by('subtitle').click()}
 if(e.code==='Space'&&!e.target.closest('button')){e.preventDefault();toggle()}
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();seek(here()+(e.key==='ArrowRight'?1:-1)*(e.shiftKey?fps:1),true)}
});
function describe(p){const v=pixel(p);return 'X '+v.x+' · Y '+v.y+' px'}
function brief(){
 const out=['Bitte überarbeite den 40-sekündigen GradeCrew-Schulgartenfilm (GC-DESIGN-05, Schnitt '+cutId+') anhand dieser Wünsche. Behalte das 4K-Format und die übrigen Szenen bei. Die Zeitangaben beziehen sich auf diese 40-Sekunden-Fassung mit 30 Bildern pro Sekunde. Die Bildzählung beginnt bei 1. Bildpunkte sind auf 3840 × 2160 Pixel umgerechnet. Der Ursprung liegt links oben bei (0, 0).',''];
 names.forEach((_,s)=>{
 const group=notes.filter(n=>scene(n.frame)===s),a=zooms[s];if(!group.length&&a.z===1)return;
 out.push(sceneName(s));if(a.z>1)out.push('• Zoomwunsch für diese Szene auf '+Math.round(a.z*100)+' %, Fokus bei '+describe(a)+'.');
 group.forEach(n=>out.push('• '+clock(n.frame)+' (Bild '+(n.frame+1)+' von 1200)'+(n.pin?' bei '+describe(n.pin):'')+' — '+n.text));out.push('')
 });return out.join('\n').trim()
}
by('copy').onclick=async()=>{
 if(comment.value.trim())add();const value=brief();
 try{await navigator.clipboard.writeText(value);say('Kopiert. Jetzt im Chat zum Pitchfilm einfügen.')}
 catch{by('handoff').value=value;by('manual').showModal();by('handoff').focus();by('handoff').select()}
};
by('selectAll').onclick=()=>{by('handoff').focus();by('handoff').select()};
by('options').onclick=()=>{video.pause();by('archive').showModal()};
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
function downloadFile(name,type,parts){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(parts,{type}));a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);by('archive').close()
}
by('download').onclick=()=>{if(comment.value.trim())add();downloadFile('GradeCrew-Schulgarten-Notizen.json','application/json',[JSON.stringify(payload(),null,2)])};
by('downloadText').onclick=()=>{if(comment.value.trim())add();downloadFile('GradeCrew-Schulgarten-Aenderungen.txt','text/plain;charset=utf-8',[brief()])};
by('shareDocument').onclick=()=>{
 if(comment.value.trim())add();
 const doc=pristine.cloneNode(true),fork={...payload(),snapshotId:uid()};
 doc.querySelector('#snapshot').textContent=JSON.stringify(fork).replace(/</g,'\\u003c');
 const prefix=doc.outerHTML.replace(/<\/body>\s*<\/html>\s*$/i,'');
 downloadFile('GradeCrew-Mitmachstudio-Notizen.html','text/html;charset=utf-8',['<!doctype html>\n',prefix,'\n',by('source').outerHTML,'\n',by('boot').outerHTML,'\n</body>\n</html>'])
};
by('restore').onclick=()=>by('import').click();
by('import').onchange=async e=>{
 const file=e.target.files[0];e.target.value='';if(!file)return;by('archive').close();
 try{
 if(file.size>5000000)throw Error();
 const data=JSON.parse(await file.text()),{items,lens}=safe(data);
 if(data.cutId&&data.cutId!==cutId&&!confirm('Diese Notizen stammen aus einer anderen Fassung. Trotzdem ergänzen?'))return;
 let added=0,conflict=0;
 for(const n of items){
 if(notes.some(x=>x.frame===n.frame&&x.text===n.text&&x.pin?.x===n.pin?.x&&x.pin?.y===n.pin?.y))continue;
 if(notes.some(x=>x.id===n.id))n.id=uid();notes.push(n);added++}
 lens.forEach((a,s)=>{if(a.z>1){if(zooms[s].z===1){zooms[s]=a;added++}else if(JSON.stringify(a)!==JSON.stringify(zooms[s]))conflict++}});
 displayZoom();refresh();save();say(added+' Wünsche ergänzt.'+(conflict?' Bestehende Zoomwerte wurden beibehalten.':''))
 }catch{say('Wähle die JSON-Datei mit den Notizen zu diesem Pitchfilm.')}
};
by('chooseFilm').onclick=by('replaceFilm').onclick=()=>by('media').click();
by('media').onchange=e=>{
 const file=e.target.files[0];e.target.value='';if(!file)return;by('archive').close();
 const url=URL.createObjectURL(file),trial=document.createElement('video');trial.preload='metadata';
 const reject=()=>{URL.revokeObjectURL(url);say('Bitte wähle den 40-Sekunden-Film von GradeCrew im Querformat.')};
 trial.onerror=reject;trial.onloadedmetadata=()=>{if(!(Math.abs(trial.duration-40)<.04&&Math.abs(trial.videoWidth/trial.videoHeight-16/9)<.02))return reject();
 const now=here();if(track){track.mode='disabled';track=null}if(tempUrl)URL.revokeObjectURL(tempUrl);tempUrl=url;video.src=url;video.addEventListener('loadedmetadata',()=>{video.playbackRate=Number(by('speed').value);seek(now,true)},{once:true});by('versionMeta').textContent=trial.videoWidth===3840?'4K · 40 s · 30 fps':'Full HD · 40 s · 30 fps';say('Film für diese Sitzung geladen.')};trial.src=url
};
window.addEventListener('beforeunload',e=>{if(comment.value.trim()||(!local&&(notes.length||zooms.some(a=>a.z>1)))){e.preventDefault();e.returnValue=''}});
