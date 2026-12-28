import {recoverScanWords} from './native-scan.mjs';

// Private task-sheet analysis. Never use solution pages. The image remains
// authoritative. Recognition results are suggestions for the teacher only.
const scanAbort=signal=>{if(signal?.aborted)throw new DOMException('Abgebrochen','AbortError');};
const scanNextFrame=()=>new Promise(resolve=>setTimeout(resolve,0));
const scanTouches=(a,b)=>a.x<b.x+b.w&&b.x<a.x+a.w&&a.y<b.y+b.h&&b.y<a.y+a.h;

// Flood-fill occupied tiles instead of allocating an object for every pixel.
// Dark strokes and saturated image colours form components. Pale panel fills,
// isolated speckles and typical answer guides are deliberately ignored.
function scanInk(data,width,height){
  const step=Math.max(2,Math.round(width/620));
  const stride=Math.ceil(width/step)+2;
  const mask=new Uint8Array(stride*(Math.ceil(height/step)+2));
  for(let y=0,k=0;y<height;y++){
    const row=(Math.floor(y/step)+1)*stride+1;
    for(let x=0;x<width;x++,k+=4){
      if(data[k+3]<120)continue;
      const r=data[k],g=data[k+1],b=data[k+2];
      if((r+2*g+b)<674 || Math.min(r,g,b)<170&&Math.max(r,g,b)-Math.min(r,g,b)>45)
        mask[row+Math.floor(x/step)]=1;
    }
  }
  const queue=new Int32Array(mask.length),result=[];
  const offsets=[-stride-1,-stride,-stride+1,-1,1,stride-1,stride,stride+1];
  for(let pos=stride;pos<mask.length-stride;pos++){
    if(!mask[pos])continue;
    let left=stride,top=mask.length,right=0,bottom=0,tail=1;
    queue[0]=pos;mask[pos]=0;
    for(let i=0;i<tail;i++){
      const index=queue[i],row=Math.floor(index/stride)-1,col=index%stride-1;
      left=Math.min(left,col);top=Math.min(top,row);
      right=Math.max(right,col);bottom=Math.max(bottom,row);
      for(const delta of offsets){
        const next=index+delta;
        if(mask[next]){mask[next]=0;queue[tail++]=next;}
      }
    }
    const w=right-left+1,h=bottom-top+1;
    if(tail>=4 && tail>0.075*w*h && result.length<8000)
      result.push({x:left*step,y:top*step,w:w*step,h:h*step});
  }
  return result.sort((a,b)=>a.y-b.y||a.x-b.x);
}

