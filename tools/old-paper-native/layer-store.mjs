import {paperFieldLimit} from './answer-fields.mjs';
import {currentLayerCard,publicLayerCard,reviveLayerCard} from './paper-flow.mjs';
import {isOriginalImage,originalImageAlt,readOriginalCrop} from './original-view.mjs';

// Private, same-origin editor cache. Keys and hashes prevent accidental mixing
// of accounts and quiz revisions. The server remains the source of truth.
// Nothing in this store is a credential, a permission grant or an answer key.
const layerStoreName='gradecrew-paper-layers-v1';
const layerStoreTable='copies';
const layerStoreResult=(status,count=0)=>({status,count});
const layerStoreLive=ctx=>{
  try{return [ctx.uid,ctx.quizId].every(v=>typeof v==='string'&&v.trim()&&v.length<=256)&&ctx.current()===true;}
  catch{return false;}
};
const layerStoreEligible=q=>q?.type==='text'&&q.manualReview===true&&!q.scanMode&&!q.audioPresentation&&
  q.answerFormat!=='essay'&&typeof q.id==='string'&&!!q.id&&q.id.length<=256&&
  typeof q.text==='string'&&!!q.text.trim()&&q.text.length<=2000&&q.points>0&&Number.isFinite(q.points)&&
  typeof q.imageAlt==='string'&&q.imageAlt.length<=300&&layerStoreImage(q.imageDataUrl,false);
function layerStoreImage(s,replacement){
  if(typeof s!=='string'||s.length>(replacement?2796240:375000))return false;
  const m=/^data:image\/(jpeg|webp|png);base64,([A-Za-z0-9+/]+={0,2})$/u.exec(s);
  if(!m||m[2].length%4!==0)return false;
  if(m[1]==='jpeg')return m[2].startsWith('/9j/');
  if(!replacement)return false;
  if(m[1]==='png')return m[2].startsWith('iVBORw0KGgo');
  const bytes=atob(m[2].slice(0,16));
  return bytes.startsWith('RIFF')&&bytes.slice(8,12)==='WEBP';
}
async function layerStoreHash(value){
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(value)));
  return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
}
const layerStoreScope=ctx=>layerStoreHash([layerStoreName,ctx.uid,ctx.quizId]);
const layerStoreVersion=(key,q)=>layerStoreHash([key,q.id,q.text.trim(),q.type,q.manualReview,q.points,q.imageAlt,q.imageDataUrl]);
function layerStoreCheck(value){
  if(!value)throw Error('Die lokalen Aufgabenbereiche sind unvollständig.');
}
function layerStoreShape(row){
  // Build an explicit allowlist at BOTH boundaries. Do not copy unknown
  // properties of a card or even of individual fields into browser storage.
  const source=row.crop;
  const {width,height,imageDataUrl}=source;
  layerStoreCheck([width,height].every(x=>Number.isSafeInteger(x)&&x>0&&x<=1400)&&
    layerStoreImage(imageDataUrl,false)&&Array.isArray(source.fields)&&source.fields.length<=100&&
    Array.isArray(row.parts)&&row.parts.length>0&&row.parts.length<=100&&
    Array.isArray(row.edits)&&row.edits.length<=row.parts.length);
  const box=({x,y,w,h})=>{
    layerStoreCheck([x,y,w,h].every(Number.isSafeInteger)&&x>=0&&y>=0&&w>0&&h>0&&x+w<=width&&y+h<=height);
    return {x,y,w,h};
  };
  const intersect=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
  const fields=source.fields.map(box);
  const crop={width,height,imageDataUrl,fields,includesHeading:!!source.includesHeading};
  const text=(s,n)=>typeof s==='string'&&s.length<=n&&!/[\u0000-\u0008\u000b-\u001f]/u.test(s);
  const itemKey=p=>[p.kind,p.x,p.y,p.w,p.h].join(':');
  let budget=0;
  const project=(part,edit)=>{
    const entry={...box(part),kind:part.kind};
    if(part.kind==='text'){
      layerStoreCheck(text(part.text,300)&&!part.text.includes('\n')&&(!edit||part.text.trim()));
      entry.text=part.text;
    }else{
      layerStoreCheck(part.kind==='image');
      if(edit){
        layerStoreCheck(layerStoreImage(part.imageDataUrl,true));
        budget+=part.imageDataUrl.length;
        layerStoreCheck(budget<=12000000);
        entry.imageDataUrl=part.imageDataUrl;
      }
    }
    return entry;
  };
  const parts=row.parts.map(p=>project(p,false));
  const keys=new Set(parts.map(itemKey));
  parts.forEach((p,i)=>layerStoreCheck(!fields.some(f=>intersect(f,p))&&!parts.slice(0,i).some(b=>intersect(b,p))));
  const edits=row.edits.map(p=>{
    const edit=project(p,true);
    layerStoreCheck(keys.delete(itemKey(edit)));
    return edit;
  });
  const baseText=row.baseText;
  layerStoreCheck(text(baseText,2000)&&baseText.trim());
  return {crop,parts,edits,baseText};
}
export async function paperLayerSnapshot(key,q){
  if(!layerStoreEligible(q))return null;
  const session=publicLayerCard(q);
  if(!session)return null;
  const version=await layerStoreVersion(key,q);
  const data=layerStoreShape({crop:session.crop,parts:session.parts,edits:session.edits,baseText:session.base.text});
  if(!data.edits.length)layerStoreCheck(data.crop.imageDataUrl===q.imageDataUrl&&data.baseText.trim()===q.text.trim());
  const digest=await layerStoreHash([version,data]);
  if(session!==publicLayerCard(q)||version!==await layerStoreVersion(key,q))return null;
  return {version,digest,data};
}
export async function revivePaperSnapshot(key,q,record,current){
  try{
    if(!layerStoreEligible(q)||!record||current()!==true||currentLayerCard(q))return false;
    const version=await layerStoreVersion(key,q);
    if(version!==record.version)return false;
    const data=layerStoreShape(record.data);
    if(record.digest!==await layerStoreHash([version,data]))return false;
    const {crop,parts,edits,baseText}=data;
    if(!edits.length&&(q.imageDataUrl!==crop.imageDataUrl||q.text.trim()!==baseText.trim()))return false;
    // The prompt before editing is required for Undo. No private corrections
    // are serialized; a reverted prompt cannot inherit a different answer key.
    const base={...q,text:baseText,imageDataUrl:crop.imageDataUrl,imageByteSize:atob(crop.imageDataUrl.split(',')[1]).length};
    if(edits.length)base.acceptedAnswers=[];
    if(isOriginalImage(q)){
      const frame=await readOriginalCrop(q);
      if(!frame||frame.width!==crop.width||frame.height!==crop.height||
        Boolean(frame.heading)!==crop.includesHeading||JSON.stringify(frame.fields)!==JSON.stringify(crop.fields))return false;
      base.imageAlt=await originalImageAlt(base,crop);
    }else if(crop.fields.length>0&&crop.fields.length<=paperFieldLimit)return false;
    if(version!==await layerStoreVersion(key,q)||current()!==true||currentLayerCard(q))return false;
    reviveLayerCard(q,{crop,parts,edits,base});
    return true;
  }catch{return false;}
}

