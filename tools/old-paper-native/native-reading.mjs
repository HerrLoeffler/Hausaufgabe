import {nativeStatus} from './native-tasks.mjs';
import {nativeInkWords} from './native-scan.mjs';
import {readPrintedWords,readKeyTranscripts,readFormTokens} from './scan-elements.mjs';
import {readPaperElements} from './pdf-elements.mjs';

// Geometric lines, in reading order. Keep the two input documents separate.
// A printed word can be incomplete even at a high recognition confidence.
export function nativeLines(page,source,withForm=true){
  const {height,width}=page;
  const tsv=source?.tsv||readPrintedWords(source);
  const words=tsv?(withForm&&readFormTokens(source)||nativeInkWords(tsv,page)):source?.items||[];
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
    let text=row.map(w=>w.text).join(' ').replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/gu,' ')
      .replace(/\s+/gu,' ').replace(/\s+([,?!;:])/gu,'$1').normalize('NFC').trim();
    if(withForm&&line.fromScan)text=text.replace(/(\d)(?=€)/gu,'$1 ').replace(/€\.(?=\d)/gu,'€. ')
      .replace(/(\d|€)\s*=\s*(?=[+-]?\d)/gu,'$1 = ').replace(/\b(je)(?=\d+\s*P\.)/giu,'$1 ')
      .replace(/(\d)(?=P\.)/gu,'$1 ');
    return {text,page:page.page,top:line.cy/height,left:row[0].x/width,fromScan:line.fromScan,
      uncertain:row.some(w=>w.confidence<55),items:row};
  }).filter(l=>l.text&&l.top>.012&&l.top<.985);
}

export function printDocument(pages,source,withForm=true){
  const rows=pages.map(p=>nativeLines(p,source?.pages.find(e=>e.page===p.page),withForm));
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

const nativeHeading=/^(?:(?:aufgabe|frage|nr\.?)\s*(\d{1,2})\s*[.):\-–—]?\s*|(\d{1,2})\s*[.)](?=\s|$|[A-ZÄÖÜ])\s*)(.*)$/iu;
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
      task={id,heading,points,page:line.page,top:line.top,lines:[],bands:[],scan:line.fromScan,uncertain:line.uncertain};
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
    task.lines.push(text);task.bands.push(line.items||[]);
    if(line.uncertain)task.uncertain=true;
  }
  return {topic,subject,grade,total,tasks,warnings};
}
// A printed line can contain several columns of choices. Only consume a
// complete suffix with empty boxes or consecutive A–T markers. Instructions,
// wrapped fragments and unmarked lists remain available as teacher text.
function optionsFromPrint(body){
  const found=[];
  let first=body.length;
  for(let i=body.length-1;i>=0;i--){
    const line=body[i];
    const markers=Array.from(line.matchAll(/(?:^|\s+)(?:(?:\[\s*\]|[☐□○◯])\s*(?:([a-t])[.)]\s+)?|([a-t])(?:\)\s*|\.\s+)(?:(?:\[\s*\]|[☐□○◯])\s*)?)/giu));
    if(!markers.length||markers[0].index!==0)break;
    const entries=markers.map((m,j)=>({
      letter:(m[1]||m[2]||'').toLowerCase(),
      text:line.slice(m.index+m[0].length,markers[j+1]?.index??line.length).trim()
    }));
    if(entries.some(o=>!o.text||o.text.length>1000)||entries.length+found.length>20)return null;
    found.unshift(...entries);first=i;
  }
  if(found.length<2||new Set(found.map(o=>nativePlain(o.text))).size!==found.length)return null;
  if(found.some(o=>o.letter)&&!found.every((o,i)=>o.letter===String.fromCharCode(97+i)))return null;
  return {first,options:found.map(o=>({text:o.text,correct:false}))};
}

