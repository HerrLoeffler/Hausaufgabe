import {readPrintedWords,readKeyTranscripts} from './scan-elements.mjs';
import {readPaperElements} from './pdf-elements.mjs';

// Geometric lines, in reading order. Keep the two input documents separate.
// A printed word can be incomplete even at a high recognition confidence.
function nativeInkWords(tsv,page){
  const words=[];
  for(const row of tsv.slice(0,1000000).split(/\r?\n/u)){
    const parts=row.split('\t');
    if(parts[0]!=='5')continue;
    const [x,y,w,h,confidence]=parts.slice(6,11).map(Number);
    const text=parts.slice(11).join(' ').trim();
    if(!text||![x,y,w,h].every(Number.isInteger)||confidence<0||x<0||y<0||
       w<=0||h<=0||x+w>page.width||y+h>page.height)continue;
    words.push({kind:'text',x,y,w,h,text,confidence});
  }
  return words;
}
export function nativeLines(page,source){
  const {height,width}=page;
  const tsv=source?.tsv||readPrintedWords(source);
  const words=tsv?nativeInkWords(tsv,page):source?.items||[];
  const items=words.filter(x=>x.kind==='text'&&x.text?.trim()).map(i=>({...i,cy:i.y+i.h/2}))
    .sort((a,b)=>a.cy-b.cy||a.x-b.x);
  const lines=[];
  for(const word of items){
    let last=lines.at(-1);
    if(!last||word.cy-last.cy>Math.max(width*.0034,Math.min(last.h,word.h)*.46)){
      last={cy:word.cy,h:word.h,page:page.page,fromScan:!!tsv,items:[]};lines.push(last);
    }
    last.items.push(word);
  }
  return lines.map(line=>{
    const row=line.items.sort((a,b)=>a.x-b.x);
    const text=row.map(w=>w.text).join(' ').replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/gu,' ')
      .replace(/\s+/gu,' ').replace(/\s+([,?!;:])/gu,'$1').normalize('NFC').trim();
    return {text,page:page.page,top:line.cy/height,left:row[0].x/width,fromScan:line.fromScan,
      uncertain:row.some(w=>w.confidence<55),items:row};
  }).filter(l=>l.text&&l.top>.012&&l.top<.985);
}

export function printDocument(pages,source){
  const rows=pages.map(p=>nativeLines(p,source?.pages.find(e=>e.page===p.page)));
  return {rows:rows.flat(),missing:rows.map((r,i)=>!r.length?i+1:null).filter(Boolean),
    scanned:rows.some(r=>r.some(l=>l.fromScan))};
}

export async function readPrivatePrint(key,signal,worksheets){
  if(!key)return null;
  if(!/\.pdf$/iu.test(key.name))throw Error('Lösungsblatt als PDF wählen oder die Lösungen selbst ergänzen.');
  const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',await key.arrayBuffer()));
  signal.throwIfAborted();
  const api=await worksheets();
  const material=await api.importSolution(key,{signal});
  signal.throwIfAborted();
  material.sourceSha256=Array.from(hash,n=>n.toString(16).padStart(2,'0')).join('');
  const elements=await readPaperElements(key,material,signal);
  if(elements.enteredText)throw Error('Keine Zuordnung ausgefüllter PDF-Felder.');
  const empty=material.pages.filter(p=>!elements.pages.find(e=>e.page===p.page)?.items.some(i=>i.kind==='text'));
  if(empty.length){
    const text=await readKeyTranscripts({...material,pages:empty},signal);
    for(const page of text.pages)elements.pages[page.page-1]=page;
  }
  signal.throwIfAborted();
  const result=printDocument(material.pages,elements);
  Object.defineProperty(result,'sourcePages',{value:material.pages});
  return result;
}

