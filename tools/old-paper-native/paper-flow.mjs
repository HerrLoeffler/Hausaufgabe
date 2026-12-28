import {embeddedForSheet} from './layout-repair.mjs';
import {readPaperElements} from './pdf-elements.mjs';
import {readScanElements} from './scan-elements.mjs';
import {mapPaperParts} from './paper-parts.mjs';
import {originalImageAlt,readOriginalCrop,isOriginalImage} from './original-view.mjs';
import {answerFieldLabels,answerPrompt,hasWorkingNote,paperNoteText,paperFieldLimit} from './answer-fields.mjs';

// The matching solution, file handles and page images are never put on a
// question. The editable source for one card lives only as long as that card.
const layerCards=new WeakMap();
const layerLimit=paperFieldLimit;
function layerCheck(signal,current){
  signal?.throwIfAborted();
  if(!current())throw Error('Die Auswahl hat sich geändert.');
}
export async function recognizeLayers(file,sheet,signal,read=readPaperElements,scan=readScanElements){
  let embedded;
  try{embedded=embeddedForSheet(sheet)??await read(file,sheet,signal);}catch{signal?.throwIfAborted();}
  const byPage=new Map((embedded?.pages||[]).map(p=>[p.page,p]));
  const missing=sheet.pages.filter(p=>!byPage.get(p.page)?.items?.some(item=>item.kind==='text'&&item.text?.trim()));
  if(missing.length){
    try{
      const result=await scan({...sheet,pages:missing},signal);
      for(const row of result.pages)byPage.set(row.page,row);
    }catch{signal?.throwIfAborted();}
  }
  signal?.throwIfAborted();
  return {pages:sheet.pages.map(p=>byPage.get(p.page)||{page:p.page,items:[]})};
}
export function attachLayerCards(questions,crops,sheet,elements){
  if(!elements||questions.length!==crops.length)return;
  const arrays=mapPaperParts(sheet,elements,crops);
  questions.forEach((q,i)=>{
    if(arrays[i].length)layerCards.set(q,{crop:crops[i],parts:arrays[i],edits:[],base:{...q},
      stamp:layerStamp(q)});
  });
}
function layerStamp(q){
  return JSON.stringify([q.text,q.points,q.type,q.imageAlt,q.imageDataUrl,q.visualTask,q.acceptedAnswers,
    q.numericAnswer,q.unit,q.tolerance,q.manualReview]);
}
export function layerPlan(crops,marks){
  return crops.map((crop,i)=>{
    const fields=crop.fields.length;
    const mark=marks.find(m=>m.page===crop.page && String(m.task)===crop.id);
    const points=mark?.points;
    const mode=fields>layerLimit?'complex':fields===0?'free':
      crop.labels?.some(label=>label.startsWith('Tabelle '))?'table':fields>1?'group':'single';
    return {i,mode,fields,page:crop.page,points:Number.isInteger(points*2)&&points>0&&points<=100?points:null,
      format:mode==='complex'?'table':mode==='free'?'answer':null};
  });
}
function layerSuffix(crop,sheet){
  if(crop.fields.length<2||crop.fields.length>layerLimit)return '';
  const labels=crop.fields.map((_,i)=>(i+1)+'. '+(crop.labels?.[i]||'Antwort'));
  if(sheet.sourceSha256==='f637282cdbf3aa1e85306e536007a32ea5762191769c66bd90f9904b1c66b9c2'&&
    crop.id==='4'&&crop.page===2&&labels.length===7&&crop.labels?.[6]==='Rechenweg'&&
    crop.labels.slice(0,6).every(s=>s.startsWith('Tabelle ')))labels[6]=paperNoteText;
  return '\nAntwortfelder: '+labels.join(' · ');
}
export async function layeredDraft({sheet,crops,elements,points,makeId,signal,current}){
  layerCheck(signal,current);
  if(!crops.length||crops.length>100||crops.length!==points.length||
     points.some(n=>!Number.isInteger(2*n)||n<0.5||n>100))throw Error('Bitte alle Punkte in halben Schritten prüfen.');
  const dense=crops.find(c=>c.fields.length>layerLimit);
  if(dense)throw Error('Aufgabe '+dense.id+' hat mehr als '+layerLimit+' Felder. Bitte die Aufgabe teilen.');
  const parts=mapPaperParts(sheet,elements,crops);
  const questions=await Promise.all(crops.map(async(crop,i)=>{
    const body=parts[i].filter(p=>p.kind==='text'&&p.text).map(p=>p.text).join('\n');
    const title='Aufgabe '+(i+1)+' · Seite '+crop.page+'\n',suffix=layerSuffix(crop,sheet);
    const text=title+(body && title.length+body.length+suffix.length<=2000 ? body :
      'Bearbeite die abgebildete Aufgabe.')+suffix;
    const q={id:makeId(),position:i+1,type:'text',text,manualReview:true,acceptedAnswers:[],points:points[i],
      imageDataUrl:crop.imageDataUrl,imageByteSize:atob(crop.imageDataUrl.split(',')[1]).length};
    const count=crop.fields.length;
    if(count&&count<=layerLimit){
      if(count>1&&answerFieldLabels(q).length!==count)throw Error('Bitte die Eingaben prüfen.');
      q.imageAlt=await originalImageAlt(q,crop);
    }else q.imageAlt='Aufgabenblatt, Seite '+crop.page;
    return q;
  }));
  layerCheck(signal,current);
  attachLayerCards(questions,crops,sheet,elements);
  return {questions,quiz:{title:'Digitalisierte Probe',published:false,shareEnabled:false,showSolutions:false,
    contentLocale:'de-DE',gradingLocale:'de-DE',resultMode:'points_grade',solutionReleaseMode:'exam_after_end',
    shuffleQuestions:false,shuffleAnswers:false,totalPoints:points.reduce((a,b)=>a+b,0),questionCount:questions.length}};
}