function selectPrintedOptions(options,solver,type,forReview=false){
  if(!solver)return;
  // Resolve a quoted answer as a whole before splitting on words such as “und”.
  const byValue=s=>{
    const value=nativePlain(s);
    if(!forReview||/^[a-t][.)]?$/iu.test(s))return options.findIndex(o=>nativePlain(o.text)===value);
    // Only for the explicit teacher review of a scan. Never conflate numbers,
    // intervals or two choices that differ only by a punctuation mark.
    const normalized=t=>nativePlain(t).replace(/(\p{L})\.$/u,'$1');
    const hits=options.map((o,i)=>normalized(o.text)===normalized(value)?i:-1).filter(i=>i>=0);
    return hits.length===1?hits[0]:-1;
  };
  const exact=byValue(solver);
  const items=exact>=0?[solver]:solver.split(/\s*(?:[,;|+&]|\bund\b)\s*/iu);
  const numbers=items.map(s=>{
    const value=byValue(s);
    const letter=/^[a-t][.)]?$/iu.test(s)?s.toLowerCase().charCodeAt(0)-97:-1;
    if(value>=0&&letter>=0&&letter<options.length&&letter!==value)return -1;
    return value>=0?value:letter;
  });
  if(numbers.length!==new Set(numbers).size||numbers.some(n=>n<0||n>=options.length)||(type!=='multi'&&numbers.length!==1))return;
  options.forEach((o,i)=>{o.correct=numbers.includes(i);});
}
function isPrintedTrueFalse(s){
  const choices=(s||'').replace(/\[\s*\]|[☐□○◯]/gu,' ').trim();
  return /^(?:richtig|wahr)\s+(?:(?:\/|oder)\s*)?falsch$|^(?:richtig|wahr)\/\s*falsch$/iu.test(choices);
}

// Group words separated by at least one full character height. Columns must
// align to a common left, centre or right anchor across all body rows.
function tableBand(text,items=[]){
  if(text.includes('|')){
    const parts=text.split('|').map(s=>s.trim());
    if(!parts[0])parts.shift();if(!parts.at(-1))parts.pop();
    return {explicit:true,cells:parts.map(text=>({text}))};
  }
  const cells=[];
  for(const item of items){
    if(![item.x,item.w,item.h].every(Number.isFinite)||!item.text?.trim())return null;
    const prev=cells.at(-1);
    if(prev&&item.x-prev.end<Math.max(4,Math.min(item.h,prev.h)*1.12)){
      prev.text+=' '+item.text.trim();prev.end=Math.max(prev.end,item.x+item.w);
    }else cells.push({text:item.text.trim(),x:item.x,end:item.x+item.w,h:item.h});
  }
  return {explicit:false,cells};
}
function tableFromPrint(task,solver,meta){
  const bands=[];
  for(let i=task.lines.length-1;i>=0;i--){
    const row=tableBand(task.lines[i],task.bands?.[i]);
    if(!row||row.cells.length<2)break;
    if(row.cells.length>6||bands.length>12||
       row.cells.some(c=>!c.text||c.text.length>120||/[\[\]]/u.test(c.text))||
       bands.length&&(row.explicit!==bands[0].explicit||row.cells.length!==bands[0].cells.length))return null;
    bands.unshift(row);
  }
  if(bands.length<2)return null;
  const [head,...rest]=bands,columns=head.cells.map(c=>c.text);
  const hole=s=>/^_{3,}$/u.test(s);
  if(columns.some(s=>s.length>100||/_{3,}/u.test(s))||new Set(columns.map(nativePlain)).size!==columns.length)return null;
  if(!head.explicit){
    for(let i=0;i<columns.length;i++){
      const group=bands.map(b=>b.cells[i]);
      const aligned=[a=>a.x,a=>(a.x+a.end)/2,a=>a.end].some(anchor=>{
        const values=group.map(anchor);
        return Math.max(...values)-Math.min(...values)<=Math.max(3,Math.min(...group.map(a=>a.h))*.82);
      });
      if(!aligned)return null;
    }
  }
  const fixed=task.lines.slice(0,task.lines.length-bands.length);
  if(fixed.some(t=>/_{3,}|\|/u.test(t))||rest.some(b=>b.cells.some(c=>/_{3,}/u.test(c.text)&&!hole(c.text))))return null;
  const inputs=[];
  const rows=rest.map((band,i)=>band.cells.map(({text},j)=>{
    const id='r'+(i+1)+'c'+(j+1),input=hole(text);
    if(input)inputs.push({id,accepted:['']});
    return {id,input,text:input?'':text};
  }));
  if(!inputs.length||inputs.length===rows.length*columns.length)return null;
  const answers=solver.split('|').map(s=>s.trim());
  const complete=answers.length===inputs.length&&answers.every(s=>s&&s.length<=120&&!/[\[\]\n\r]/u.test(s));
  if(complete)inputs.forEach((cell,i)=>{cell.accepted=[answers[i]];});
  const numeric=complete&&answers.every(s=>/^[+-]?\d+(?:[,.]\d+)?$/u.test(s));
  const text=[task.heading,...fixed].join('\n');
  const spec={columns,rows,answerMode:numeric?'numeric':'text'};
  if(numeric)spec.numericForm='decimal';
  const table={schemaVersion:2,format:'table',id:'table-'+task.id,revision:0,
    title:'Tabelle',subject:meta.subject,grade:meta.grade,maxPoints:task.points||1,hint:'',prompt:text,
    objective:'Fehlende Einträge ergänzen.',rationale:'Jede Eingabe zählt gleich viel.',spec,solution:{cells:inputs}};
  return {type:'visual',text,table,note:false,caution:'Tabelle prüfen'};
}

