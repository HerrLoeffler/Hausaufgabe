"""Build the offline director view for the login cut from the V1 studio export."""
import base64, hashlib, re, sys, json
from pathlib import Path
assert len(sys.argv)==3, "python regie.py /path/to/pitch-studio /path/to/exports"
src,dst=map(Path,sys.argv[1:])
manifest=json.loads((src/'proof/masters.json').read_text())
def checked(name):
    b=(src/'film'/name).read_bytes()
    assert hashlib.sha256(b).hexdigest()==manifest[name]['sha256']
    return b
page=checked('GradeCrew-Studio.html').decode()
music=(src/'film-musik/GradeCrew-Web.mp4').read_bytes()
assert len(music)==12393697
def patch(a,b):
    global page
    assert page.count(a)==1,(a,page.count(a))
    page=page.replace(a,b)
proxy=(dst/'Deck-HD.mp4').read_bytes()
assert len(proxy)>10000000
a=page.index('id="source">data:video/mp4;base64,')+len('id="source">data:video/mp4;base64,')
page=page[:a]+base64.b64encode(proxy).decode()+page[page.index('</script>',a):]
patch("const cutId='d81a3756471d';","const cutId='"+hashlib.sha256(proxy).hexdigest()[:12]+"';")
lines=[[3.28,6.12,"Remy · Sag mir das Thema und die Klasse.\nDann legen wir los!"],[11.14,13.83,"Emmi · Diese Frage können wir\nnoch klarer machen."],[22.04,23.98,"Wilma · Passen die Lösungen und die Punkte?"]]
a=page.index('>',page.index('<script id="transcript"'))+1
page=page[:a]+json.dumps(lines,ensure_ascii=False)+page[page.index('</script>',a):]
patch('<title>GradeCrew Studio · Pitchfilm</title>','<title>GradeCrew · Regie für den 30-Sekunden-Pitch</title>')
patch('Pitchfilm</h1>', 'Pitchstudio</h1>')
patch('</style>', '''.viewer{container-type:inline-size}
#titleOverlay{position:absolute;z-index:1;pointer-events:none;top:5%;left:50%;transform:translateX(-50%);white-space:pre-wrap;overflow-wrap:anywhere;width:max-content;max-width:89%;text-align:center;background:#100e26ef;color:white;border:1px solid #ffffff3d;font:600 clamp(13px,3cqw,52px)/1.15 "Avenir Next",sans-serif;letter-spacing:-.02em;border-radius:.42em;padding:.35em .68em;box-shadow:0 6px 24px #12112e38}
#pins{z-index:2}#zoomChip{z-index:3;top:auto;bottom:3%;left:2%}
#saved{font-size:12px}
#tone{font-size:13px;font-weight:600;display:inline-flex;align-items:center;gap:8px;color:#dcdeec}
#tone select{border:1px solid #45465b;background:#222535;border-radius:8px;padding:7px;min-height:40px}
#tips{font-size:12px;line-height:1.55;color:#c1b6ee;margin-top:8px}
#tips summary{cursor:pointer;min-height:24px;padding-top:3px}
#tips p{margin:4px 0 6px}
#tips button{background:#35334b;color:#f3f0ff;min-height:30px;font-weight:600;padding:4px 9px;margin:3px 4px 3px 0}
#tips button:hover{background:#494069}
#ready{font-size:12px;color:#9ae4ce;line-height:1.45;margin:7px 0 3px}
#commandHelp{color:#d4d7ec}
#stageControls{display:flex;flex-wrap:wrap;gap:7px;align-items:center;justify-content:space-between;margin-top:14px}
#stageControls button{font-size:13px;min-height:35px;padding:0 12px}
#pRun{background:#353147}
#toggleEdits{border:1px solid #494c63}
#viewer:fullscreen,#viewer.standalone{background:black;width:100vw;height:100dvh;border-radius:0;display:grid;place-items:center}
#viewer.standalone{position:fixed;inset:0;z-index:6}
#viewer.standalone video,#viewer:fullscreen video{cursor:pointer;max-width:100%;max-height:100%}
#viewer.standalone #pins,#viewer.standalone #zoomChip,#viewer:fullscreen #pins,#viewer:fullscreen #zoomChip{display:none}
#exitShow{display:none}
.standalone #exitShow,#viewer:fullscreen #exitShow{display:block;position:absolute;right:13px;top:14px;opacity:0;background:#171729c9;height:38px;min-height:0;width:38px;z-index:9;border:1px solid #ffffff60}
.standalone #exitShow:focus,#viewer:fullscreen #exitShow:focus,#viewer:hover #exitShow:hover,#viewer.showExit #exitShow{opacity:1}
#viewer #exitShow svg{vertical-align:middle}
@media(max-width:900px){#saved{display:none}}
@media(max-width:720px){#tone span{display:none}.top{height:60px}.actions{gap:6px}#tone select{font-size:12px;padding:4px;max-width:120px;min-height:36px}.brand{min-width:0}#stageControls{margin-top:7px}}
@media(max-width:480px){.top .brand h1{display:none}#stageControls button{font-size:12px;padding:0 8px}#tone select{max-width:104px}}
@media(max-width:365px){#tone select{max-width:90px}#stageControls{gap:4px}#stageControls button{font-size:11px}}
</style>''')
patch('<button id="options"', '''<label id="tone"><span>Tonspur</span><select id="mix" aria-label="Tonspur des ganzen Films"><option value="crew">Mit Stimmen</option><option value="music">Nur Musik</option></select></label><button id="options"''')
patch('<div id="pins"></div>', '''<div id="titleOverlay" hidden></div><div id="pins"></div><button id="exitShow" data-icon="x" aria-label="Präsentation beenden"></button>''')
patch('<nav id="scenes"', '''<div id="stageControls"><button id="pRun" class="neutral" data-icon="play">Ab Anfang präsentieren</button><button id="toggleEdits" aria-pressed="true" hidden>Original ansehen</button></div>
<nav id="scenes"''')
patch('placeholder="Was soll hier anders werden?"','placeholder="z. B. Zoom auf 130 % oder eine freie Regienotiz"')
patch('<div class="row submit">','''<div id="ready" role="status" hidden></div>
<details id="tips"><summary>Was kann ich direkt ausprobieren?</summary>
<p id="commandHelp">Ein Befehl pro Zeile. Der Zoom richtet sich auf deinen Bildpunkt. Tempo und Zoom gelten für die Szene, ein Titel ab der Markierung bis zum Szenenende.</p>
<button type="button" data-cmd="Zoom auf 130 %">Zoom 130 %</button><button type="button" data-cmd="Tempo 75 %">Langsamer</button><button type="button" data-cmd="Titel: ">Titel ergänzen</button>
<p>Andere Wünsche bleiben Notizen. Du kannst sie unten für den nächsten 4K-Schnitt kopieren. Die Vorschau verändert die MP4 nicht.</p></details>
<div class="row submit">''')
patch('Füge den Text in den Chat zum Pitchfilm ein. So kann ChatGPT die markierten Stellen im nächsten Schnitt ändern.', 'Füge den kopierten Text hier im Chat zum Pitchfilm ein. Die Seite verschickt nichts automatisch.')
patch('Füge den kopierten Text hier im Chat zum Pitchfilm ein.', 'Füge den kopierten Text in den Chat zum Pitchfilm ein.')
patch('const pristine=', '''let showing=false,useEdits=true,isTemp=false,activeMix="crew",exitTimer,swap=0,sourceUrls={};
const pristine=''')
patch("snapshot.snapshotId:key;", "snapshot.snapshotId:key+'.regie';")
patch("function payload(){return {project:key,", "function payload(){return {project:key,audio:activeMix,")
patch("return {items,lens}","return {items,lens,audio:data.audio==='music'?'music':'crew'}")
page=page.replace('notes=x.items;zooms=x.lens','notes=x.items;zooms=x.lens;activeMix=x.audio')
patch("const mode=subtitles&&!outside?", "const mode=subtitles&&activeMix==='crew'&&!outside?")
patch("if(subtitles&&(outside||!track)){","if(subtitles&&activeMix==='crew'&&(outside||!track)){")
patch("function view(){",r'''function commands(text){
 const a={};
 for(let line of text.trim().split(/\n/)){
   let s=line.trim().replace(/\.$/,'');
   const z=s.match(/^(?:bitte )?(?:hier )?(?:zoom(?:en)?(?: auf)?\s*(\d{3})\s*%?|(\d{3})\s*%\s*zoom)$/i);
   const v=s.match(/^tempo(?: auf)?\s*(\d{2,3})\s*%?$/i);
   const h=line.trim().match(/^titel\s*:\s*(.{1,76})$/i);
   if(z){let n=Number(z[1]||z[2]);if(n>=100&&n<=200)a.zoom=n/100}
   if(v&&+v[1]>=50&&+v[1]<=150)a.rate=Number(v[1])/100;
   if(/^(?:bitte )?(?:hier )?(?:etwas )?langsamer$/i.test(s))a.rate=.75;
   if(/^(?:bitte )?(?:hier )?(?:etwas )?schneller$/i.test(s))a.rate=1.25;
   if(h)a.title=h[1].trim()
 }
 return a
}
function showReady(){
 const a=commands(comment.value),words=[];
 if(a.zoom)words.push('Zoom '+Math.round(a.zoom*100)+' %');
 if(a.rate)words.push('Tempo '+Math.round(a.rate*100)+' %');
 if(a.title)words.push('Titel einblenden');
 by('ready').textContent=words.length?'Vorschau für '+names[scene(draft?.frame??here())]+' · '+words.join(' · '):'';
 by('ready').hidden=!words.length;if(words.length)by('add').querySelector('span').textContent='Anwenden'
}
let edits=names.map(()=>({titles:[]}));
function recalc(){
 edits=names.map(()=>({titles:[]}));
 for(const n of notes){const a=commands(n.text),e=edits[scene(n.frame)];
  if(a.zoom)e.lens={z:a.zoom,x:n.pin?.x??.5,y:n.pin?.y??.5};
  if(a.rate)e.rate=a.rate;
  if(a.title)e.titles.push({f:n.frame,text:a.title})
 }
 by('toggleEdits').hidden=!zooms.some(a=>a.z!==1)&&!edits.some(a=>a.titles.length||a.lens||a.rate);
 by('toggleEdits').textContent=useEdits?'Original ansehen':'Änderungen zeigen';
 by('toggleEdits').setAttribute('aria-pressed',String(useEdits));
 if(active>=0){displayZoom();effects()}
}
function effects(){
 const s=scene(here()),e=useEdits?edits[s]:null;
 const speed=Math.round(Number(by('speed').value)*(e?.rate||1)*10000)/10000;
 if(video.playbackRate!==speed)video.playbackRate=speed;
 const t=e?.titles.filter(a=>a.f<=here()).at(-1)?.text||'';
 const box=by('titleOverlay');if(box.textContent!==t)box.textContent=t;box.hidden=!t;
 const status=by('zoomChip'),magnify=view().z;
 const labels=[];if(magnify>1)labels.push('Zoom '+Math.round(100*magnify)+' %');
 if(e?.rate&&e.rate!==1)labels.push('Tempo '+Math.round(e.rate*100)+' %');
 status.hidden=labels.length===0;const msg=labels.join(' · ');
 if(status.querySelector('span').textContent!==msg)status.querySelector('span').textContent=msg
}
function view(){''')
patch('const a=zooms[Math.max(active,0)],x=', 'const i=Math.max(active,0),a=!useEdits?fresh():(zooms[i].z>1?zooms[i]:(edits[i].lens||zooms[i])),x=')
patch("function updateZoom(a){zooms[active]=a;", "function updateZoom(a){useEdits=true;zooms[active]=a;")
patch("by('add').disabled=!comment.value.trim();", "showReady();by('add').disabled=!comment.value.trim();")
patch("notes.sort((a,b)=>a.frame-b.frame);","notes.sort((a,b)=>a.frame-b.frame);recalc();")
patch("notes.push(n);clearDraft();refresh();save();", """const cmd=commands(n.text),instant=Object.keys(cmd).length>0;
 if(instant){useEdits=true;if(cmd.zoom)zooms[scene(n.frame)]=fresh();seek(n.frame,true)}
 notes.push(n);clearDraft();refresh();save();
 if(instant)say('Vorschau aktualisiert. Lösche die Notiz, um die Änderung zurückzunehmen.')""")