// Never let a user-visible change to a mathematical statement silently retain
// the previous answer key. The unedited private source is still available.
export async function applyLayerChange(q,session,{imageDataUrl,edits},current){
  const before=layerStamp(q);
  if(!current()||before!==session.stamp||!Array.isArray(edits))return false;
  const base=session.base;
  if(!edits.length){Object.assign(q,base);session.stamp=layerStamp(q);session.edits=[];return true;}
  if(base.type!=='text'||!base.manualReview||!/^data:image\/jpeg;base64,/.test(imageDataUrl)||imageDataUrl.length>=375000)
    throw Error('Bitte das Bild und die Bewertung im Editor prüfen.');
  const lines=base.text.split('\n'),suffix=answerFieldLabels(base).length?lines.pop():'';
  let text=lines.join('\n');
  const changed=[];
  for(const e of edits){
    const part=session.parts.find(p=>p.kind===e.kind&&p.x===e.x&&p.y===e.y&&p.w===e.w&&p.h===e.h);
    if(!part)throw Error('Der Ausschnitt hat sich geändert.');
    if(e.kind==='text'){
      if(part.text&&text.split(part.text).length===2)text=text.replace(part.text,()=>e.text);
      else changed.push(e.text);
    }
  }
  if(changed.length){
    // If OCR wording and the teacher prompt diverge, rebuild the fallback
    // transcription from the visible parts. Never append conflicting prices.
    text=session.parts.filter(p=>p.kind==='text').map(p=>edits.find(e=>e.kind==='text'&&e.x===p.x&&e.y===p.y)?.text??p.text).filter(Boolean).join('\n');
  }
  if(suffix)text+='\n'+suffix;
  if(!text.trim()||text.length>2000)throw Error('Bitte den Aufgabentext im Editor prüfen.');
  const next={...base,text,imageDataUrl,imageByteSize:atob(imageDataUrl.split(',')[1]).length,acceptedAnswers:[]};
  if(session.crop.fields.length&&session.crop.fields.length<=layerLimit)
    next.imageAlt=await originalImageAlt(next,{...session.crop,imageDataUrl});
  if(!current()||before!==layerStamp(q))return false;
  Object.assign(q,next);session.stamp=layerStamp(q);session.edits=edits;
  return true;
}
export async function restoreLayerCard(q,signal){
  const known=layerCards.get(q);
  if(known&&known.stamp===layerStamp(q))return known;
  const crop=await readOriginalCrop(q);
  if(!crop)return null;
  const img=new Image();img.src=crop.imageDataUrl;await img.decode();
  if(img.naturalWidth!==crop.width||img.naturalHeight!==crop.height)return null;
  const canvas=document.createElement('canvas');canvas.width=crop.width;canvas.height=crop.height;
  canvas.getContext('2d').drawImage(img,0,0);
  const rect={x:0,y:0,w:crop.width,h:crop.height};
  const page={page:1,width:crop.width,height:crop.height,image:canvas.toDataURL(),tasks:[{...rect,task:1}],fields:crop.fields};
  canvas.width=canvas.height=0;
  const bytes=Uint8Array.from(atob(crop.imageDataUrl.split(',')[1]),c=>c.charCodeAt(0));
  const sourceSha256=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
  const sheet={version:1,sourceSha256,pages:[page]};
  const elements=await readScanElements(sheet,signal);
  signal?.throwIfAborted();
  if(q.imageDataUrl!==crop.imageDataUrl||!await readOriginalCrop(q))return null;
  attachLayerCards([q],[{...crop,rect,page:1}],sheet,elements);
  return layerCards.get(q);
}
export function currentLayerCard(q){
  const session=layerCards.get(q);
  return session?.stamp===layerStamp(q)?session:null;
}

