// Both entry points use the same local-only decoding and scaled pixel space.
// Do not copy EXIF, filenames, original bytes or comments into a draft.
export const isPagePhoto=file=>/\.(?:png|jpe?g|webp)$/iu.test(file?.name||'');
export function resemblesSolution(name){
  const words=String(name||'').normalize('NFC').replace(/(?:ohne|keine)[\W_]+(?:l(?:ö|oe)sung(?:en)?|answers?|solutions?)/giu,'');
  return /(?:^|[\W_])(?:(?:muster)?l(?:ö|oe)sung(?:en|sblatt|shinweise|sschl(?:ü|ue)ssel)?|solutions?|answers?|answer[\W_]*key)(?=$|[\W_])/iu.test(words);
}
export function identifyPhoto(bytes){
  if(bytes.length<12)return null;
  const ascii=(start,end)=>String.fromCharCode(...bytes.slice(start,end));
  if(ascii(0,8)==='\x89PNG\r\n\x1a\n')return 'image/png';
  if(bytes[0]===255&&bytes[1]===216&&bytes[2]===255)return 'image/jpeg';
  if(ascii(0,4)==='RIFF'&&ascii(8,12)==='WEBP')return 'image/webp';
  return null;
}
export async function readPagePhoto(file,{signal,onProgress}={},analyse){
  signal?.throwIfAborted();
  const fail=()=>{throw Error('Bitte ein gut lesbares Einzelbild als JPG, PNG oder WebP mit höchstens 8 MiB wählen.');};
  if(!file?.size||file.size>8*1024*1024||!isPagePhoto(file))fail();
  const bytes=new Uint8Array(await file.arrayBuffer());
  const mime=identifyPhoto(bytes);
  if(!mime||file.type&&!['application/octet-stream',mime].includes(file.type))fail();
  const hash=await crypto.subtle.digest('SHA-256',bytes);
  signal?.throwIfAborted();
  const sourceSha256=Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');
  onProgress?.({page:1,total:1});
  const image=new Image();
  const canvas=document.createElement('canvas');
  try{
    image.src=await new Promise((resolve,reject)=>{
      const reader=new FileReader();
      reader.onload=()=>resolve(reader.result);
      reader.onerror=()=>reject(Error('Bitte das Bild erneut auswählen.'));
      reader.readAsDataURL(new Blob([bytes],{type:mime}));
    });
    signal?.throwIfAborted();
    try{await image.decode();}catch{signal?.throwIfAborted();fail();}
    signal?.throwIfAborted();
    const w=image.naturalWidth,h=image.naturalHeight;
    if(w*h>32000000||Math.min(w,h)<250)throw Error('Bitte das Bild auf mindestens 250 Pixel je Seite und höchstens 32 Megapixel zuschneiden.');
    const scale=Math.min(1860/w,2860/h);
    canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
    const {width,height}=canvas;
    if(Math.min(width,height)<400)throw Error('Ungewöhnliches Seitenformat. Bitte die Vorlage prüfen.');
    const ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true});
    ctx.fillStyle='white';ctx.fillRect(0,0,width,height);
    ctx.imageSmoothingQuality='high';ctx.drawImage(image,0,0,width,height);
    const raw=ctx.getImageData(0,0,width,height);
    const sheet={version:1,sourceSha256,needsReview:true,
      pages:[{page:1,width,height,image:canvas.toDataURL('image/png'),...analyse(raw,1,0)}]};
    signal?.throwIfAborted();
    return sheet;
  }finally{image.removeAttribute('src');canvas.width=canvas.height=0;}
}