function privateAnswer(task){
  if(!task)return null;
  const [first,...rest]=task.lines,match=/^(?:Musterl(?:ö|oe)sung|L(?:ö|oe)sung|Antwort|Ergebnis)\s*:\s*(.+)$/iu.exec(first||'');
  if(!match||rest.some(s=>/^(?:Musterl(?:ö|oe)sung|L(?:ö|oe)sung|Antwort|Ergebnis)\s*:/iu.test(s)))return null;
  return {value:match[1],notes:rest.join(' ')};
}

function nativeGuess(task,answer,meta,forReview=false){
  const heading=task.heading,all=[heading,...task.lines];
  const text=all.join('\n').trim();
  const base={points:task.points||'',type:'text',text,keys:[],origin:task.id,page:task.page,top:task.top,
    caution:task.scan||task.uncertain?'Scan prüfen':'',fields:[]};
  const solver=answer?.value||'';
  if(answer)base.keys=[[answer.value,answer.notes].filter(Boolean).join('\n')];
  if(/\b\p{L}*tabelle\b/iu.test(heading)){
    const table=tableFromPrint(task,solver,meta);
    if(table)return {...base,keys:[],...table};
    return {...base,caution:'Tabelle zuordnen'};
  }
  if(isPrintedTrueFalse(task.lines.at(-1))){
    return {...base,type:'truefalse',text:all.slice(0,-1).join('\n'),
      correctBoolean:/^(richtig|wahr|falsch)$/iu.test(solver)?!/^falsch$/iu.test(solver):undefined};
  }
  const rows=task.scan?task.lines.map(s=>s.replace(/^([☐□]\s*[a-t]\))(?=\S)/iu,'$1 ')):task.lines;
  const choices=optionsFromPrint(rows);
  if(choices){
    const {first,options}=choices;
    const instruction=all.slice(0,first+1).join('\n');
    const choose=/\b(?:kreuz\p{L}*|wähl\p{L}*|markier\p{L}*|auswahl|ankreuzen|mehrfach|richtig\p{L}* (?:antwort|aussage)|welche (?:antwort|aussage|lösung))/iu.test(instruction);
    const type=/(?:aus der liste|dropdown|auswahlmenü)/iu.test(instruction)?'dropdown':
      /(?:genau eine|nur ein|einzige|einzelauswahl|eine antwort|eine aussage|welche (?:antwort|aussage|lösung) (?:ist|stimmt|passt))/iu.test(instruction)?'single':
      /(?:mehrere|beide|alle\b|zwei|drei|vier|mehrfach|richtigen (?:antworten|aussagen))/iu.test(instruction)?'multi':null;
    if(type&&choose){
      const choiceKey=task.scan&&type==='multi'?solver.replace(/^([a-t])\s*und\s*([a-t])$/iu,'$1 und $2'):solver;
      selectPrintedOptions(options,choiceKey,type,forReview);
      return {...base,text:instruction,type,options,keys:[]};
    }
  }
  // Printed rows with individual field names describe a structured answer,
  // even when a typesetter has used underscores for handwriting.
  const labels=[];
  for(const s of task.lines.slice().reverse()){
    const name=s.match(/^([\p{L} \d-]{1,60})\s*:\s*(?:_{3,})?$/u)?.[1]?.trim();
    if(!name)break;labels.unshift(name);
  }
  if(labels.length>=2&&labels.length<=28&&new Set(labels.map(nativePlain)).size===labels.length&&
    !/_{3,}/u.test(all.slice(0,-labels.length).join('\n'))){
    return {...base,fields:labels,text:all.slice(0,-labels.length).join('\n')};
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
  if(holes.length)base.caution='Felder zuordnen';
  return base;
}