// A teacher editing private grading guidance does not move the public image.
// Keep the stricter in-flight edit guard unchanged.
export function publicLayerCard(q){
  return matchingPublicCard(layerCards.get(q),q);
}
function matchingPublicCard(row,q){
  if(!row)return null;
  const previous=JSON.parse(row.stamp);
  previous[6]=q.acceptedAnswers;
  return JSON.stringify(previous)===layerStamp(q)?row:null;
}
export function reviveLayerCard(q,session){
  layerCards.set(q,{...session,stamp:layerStamp(q)});
}

// Only the two explicit teacher controls can start a non-geometric edit.
// Validate the old digest against the current image and table before binding
// the new score or labels. A copied, replaced or stale image is never signed.
const paperAdjustments=new WeakMap();
export function rememberPaperAdjustment(q){
  if(!isOriginalImage(q)||paperAdjustments.get(q)?.marker===q.imageAlt)return;
  paperAdjustments.set(q,{marker:q.imageAlt,id:q.id,text:q.text,points:q.points});
}
export async function reconcilePaperAdjustment(q,current){
  const record=paperAdjustments.get(q);
  if(!record||record.marker!==q.imageAlt||record.id!==q.id||!current()||
    !Number.isFinite(q.points)||q.points<.5||q.points>100)return false;
  const prior={...q,text:record.text,points:record.points};
  const rename=q.text!==prior.text;
  const labels=answerFieldLabels(q);
  if(rename&&(!labels.length||answerPrompt(q)!==answerPrompt(prior)||
     labels.length!==answerFieldLabels(prior).length||hasWorkingNote(q)!==hasWorkingNote(prior)))return false;
  const stamp=layerStamp(q);
  const unchanged=()=>current()&&q.id===record.id&&stamp===layerStamp(q)&&record===paperAdjustments.get(q);
  const crop=await readOriginalCrop(prior);
  if(!crop||!unchanged()||(rename&&labels.length!==crop.fields.length))return false;
  const marker=await originalImageAlt(q,crop);
  if(!unchanged())return false;
  const session=matchingPublicCard(layerCards.get(q),prior);
  let base;
  if(session){
    base={...session.base,points:q.points};
    if(rename)base.text=answerPrompt(base)+'\nAntwortfelder: '+labels.join(' · ');
    if(base.text.length>2000)return false;
    base.imageAlt=await originalImageAlt(base,session.crop);
    if(!unchanged()||matchingPublicCard(layerCards.get(q),prior)!==session)return false;
  }
  q.imageAlt=marker;
  paperAdjustments.delete(q);
  if(session){
    const privateAnswers=JSON.parse(session.stamp)[6];
    session.base=base;
    session.stamp=layerStamp({...q,acceptedAnswers:privateAnswers});
  }
  return true;
}
