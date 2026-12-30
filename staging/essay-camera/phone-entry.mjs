// The camera-only drill is an explicitly fictional Staging exercise.
// Nothing captured here is part of an answer or persisted beyond this page.
export function mountPractice(host, answer, scanPage) {
  const panel=document.createElement('section');
  panel.className='gcPaperScan';
  panel.style.cssText='padding:14px;border:1px solid #badbd5;background:#f3fbf9;border-radius:16px;margin:12px 0';
  const heading=document.createElement('h3'),note=document.createElement('p'),status=document.createElement('p');
  heading.textContent='Handschrift erfassen';
  note.textContent='Kameraprobe · Nur auf diesem Gerät. Die Fotos werden weder hochgeladen noch abgegeben. Keine KI-Abschrift.';
  note.style.cssText='font-size:15px;line-height:1.4;color:#345067;margin:8px 0 12px';
  status.setAttribute('role','status');
  const pages=[],captures=document.createElement('div'),action=document.createElement('button');
  action.type='button';action.textContent='Aufsatz live scannen';
  action.style.cssText='display:flex;align-items:center;justify-content:center;min-height:48px;width:100%;padding:10px 12px;background:#105d5b;color:white;border:0;border-radius:12px;font:600 17px system-ui';
  captures.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(126px,100%),1fr));gap:10px';
  panel.append(heading,note,action,status,captures);
  host.append(panel);
  const lifetime=new AbortController();
  const locked=()=>!panel.isConnected||answer.disabled||answer.readOnly||!!panel.closest('[inert],fieldset[disabled],.hidden,[hidden]');
  const observer=new MutationObserver(()=>{if(locked())dispose()});
  function dispose(){
    observer.disconnect();lifetime.abort();window.removeEventListener('pagehide',dispose);
    for(const p of pages)URL.revokeObjectURL(p.url);
    pages.length=0;panel.remove();
  }
  observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','inert','readonly','disabled','class']});
  window.addEventListener('pagehide',dispose,{once:true});
  function render(){
    action.hidden=pages.length>=8;
    action.style.display=action.hidden?'none':'flex';
    action.textContent=pages.length?'Nächste Seite scannen':'Aufsatz live scannen';
    status.textContent=pages.length?pages.length+' '+(pages.length===1?'Seite':'Seiten')+' in deiner Vorschau. Beim Neuladen verschwinden die Bilder.':'';
    captures.replaceChildren();
    pages.forEach(({url},i)=>{
      const item=document.createElement('div'),photo=document.createElement('img'),remove=document.createElement('button');
      photo.src=url;photo.alt='Vorschau Seite '+(i+1);photo.style.cssText='width:100%;height:auto;max-height:34vh;object-fit:contain';
      remove.type='button';remove.textContent='Seite '+(i+1)+' entfernen';remove.style.cssText='padding:6px;min-height:44px;font-size:14px';
      remove.onclick=()=>{if(!running&&!locked()){URL.revokeObjectURL(url);pages.splice(i,1);render();}};
      item.append(photo,remove);captures.append(item);
    });
  }
  let running=false;
  action.onclick=async()=>{
    if(locked()||running||lifetime.signal.aborted)return;
    running=true;action.disabled=true;
    try{
      while(!locked()&&pages.length<8){
        const shot=await scanPage({number:pages.length+1,previous:pages.map(p=>p.signature),signal:lifetime.signal,practice:true});
        if(!shot||locked()||lifetime.signal.aborted)break;
        pages.push({signature:shot.signature,url:URL.createObjectURL(shot.file)});
        render();if(!shot.next)break;
      }
    }catch{status.textContent='Die Kamera ist nicht verfügbar. Öffne den Link in Safari und erlaube den Kamerazugriff.';}
    finally{running=false;action.disabled=false;}
  };
  return dispose;
}

export async function scanRequest(call,data){
  try{return await call(data);}
  catch(error){
    const code=String(error?.code||'').replace(/^functions\//,'');
    if(code!=='permission-denied')throw error;
    const message=error.cause?.message||error.message||'';
    const reason=message.includes('fiktive Testarbeiten')?'Fotos sind für diesen Test nicht freigegeben. Du kannst im Textfeld schreiben.':
      message.includes('Teilnahme stimmt nicht')?'Öffne den Test im selben Browser, in dem du ihn gestartet hast.':
      'Die Handschrifterkennung ist für diesen Versuch nicht verfügbar. Dein Text bleibt im Antwortfeld.';
    throw Object.assign(new Error(reason),{code});
  }
}
