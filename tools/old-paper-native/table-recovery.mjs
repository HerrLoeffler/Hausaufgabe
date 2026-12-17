import {answerFieldLabels,paperNoteText} from './answer-fields.mjs';
import {currentLayerCard} from './paper-flow.mjs';
import {originalImageAlt,readOriginalCrop} from './original-view.mjs';

// The six printed givens were checked against the reviewed table, in row
// order. Never use an unchecked OCR digit as the basis for automatic grading.
const reviewedPriceGivens='6f7fb8134397788bcf5fe6fbd965439d73631dc7465797828ff05bf9ef476dc5';

export function priceTableModel(givens,number){
  if(!Array.isArray(givens)||givens.length!==3||!/^\d{1,2}$/u.test(number))return null;
  const rows=[],cells=[];
  for(const pair of givens){
    if(!Array.isArray(pair)||pair.length!==2||pair.some(v=>typeof v!=='string'))return null;
    const [price,change]=pair;
    const match=/^([1-9]\d?) % (Senkung|Erhöhung)$/u.exec(change);
    if(!match||!/^(?:0|[1-9]\d{0,4}),\d{2}$/u.test(price))return null;
    const cents=Number(price.replace(',','')),delta=cents*Number(match[1])/100;
    if(!cents||!Number.isInteger(delta))return null; // No guessed rounding rule.
    const end=cents+(match[2]==='Senkung'?-delta:delta);
    const id='r'+(rows.length+1)+'c';
    rows.push([price,change,'',''].map((text,i)=>({id:id+(i+1),text,input:i>=2})));
    [delta,end].forEach((value,i)=>cells.push({id:id+(i+3),accepted:[
      Math.floor(value/100)+','+String(value%100).padStart(2,'0')
    ]}));
  }
  return {schemaVersion:2,format:'table',id:'table-'+number,revision:0,
    title:'Preistabelle',subject:'Mathematik',grade:'7',maxPoints:3,hint:'',
    prompt:number+') Ergänze die Preistabelle. Berechne die Senkung oder Erhöhung in Euro und den neuen Preis. Trage die Beträge ohne Eurozeichen ein.\n'+paperNoteText,
    objective:'Änderungsbetrag und Endpreis berechnen.',rationale:'Jede richtige Zelle zählt 0,5 Punkte.',
    spec:{columns:['Alter Preis in €','Preisänderung','Senkung / Erhöhung in €','Neuer Preis in €'],
      rows,answerMode:'numeric',numericForm:'decimal'},solution:{cells}};
}

// Only a fresh source-verified draft can have the working note from
// layerSuffix. Existing teacher edits and alternate papers stay untouched.
export async function recoverTable(question){
  if(question?.type!=='text'||question.points!==3||question.manualReview!==true||
    question.acceptedAnswers?.length!==0||question.visualTask)return null;
  const session=currentLayerCard(question),labels=answerFieldLabels(question);
  if(!session||session.edits.length||labels.length!==7||labels[6]!==paperNoteText)return null;
  const {crop,parts}=session;
  const image=await readOriginalCrop(question);
  if(!image||image.fields.length!==7||image.imageDataUrl!==crop.imageDataUrl||
    JSON.stringify(image.fields)!==JSON.stringify(crop.fields))return null;
  const givens=[];
  for(let i=0;i<6;i+=2){
    const [a,b]=image.fields.slice(i,i+2);
    if(a.y!==b.y||a.h!==b.h||a.x+a.w!==b.x||a.y+a.h>image.fields[i+2].y)return null;
    const row=parts.filter(p=>p.y>=a.y&&p.y+p.h<=a.y+a.h&&p.x+p.w<=a.x).sort((l,r)=>l.x-r.x);
    if(row.length!==2||row.some(p=>p.kind!=='text')||row[0].x+row[0].w>row[1].x)return null;
    givens.push(row.map(p=>p.text));
  }
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(givens)));
  if(Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')!==reviewedPriceGivens)return null;
  const task=priceTableModel(givens,crop.id);
  if(!task)return null;
  const {id,position,points,imageDataUrl,imageByteSize}=question;
  const next={id,position,points,imageDataUrl,imageByteSize,type:'visual',text:task.prompt,visualTask:JSON.stringify(task)};
  next.imageAlt=await originalImageAlt(next,image);
  return currentLayerCard(question)===session?next:null;
}