const nativeHeading=/^(?:(?:aufgabe|frage|nr\.?)\s*(\d{1,2})\s*[.):\-–]?\s*|(\d{1,2})\s*[.)](?=\s|$|[A-ZÄÖÜ])\s*)(.*)$/iu;
const nativeMark=/(?:\s+|^)(?:_* *\/[\s]*)?\(?(\d{1,3}(?:[.,]5)?)\s*(?:P(?:kt)?\.?|Punkte?|BE)\)?\s*$/iu;
const nativeEnd=/^(?:viel erfolg!?|gesamt(?:punktzahl)?\s*[:.]|lösungen?\s*[·-]\s*seite|noten(?:schlüssel|tabelle)|punkteverteilung|note\b|unterschrift\b|bewertungsraster)/iu;
const nativeLeaks=/(?:^|\s)(?:(?:muster|beispiel|richtige )?l(?:ö|oe)sung(?:en|sblatt|sschlüssel|svorschlag)?|erwartungshorizont|richtige antwort(?:en)?|bewertungshinweise?)\s*(?:[:=]|für (?:die )?lehrkraft|und (?:bewertung|teilpunkte)|$)/iu;
const nativeMeta=/^(?:name\b|datum\b|klasse\s*(?:[.:]|[0-9])|jahrgangsstufe\b|thema\s*:|seite\s*\d+|leistungsnachweis\b|lösung für die lehrkraft|probe$)/iu;
const nativeTrimHeading=s=>s.replace(nativeMark,'').trim();
const nativePlain=s=>String(s||'').normalize('NFC').replace(/\s+/gu,' ').trim().toLocaleLowerCase('de-DE');
export function printedTasks(doc,privateSide=false){
  if(!privateSide&&doc.rows.some(r=>nativeLeaks.test(r.text)))
    throw Error('Dieses Blatt enthält Hinweise auf Lösungen. Wähle eine leere Probe und gib die Lösung getrennt an.');
  const tasks=[],warnings=[];
  const meta=doc.rows.slice(0,15).map(l=>l.text).join('\n');
  const topic=meta.match(/^Thema\s*:\s*([^\n]+)/imu)?.[1]?.trim()||'';
  const subject=meta.match(/(?:im Fach |^Fach\s*:\s*)([\p{L} -]{2,45})/imu)?.[1]?.trim()||'';
  const grade=meta.match(/(?:Jahrgangsstufe|Klasse)\s*(\d{1,2})\b/iu)?.[1]||'';
  const total=Number(meta.match(/\/\s*(\d{1,3}(?:[.,]5)?)\s*P/iu)?.[1]?.replace(',','.'))||null;
  let task=null,previous=0;
  for(const line of doc.rows){
    let text=line.text;
    if(line.top>.96&&/seite|^\d+\s*(?:\/\s*\d+)?$/iu.test(text)||nativeMeta.test(text))continue;
    if(nativeEnd.test(text)){task=null;continue;}
    const match=line.left<=.255&&nativeHeading.exec(text);
    if(match){
      const id=Number(match[1]||match[2]);
      if(!id||id!==previous+1)warnings.push('Nummerierung bei Aufgabe '+id+' prüfen.');
      previous=id;
      const mark=match[3].match(nativeMark);
      const points=mark?Number(mark[1].replace(',','.')):null;
      const heading=nativeTrimHeading(match[3]);
      task={id,heading,points,page:line.page,top:line.top,lines:[],scan:line.fromScan,uncertain:line.uncertain};
      tasks.push(task);
      if(tasks.length>100)throw Error('Zu viele Abschnitte. Bitte die Probe aufteilen.');
      continue;
    }
    if(!task)continue;
    if(line.page!==task.page&&line.top<.085)continue;
    if(!task.points&&line.left>.72&&nativeMark.test(text)){
      task.points=Number(text.match(nativeMark)[1].replace(',','.'));continue;
    }
    if(/^(?:[_\s.·…–]|─){3,}$/u.test(text))continue;
    if(!task.heading&&!privateSide){task.heading=text;continue;}
    task.lines.push(text);
    if(line.uncertain)task.uncertain=true;
  }
  return {topic,subject,grade,total,tasks,warnings};
}
function optionsFromPrint(body){
  const options=[],indices=[];
  let invalid=false;
  for(const [i,text] of body.entries()){
    const match=/^(?:[☐□○◯]\s*)?([a-t])[.)]\s*(?:[☐□○◯]\s*)?(.+)$/iu.exec(text);
    if(match){
      const id=match[1].toLowerCase();
      if(id!==String.fromCharCode(97+options.length))invalid=true;
      options.push({text:match[2],correct:false});indices.push(i);
    }
  }
  return !invalid&&options.length>=2&&indices.every((n,i)=>n===body.length-options.length+i)?options:[];
}