// Keep unconfirmed, short answer sheets out of the draft, its copies and the
// student preview. An offer is bound to the exact task object, not its index.
const scanKeyOffers=new WeakMap();
function scanTaskStamp(c){
  // The text editor exposes one initial empty field even with no key.
  const keys=c.keys?.length===1&&c.keys[0]===''?[]:c.keys;
  return JSON.stringify([c.origin,c.type,c.text,c.points,c.fields,keys,c.automatic,c.options,c.gaps,c.table,
    c.note,c.correctBoolean,c.numericAnswer,c.tolerance,c.unit]);
}
function offerShortScan(card,task,key,source){
  const a=privateAnswer(key),proposal=nativeGuess(task,a,source,true);
  const text=[a.value,a.notes].filter(Boolean).join('\n');
  const valid=proposal.type===card.type&&proposal.text===card.text&&proposal.caution!=='Tabelle zuordnen'&&
    proposal.caution!=='Felder zuordnen'&&nativeStatus(proposal).ok;
  const patch={};
  if(valid)for(const prop of ['options','gaps','keys','numericAnswer','correctBoolean','table'])
    if(Object.hasOwn(proposal,prop))patch[prop]=proposal[prop];
  scanKeyOffers.set(card,{text,page:key.page,stamp:scanTaskStamp(card),patch:valid?patch:null});
}
export function scanKeyOffer(card){
  const entry=scanKeyOffers.get(card);
  if(!entry)return null;
  const changed=scanTaskStamp(card)!==entry.stamp;
  return {page:entry.page,text:entry.text,changed,ready:!changed&&!!entry.patch};
}
export function acceptScanKey(card){
  if(!scanKeyOffer(card)?.ready)return false;
  const {page,text,patch}=scanKeyOffers.get(card);
  scanKeyOffers.delete(card);
  Object.assign(card,patch,{printedKey:text,solutionPage:page,caution:'Scan prüfen'});
  return true;
}

