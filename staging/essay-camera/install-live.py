"""Build the four-path Staging delta. Preserve unrelated teacher, PDF, and upload flows."""
from pathlib import Path
import sys,hashlib
source,out=map(Path,sys.argv[1:3])
ui=source.read_text()
if hashlib.sha256(ui.encode()).hexdigest()!='593ff24aa8c7673c0eada653c4755232b818fce99bdc419ff3e487b8f2d34e5c':
    raise ValueError('review changed scan host first')
def swap(a,b):
    global ui
    if ui.count(a)!=1:raise ValueError(a)
    ui=ui.replace(a,b)
swap('  function openCamera(){',"""  let pilot=false,requested=null;
  function openCamera(){""")
swap('scanPage({number,previous,signal})','scanPage({number,previous,signal,recognition:pilot})')
swap('          livePages.set(saved.captureId,shot.signature);',"""          livePages.set(saved.captureId,shot.signature);
          if(pilot&&shot.recognize&&['ready','prepared'].includes(saved.state)){
            requested={id:saved.captureId,digest,revision:state.revision,expires:Date.now()+60000};
            await refresh();
          }""")
swap("    const next=await call({action:teacher?'review':'list'});", """    let next=await call({action:teacher?'review':'list'});
    if(closed||!box.isConnected)return;
    if(requested){
      const page=next.pages.find(p=>p.captureId===requested.id);
      if(!page||page.original?.sha256!==requested.digest||next.revision!==requested.revision||
         Date.now()>requested.expires||!['ready','prepared'].includes(page.state))requested=null;
      else if(page.state==='prepared'){
        // One explicit action on this exact photo. Never replay on reload, failure, or replacement.
        requested=null;
        clearTimeout(poll);
        message.textContent='Die KI liest deine Seite …';
        await call({action:'recognize',captureId:page.captureId,consent:true});
        if(closed||!box.isConnected)return;
        next=await call({action:'list'});
      }
    }""")
swap("      if(p.state==='prepared'&&!teacher){","      if(p.state==='prepared'&&!teacher&&requested?.id!==p.captureId){")
swap("    if(!teacher&&state.pages.length<8&&!paperTransfer&&navigator.mediaDevices", """    if(pilot&&!state.pages.length)message.textContent='Lege das Blatt auf einen dunklen Tisch. Nur erfundene Texte ohne Namen.';
    if(!teacher&&state.pages.length<8&&!paperTransfer&&navigator.mediaDevices""")
swap("      controls.append(live);","""      if(pilot)live.style.cssText+=';min-height:50px;width:100%;border-radius:13px;font-size:18px';
      controls.append(live);""")
swap("if(!teacher&&state.pages.length<8)controls.append(picker('Seite fotografieren',{camera:true}),picker('Bilder oder PDF auswählen'));","""if(!teacher&&state.pages.length<8){
      const options=[picker('Seite fotografieren',{camera:true}),picker('Bilder oder PDF auswählen')];
      if(pilot&&controls.querySelector('button')&&navigator.mediaDevices?.getUserMedia&&globalThis.HTMLDialogElement){
        const alt=el('details');alt.style.cssText='width:100%;padding:6px 0';
        const summary=el('summary','Foto oder Datei verwenden');summary.style.cssText='padding:10px 0;cursor:pointer';
        alt.append(summary,...options);controls.append(alt);
      }else controls.append(...options);
    }""")
swap("if(!teacher&&!p.sourceDocument)imageTools.append(picker('Neu fotografieren',{camera:true,replacing:true}));content.append(imageTools);","""if(!teacher&&!p.sourceDocument)imageTools.append(picker('Neu fotografieren',{camera:true,replacing:true}));
    if(pilot&&p.firstTranscript&&!photoUrl){
      const options=el('details');options.append(el('summary','Foto prüfen oder ersetzen'),imageTools);content.append(options);
    }else content.append(imageTools);""")
swap("content.append(el('h4','Erste Erkennung'));const first=el('div');first.className='scanFirst';","""const first=el('div');first.className='scanFirst';""")
swap("}content.append(first);", """}
      if(pilot&&state.mode!=='view'){
        const original=el('details');original.open=p.firstTranscript.lines.some(l=>l.uncertain);
        original.append(el('summary',original.open?'Bitte prüfe die gelben Stellen.':'Erste Abschrift ansehen'),first);
        content.append(original);
      }else content.append(el('h4','Erste Erkennung'),first);""")
swap("content.append(wrap);\n    }\n    const incomplete=", """if(pilot&&!field.value){
        const extra=el('details');extra.append(el('summary','Etwas ergänzen'),wrap);content.append(extra);
      }else content.append(wrap);
    }
    const incomplete=""")
swap('  return dispose;',"""  if(!teacher&&!paperTransfer&&host.classList.contains('essayScanArea')&&location.hostname==='gradecrew-staging-2026.web.app'){
    const id=(new URLSearchParams(location.search).get('test')||'').toUpperCase();
    void crypto.subtle.digest('SHA-256',new TextEncoder().encode(id)).then(bytes=>{
      const pin=Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('');
      if(pin!=='d11802c9a81d5ec98a2ac0ce8217351726d3234a4ba40e7537102ed41a26ccf7'||closed||!box.isConnected||busy||state)return;
      pilot=true;
      return perform(refresh);
    }).catch(()=>{});
  }
  return dispose;""")
out.mkdir(parents=True,exist_ok=True)
for path,data in [('scan-ui.mjs',ui),('sheet-plane.mjs',Path('sheet-plane.mjs').read_text()),('page-mosaic.mjs',Path('page-mosaic.mjs').read_text()),('essay-camera.mjs',Path('live-camera.mjs').read_text())]:
    (out/path).write_text(data)
    print(path,hashlib.sha256(data.encode()).hexdigest())