function privateAnswer(task){
  if(!task)return null;
  const [first,...rest]=task.lines,match=/^(?:Musterl(?:ö|oe)sung|L(?:ö|oe)sung|Antwort|Ergebnis)\s*:\s*(.+)$/iu.exec(first||'');
  if(!match||rest.some(s=>/^(?:Musterl(?:ö|oe)sung|L(?:ö|oe)sung|Antwort|Ergebnis)\s*:/iu.test(s)))return null;
  return {value:match[1],notes:rest.join(' ')};
}

function nativeGuess(task,answer){
  const heading=task.heading,all=[heading,...task.lines];
  let text=all.join('\n').trim();
  const base={points:task.points||'',type:'text',text,keys:[],origin:task.id,page:task.page,top:task.top,
    caution:task.scan?'Scan prüfen':'',fields:[]};
  const solver=answer?.value||'';
  const options=optionsFromPrint(task.lines);
  const choose=/\b(?:kreuz\p{L}*|wähl\p{L}*|markier\p{L}*|auswahl|ankreuzen|mehrfach|richtig\p{L}* (?:antwort|aussage))/iu.test(heading);
  if(options.length&&choose){
    const type=/(?:liste|dropdown|auswahlmenü)/iu.test(heading)?'dropdown':
      /(?:genau eine|nur ein|einzige|einzelauswahl|eine antwort|eine aussage|welche (?:antwort|aussage) (?:ist|stimmt))/iu.test(heading)?'single':
      /(?:mehrere|beide|alle|zwei|drei|vier|mehrfach|richtigen (?:antworten|aussagen))/iu.test(heading)?'multi':null;
    if(type){
      const ids=solver.toLowerCase().split(/\s*(?:[,;|+&]|\bund\b)\s*/u).map(s=>s.replace(/[.)]$/u,''));
      const match=ids.length===new Set(ids).size&&ids.every(s=>/^[a-t]$/u.test(s)&&s.charCodeAt(0)-97<options.length)&&
        (type==='multi'||ids.length===1);
      if(match)options.forEach((o,i)=>{o.correct=ids.includes(String.fromCharCode(97+i));});
      return {...base,text:all.slice(0,-options.length).join('\n'),type,options};
    }
  }
  if(/^(?:richtig\s*(?:\/|oder)?\s*falsch|wahr\s*(?:\/|oder)?\s*falsch)$/iu.test(task.lines.at(-1)?.replace(/[☐□○◯]/gu,'').trim()||'')){
    return {...base,type:'truefalse',text:all.slice(0,-1).join('\n'),
      correctBoolean:/^(richtig|wahr|falsch)$/iu.test(solver)?!/^falsch$/iu.test(solver):undefined};
  }
  const holes=text.match(/_{3,}/gu)||[];
  const numeric=/^(?:rechne|berechne|ermittle|bestimme|wie (?:viel|hoch|groß)|gib (?:die zahl|den wert)|wandle)\b/iu;
  if(holes.length<=1&&numeric.test(heading)&&(!holes.length||/^[\p{L} \d-]{0,40}:?\s*_{3,}\s*(?:€|%|[\p{L}]{1,6})?\.?$/u.test(all.at(-1)))){
    const solution=solver.match(/^([+-]?\d+(?:[.,]\d+)?)\s*(€|%|[\p{L}]{1,6})?$/u);
    const unit=all.at(-1).match(/_{3,}\s*(€|%|[\p{L}]{1,6})\.?$/u)?.[1]||(/in Euro\b/iu.test(heading)?'€':'');
    if((solution||holes.length)&&!/(?:begründe|rechenweg|erkläre)/iu.test(text)&&(!solution?.[2]||unit===solution[2])){
      return {...base,type:'number',text:(holes.length?all.slice(0,-1):all).join('\n'),numericAnswer:solution?.[1]||'',tolerance:0,unit};
    }
  }
  if(holes.length&&holes.length<=100&&!/[[\]]/u.test(text)&&
    (holes.length>1||/lücke|fehlende|setze ein/iu.test(heading))){
    const entries=solver.split('|').map(v=>v.trim());
    return {...base,type:'gapfill',text:text.replace(/_{3,}/gu,'___'),
      gaps:entries.length===holes.length&&entries.every(v=>v&&!/[[\]\r\n]/u.test(v))?entries:holes.map(()=>'')};
  }
  const labels=task.lines.map(s=>s.match(/^([\p{L} \d-]{1,60})\s*:\s*(?:_{3,})?$/u)?.[1]).filter(Boolean);
  if(labels.length>=2&&labels.length<=28&&new Set(labels).size===labels.length){
    base.fields=labels;
    base.text=all.filter(s=>!labels.includes(s.split(':')[0])).join('\n');
  }else if(holes.length)base.caution='Felder zuordnen';
  if(answer)base.keys=[[answer.value,answer.notes].filter(Boolean).join('\n')];
  return base;
}