function scanLines(tsv,width,margin){
  const result=[];
  let line;
  for(const entry of tsv.slice(0,1000000).split(/\r?\n/)){
    const c=entry.split('\t');
    if(c[0]!=='5'){line=null;continue;}
    const [x,y,w,h,confidence]=c.slice(6,11).map(Number);
    const token=c.slice(11).join(' ').trim();
    // Never paint over a printed item number. Do not join the right-hand
    // score box or text from a second column into the prompt.
    if(!token || (x>width*margin&&!line) || /^([0-9]{1,3}[.)]|[a-z]\))$/iu.test(token)){
      line=null;continue;
    }
    const next={x,y,w,h,text:token,confidence};
    if(line&&x>=line.x&&x-line.x-line.w<width*.034){
      Object.assign(line,scanUnion(line,next));
      line.confidence=Math.min(line.confidence,confidence);
      line.text+=' '+token;
    }else{
      line=next;
      result.push(line);
    }
  }
  return result.filter(l=>l.confidence>=60&&l.text.length<=300&&/[\p{L}\p{N}]/u.test(l.text));
}
function scanUnion(a,b){
  const x=Math.min(a.x,b.x),y=Math.min(a.y,b.y);
  return {x,y,w:Math.max(a.x+a.w,b.x+b.w)-x,h:Math.max(a.y+a.h,b.y+b.h)-y};
}
export function identifyScanParts(p,rgba,tsv=''){
  const W=p.width,H=p.height;
  if(!Number.isInteger(W)||!Number.isInteger(H)||W<48||H<48||W*H>6000000||rgba.length!==W*H*4)
    throw Error('Seitenmaße stimmen nicht.');
  const fields=p.fields||[],tasks=p.tasks?.length?p.tasks:[{x:0,y:0,w:W,h:H}];
  if(fields.length>1000||tasks.length>120)return [];
  const pad=Math.max(1,Math.round(W/900)),items=[];
  const margin=tasks.length===1&&tasks[0].w===W ? .918 : .865;
  const inside=box=>tasks.some(t=>box.x>=t.x&&box.y>=t.y&&box.x+box.w<=t.x+t.w&&box.y+box.h<=t.y+t.h);
  function put(box,kind,text){
    const x=box.x-pad,y=box.y-pad,w=box.w+2*pad,h=box.h+2*pad;
    const rect={x,y,w,h};
    if(items.length>=240||![x,y,w,h].every(Number.isInteger)||w<4||h<4||
      x<0||y<0||x+w>W||y+h>H||!inside(rect)||
      fields.some(f=>scanTouches(f,rect))||items.some(f=>scanTouches(f,rect)))return;
    if(kind==='text'&&(x>W*margin||/^\s*(?:\d+[.)]|[a-z]\)|[_\/]+\s*\d)/iu.test(text)))return;
    items.push(kind==='text'?{kind,...rect,text}:{kind,...rect});
  }
  const ink=scanInk(rgba,W,H);
  for(const box of ink){
    if(box.w>=.045*W&&box.h>=.04*W&&box.w<.65*W&&box.h<.52*H&&
      box.w/box.h>.25&&box.w/box.h<4)put(box,'image');
  }
  for(const line of scanLines(tsv,W,margin)){
    if(line.h>=.006*W&&line.h<=.037*W&&line.w>W*.016)put(line,'text',line.text);
  }
  // Recover unrecognised lines locally, without inventing their contents.
  const glyphs=ink.filter(b=>b.h>W*.004&&b.h<W*.031&&b.w<W*.115&&b.w<6*b.h&&inside(b))
    .sort((a,b)=>a.x-b.x);
  const runs=[];
  for(const glyph of glyphs){
    const run=runs.find(r=>glyph.x-r.x-r.w<.014*W &&
      Math.abs((glyph.y+glyph.h/2)-(r.y+r.h/2))<.006*W&&scanUnion(glyph,r).h<.032*W);
    if(run)Object.assign(run,scanUnion(glyph,run));
    else if(runs.length<600)runs.push({...glyph});
  }
  for(const line of runs){
    if(line.w<=W*.035||line.h<=W*.007||line.x>W*.83)continue;
    if(tasks.some(t=>line.x<t.x+W*.045&&line.y<t.y+W*.06&&line.y>=t.y))continue;
    put(line,'text','');
  }
  return items.sort((a,b)=>a.y-b.y||a.x-b.x);
}

// Transcripts belong to the teacher's local reading only. A transcript must
// never become serializable as a worksheet, public question or upload.
const scannedTranscripts=new WeakMap(),formTokens=new WeakMap();
export const readFormTokens=page=>formTokens.get(page);
export const readPrintedWords=page=>scannedTranscripts.get(page);
export async function readScanElements(sheet,signal){
  return printScan(sheet,signal,(p,data,tsv)=>{
    const entry={page:p.page,items:identifyScanParts(p,data,tsv)};
    if(tsv)scannedTranscripts.set(entry,tsv);
    return entry;
  });
}

