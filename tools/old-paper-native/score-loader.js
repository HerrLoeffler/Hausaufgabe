// Private to paper-check.mjs. Only these pinned public assets are fetched.
// Images and scores stay in memory, never in URLs, logs or persistent storage.
async function gcReadMarks(sheet,options) {
  return gcReadMarksInternal(sheet,options);
}
const gcReadMarksInternal=(()=>{
  const base='/classroom/vendor/import-v1/';
  const assetUrl=name=>new URL(base+name,globalThis.location.origin).href;
  const fail=()=>new Error('Lokale Zeichenerkennung nicht verfügbar. Bitte prüfe die Punkte direkt am Blatt.');
  let verifiedFactory;
  function factory(){
    if(!verifiedFactory)verifiedFactory=new Promise((resolve,reject)=>{
      const s=document.createElement('script');
      if(!('integrity' in s)){reject(fail());return;}
      s.integrity='sha256-ZRDvxOi0XFRl3zBnm5kR/+AHHNLumC+gZOb1E27y3oU=';
      s.crossOrigin='anonymous';
      s.referrerPolicy='no-referrer';
      s.src=assetUrl('core/tesseract-core-lstm.js');
      const timeout=setTimeout(()=>finish(null),15000);
      function finish(fn){
        clearTimeout(timeout);
        s.onload=s.onerror=null;
        s.remove();
        if(typeof fn==='function')resolve(fn);
        else reject(fail());
      }
      s.onload=()=>finish(globalThis.TesseractCore);
      s.onerror=()=>finish(null);
      document.head.append(s);
    }).catch(error=>{verifiedFactory=null;throw error;});
    return verifiedFactory;
  }
  async function bytes(name,length,hex,signal){
    const res=await fetch(assetUrl(name),{credentials:'omit',mode:'same-origin',redirect:'error',referrerPolicy:'no-referrer',signal});
    if(!res.ok)throw fail();
    const data=new Uint8Array(await res.arrayBuffer());
    if(data.length!==length)throw fail();
    const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',data));
    if(Array.from(digest,x=>x.toString(16).padStart(2,'0')).join('')!==hex)throw fail();
    return data;
  }
  async function load(signal){
    const controller=new AbortController();
    const cancel=()=>controller.abort();
    const timeout=setTimeout(cancel,20000);
    signal?.addEventListener('abort',cancel,{once:true});
    try{
      const aborted=new Promise((_,reject)=>controller.signal.addEventListener('abort',()=>reject(signal?.aborted?new DOMException('Abgebrochen','AbortError'):fail()),{once:true}));
      return await Promise.race([aborted,Promise.all([
        factory(),
        bytes('tesseract/dist/tesseract-core-lstm.wasm',2855361,'66b17df6e20c5329a17ffa9c202a47eaa3e32500b253d4c7f38e7f2bc01457c3',controller.signal),
        bytes('lang/deu.traineddata',1525436,'19d219bbb6672c869d20a9636c6816a81eb9a71796cb93ebe0cb1530e2cdb22d',controller.signal)
      ])]);
    } finally {clearTimeout(timeout);signal?.removeEventListener('abort',cancel);cancel();}
  }
function findPointMarks(source,t) {
 const W=source.canvas.width, H=source.canvas.height;
 const x=Math.ceil(t.x+0.78*t.w),y=Math.ceil(t.y+.01*W), w=Math.floor(t.x+t.w-x-.009*W),h=Math.floor(t.y+t.h-y-.009*W);
 if (w<12||h<8||x<0||y<0||x+w>W||y+h>H)return [];
 const d=source.getImageData(x,y,w,h).data;
 const m=new Uint8Array(w*h);
 for(let i=0;i<m.length;i++) if (d[i*4]+2*d[i*4+1]+d[i*4+2]<4*146)m[i]=1;
 const r=[],q=new Int32Array(w*h);
 for(let i=0;i<m.length;i++){
  if (!m[i])continue;
  m[i]=0; q[0]=i;
  let left=w,right=0,top=h,bottom=0,n=1;
  for(let j=0;j<n;j++){
   let p=q[j],a=p%w,b=(p/w)|0;
   left=Math.min(left,a);right=Math.max(right,a);top=Math.min(top,b);bottom=Math.max(bottom,b);
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++) {
    if ((!dx&&!dy)||a+dx<0||a+dx>=w)continue;
    const k=p+dy*w+dx;
    if(m[k]){q[n++]=k;m[k]=0;}
   }
  }
  if(n>=5)r.push({x:left+x,y:top+y,w:right-left+1,h:bottom-top+1,n});
  if(r.length>2500)return [];
 }
 const marks=[];
 for (const line of r.filter(b=>b.w>=W*.012&&b.w<=W*.098&&b.h*5<b.w)) {
  const slash=r.find(b=>b.x>=line.x+line.w&&b.x<line.x+line.w+W*.015&&b.h>W*.006&&b.h<W*.04&&b.w<.71*b.h&&Math.abs(line.y-(b.y+b.h))<b.h*.48);
  if(!slash)continue;
  const chars=r.filter(b=>b.x>=slash.x+slash.w&&b.x<slash.x+5*slash.h&&b.y>=slash.y-.3*slash.h&&b.y+b.h<=slash.y+1.4*slash.h).sort((a,b)=>a.x-b.x);
  if(!chars.length || chars[0].x>slash.x+slash.w+slash.h || chars.length>5||chars[0].h<slash.h*.55)continue;
  const xx=chars[0].x,yy=Math.min(...chars.map(b=>b.y));
  marks.push({x:xx,y:yy,w:Math.max(...chars.map(b=>b.x+b.w))-xx,h:Math.max(...chars.map(b=>b.y+b.h))-yy});
 }
 return marks;
}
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
  const [createCore,wasmBinary,trained]=await load(signal);
  abort();
  const core=await createCore({wasmBinary,printErr:()=>{}});
  abort();
  core.FS.writeFile('/deu.traineddata',trained);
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
  return gcReadPoints;
})();
