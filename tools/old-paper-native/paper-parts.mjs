// Inputs are untrusted local geometry. Never place source or replacement
// strings in HTML, and never resolve user-provided URLs.
function partsAssert(ok,message='Der Ausschnitt passt nicht zum Aufgabenblatt.'){
  if(!ok)throw Error(message);
}
function partsBox(r){
  return r && [r.x,r.y,r.w,r.h].every(Number.isFinite) && r.x>=0 && r.y>=0 && r.w>0 && r.h>0;
}
function partsInside(a,b){
  return partsBox(a)&&a.x>=b.x&&a.y>=b.y&&a.x+a.w<=b.x+b.w&&a.y+a.h<=b.y+b.h;
}
function partsIntersects(a,b){
  return a.x<b.x+b.w && b.x<a.x+a.w && a.y<b.y+b.h && b.y<a.y+a.h;
}
function partsFrame(crop){
  const {width:w,height:h,fields}=crop;
  const frame={x:0,y:0,w,h};
  partsAssert([w,h].every(n=>Number.isSafeInteger(n)&&n>0&&n<=1400) &&
    Array.isArray(fields)&&fields.length<=100&&fields.every(f=>partsInside(f,frame)));
  return frame;
}
function partsSafeText(text){
  return typeof text==='string' && text.length<=300 &&
    !/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/u.test(text) &&
    !/<\/?[a-z][^>]*>|(?:javascript|data):/iu.test(text);
}
function partsLocked(text){
  const s=text.trim();
  return /^(?:(?:aufgabe|teilaufgabe|nr\.?)\s*\d|(?:\d{1,3}[a-z]?|[a-z])[.)](?!\d)|\(?[a-z]\)|\d{1,3}[a-z]$)/iu.test(s) ||
    /(?:^|\s)[_–—.\s]*\/\s*\d+(?:[.,]\d+)?\s*(?:P(?:unkte?)?\.?)?\s*$/iu.test(s) ||
    /(?:\bPunkte?\s*:?\s*\d+|\d+\s*P(?:unkt(?:e|en)?)?\.?\s*\)?$)/iu.test(s) ||
    /^(?:\d{1,2}|[_–—.\s/]+)$/u.test(s);
}

export function mapPaperParts(sheet,elementPages,crops){
  partsAssert(Array.isArray(sheet?.pages)&&Array.isArray(elementPages?.pages)&&Array.isArray(crops)&&crops.length<=100);
  const pages=new Map();
  for(const p of sheet.pages){
    partsAssert(Number.isInteger(p.page)&&!pages.has(p.page)&&p.width>0&&p.height>0);
    pages.set(p.page,{bounds:{x:0,y:0,w:p.width,h:p.height}});
  }
  for(const p of elementPages.pages){
    const target=pages.get(p.page);
    partsAssert(target&&!target.items&&Array.isArray(p.items)&&p.items.length<=5000);
    target.items=p.items;
  }
  return crops.map(crop=>{
    const page=pages.get(crop.page),rect=crop.rect,frame=partsFrame(crop);
    partsAssert(page&&partsInside(rect,page.bounds));
    const sx=x=>Math.round((x-rect.x)*frame.w/rect.w);
    const sy=y=>Math.round((y-rect.y)*frame.h/rect.h);
    const candidates=[],protectedAreas=[],seen=new Set();
    for(const item of page.items||[]){
      if(!partsInside(item,rect)||!['text','image'].includes(item.kind))continue;
      const x=sx(item.x),y=sy(item.y);
      const part={kind:item.kind,x,y,w:sx(item.x+item.w)-x,h:sy(item.y+item.h)-y};
      if(!partsInside(part,frame))continue;
      if(item.kind==='text'){
        if(!partsSafeText(item.text)||partsLocked(item.text)){protectedAreas.push(part);continue;}
        part.text=item.text.trim(); // Empty for scan regions without a text layer.
      }
      if(crop.fields.some(f=>partsIntersects(f,part)))continue;
      const key=JSON.stringify(part);
      if(!seen.has(key)){seen.add(key);candidates.push(part);}
    }
    // A picture has priority over OCR fragments inside it. Ambiguous peers
    // are both omitted, so neither edit can erase another editable element.
    const safe=candidates.filter(a=>!protectedAreas.some(b=>partsIntersects(a,b)));
    return safe.filter(a=>!safe.some(b=>a!==b && (a.kind==='text'||b.kind==='image')&&partsIntersects(a,b)))
      .sort((a,b)=>a.y-b.y||a.x-b.x);
  });
}

async function partsBitmap(data,limit){
  partsAssert(typeof data==='string'&&data.length<=limit&&
    /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/u.test(data),
    'Bitte ein kleines JPEG-, PNG- oder WebP-Bild verwenden.');
  const binary=atob(data.split(',')[1].slice(0,32));
  partsAssert(data.startsWith('data:image/png;')?binary.startsWith('\x89PNG\r\n\x1a\n'):
    data.startsWith('data:image/jpeg;')?binary.startsWith('\xff\xd8\xff'):
    binary.startsWith('RIFF')&&binary.slice(8,12)==='WEBP','Ungültiges Bildformat.');
  const image=new Image();
  image.src=data;
  await image.decode();
  partsAssert([image.naturalWidth,image.naturalHeight].every(n=>Number.isInteger(n)&&n>0&&n<=4096),'Das Bild ist zu groß.');
  return image;
}

