// Public task PDF only. These are geometry hints for review, not HTML,
// solution material, OCR, or a claim that every painted object is visible.
async function paperElementVendor() {
  const vendor='/classroom/vendor/import-v1/pdfjs/build/';
  const pdfjs=await import(vendor+'pdf.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc=vendor+'pdf.worker.min.mjs';
  return pdfjs;
}
function paperElementCheck(ok) {
  if(!ok) throw Error('Die Elemente dieser PDF-Seite lassen sich nicht sicher zuordnen.');
}
function paperElementAbort(signal) {
  if(signal?.aborted) throw new DOMException('Abgebrochen','AbortError');
}

// PDF transforms compose right to left. Start with the same viewport as
// worksheet-import, including page rotation, CropBox, UserUnit and Y flip.
function paperElementProduct(a,b) {
  paperElementCheck(b?.length===6 && b.every(Number.isFinite));
  const [u,v,w,z,x,y]=b;
  const m=[a[0]*u+a[2]*v,a[1]*u+a[3]*v,a[0]*w+a[2]*z,a[1]*w+a[3]*z,
    a[0]*x+a[2]*y+a[4],a[1]*x+a[3]*y+a[5]];
  paperElementCheck(m.every(Number.isFinite));
  return m;
}
function paperElementBounds(page,[dx,dy,ux,uy,left,top]) {
  const xs=[left,left+dx,left+ux,left+dx+ux],ys=[top,top+dy,top+uy,top+dy+uy];
  paperElementCheck(xs.every(Number.isFinite)&&ys.every(Number.isFinite));
  const x=Math.max(0,Math.floor(Math.min(...xs)+1e-6));
  const y=Math.max(0,Math.floor(Math.min(...ys)+1e-6));
  const w=Math.min(page.width,Math.ceil(Math.max(...xs)-1e-6))-x;
  const h=Math.min(page.height,Math.ceil(Math.max(...ys)-1e-6))-y;
  return w>0&&h>0 ? {x,y,w,h} : null;
}
function paperElementText(content,viewport,page,emit) {
  paperElementCheck(content.items.length<=12000);
  for(const item of content.items) {
    if(typeof item.str!=='string') continue;
    paperElementCheck(item.str.length<=12000);
    const text=item.str.replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/gu,' ').trim();
    if(!text) continue;
    const style=content.styles?.[item.fontName], m=item.transform;
    const [a,b,c,d,x,y]=paperElementProduct(viewport,m);
    const ascent=Number.isFinite(style?.ascent)?Math.min(1.5,Math.max(0,style.ascent)):0.8;
    const vertical=style?.vertical;
    const run=vertical?item.height:item.width;
    const unit=vertical?Math.hypot(m[2],m[3]):Math.hypot(m[0],m[1]);
    if(!unit || !Number.isFinite(run) || run<=0)continue;
    const factor=run/unit;
    const [dx,dy,ux,uy]=vertical?[-c*factor,-d*factor,a,b]:[a*factor,b*factor,c,d];
    // A text transform's origin is the baseline. Estimate an em box with
    // the font ascent, retaining both rotation and shear.
    const box=paperElementBounds(page,[dx,dy,ux,uy,x+(ascent-1)*ux,y+(ascent-1)*uy]);
    if(box) emit({kind:'text',text,...box});
  }
}
function paperElementImages(list,ops,viewport,page,emit) {
  paperElementCheck(list.fnArray.length===list.argsArray.length && list.fnArray.length<=120000);
  const stack=[],seen=new Set();
  let current=viewport,painted=0;
  function paint(transform) {
    paperElementCheck(++painted<=5000);
    const box=paperElementBounds(page,transform?paperElementProduct(current,transform):current);
    // A scanned page is the underlying worksheet, not a separate illustration.
    if(!box || (box.w>=page.width*0.95 && box.h>=page.height*0.95))return;
    const key=[box.x,box.y,box.w,box.h].join(',');
    if(seen.has(key))return;
    seen.add(key);
    emit({kind:'image',...box});
  }
  for(let i=0;i<list.fnArray.length;i++) {
    const op=list.fnArray[i],args=list.argsArray[i]||[];
    paperElementCheck(Number.isInteger(op));
    if(op===ops.save || op===ops.paintFormXObjectBegin || op===ops.beginGroup) {
      paperElementCheck(stack.length<128);
      stack.push(current);
      // A transparency group's matrix clips its buffer. The contained form
      // supplies the actual transform; applying it here would double it.
      if(op===ops.paintFormXObjectBegin && args[0]) current=paperElementProduct(current,args[0]);
    } else if(op===ops.restore || op===ops.paintFormXObjectEnd || op===ops.endGroup) {
      paperElementCheck(stack.length>0);
      current=stack.pop();
    } else if(op===ops.transform) {
      current=paperElementProduct(current,args);
    } else if(op===ops.paintImageXObject || op===ops.paintInlineImageXObject || op===ops.paintImageMaskXObject) {
      paint();
    } else if(op===ops.paintImageXObjectRepeat || op===ops.paintImageMaskXObjectRepeat) {
      const [a,b,c,d,positions]=op===ops.paintImageXObjectRepeat?
        [args[1],0,0,args[2],args[3]]:args.slice(1);
      paperElementCheck(positions?.length<=10000 && positions.length%2===0);
      for(let j=0;j<positions.length;j+=2)paint([a,b,c,d,positions[j],positions[j+1]]);
    } else if(op===ops.paintInlineImageXObjectGroup || op===ops.paintImageMaskXObjectGroup) {
      const entries=args[op===ops.paintInlineImageXObjectGroup?1:0];
      paperElementCheck(Array.isArray(entries)&&entries.length<=5000);
      for(const entry of entries)paint(entry.transform);
    }
  }
  paperElementCheck(stack.length===0);
}