// Independent decoder for the private answer document. Never feed an answer
// sheet into task detection, image cropping or a layout session.
export async function readKeyTranscripts(sheet,signal){
  return printScan(sheet,signal,(p,_,tsv)=>({page:p.page,tsv}),true);
}
// A single digit can be missed by sparse page OCR. Read only the visible
// glyph, on white margins using block and word segmentation. Never guess.
export function consistentCellNumber(read){
  let value;
  for(const mode of [6,8]){
    const result=read(mode);
    if(!result||!Number.isFinite(result.confidence)||result.confidence<80||
       !/^\d{1,5}(?:[.,]\d{1,3})?$/u.test(result.text)||value!==undefined&&value!==result.text)return null;
    value=result.text;
  }
  return value;
}
function readIsolatedNumber(box,ctx,core,api){
  const tile=document.createElement('canvas'),scale=2;
  try{
    const pad=Math.max(8,Math.min(14,Math.round(box.h/2)));
    tile.width=(box.w+2*pad)*scale;tile.height=(box.h+2*pad)*scale;
    const sub=tile.getContext('2d',{alpha:false});
    sub.fillStyle='white';sub.fillRect(0,0,tile.width,tile.height);
    sub.drawImage(ctx.canvas,box.x-2,box.y-2,box.w+4,box.h+4,(pad-2)*scale,(pad-2)*scale,
      (box.w+4)*scale,(box.h+4)*scale);
    const bytes=atob(tile.toDataURL('image/png').split(',')[1]);
    core.FS.writeFile('/input',Uint8Array.from(bytes,c=>c.charCodeAt(0)));
    return consistentCellNumber(mode=>{
      try{
        api.SetPageSegMode(mode);
        if(api.SetImageFile())return null;
        api.SetSourceResolution(300);
        if(api.Recognize(null)!==0)return null;
        return {text:api.GetUTF8Text().trim(),confidence:api.MeanTextConf()};
      }finally{api.Clear();}
    });
  }finally{tile.width=0;tile.height=0;}
}
async function printScan(sheet,signal,collect,privateOnly=false){
  let reads=0;
  scanAbort(signal);
  if(!Array.isArray(sheet?.pages)||sheet.pages.length>8||!sheet.pages.length||
    typeof sheet.sourceSha256!=='string'||!/^[a-f0-9]{64}$/.test(sheet.sourceSha256))
    throw Error('Bitte das Aufgabenblatt prüfen.');
  const pages=[];
  let core,api,started=false;
  try{
    if(typeof gcReadMarksInternal!=='undefined'&&typeof gcReadMarksInternal.load==='function'){
      try{
        const [factory,wasmBinary,trained]=await gcReadMarksInternal.load(signal);
        scanAbort(signal);
        core=await factory({wasmBinary,printErr:()=>{}});
        scanAbort(signal);
        core.FS.writeFile('/deu.traineddata',trained);
        api=new core.TessBaseAPI();
        started=api.Init(null,'deu',1)===0;
      }catch{scanAbort(signal);}
    }
    for(const p of sheet.pages){
      scanAbort(signal);
      if(!/^data:image\/png;base64,/.test(p.image)||!Number.isInteger(p.width)||!Number.isInteger(p.height)||
        p.width<48||p.height<48||p.width*p.height>6000000||p.image.length>72*1024*1024)
        throw Error('Ungültiges Aufgabenbild.');
      const img=new Image();
      img.src=p.image;
      await img.decode();
      scanAbort(signal);
      if(img.naturalWidth!==p.width||img.naturalHeight!==p.height)throw Error('Das Bild passt nicht zum Aufgabenblatt.');
      const canvas=document.createElement('canvas');
      canvas.width=p.width;canvas.height=p.height;
      try{
        const ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true});
        ctx.drawImage(img,0,0);
        const data=ctx.getImageData(0,0,p.width,p.height).data;
        let tsv='';
        if(started){
          await scanNextFrame();
          scanAbort(signal);
          try{
            const bytes=atob(p.image.slice(22)),input=new Uint8Array(bytes.length);
            for(let i=0;i<bytes.length;i++)input[i]=bytes.charCodeAt(i);
            core.FS.writeFile('/input',input);
            api.SetPageSegMode(11);
            if(!api.SetImageFile()){
              api.SetSourceResolution(236);
              if(api.Recognize(null)===0)tsv=api.GetTSVText(0)||'';
            }
          }catch{ /* Glyph regions still work when local OCR fails. */ }
          finally{api.Clear();}
        }
        await scanNextFrame();
        scanAbort(signal);
        const entry=collect(p,data,tsv);
        if(tsv){
          try{
            const cropped=box=>reads++<32?readIsolatedNumber(box,ctx,core,api):null;
            const tokens=recoverScanWords(p,data,tsv,cropped,privateOnly);
            if(tokens.length)formTokens.set(entry,tokens);
          }catch{scanAbort(signal);} // The original transcript remains usable.
        }
        pages.push(entry);
      }finally{canvas.width=0;canvas.height=0;}
    }
    scanAbort(signal);
    return {pages};
  }finally{if(started)api.End();if(api)core.destroy(api);}
}