// Do not zip by position, guess labels or bind a different test by file name.
// Even a matching structured pair is still a teacher-reviewed proposal.
export function readNativeSet(publicDoc,keyDoc){
  const source=printedTasks(publicDoc);
  if(!source.tasks.length)throw Error('Keine nummerierten Aufgaben sicher erkannt. Wähle ein klareres PDF oder lege die Aufgaben selbst an.');
  if(publicDoc.missing.length)throw Error('Seite '+publicDoc.missing.join(', ')+' ist nicht lesbar. Bitte prüfe die Vorlage.');
  const key=keyDoc?printedTasks(keyDoc,true):null;
  const warnings=[...source.warnings];
  const matched=key&&source.tasks.length===key.tasks.length&&!source.warnings.length&&!key.warnings.length&&
    !keyDoc.missing.length&&(!source.topic||!key.topic||nativePlain(source.topic)===nativePlain(key.topic))&&
    (!source.subject||!key.subject||nativePlain(source.subject)===nativePlain(key.subject))&&
    (!source.grade||!key.grade||source.grade===key.grade)&&source.tasks.every((t,i)=>{
      const other=key.tasks[i];
      return t.id===other.id&&t.heading&&nativePlain(t.heading)===nativePlain(other.heading)&&
        (!t.points||!other.points||t.points===other.points);
    });
  if(key&&!matched)warnings.push('Die Lösung passt nicht eindeutig zu den Aufgaben. Es wurde kein Schlüssel übernommen.');
  if(!key)warnings.push('Kein Lösungsschlüssel. Ergänze die richtigen Antworten oder wähle Freitext.');
  if(source.total&&source.tasks.every(t=>t.points)&&source.total!==source.tasks.reduce((n,t)=>n+t.points,0))
    warnings.push('Punktsumme weicht von der gedruckten Gesamtzahl ab.');
  const tasks=source.tasks.map((t,i)=>{
    const a=matched?privateAnswer(key.tasks[i]):null,card=nativeGuess(t,a);
    if(matched&&(!a||key.tasks[i].scan||key.tasks[i].uncertain))card.caution='Lösung prüfen';
    if(matched){
      card.solutionPage=key.tasks[i].page;
      if(a)card.printedKey=[a.value,a.notes].filter(Boolean).join('\n');
    }
    return card;
  });
  return {title:source.topic||'Neue Probe',grade:source.grade,subject:source.subject,total:source.total,tasks,warnings};
}

// Accept a printed six-grade table only when every half point has exactly
// one grade and the existing, rounded percentage path produces that grade.
export function readPrintedGrades(doc){
  const found=[];
  for(const [i,row] of doc.rows.entries()){
    if(!/^(?:Note(?:n)?\s+)?1\s+2\s+3\s+4\s+5\s+6$/iu.test(row.text))continue;
    const line=doc.rows[i+1];
    if(!line||line.page!==row.page)continue;
    const text=line.text.replace(/^Punkte\s*/iu,'').trim();
    const pairs=[...text.matchAll(/(\d{1,3}(?:[.,]5)?)\s*[-–—−]\s*(\d{1,3}(?:[.,]5)?)/gu)];
    if(pairs.length!==6||pairs.reduce((s,m)=>s.replace(m[0],''),text).trim())continue;
    const bounds=pairs.map(m=>m.slice(1).map(s=>Number(s.replace(',','.'))));
    const max=bounds[0][0];
    if(!max||bounds[5][1]!==0||!bounds.every(([hi,lo],n)=>hi>=lo&&(!n||hi===bounds[n-1][1]-.5)))continue;
    const thresholds=bounds.map(([,minimum])=>Math.round(minimum/max*100));
    let safe=true;
    for(let points=0;points<=max;points+=.5){
      const grade=bounds.findIndex(([hi,lo])=>points>=lo&&points<=hi);
      if(grade<0||thresholds.findIndex(th=>Math.round(points/max*100)>=th)!==grade){safe=false;break;}
    }
    if(safe)found.push({max,thresholds,bounds});
  }
  return found.length===1?found[0]:null;
}