// Import geometry only from blank, editable PDF text boxes. Do not copy
// widget names, actions, values, tooltips or default answers.
export function hasEnteredText(annotations){
  return annotations.some(a=>a?.subtype==='Widget'&&a.fieldType==='Tx'&&!a.readOnly&&!(a.fieldFlags&1)&&
    (String(a.fieldValue??'').trim()||String(a.defaultFieldValue??'').trim()));
}
export function emptyTextWidgets(annotations,viewport,page){
  const boxes=[];
  for(const a of annotations.slice(0,500)){
    if(a?.subtype!=='Widget'||a.fieldType!=='Tx'||a.readOnly||a.hidden||a.password||
       a.noView||a.fieldFlags&8193||a.annotationFlags&35||a.fieldValue||a.defaultFieldValue||
       !Array.isArray(a.rect)||a.rect.length!==4||!a.rect.every(Number.isFinite))continue;
    const [x,y,right,bottom]=a.rect;
    const box=paperElementBounds(page,paperElementProduct(viewport,[right-x,0,0,bottom-y,x,y]));
    if(box&&box.w>=page.width*.012&&box.h>=page.width*.008){
      boxes.push({...box,kind:a.multiLine?'textarea':'input'});
    }
  }
  return boxes;
}

export async function readPaperElements(file,sheet,signal,loadVendor=paperElementVendor) {
  const check=()=>paperElementAbort(signal);
  check();
  paperElementCheck(file && Number.isSafeInteger(file.size) && file.size>0 && file.size<=8*1024*1024 &&
    ['application/pdf','application/octet-stream',''].includes(file.type) && sheet?.version===1 &&
    /^[a-f0-9]{64}$/.test(sheet.sourceSha256) && Array.isArray(sheet.pages) &&
    sheet.pages.length>0 && sheet.pages.length<=8);
  const bytes=new Uint8Array(await file.arrayBuffer());check();
  paperElementCheck(bytes.length===file.size && new TextDecoder().decode(bytes.subarray(0,1024)).includes('%PDF-'));
  const hash=await crypto.subtle.digest('SHA-256',bytes);check();
  paperElementCheck(Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('')===sheet.sourceSha256);
  const pdfjs=await loadVendor();check();
  const job=pdfjs.getDocument({data:bytes,isEvalSupported:false,stopAtErrors:true,useSystemFonts:true,
    enableXfa:false,maxImageSize:18000000,useWorkerFetch:false,disableFontFace:true,
    disableRange:true,disableStream:true,disableAutoFetch:true});
  let rejectAbort;
  const aborted=new Promise((_,reject)=>{rejectAbort=reject;});
  const stop=()=>rejectAbort(new DOMException('Abgebrochen','AbortError'));
  const wait=p=>Promise.race([p,aborted]);
  signal?.addEventListener('abort',stop,{once:true});
  const pages=[];
  let chars=0,total=0;
  try {
    const doc=await wait(job.promise);check();
    paperElementCheck(doc.numPages===sheet.pages.length);
    for(let i=0;i<doc.numPages;i++) {
      const target=sheet.pages[i],page=await wait(doc.getPage(i+1));
      try {
        check();
        const base=page.getViewport({scale:1});
        const scale=Math.min(1860/base.width,2860/base.height);
        paperElementCheck(Number.isFinite(scale)&&scale>0);
        const vp=page.getViewport({scale});
        paperElementCheck(target?.page===i+1 && target.width===Math.round(vp.width) &&
          target.height===Math.round(vp.height) && target.width>=400 && target.width<=1860 &&
          target.height>=400 && target.height<=2860 && vp.transform?.length===6 && vp.transform.every(Number.isFinite));
        const annotations=page.getAnnotations?await wait(page.getAnnotations({intent:'display'})).catch(()=>[]):[];
        check();
        // Even when a filled field is skipped by the detector it can be
        // visible in the rendered pixels. Discard this sheet before review.
        if(hasEnteredText(annotations))return {pages:[],enteredText:true};
        const items=[];
        const emit=item=>{
          chars+=item.text?.length||0;
          paperElementCheck(++total<=16000 && items.length<4000 && chars<=240000);
          items.push(item);
        };
        const content=await wait(page.getTextContent({includeMarkedContent:false}));check();
        paperElementText(content,vp.transform,target,emit);
        const operators=await wait(page.getOperatorList({annotationMode:pdfjs.AnnotationMode.DISABLE}));check();
        paperElementImages(operators,pdfjs.OPS,vp.transform,target,emit);
        const widgets=emptyTextWidgets(annotations,vp.transform,target);
        const entry=widgets.length?{page:i+1,items,widgets}:{page:i+1,items};
        Object.defineProperty(entry,'printSize',{value:[base.width,base.height]});
        pages.push(entry);
      } finally {page.cleanup();}
    }
  } catch(error) {
    check();
    if(error?.name==='PasswordException') throw Error('Das PDF ist passwortgeschützt.');
    throw Error('Die PDF-Elemente konnten nicht sicher zugeordnet werden.');
  } finally {
    signal?.removeEventListener('abort',stop);
    await job.destroy();
  }
  check();
  return {pages};
}
