// Compose into a copy of the exact private hosting source. No network or deploy.
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
const [source,output]=process.argv.slice(2);
if(!source||!output)throw Error('node install.mjs <hosting-root> <empty-output>');
let ui=await readFile(join(source,'scan/scan-ui.mjs'),'utf8');
const hash=createHash('sha256').update(ui).digest('hex');
const wave=hash==='06b4eb4946e190dd46ef8ac1f887ef04a9a3865afbe53647898b8158297da1ad';
if(!wave&&hash!=='0f71fea4b8e76f8dab36027ccb03a28cb97be53cd664deee837cec0780bb0e56')throw Error('Unknown scan build '+hash);
function edit(from,to){
  if(ui.split(from).length!==2)throw Error('Unexpected anchor: '+from);
  ui=ui.replace(from,()=>to);
}
const scope=wave?'!paperTransfer&&!comparison&&!localSuggestion?.getLeaveState().busy&&!localSuggestion?.getLeaveState().hasDraft':'true';
const anchor='  function clearPhoto()';
edit(anchor,`  const cameraLifetime=new AbortController(), livePages=new Map();
  function openCamera(){
    if(busy||teacher||!(${scope}))return;
    if(!state.pages.length&&answer?.value?.trim()){
      message.textContent='Im Antwortfeld steht bereits Text. Sichere ihn vor dem Wechsel zur Handschrift.';
      return;
    }
    return perform(async()=>{
      const signal=cameraLifetime.signal;
      clearTimeout(poll);
      try{
        const {scanPage}=await import('./essay-camera.mjs');
        while(!signal.aborted&&box.isConnected&&state.pages.length<8){
          const number=state.pages.length+1;
          const previous=state.pages.map(p=>livePages.get(p.captureId)).filter(Boolean);
          const shot=await scanPage({number,previous,signal});
          if(!shot||signal.aborted||!box.isConnected)break;
          const bytes=await shot.file.arrayBuffer();
          const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
          if(signal.aborted||!box.isConnected)return;
          message.textContent='Seite '+number+' wird gespeichert …';
          let receipt;
          try{
            const original=await base64(shot.file);
            if(signal.aborted||!box.isConnected)return;
            receipt=await call({action:'add',expectedRevision:state.revision,page:number,replace:false,original});
            if(signal.aborted||!box.isConnected)return;
            clearPhoto();selected=number-1;
            await refresh();
          }catch{
            if(signal.aborted)return;
            try{await refresh();}catch{}
            throw Error('Speicherung unklar. Prüfe die Seitenliste, bevor du erneut scannst.');
          }
          if(signal.aborted||!box.isConnected)return;
          const saved=state.pages[number-1];
          if(!receipt?.captureId||saved?.captureId!==receipt.captureId||saved.original?.sha256!==digest||saved.state==='pendingUpload')
            throw Error('Prüfe die gespeicherte Seite vor dem Weitermachen.');
          livePages.set(saved.captureId,shot.signature);
          if(!shot.next||saved.state==='needsSinglePage')break;
          clearTimeout(poll);
        }
      }finally{
        if(!signal.aborted&&box.isConnected&&state.pages.some(p=>['ready','recognizing','ocrRequested'].includes(p.state))){
          clearTimeout(poll);poll=setTimeout(()=>{if(!signal.aborted&&box.isConnected)void perform(refresh);},2400);
        }
      }
    },true);
  }
  ${anchor.trim()}`);
edit(wave?'closed=true;dismissComparison();':'return ()=>{clearTimeout(poll);',
  wave?'closed=true;cameraLifetime.abort();livePages.clear();dismissComparison();':'return ()=>{cameraLifetime.abort();livePages.clear();clearTimeout(poll);');
const picker="if(!teacher&&state.pages.length<8)controls.append(picker('Seite fotografieren'";
edit(picker,`if(!teacher&&state.pages.length<8&&${wave?'!paperTransfer':'true'}&&navigator.mediaDevices?.getUserMedia&&globalThis.HTMLDialogElement){
      const live=button(state.pages.length?'Nächste Seite scannen':'Aufsatz live scannen',openCamera);
      live.style.cssText='background:#125b59;color:white;border:0;font-weight:650;padding:10px 16px';
      controls.append(live);
    }
    ${picker}`);
edit('input.rows=4;',`input.rows=8;input.spellcheck=false;input.setAttribute('autocorrect','off');input.setAttribute('autocapitalize','off');`);

const inputAnchor="const [wrap,field]=textarea(p.firstTranscript?";
edit(inputAnchor,`if(p.firstTranscript)content.append(el('p','Vergleiche mit deinem Blatt. Prüfe Überschrift, Absätze und die letzte Zeile. Ändere nur, was falsch gelesen wurde.'));
      ${inputAnchor}`);

edit("content.append(img);}",`content.append(img);
      if(!teacher&&p.firstTranscript&&state.mode!=='view'){
        const zoom=button('Foto vergrößern',()=>{
          const large=zoom.textContent==='Foto vergrößern';
          img.style.maxWidth=large?'none':'100%';img.style.width=large?'180%':'100%';
          img.style.maxHeight=large?'none':'58vh';zoom.textContent=large?'Foto verkleinern':'Foto vergrößern';
        });
        const pane=el('div');pane.style.cssText='overflow:auto;max-height:52vh;min-width:0';pane.append(img);
        content.append(zoom,pane);pane.className='essayCameraPhoto';
      }
    }`);

const bind="editing.get(p.captureId)??existing,false);";
edit(bind,`${bind}
      const pane=content.querySelector('.essayCameraPhoto');
      if(pane){
        const compare=el('div');compare.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:12px;align-items:start';
        wrap.style.minWidth='0';field.style.cssText='width:100%;box-sizing:border-box;font:18px/1.5 system-ui;min-height:32vh';
        compare.append(pane,wrap);content.append(compare);
      }`);
const wrapLine=wave?'blankChanges.set(p.captureId,false);editSequence++;});content.append(wrap);':'editing.set(p.captureId,field.value));content.append(wrap);';
edit(wrapLine,wrapLine.replace('content.append(wrap);','if(!pane)content.append(wrap);'));
const out=join(output,'scan');
await mkdir(out,{recursive:true});
await writeFile(join(out,'essay-camera.mjs'),await readFile(new URL('./essay-camera.mjs',import.meta.url)),{flag:'wx'});
await writeFile(join(out,'scan-ui.mjs'),ui,{flag:'wx'});
console.log('Integrated',hash,'=>',createHash('sha256').update(ui).digest('hex'));

