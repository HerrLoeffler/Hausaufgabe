// Recognition of printed blank-score marks in the right margin of task frames.
// Detections are suggestions. Repeated marks may be subtotals or totals. Review each.
function parseScore(s) {
  if(!/^(?:[1-9]\d{0,2}|0)(?:[,.][05])?$/.test(s)) return null;
  const n=Number(s.replace(',','.'));
  return n>0&&n<=100?n:null;
}
function readMark(ctx,box,core,api) {
  const values=[];
  for(const [scale,mode] of [[1,7],[2,8]]) {
    const crop=document.createElement('canvas');
    crop.width=(box.w+16)*scale;
    crop.height=(box.h+16)*scale;
    const c=crop.getContext('2d');
    c.fillStyle='#fff';
    c.fillRect(0,0,crop.width,crop.height);
    c.drawImage(ctx.canvas,box.x-1,box.y-1,box.w+2,box.h+2,7*scale,7*scale,(box.w+2)*scale,(box.h+2)*scale);
    const png=crop.toDataURL('image/png').split(',')[1];
    core.FS.writeFile('/input',from64(png));
    api.SetPageSegMode(mode);
    if(api.SetImageFile())throw Error('Das Punktefeld konnte nicht gelesen werden.');
    api.SetSourceResolution(300);
    api.Recognize(null);
    const text=api.GetUTF8Text().trim(), confidence=api.MeanTextConf();
    const points=parseScore(text);
    values.push({points,text,confidence});
  }
  const [a,b]=values;
  const confidence=Math.min(a.confidence,b.confidence);
  return {...box,points:confidence>=65&&a.points===b.points?a.points:null,confidence,text:a.text===b.text?a.text:a.text+' / '+b.text};
}
function from64(s) {
  const str=atob(s),arr=new Uint8Array(str.length);
  for(let i=0;i<str.length;i++)arr[i]=str.charCodeAt(i);
  return arr;
}
async function gcReadPoints(sheet,{signal,onProgress}={}) {
  const abort=()=>{if(signal?.aborted)throw new DOMException('Abgebrochen','AbortError');};
  abort();
  if(!Array.isArray(sheet?.pages)||sheet.pages.length>8)throw Error('Seitenanzahl prüfen.');
  const total=sheet.pages.reduce((n,p)=>n+p.tasks.length,0);
  if(total>120)throw Error('Zu viele Aufgaben auf dem Blatt.');
  if(!total)return [];
  const core=await TesseractCore({wasmBinary:from64(wasm64),printErr:()=>{}});
  abort();
  core.FS.writeFile('/deu.traineddata',from64(deu64));
  const api=new core.TessBaseAPI();
  let active=false,done=0;
  try {
    if(api.Init(null,'deu',1)!==0)throw Error('Lokale Zeichenerkennung nicht verfügbar.');
    active=true;
    api.SetVariable('tessedit_char_whitelist','0123456789.,');
    const result=[];
    for (const p of sheet.pages) {
      abort();
      if(!p.tasks.length)continue;
      if(!/^data:image\/png;base64,/.test(p.image)||!Number.isInteger(p.width)||!Number.isInteger(p.height)||p.width<1||p.height<1||p.width*p.height>6000000)throw Error('Ungültiges Aufgabenbild.');
      const img=new Image();
      img.src=p.image;
      await img.decode();
      abort();
      if(img.naturalWidth!==p.width||img.naturalHeight!==p.height)throw Error('Bild und Aufgabenraster stimmen nicht überein.');
      const canvas=document.createElement('canvas');
      canvas.width=p.width;canvas.height=p.height;
      const ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true});
      ctx.drawImage(img,0,0);
      try {
        for(const t of p.tasks){
          abort();
          const boxes=findPointMarks(ctx,t);
          const parts=boxes.length<=20?boxes.map(box=>readMark(ctx,box,core,api)):[];
          const valid=parts.length>0&&parts.every(v=>v.points!==null);
          const points=valid?parts.reduce((sum,v)=>sum+v.points,0):null;
          const confidence=parts.length?Math.min(...parts.map(v=>v.confidence)):0;
          result.push({task:t.task,page:p.page,points,confidence,text:parts.map(v=>v.text||'?').join(' + '),parts,review:true});
          done++;
          onProgress?.({done,total});
          await new Promise(resolve=>setTimeout(resolve,0));
        }
      } finally { canvas.width=0; canvas.height=0; }
    }
    abort();
    return result;
  } finally { if(active)api.End();core.destroy(api); }
}
globalThis.gcReadPoints=gcReadPoints;
