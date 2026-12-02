import sharp from 'sharp';
import{createHash}from'node:crypto';
import {reviewMediaContext} from './source.mjs';
// Only existing GradeCrew storage URLs; no arbitrary server-side URL fetching.
export async function prepareReviewMedia(question,{projectId,fetchImage=fetch}={}){
 const context=reviewMediaContext(question);if(context.missingReason||!context.image)return context;
 try{
  let input;
  if(context.image.startsWith('data:image/')){const b64=context.image.split(',')[1];if(b64.length>8000000)throw Error('Image size');input=Buffer.from(b64,'base64');}
  else{const url=new URL(context.image),bucket=url.hostname==='firebasestorage.googleapis.com'?decodeURIComponent(url.pathname.split('/')[3]||''):url.hostname==='storage.googleapis.com'?url.pathname.split('/')[1]:'';
   if(![projectId+'.appspot.com',projectId+'.firebasestorage.app'].includes(bucket)||url.protocol!=='https:'||url.username||url.password||url.port)throw Error('Unapproved source');
   const generation=String(question.imageGeneration||question.media?.image?.generation||url.searchParams.get('generation')||''),digest=String(question.imageSha256||question.media?.image?.sha256||'');
   if(!/^\d+$/.test(generation)&&!/^[a-f0-9]{64}$/.test(digest))throw Error('Unbound original media');
   if(generation)url.searchParams.set('generation',generation);
   const response=await fetchImage(url,{redirect:'error',signal:AbortSignal.timeout(10000)});if(!response.ok||Number(response.headers.get('content-length'))>6000000)throw Error('Source unavailable');
   if(generation&&response.headers.get('x-goog-generation')!==generation)throw Error('Original generation changed');
   const chunks=[];let total=0;for await(const chunk of response.body){total+=chunk.byteLength;if(total>6000000)throw Error('Source size');chunks.push(chunk);}input=Buffer.concat(chunks);if(digest&&createHash('sha256').update(input).digest('hex')!==digest)throw Error('Original bytes changed');
  }
  const image=await sharp(input,{limitInputPixels:12000000,animated:false,failOn:'warning'}).rotate().resize({width:512,height:512,fit:'inside',withoutEnlargement:true}).jpeg({quality:88}).toBuffer();
  if(image.length>70000)throw Error('Prepared image too large');
  return {...context,image:'data:image/jpeg;base64,'+image.toString('base64')};
 }catch{return {...context,image:null,missingReason:'Das Originalbild konnte nicht sicher gelesen werden. Originalmaterial prüfen und Status aktualisieren.'};}
}