// One atomic replace per quiz. Quota errors and blocking tabs never roll back
// or report failure of a successful GradeCrew server save.
function layerStoreIO(ctx,key,op,value){
  return new Promise((resolve,reject)=>{
    let db,tx,done=false;
    const finish=(ok,result)=>{
      if(done)return;
      done=true;
      clearTimeout(timeout);
      db?.close();
      if(ok)resolve(result);else reject(Error('Lokale Ablage nicht verfügbar.'));
    };
    const timeout=setTimeout(()=>{try{tx?.abort();}catch{}finish(false);},4000);
    try{
      const opening=(ctx.indexedDB??globalThis.indexedDB).open(layerStoreName,1);
      opening.onblocked=opening.onerror=()=>finish(false);
      opening.onupgradeneeded=()=>{
        if(done||!layerStoreLive(ctx)){opening.transaction.abort();return;}
        opening.result.createObjectStore(layerStoreTable);
      };
      opening.onsuccess=()=>{
        db=opening.result;
        if(done){db.close();return;}
        if(!layerStoreLive(ctx)){finish(false);return;}
        try{
          db.onversionchange=()=>db.close();
          tx=db.transaction(layerStoreTable,op==='get'?'readonly':'readwrite');
          tx.onerror=tx.onabort=()=>finish(false);
          const store=tx.objectStore(layerStoreTable);
          const request=op==='put'?store.put(value,key):store[op](key);
          request.onsuccess=()=>{if(!layerStoreLive(ctx))try{tx.abort();}catch{}};
          tx.oncomplete=()=>finish(true,request.result);
        }catch{finish(false);}
      };
    }catch{finish(false);}
  });
}
async function layerStoreOperation(ctx,mode){
  try{
    const live=()=>layerStoreLive(ctx);
    if(!live())return layerStoreResult('stale');
    const key=await layerStoreScope(ctx);
    if(!live())return layerStoreResult('stale');
    if(mode==='delete'){
      await layerStoreIO(ctx,key,'delete');
      return layerStoreResult(live()?'forgotten':'stale');
    }
    if(!Array.isArray(ctx.questions)||ctx.questions.length>100)return layerStoreResult('none');
    const questions=ctx.questions.filter(layerStoreEligible);
    if(!questions.length)return layerStoreResult('none');
    layerStoreCheck(new Set(questions.map(q=>q.id)).size===questions.length);
    if(mode==='put'){
      const records=[];
      for(const q of questions){
        const record=await paperLayerSnapshot(key,q);
        if(!live())return layerStoreResult('stale');
        if(record)records.push(record);
      }
      if(!records.length)return layerStoreResult('none');
      await layerStoreIO(ctx,key,'put',records);
      return live()?layerStoreResult('saved',records.length):layerStoreResult('stale');
    }
    const records=await layerStoreIO(ctx,key,'get');
    if(!live())return layerStoreResult('stale');
    if(!Array.isArray(records)||records.length>100)return layerStoreResult('none');
    const byVersion=new Map(records.map(row=>[row.version,row]));
    let count=0;
    for(const q of questions){
      const version=await layerStoreVersion(key,q);
      if(await revivePaperSnapshot(key,q,byVersion.get(version),live))count++;
      if(!live())return layerStoreResult('stale');
    }
    return layerStoreResult(count?'loaded':'none',count);
  }catch{return layerStoreResult(layerStoreLive(ctx)?'unavailable':'stale');}
}
export const savePaperLayers=ctx=>layerStoreOperation(ctx,'put');
export const loadPaperLayers=ctx=>layerStoreOperation(ctx,'get');
export const forgetPaperLayers=ctx=>layerStoreOperation(ctx,'delete');

