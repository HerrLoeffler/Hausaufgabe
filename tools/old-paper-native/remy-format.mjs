import {paperDisplayLabels,answerPrompt,paperNoteText} from './answer-fields.mjs';
import {isOriginalImage} from './original-view.mjs';

// This is a local type change in an owned draft. The native editor and the
// existing server contract take over. No AI, old keys or question backups
// travel with the resulting question.
export const remyPaperTypes = [
  ['multi','Mehrfachauswahl'],['single','Einzelauswahl'],['gapfill','Lückentext'],
  ['number','Zahl / Rechenergebnis'],['dropdown','Dropdown'],['truefalse','Richtig / Falsch'],['text','Freitext']
];
function paperMedia(value) {
  return typeof value==='string' && value.length<=750000 &&
    /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/u.test(value);
}
export function remySourceReady(q) {
  return !!q && typeof q.id==='string' && q.id.length>0 && Number.isInteger(q.position) && q.position>0 &&
    Number.isFinite(q.points) && q.points>0 && (q.type==='text' || q.type==='number' || q.type==='visual') &&
    !q._typeChanging && !q.digitizationVersion && !q.scanMode && !q.answerFormat && !q.imageUrl &&
    !q.audioPresentation && !q.audioAnswerMode && !q.audioScript && !q.audioDataUrl && !q.solutionAudioDataUrl &&
    !q.solutionAudioScript && !q.richBlocks?.length && !q.imageChoicesOnly &&
    (isOriginalImage(q) || /^Aufgabenblatt, Seite \d+$/u.test(q.imageAlt||'')) && paperMedia(q.imageDataUrl);
}
export function paperPrompt(q) {
  const clean=answerPrompt(q).replace(/^Aufgabe \d+ · Seite \d+\r?\n/u,'').trim();
  return clean==='Bearbeite die abgebildete Aufgabe.'?'':clean;
}
export function paperFieldNames(q) {
  if(q.type==='visual'){
    try{
      const data=JSON.parse(q.visualTask);
      if(data.format==='table')return data.spec.rows.flatMap((row,y)=>row.flatMap((col,x)=>
        col.input?['Zeile '+(y+1)+', Spalte '+(x+1)]:[]));
    }catch{ /* Only an explicit teacher action can create new gaps. */ }
    return [];
  }
  const names=paperDisplayLabels(q).filter(s=>s!==paperNoteText);
  return names.length?names:['Antwort'];
}
export function remyGapRows(names) {
  return names.map(s=>s.replace(/[[\]|]/gu,'')+': [ ]').join('\n');
}
export function remyGapPreview(text) {
  return String(text).replace(/\[[^\]]*\]?/gu,'____');
}
// Margins in whole percentages, clockwise from the left. Round edges rather
// than widths so that both ends match the frame the teacher has selected.
export function paperRegion(width,height,edges) {
  if(![width,height].every(x=>Number.isSafeInteger(x)&&x>0&&x<=4096)||
     !Array.isArray(edges)||edges.length!==4||
     !edges.every(n=>Number.isInteger(n)&&n>=0&&n<100))return null;
  const [l,t,r,b]=edges;
  const x=Math.round(width*l/100),y=Math.round(height*t/100);
  const w=Math.round(width*(100-r)/100)-x,h=Math.round(height*(100-b)/100)-y;
  return w>=16&&h>=16?{x,y,w,h}:null;
}
function cleanPaperText(value,max,message) {
  if(typeof value!=='string'||value.trim().length>max||!value.trim()||
     /[\u0000-\u0008\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(value) ||
     /Antwortfelder:|Originalaufgabe \[GC1:/iu.test(value))throw Error(message);
  return value.trim();
}
function paperNumber(raw,label) {
  const s=String(raw??'').trim();
  if(!/^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)$/u.test(s))throw Error('Bitte '+label+' als Zahl eintragen.');
  const n=Number(s.replace(',','.'));
  if(!Number.isFinite(n))throw Error('Bitte '+label+' prüfen.');
  return n;
}
export function remyQuestion(q,edit) {
  if(!remySourceReady(q))throw Error('Öffne eine unveränderte Originalaufgabe im eigenen Entwurf.');
  return buildRemyAnswer(q,{...edit,media:edit.media??'original'});
}

// Shared native question contract. Rebuilding always starts from the three
// public structural properties and never merges previous grading keys.
export function buildRemyAnswer(q,edit){
  const type=edit.type,media=edit.media??'none';
  if(!remyPaperTypes.some(([name])=>name===type))throw Error('Bitte ein Antwortformat wählen.');
  const text=cleanPaperText(edit.text,2000,'Bitte einen Arbeitsauftrag ohne die bisherige Feldliste eintragen.');
  const next={id:q.id,position:q.position,points:q.points,type,text};
  if(media!=='none'){
    const image=media==='original'?q.imageDataUrl:media==='crop'?edit.crop:null;
    if(!paperMedia(image))throw Error('Bitte den Bildausschnitt prüfen.');
    next.imageDataUrl=image;
    next.imageByteSize=atob(image.split(',')[1]).length;
    next.imageAlt='Abbildung aus dem Aufgabenblatt';
  }
  if(['multi','single','dropdown'].includes(type)){
    if(!Array.isArray(edit.options)||edit.options.length<2||edit.options.length>20)throw Error('Bitte 2 bis 20 Antworten anlegen.');
    next.options=edit.options.map((o,i)=>({
      text:cleanPaperText(o?.text,1000,'Trage den Text für Antwort '+(i+1)+' ein oder entferne sie.'),correct:o?.correct===true
    }));
    const distinct=new Set(next.options.map(o=>o.text.normalize('NFC').replace(/\s+/gu,' ').toLocaleLowerCase('de-DE')));
    if(distinct.size!==next.options.length)throw Error('Jede Antwort darf nur einmal vorkommen.');
    const n=next.options.filter(o=>o.correct).length;
    if(!n||type!=='multi'&&n!==1)throw Error(type==='multi'?'Markiere mindestens eine richtige Antwort.':'Markiere genau eine richtige Antwort.');
  }else if(type==='gapfill'){
    const gaps=[...text.matchAll(/\[([^[\]]*)\]/gu)];
    if(!gaps.length||gaps.length>100||/[[\]]/u.test(text.replace(/\[[^[\]]*\]/gu,''))||
       gaps.some(g=>g[1].split('|').some(a=>!a.trim()||a.length>1000||a.includes('\n'))))
      throw Error('Jede Lücke braucht eine Lösung in eckigen Klammern. Prüfe leere oder offene Klammern.');
    next.gapColors=[];
  }else if(type==='number'){
    next.numericAnswer=paperNumber(edit.numericAnswer,'die Lösung');
    next.tolerance=String(edit.tolerance??'').trim()?paperNumber(edit.tolerance,'die Toleranz'):0;
    if(next.tolerance<0)throw Error('Die Toleranz darf nicht negativ sein.');
    next.unit=String(edit.unit??'').trim()?cleanPaperText(edit.unit,60,'Bitte die Einheit prüfen.'):'';
  }else if(type==='truefalse'){
    if(typeof edit.correctBoolean!=='boolean')throw Error('Lege fest, ob die Aussage richtig oder falsch ist.');
    next.correctBoolean=edit.correctBoolean;
  }else{
    next.manualReview=true;
    next.acceptedAnswers=[];
  }
  return next;
}