// Estimate paper colour from the dominant light samples. A dark printed
// letter, border or shadow must not determine the fill behind a new sentence.
function partsBackground(ctx,r){
  const x=Math.max(0,r.x-2),y=Math.max(0,r.y-2);
  const w=Math.min(ctx.canvas.width,r.x+r.w+2)-x,h=Math.min(ctx.canvas.height,r.y+r.h+2)-y;
  const {data}=ctx.getImageData(x,y,w,h);
  const buckets=new Map();
  let best;
  const step=Math.max(1,Math.floor(Math.sqrt(w*h/16000)));
  for(let row=0;row<h;row+=step)for(let col=0;col<w;col+=step){
    const i=4*(row*w+col),red=data[i],green=data[i+1],blue=data[i+2];
    if(Math.min(red,green,blue)<145||red+green+blue<570)continue;
    const key=(red>>4)*256+(green>>4)*16+(blue>>4);
    let sample=buckets.get(key);
    if(!sample){sample=[0,0,0,0];buckets.set(key,sample);}
    const weight=row<3||row>=h-3||col<3||col>=w-3 ? 5 : 1;
    sample[0]+=weight;sample[1]+=weight*red;sample[2]+=weight*green;sample[3]+=weight*blue;
    if(!best||sample[0]>best[0])best=sample;
  }
  return best?'rgb('+best.slice(1).map(n=>Math.round(n/best[0])).join(',')+')':'#fff';
}
function partsWrite(ctx,edit){
  const text=edit.text.trim();
  ctx.fillStyle='#20313b';
  ctx.textAlign='left';ctx.textBaseline='alphabetic';
  const weight=/\d\s*(?:%|€)/u.test(text)?'600':'400';
  for(let size=Math.min(180,edit.h);size>=Math.max(10,Math.floor(edit.h*0.52));size--){
    ctx.font=weight+' '+size+'px Arial, sans-serif';
    const m=ctx.measureText(text);
    const left=Math.max(0,m.actualBoundingBoxLeft??0),right=Math.max(m.width,m.actualBoundingBoxRight??0);
    const up=Math.ceil(m.actualBoundingBoxAscent??size),down=Math.ceil(m.actualBoundingBoxDescent??size/4);
    if(left+right+2<=edit.w&&up+down+2<=edit.h){
      ctx.fillText(text,edit.x+1+left,edit.y+up+Math.floor((edit.h-up-down)/2));
      return;
    }
  }
  throw Error('Der neue Text passt nicht vollständig in den Ausschnitt. Bitte kürzen.');
}

export async function composePaperParts(crop,edits){
  const frame=partsFrame(crop);
  partsAssert(Array.isArray(edits)&&edits.length<=100);
  const rows=edits.map(({kind,x,y,w,h,text,imageDataUrl})=>({kind,x,y,w,h,text,imageDataUrl}));
  let budget=0;
  for(const [i,r] of rows.entries()){
    partsAssert([r.x,r.y,r.w,r.h].every(Number.isSafeInteger)&&partsInside(r,frame)&&
      !crop.fields.some(f=>partsIntersects(f,r))&&!rows.slice(0,i).some(e=>partsIntersects(e,r)),
      'Die Änderung liegt außerhalb des Bildes oder überdeckt ein anderes Feld.');
    if(r.kind==='text')partsAssert(partsSafeText(r.text)&&r.text.trim(),'Bitte eine einzelne Textzeile ohne Sonderformatierung eingeben.');
    else {
      partsAssert(r.kind==='image'&&typeof r.imageDataUrl==='string','Unbekannter Bildtyp.');
      budget+=r.imageDataUrl.length;
      partsAssert(budget<=12000000,'Bitte kleinere Bilder auswählen.');
    }
  }
  let canvas;
  try{
    const source=await partsBitmap(crop.imageDataUrl,500000);
    partsAssert(source.naturalWidth===frame.w&&source.naturalHeight===frame.h);
    if(!rows.length&&crop.imageDataUrl.startsWith('data:image/jpeg;'))return crop.imageDataUrl;
    canvas=document.createElement('canvas');canvas.width=frame.w;canvas.height=frame.h;
    const ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true});
    ctx.drawImage(source,0,0);
    const colors=rows.map(r=>partsBackground(ctx,r));
    for(const [i,r] of rows.entries()){
      ctx.fillStyle=colors[i];ctx.fillRect(r.x,r.y,r.w,r.h);
      if(r.kind==='text')partsWrite(ctx,r);
      else {
        const image=await partsBitmap(r.imageDataUrl,2796240);
        const scale=Math.min(r.w/image.naturalWidth,r.h/image.naturalHeight);
        const width=Math.max(1,Math.round(image.naturalWidth*scale)),height=Math.max(1,Math.round(image.naturalHeight*scale));
        ctx.drawImage(image,r.x+Math.floor((r.w-width)/2),r.y+Math.floor((r.h-height)/2),width,height);
      }
    }
    for(const quality of [.95,.9,.84,.77,.7]){
      const url=canvas.toDataURL('image/jpeg',quality);
      if(url.startsWith('data:image/jpeg;base64,')&&url.length<375000)return url;
    }
    throw Error('Der geänderte Ausschnitt ist zu groß.');
  }finally{if(canvas){canvas.width=canvas.height=0;}}
}
