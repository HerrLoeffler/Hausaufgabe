import {composePaperParts} from './paper-parts.mjs';

// Commit receives a complete new JPEG plus only the cumulative changes.
// The host retains both the immutable source crop and ownership of the draft.
export function mountPartEditor(host,{crop,parts,current,commit,edits=[]}){
  const doc=host.ownerDocument;
  const noop=()=>{};
  if(!Array.isArray(parts)||!parts.length||parts.length>100||
    !/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/u.test(crop.imageDataUrl))return noop;
  const make=(tag,text,css)=>{
    const el=doc.createElement(tag);
    if(text!==undefined)el.textContent=text;
    if(css)el.style.cssText=css;
    return el;
  };
  const button=(label,fn)=>{
    const b=make('button',label);
    b.type='button';b.className='button secondary';b.addEventListener('click',fn);
    return b;
  };
  const key=p=>[p.kind,p.x,p.y,p.w,p.h].join(':');
  const source=new Map(parts.map(p=>[key(p),p]));
  if(!Array.isArray(edits)||edits.some(p=>!source.has(key(p))))return noop;
  let changed=new Map(edits.map(p=>[key(p),{...p}]));
  const details=make('details',undefined,'margin:10px 0;min-width:0;width:100%');
  details.dataset.paperParts='';
  const title=make('summary','Text und Bilder im Original bearbeiten','cursor:pointer;font-weight:650');
  const content=make('div',undefined,'display:grid;gap:12px;margin:12px 0;min-width:0');
  const stage=make('div',undefined,'position:relative;line-height:0;min-width:0');
  const picture=data=>{
    const img=make('img',undefined,'display:block;width:100%;height:auto;max-height:none;object-fit:contain');
    img.src=data;img.alt='Originalausschnitt der Aufgabe';
    return img;
  };
  const list=make('div',undefined,'display:flex;gap:6px;flex-wrap:wrap;max-height:180px;overflow:auto');
  list.setAttribute('role','group');list.setAttribute('aria-label','Bearbeitbare Stellen');
  const editor=make('div',undefined,'display:grid;gap:8px;min-width:0');
  const status=make('p','', 'margin:0');
  status.setAttribute('role','status');
  const review=make('div',undefined,'display:grid;gap:8px;min-width:0');
  const controls=[];
  let disposed=false, generation=0, busy=false, built=false;
  const live=()=>{
    try{return !disposed&&details.isConnected&&details.open&&!!current();}
    catch{return false;}
  };
  const notice=msg=>{status.textContent=msg;};
  const reset=()=>{
    generation++;
    review.replaceChildren();
    notice('');
  };
  function updateButtons(){
    for(const {part,overlay,item,label} of controls){
      item.textContent=label+(changed.has(key(part))?' · geändert':'');
      overlay.style.background=changed.has(key(part))?'#e5921f30':'#377ded16';
      overlay.disabled=item.disabled=busy;
    }
  }
  async function preview(next){
    if(!live()||busy)return;
    reset();
    const ticket=generation;
    notice('Vorschau wird erstellt …');
    try{
      const data=await composePaperParts(crop,[...next.values()]);
      if(!live()||ticket!==generation)return;
      const image=picture(data);
      image.alt='Vorschau der vorgeschlagenen Fassung';
      const confirm=button('Änderung übernehmen',async()=>{
        if(!live()||ticket!==generation||busy)return;
        busy=true;
        updateButtons();
        confirm.disabled=true;
        discard.disabled=true;
        for(const el of editor.querySelectorAll('input,button,textarea'))el.disabled=true;
        try{
          const accepted=await commit({imageDataUrl:data,edits:[...next.values()].map(e=>({...e}))});
          if(accepted===false)throw Error();
          changed=next;
          if(!disposed){
            reset();editor.replaceChildren();
            notice('Änderung übernommen. Bitte prüfe die Lösung und speichere den Entwurf.');
          }
        }catch{
          if(!disposed){reset();notice('Übernahme fehlgeschlagen. Prüfe, ob der Entwurf noch aktuell ist.');}
        }finally{
          busy=false;
          if(!disposed){
            updateButtons();
            for(const el of editor.querySelectorAll('input,button,textarea'))el.disabled=false;
          }
        }
      });
      confirm.className='button primary';
      const discard=button('Vorschau verwerfen',reset);
      review.append(image,confirm,discard);
      notice('Vorschau prüfen. Das Original oben bleibt zum Vergleich sichtbar.');
    }catch(error){
      if(live()&&ticket===generation)notice(error?.message||'Vorschau nicht möglich.');
    }
  }
  function select(index){
    if(!live()||busy)return;
    reset();editor.replaceChildren();
    const {part,label}=controls[index];
    const id=key(part),previous=changed.get(id);
    controls.forEach(({overlay,item},i)=>{
      item.setAttribute('aria-pressed',String(i===index));
      overlay.style.outline=i===index?'3px solid #1151ac':'none';
    });
    const row=make('label',label,'display:grid;gap:6px');
    const input=make('input',undefined,'width:100%;min-width:0;box-sizing:border-box');
    row.append(input);
    if(part.kind==='text'){
      input.type='text';input.maxLength=300;
      input.value=previous?.text??part.text??'';
      input.placeholder='Neuen Text für diese Stelle eingeben';
    }else{
      input.type='file';input.accept='image/png,image/jpeg,image/webp';
      row.append(make('small','JPEG, PNG oder WebP bis 2 MiB. Das Seitenverhältnis bleibt erhalten.'));
    }
    input.addEventListener('input',reset);
    input.addEventListener('change',reset);
    const show=button('Vorschau anzeigen',async()=>{
      if(!live()||busy)return;
      reset();
      const ticket=generation;
      const next=new Map(changed);
      if(part.kind==='text'){
        const text=input.value.trim();
        if(!text)return notice('Gib zuerst den neuen Text ein.');
        if(text===part.text)next.delete(id);
        else next.set(id,{...part,text});
      }else{
        const file=input.files?.[0];
        if(!file?.size||file.size>2*1024*1024||!['image/png','image/jpeg','image/webp'].includes(file.type)){
          return notice('Bitte wähle ein JPEG-, PNG- oder WebP-Bild bis 2 MiB aus.');
        }
        try{
          const imageDataUrl=await new Promise((resolve,reject)=>{
            const reader=new doc.defaultView.FileReader();
            reader.onload=()=>resolve(reader.result);
            reader.onerror=reader.onabort=reject;
            reader.readAsDataURL(file);
          });
          if(!live()||ticket!==generation)return;
          next.set(id,{...part,imageDataUrl});
        }catch{return notice('Das Bild konnte nicht geladen werden.');}
      }
      await preview(next);
    });
    editor.append(row,show);
    if(previous)editor.append(button('Diese Stelle zurücksetzen',()=>{
      const next=new Map(changed);next.delete(id);void preview(next);
    }));
    input.focus();
  }
  function build(){
    built=true;
    stage.append(picture(crop.imageDataUrl));
    for(const [index,part] of parts.entries()){
      const label=(index+1)+'. '+(part.kind==='image'?'Bild':part.text?.slice(0,55)||'Textstelle');
      const overlay=button('',()=>select(index));
      overlay.className='';overlay.tabIndex=-1;
      overlay.title=label;overlay.setAttribute('aria-label',label);
      overlay.style.cssText='position:absolute;box-sizing:border-box;margin:0;padding:0;min-height:0;min-width:0;border:1px solid #2066b5;border-radius:2px;cursor:pointer;'+
        'left:'+100*part.x/crop.width+'%;top:'+100*part.y/crop.height+'%;width:'+100*part.w/crop.width+'%;height:'+100*part.h/crop.height+'%';
      const item=button(label,()=>select(index));
      item.style.cssText='max-width:100%;white-space:normal;overflow-wrap:anywhere;text-align:left';
      controls.push({part,item,overlay,label});
      stage.append(overlay);list.append(item);
    }
    updateButtons();
    const all=button('Alle Stellen zurücksetzen',()=>{if(changed.size&&!busy)void preview(new Map());});
    content.append(make('small','Wähle eine markierte Stelle im Original oder in der Liste.'),stage,list,editor,status,review,all);
  }
  details.addEventListener('toggle',()=>{
    if(!details.open){reset();return;}
    if(!built&&live())build();
  });
  details.append(title,content);host.append(details);
  return ()=>{disposed=true;generation++;details.remove();};
}
