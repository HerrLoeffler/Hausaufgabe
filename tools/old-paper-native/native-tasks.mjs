import {buildRemyAnswer,remyPaperTypes,remySourceReady,paperFieldNames,paperPrompt} from './remy-format.mjs';
import {answerFieldLabels,answerPrompt,paperNoteText,hasWorkingNote} from './answer-fields.mjs';
import {nativeDrawingSource,nativeIllustration,guessNativeArt} from './native-art.mjs';

export const nativeTypes=[...remyPaperTypes,['visual','Tabelle']];
const nativeChoices=t=>['multi','single','dropdown'].includes(t);
const nativeClean=(s,max=2000)=>typeof s==='string'&&s.trim().length<=max&&
  !/[\u0000-\u0008\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(s);
function mustNative(flag,msg){if(!flag)throw Error(msg);}
function nativePoints(value){
  const s=String(value??'').trim();
  const amount=Number(s.replace(',','.'));
  mustNative(/^\d+(?:[.,]\d+)?$/u.test(s)&&amount>0&&amount<=100&&Number.isInteger(2*amount),'Trage 0,5 bis 100 Punkte in halben Schritten ein.');
  return amount;
}
export function blankNativeTable(){
  return {schemaVersion:2,format:'table',id:'table-1',revision:0,
    title:'Tabelle',subject:'Mathematik',grade:'7',maxPoints:2,hint:'',prompt:'Ergänze die Tabelle.',
    objective:'Werte ergänzen.',rationale:'Jede Eingabe zählt gleich viel.',
    spec:{columns:['Angabe','Ergebnis'],rows:[1,2].map(n=>[
      {id:'r'+n+'c1',text:'Zeile '+n,input:false},{id:'r'+n+'c2',text:'',input:true}
    ]),answerMode:'numeric',numericForm:'decimal'},solution:{cells:[1,2].map(n=>({id:'r'+n+'c2',accepted:['']}))}};
}
export function nativeEditorReady(q){
  if(!q||!nativeTypes.some(([id])=>id===q.type)||!q.id||q._typeChanging||q.scanMode||q.digitizationVersion||
    q.answerFormat||q.imageUrl||q.richBlocks?.length||q.audioPresentation||q.audioAnswerMode||q.audioScript||q.audioDataUrl||
    q.solutionAudioScript||q.solutionAudioDataUrl||q.imageChoicesOnly||q.options?.some(o=>o.imageDataUrl||o.audioDataUrl)||
    q.essayRubric||q.reviewCriteria?.length||q.reviewCriteriaContract||q.aiOrigin||q.aiVariantKept)return false;
  if(remySourceReady(q))return true;
  if(q.imageDataUrl&&!nativeDrawingSource(q)&&q.imageAlt!=='Zeichnung zur Aufgabe · Remy')return false;
  if(q.type==='visual'){
    try{
      const data=JSON.parse(q.visualTask);
      return data.format==='table'&&data.spec.rows.every(row=>row.every(c=>!c.control))&&!!data.solution?.cells;
    }catch{return false;}
  }
  return true;
}
// Reopen teacher values in the notation the editor accepts. Pad whole cents
// for euro amounts without rounding smaller fractions or tolerance values.
function nativeDecimal(value,money=false){
  if(value==null)return '';
  let text=String(value).replace('.',',');
  const exp=text.match(/^(-?)([0-9])(?:,([0-9]+))?e([+-]?\d+)$/iu);
  if(exp&&typeof value==='number'){
    const digits=exp[2]+(exp[3]||''),pos=Number(exp[4])+1;
    text=exp[1]+(pos<=0?'0,'+'0'.repeat(-pos)+digits:pos>=digits.length?
      digits.padEnd(pos,'0'):digits.slice(0,pos)+','+digits.slice(pos));
  }
  if(money&&/^[+-]?\d+(?:,\d)?$/u.test(text))text+=text.includes(',')?'0':',00';
  return text;
}
export function nativeFromSaved(q,doc=null,draw=nativeIllustration){
  mustNative(nativeEditorReady(q),'Diese Aufgabe hat ein eigenes Bearbeitungsformat.');
  const source=remySourceReady(q);
  const card={text:source?paperPrompt(q):answerPrompt(q),type:q.type,points:q.points,colour:'teal',
    fields:[],keys:[],...nativeDrawingSource(q,doc,draw)};
  if(source){
    card.motif=guessNativeArt(card.text);
    card.caution='Original ersetzen';
  }else if(q.imageDataUrl&&!card.motif){
    card.motif='';card.keep={imageDataUrl:q.imageDataUrl,imageAlt:q.imageAlt,imageByteSize:q.imageByteSize};
    card.neutral=true;
  }
  if(q.type==='text'){
    const labels=source?paperFieldNames(q):answerFieldLabels(q);
    card.keys=[...(q.acceptedAnswers||[])];
    card.fields=labels.length>1?labels:[];
    card.automatic=q.manualReview===false;
  }else if(q.type==='number'){
    Object.assign(card,{numericAnswer:nativeDecimal(q.numericAnswer,/^(?:€|Euro|EUR)$/iu.test(q.unit)),
      unit:q.unit||'',tolerance:nativeDecimal(q.tolerance??0)});
  }else if(q.type==='truefalse')card.correctBoolean=q.correctBoolean;
  else if(q.type==='visual'){
    card.table=JSON.parse(q.visualTask);
    card.note=hasWorkingNote(q);
  }else if(q.type==='gapfill'){
    card.gaps=[];
    card.text=q.text.replace(/\[([^[\]]+)\]/gu,(_,v)=>{card.gaps.push(v);return '___';});
    card.gapColors=Array.from(q.gapColors||[]);
  }else card.options=(q.options||[]).map(o=>({text:o.text,correct:o.correct===true}));
  return card;
}

export function asNativeType(card,type){
  if(card.type===type)return card;
  const text=card.text;
  const next={text,points:card.points,motif:card.motif,colour:card.colour,neutral:card.neutral,
    origin:card.origin,page:card.page,solutionPage:card.solutionPage,printedKey:card.printedKey,
    keep:card.keep,type,fields:[],keys:[],caution:'Bewertung neu festlegen'};
  if(nativeChoices(type)){
    next.options=nativeChoices(card.type)?card.options.map(o=>({text:o.text,correct:false})):
      [{text:'',correct:false},{text:'',correct:false}];
  }
  if(type==='gapfill')next.gaps=(text.match(/_{3,}/gu)||[]).map(()=>'');
  if(type==='visual')next.table=blankNativeTable();
  return next;
}

function buildNativeTable(q,card){
  const table=structuredClone(card.table);
  mustNative(table?.format==='table'&&table.spec?.rows?.length&&table.solution?.cells?.length,'Lege eine Tabelle mit Eingabezellen an.');
  mustNative(nativeClean(table.title,80)&&table.title.trim(),'Gib einen Tabellentitel mit höchstens 80 Zeichen ein.');
  table.title=table.title.trim();
  const {columns,rows,answerMode}=table.spec;
  mustNative(columns.length>=2&&columns.length<=6&&columns.every(s=>nativeClean(s,120)&&s.trim())&&rows.length>=1&&rows.length<=12,
    'Bitte Spaltentitel und Größe der Tabelle prüfen.');
  const ids=new Set();
  for(const row of rows){
    mustNative(row.length===columns.length,'Die Zeilen haben unterschiedliche Längen.');
    for(const c of row){
      mustNative(!ids.has(c.id)&&nativeClean(c.text,256),'Prüfe die Beschriftung der Tabellenzellen.');
      ids.add(c.id);
      if(!c.input)continue;
      mustNative(!c.text,'Eine Eingabezelle darf keine sichtbare Vorgabe enthalten.');
      const answers=table.solution.cells.find(cell=>cell.id===c.id)?.accepted;
      mustNative(answers?.length&&answers.length<=8&&answers.every(v=>nativeClean(v,120)&&v.trim()&&
        (answerMode!=='numeric'||/^[+-]?\d+(?:[,.]\d+)?$/u.test(v.trim()))),'Ergänze pro Eingabezelle eine bis acht zulässige Lösungen.');
    }
  }
  const inputIds=rows.flat().filter(c=>c.input).map(c=>c.id);
  mustNative(inputIds.length===table.solution.cells.length&&new Set(table.solution.cells.map(c=>c.id)).size===inputIds.length,
    'Jede Eingabezelle braucht genau einen Lösungseintrag.');
  table.prompt=q.text+(card.note?'\n'+paperNoteText:'');
  table.maxPoints=q.points;
  table.rationale='Jede der '+inputIds.length+' Eingaben zählt gleich viel.';
  mustNative(table.prompt.length<=2000&&JSON.stringify(table).length<=20000,'Kürze die Tabelle oder die Aufgabe.');
  return {...q,type:'visual',text:table.prompt,visualTask:JSON.stringify(table)};
}

export function compileNativeCard(card,id,position,doc=null){
  const points=nativePoints(card.points),type=card.type;
  let text=card.text?.trim();
  mustNative(text&&nativeClean(text)&&!/Antwortfelder:|Originalaufgabe \[GC1:/iu.test(text),
    'Gib eine Aufgabe mit höchstens 2.000 Zeichen ein. Antwortfelder legst du separat an.');
  const base={id,position,points,text};
  if(type==='gapfill'){
    const holes=text.match(/_{3,}/gu)||[];
    mustNative(holes.length&&!/[[\]]/u.test(text)&&holes.length===card.gaps?.length,'Lege jede Lücke mit drei Unterstrichen an.');
    mustNative(card.gaps.every(g=>nativeClean(g,1000)&&!/[|\r\n]$|[[\]\n\r]/u.test(g)&&g.split('|').length<=20&&
      g.split('|').every(s=>s.trim())),'Trage für jede Lücke eine Lösung ein. Alternativen trennst du mit |.');
    let n=0;text=text.replace(/_{3,}/gu,()=>'['+card.gaps[n++].trim()+']');
  }
  const q=type==='visual'?buildNativeTable(base,card):buildRemyAnswer(base,{...card,text,media:'none'});
  if(type==='gapfill'&&card.gapColors?.length)q.gapColors=card.gapColors.slice(0,card.gaps.length);
  if(type==='text'){
    const keys=(card.keys||[]).map(s=>s.trim()).filter(Boolean);
    mustNative(keys.length<=20&&keys.every(s=>nativeClean(s,1000)),'Prüfe die privaten Musterlösungen. Je Eintrag sind 1.000 Zeichen möglich.');
    q.acceptedAnswers=keys;
    if(card.fields?.length){
      mustNative(card.fields.length>=2&&card.fields.every(v=>v.trim()&&nativeClean(v,80)&&!/[·:\r\n]/u.test(v)),
        'Jedes Feld braucht eine eindeutige Bezeichnung mit bis zu 80 Zeichen ohne Doppelpunkt und Mittelpunkt.');
      q.text+='\nAntwortfelder: '+card.fields.map(v=>v.trim()).join(' · ');
      mustNative(q.text.length<=2000&&answerFieldLabels(q).length===card.fields.length,'Prüfe die Feldnamen auf doppelte Bezeichnungen und die Gesamtlänge.');
    }else if(card.automatic){
      mustNative(keys.length,'Für den Textvergleich brauchst du eine richtige Antwort.');
      q.manualReview=false;
    }
  }
  if(doc&&card.motif)Object.assign(q,nativeIllustration(doc,card.motif,card.colour,card.neutral));
  else if(doc&&card.keep&&card.keep.imageAlt==='Zeichnung zur Aufgabe · Remy'&&
    /^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/u.test(card.keep.imageDataUrl)){
    q.imageDataUrl=card.keep.imageDataUrl;q.imageAlt=card.keep.imageAlt;q.imageByteSize=atob(q.imageDataUrl.split(',')[1]).length;
  }
  return q;
}

export function nativeStatus(card){
  try{
    const q=compileNativeCard(card,'local',1);
    return {ok:true,check:!!card.caution||q.type==='text'&&!q.acceptedAnswers.length,
      label:card.caution||(q.type==='text'&&!q.acceptedAnswers.length?'Ohne Musterlösung':'Bereit')};
  }catch(error){return {ok:false,check:true,label:error.message};}
}

export function nativeDraft(model,makeId,doc,valid){
  const {title,grade,subject,tasks}=model;
  mustNative(valid()&&tasks.length>0&&tasks.length<=100,'Überprüfe die Auswahl der Aufgaben.');
  mustNative(nativeClean(title,140)&&title.trim()&&nativeClean(subject,65)&&nativeClean(grade,32),'Prüfe Titel, Fach und Klasse.');
  const questions=tasks.map((c,i)=>{
    mustNative(valid(),'Die Auswahl hat sich geändert.');
    return compileNativeCard(c,makeId(),i+1,doc);
  });
  const quiz={title:title.trim(),grade:grade.trim(),subject:subject.trim(),contentLocale:'de-DE',
    gradingLocale:'de-DE',resultMode:'points_grade',solutionReleaseMode:'exam_after_end',published:false,
    ended:false,shareEnabled:false,showSolutions:false,shuffleQuestions:false,shuffleAnswers:false,
    totalPoints:questions.reduce((sum,q)=>sum+q.points,0),questionCount:questions.length};
  if(model.useGrades&&model.grades?.max===quiz.totalPoints){
    const {thresholds}=model.grades;
    mustNative(thresholds.length===6&&thresholds[5]===0&&thresholds.every((t,i)=>Number.isInteger(t)&&t>=0&&t<=100&&(!i||t<thresholds[i-1])),
      'Prüfe den Notenschlüssel.');
    quiz.gradeScaleId='remy-pdf-'+thresholds.join('-');
    quiz.gradeScaleSnapshot={id:quiz.gradeScaleId,name:'PDF · '+String(quiz.totalPoints).replace('.',',')+' Punkte',thresholds:thresholds.slice()};
  }
  return {quiz,questions};
}

// Keep answers on the correct side of a deletion or insertion, not simply at
// the previous ordinal. Ambiguous changed spans are cleared for teacher review.
export function updateNativeGaps(card,next){
  if(card.type!=='gapfill')return;
  const before=card.text;
  const old=Array.from(before.matchAll(/_{3,}/gu)),now=Array.from(next.matchAll(/_{3,}/gu));
  if(old.length===now.length)return;
  let left=0,right=0;
  while(left<Math.min(before.length,next.length)&&before[left]===next[left])left++;
  while(right<Math.min(before.length,next.length)-left&&before[before.length-1-right]===next[next.length-1-right])right++;
  const front=old.filter(m=>m.index+m[0].length<=left).length;
  const back=old.filter(m=>m.index>=before.length-right).length;
  for(const key of ['gaps','gapColors']){
    if(!Array.isArray(card[key]))continue;
    card[key]=now.slice(0,100).map((m,i)=>{
      if(i<front&&m.index+m[0].length<=left)return card[key][i]||'';
      if(i>=now.length-back&&m.index>=next.length-right)return card[key][old.length-now.length+i]||'';
      return '';
    });
  }
  card.caution='Lücken und Lösungen prüfen';
}