// A second device only needs the current visible text and the rectangles in
// the saved JPEG. Never send the Undo source, replacement files or history.
// Scope the digest to the owner, quiz and final question, not the draft id.
const paperPartsMax=64000;
function paperLayoutVisible(row){
  const {crop,parts,edits}=layerStoreShape(row);
  const {width,height,fields,includesHeading}=crop;
  return {width,height,fields,includesHeading,parts:parts.map(p=>{
    if(p.kind==='image')return p;
    const updated=edits.find(e=>e.kind===p.kind&&e.x===p.x&&e.y===p.y);
    return updated?{...p,text:updated.text}:p;
  })};
}
async function paperLayoutDigest(ctx,q,view){
  const version=await layerStoreVersion(await layerStoreScope(ctx),q);
  return layerStoreHash(['paperPartsV1',version,view]);
}
export async function savedPaperLayout(ctx,q){
  if(!layerStoreLive(ctx)||!layerStoreEligible(q))return null;
  const session=publicLayerCard(q);
  if(!session)return null;
  const view=paperLayoutVisible({...session,baseText:session.base.text});
  const digest=await paperLayoutDigest(ctx,q,view);
  const serialized=JSON.stringify({...view,digest});
  layerStoreCheck(new TextEncoder().encode(serialized).length<=paperPartsMax);
  layerStoreCheck(layerStoreLive(ctx)&&session===publicLayerCard(q));
  return serialized;
}
export async function restoreSavedPaperLayout(ctx,q,raw){
  try{
    if(!layerStoreLive(ctx)||currentLayerCard(q)||!layerStoreEligible(q)||
       typeof raw!=='string'||raw.length>paperPartsMax||new TextEncoder().encode(raw).length>paperPartsMax)return false;
    const value=JSON.parse(raw);
    const view=paperLayoutVisible({crop:{...value,imageDataUrl:q.imageDataUrl},parts:value.parts,edits:[],baseText:q.text});
    const digest=await paperLayoutDigest(ctx,q,view);
    if(JSON.stringify({...view,digest})!==raw)return false;
    const {parts,...geometry}=view;
    const crop={...geometry,imageDataUrl:q.imageDataUrl};
    if(isOriginalImage(q)){
      const frame=await readOriginalCrop(q);
      if(!frame||frame.width!==crop.width||frame.height!==crop.height||
        Boolean(frame.heading)!==crop.includesHeading||JSON.stringify(frame.fields)!==JSON.stringify(crop.fields))return false;
    }else if(!/^Aufgabenblatt, Seite [0-9]+$/.test(q.imageAlt)||crop.fields.length>0&&crop.fields.length<=paperFieldLimit)return false;
    if(!layerStoreLive(ctx)||currentLayerCard(q)||digest!==await paperLayoutDigest(ctx,q,view)||
      !layerStoreLive(ctx)||currentLayerCard(q))return false;
    reviveLayerCard(q,{base:{...q},parts,crop,edits:[]});
    return true;
  }catch{return false;}
}