patch("timeNote();drawPins();showCaptions()", "timeNote();drawPins();effects();showCaptions()")
patch("if(document.fullscreenElement||video.webkitDisplayingFullscreen)return;", "if(showing){toggle();return}if(document.fullscreenElement||video.webkitDisplayingFullscreen)return;")
patch("by('speed').onchange=e=>video.playbackRate=Number(e.target.value);","by('speed').onchange=effects;")
patch("if(loop!==-1){seek(cuts[loop]);play()}else tick()", "if(loop!==-1){seek(cuts[loop]);play()}else{tick();if(showing)stopShow()}")
patch("names.forEach((_,s)=>{", """out.push(activeMix==='music'?'Tonspur für den Pitch ohne Stimmen.':'Tonspur für den Pitch mit Crew-Stimmen.');
 if(edits.some(e=>e.rate))out.push('Tempoangaben beziehen sich auf das Original. Passe die Übergänge an, damit die Zieldauer 30 Sekunden bleibt.');
 names.forEach((_,s)=>{""")
patch("const now=here();if(tempUrl)URL.revokeObjectURL(tempUrl);tempUrl=url;", "const now=here();if(isTemp&&tempUrl)URL.revokeObjectURL(tempUrl);isTemp=true;tempUrl=url;by('external').hidden=false;by('mix').value='external';")
patch('<option value="music">Nur Musik</option>', '<option value="music">Nur Musik</option><option value="external" id="external" hidden disabled>Eigene MP4</option>')
patch("by('source').outerHTML,'\\n',by('boot').outerHTML", "by('source').outerHTML,'\\n',by('musicSrc').outerHTML,'\\n',by('boot').outerHTML")
patch("tick();refresh();\n</script>", r'''document.querySelectorAll('[data-cmd]').forEach(b=>b.onclick=()=>{
 comment.value=(comment.value.trim()?comment.value.trim()+'\n':'')+b.dataset.cmd;
 comment.dispatchEvent(new Event('input'));noteFocus()
});
by('toggleEdits').onclick=()=>{useEdits=!useEdits;recalc();drawPins();showCaptions()};
function getSource(name){
 if(sourceUrls[name])return sourceUrls[name];
 const s=by(name==='music'?'musicSrc':'source').textContent.trim(),idx=s.indexOf(',')+1;
 if(!idx)throw Error();const parts=[];
 for(let i=idx;i<s.length;i+=65536){const part=atob(s.slice(i,i+65536)),b=new Uint8Array(part.length);for(let j=0;j<b.length;j++)b[j]=part.charCodeAt(j);parts.push(b)}
 return sourceUrls[name]=URL.createObjectURL(new Blob(parts,{type:'video/mp4'}))
}
function soundLabel(){by('mix').value=activeMix;by('subtitle').disabled=activeMix==='music';showCaptions()}
by('mix').onchange=()=>{
 const next=by('mix').value;if(!['crew','music'].includes(next))return;
 const f=here(),running=!video.paused,job=++swap;video.pause();
 let url;try{url=getSource(next)}catch{soundLabel();say('Diese Tonspur konnte nicht geladen werden.');return}
 if(isTemp&&tempUrl)URL.revokeObjectURL(tempUrl);isTemp=false;by('external').hidden=true;
 tempUrl=url;activeMix=next;soundLabel();save();
 video.addEventListener('loadedmetadata',()=>{if(job!==swap)return;seek(f,true);if(running)play()},{once:true});
 video.src=tempUrl
};
const viewer=by('viewer');
function showExit(){viewer.classList.add('showExit');clearTimeout(exitTimer);exitTimer=setTimeout(()=>viewer.classList.remove('showExit'),1500)}
function stopShow(){
 if(!showing)return;showing=false;video.pause();viewer.classList.remove('standalone');
 if(document.fullscreenElement===viewer)document.exitFullscreen().catch(()=>{});
 by('pRun').focus({preventScroll:true})
}
by('exitShow').onclick=stopShow;
document.addEventListener('fullscreenchange',()=>{if(showing&&!document.fullscreenElement)stopShow()});
viewer.addEventListener('pointermove',()=>{if(showing)showExit()});
viewer.addEventListener('touchstart',()=>{if(showing)showExit()},{passive:true});
document.addEventListener('keydown',e=>{if(e.key==='Escape')stopShow()});
by('pRun').onclick=()=>{
 if(comment.value.trim())add();showZoom(false);loop=-1;by('loop').setAttribute('aria-pressed','false');
 showing=true;by('speed').value='1';viewer.classList.add('standalone');by('exitShow').blur();by('pRun').blur();
 if(viewer.requestFullscreen)viewer.requestFullscreen().catch(()=>{});
 seek(0,true);play()
};
tick();refresh();
</script>''')
page=page.split('<script id="boot">')[0]+'<script type="application/octet-stream" id="musicSrc">data:video/mp4;base64,'+base64.b64encode(music).decode()+'</script>\n'+'''<script id="boot">
try{tempUrl=getSource(activeMix);video.src=tempUrl;soundLabel()}catch{by('reader').hidden=false}
</script>
</body></html>'''
dst.mkdir(exist_ok=True,parents=True)
(dst/'GradeCrew-Pitchstudio.html').write_text(page)
print(len(page),hashlib.sha256(page.encode()).hexdigest())