// Do not zip by position, guess labels or bind a different test by file name.
// Even a matching structured pair is still a teacher-reviewed proposal.
export function readNativeSet(publicDoc,keyDoc){
  const source=printedTasks(publicDoc);
  if(!source.tasks.length)throw Error('Keine nummerierten Aufgaben sicher erkannt. Wähle ein klareres PDF oder lege die Aufgaben selbst an.');
  if(publicDoc.missing.length)throw Error('Seite '+publicDoc.missing.join(', ')+' ist nicht lesbar. Bitte prüfe die Vorlage.');
  const key=keyDoc?printedTasks(keyDoc,true):null;
  const warnings=[...source.warnings];
  const compatible=key&&source.tasks.length===key.tasks.length&&!source.warnings.length&&!key.warnings.length&&
    !keyDoc.missing.length&&(!source.topic||!key.topic||nativePlain(source.topic)===nativePlain(key.topic))&&
    (!source.subject||!key.subject||nativePlain(source.subject)===nativePlain(key.subject))&&
    (!source.grade||!key.grade||source.grade===key.grade)&&source.tasks.every((t,i)=>{
      const other=key.tasks[i];
      return t.id===other.id&&t.heading&&(!t.points||!other.points||t.points===other.points);
    });
  // Sparse OCR may miss a final full stop on one side. Require matching
  // subject, title, task numbers, points and all words before accepting it.
  // Some full answer sheets have no grade printed. A conflicting grade
  // already disqualifies the pair above. Without it, require at least two
  // distinct headings and agreement on every word and point value.
  const scanPair=compatible&&(publicDoc.scanned||keyDoc.scanned)&&source.topic&&key.topic&&
    source.subject&&key.subject&&source.tasks.length>=2&&
    (source.grade&&key.grade||new Set(source.tasks.map(t=>nativePlain(t.heading))).size>=2)&&
    source.tasks.every((t,i)=>t.points&&key.tasks[i].points===t.points);
  const titleKey=s=>nativePlain(s).replace(/(\p{L})\.$/u,'$1');
  const full=compatible&&source.tasks.every((t,i)=>nativePlain(t.heading)===nativePlain(key.tasks[i].heading)||
    scanPair&&titleKey(t.heading)===titleKey(key.tasks[i].heading));
  // A short key must match in every other respect. Do not mix compact
  // entries and divergent headings or bind a short key to uncertain OCR.
  const shortPair=compatible&&!full&&source.tasks.length>=2&&source.topic&&source.grade&&source.subject&&
    key.topic&&key.grade&&key.subject&&
    source.tasks.every((t,i)=>{
      const k=key.tasks[i];
      return !k.heading&&t.points&&k.points&&t.points===k.points&&privateAnswer(k);
    })&&(!source.total||source.total===source.tasks.reduce((n,t)=>n+t.points,0))&&
      (!key.total||key.total===key.tasks.reduce((n,t)=>n+t.points,0));
  const review=shortPair&&(publicDoc.scanned||keyDoc.scanned);
  const compact=shortPair&&!review&&source.tasks.every((t,i)=>!t.scan&&!t.uncertain&&!key.tasks[i].scan&&!key.tasks[i].uncertain);
  const matched=full||compact;
  if(publicDoc.scanned||keyDoc?.scanned)warnings.push('Scan erkannt. Vergleiche Zahlen, Rechenzeichen und Texte mit dem Blatt.');
  if(review)warnings.push('Kurzlösung ohne Aufgabentexte. Fach, Thema, Klasse, Nummern und Punkte stimmen überein. Prüfe jede Lösung einzeln.');
  if(compact)warnings.push('Kurzlösung ohne Aufgabentexte. Thema, Fach, Klasse, Nummern und Punkte stimmen überein. Vergleiche jede Antwort mit der Vorlage.');
  if(key&&!matched&&!review)warnings.push('Die Lösung passt nicht eindeutig zu den Aufgaben. Es wurde kein Schlüssel übernommen.');
  if(!key)warnings.push('Kein Lösungsschlüssel. Ergänze die richtigen Antworten oder wähle Freitext.');
  if(source.total&&source.tasks.every(t=>t.points)&&source.total!==source.tasks.reduce((n,t)=>n+t.points,0))
    warnings.push('Punktsumme weicht von der gedruckten Gesamtzahl ab.');
  const tasks=source.tasks.map((t,i)=>{
    const a=matched?privateAnswer(key.tasks[i]):null,card=nativeGuess(t,a,source);
    if(review)offerShortScan(card,t,key.tasks[i],source);
    if(compact&&!card.caution)card.caution='Kurzlösung prüfen';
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
    const grades=gradeRow(line);
    if(grades)found.push(grades);
  }
  return found.length===1?found[0]:null;
}

function gradeRow(line){
  const text=line.text.replace(/^Punkte\s*/iu,'').trim();
  const pairs=[...text.matchAll(/(\d{1,3}(?:[.,]5)?)\s*[-–—−]\s*(\d{1,3}(?:[.,]5)?)/gu)];
  if(pairs.length!==6||pairs.reduce((s,m)=>s.replace(m[0],''),text).trim())return null;
  const bounds=pairs.map(m=>m.slice(1).map(s=>Number(s.replace(',','.'))));
  const max=bounds[0][0];
  if(!max||bounds[5][1]!==0||!bounds.every(([hi,lo],n)=>hi>=lo&&(!n||hi===bounds[n-1][1]-.5)))return null;
  const thresholds=bounds.map(([,minimum])=>Math.round(minimum/max*100));
  let safe=true;
  for(let points=0;points<=max;points+=.5){
    const grade=bounds.findIndex(([hi,lo])=>points>=lo&&points<=hi);
    if(grade<0||thresholds.findIndex(th=>Math.round(points/max*100)>=th)!==grade){safe=false;break;}
  }
  return safe?{max,thresholds,bounds}:null;
}

// A scan can lose the six single-digit column titles. Offer a range only
// after an unambiguous end-of-paper footer, never as the default grade scale.
export function suggestScanGrades(doc){
  if(!doc.scanned||doc.missing.length)return null;
  const [end,line]=doc.rows.slice(-2);
  if(!end||!line.fromScan||end.page!==line.page||!/^viel erfolg!?$/iu.test(end.text)||
    !(line.top>.72)||line.items?.length!==6||!line.items.every(w=>w.confidence>=55&&
      /^\d{1,3}(?:[.,]5)?[-–—−]\d{1,3}(?:[.,]5)?$/u.test(w.text)))return null;
  const centers=line.items.map(t=>t.x+t.w/2);
  const spacing=(centers[5]-centers[0])/5;
  if(!(spacing>0)||centers.some((x,i)=>!Number.isFinite(x)||Math.abs(x-centers[0]-i*spacing)>spacing*.1))return null;
  return gradeRow(line);
}
