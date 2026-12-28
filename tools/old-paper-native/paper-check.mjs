import {offerNativePaper} from './native-ui.mjs';
import {repairSheet} from './layout-repair.mjs';
import {isPagePhoto,readPagePhoto,resemblesSolution} from './photo-page.mjs';
import {mountPaperFlow} from './layer-ui.mjs';
import {attachLayerCards} from './paper-flow.mjs';
import {originalCrops} from './original-crops.mjs';
import {originalImageAlt} from './original-view.mjs';
import {reviewedLayerPoints,verifiedPair} from './owned-template.mjs';
import {answerFieldLabels,hasWorkingNote} from './answer-fields.mjs';
// Reviewed packages remain private. Public code knows only their digests.
// The digest is an allow-list for this optional route, not a permission grant.
const reviewed = new Set([
  '475c4f44f92df109c62ac86a37a0249214f0e33aae3b0c99e4ec213287d4c615',
  'e90cfae8530e29918d61504f9582ca001ada6c8665d8ffb5acf57534cec3a1ba'
]);
const pdf = file => !!file && /\.pdf$/i.test(file.name);
const positive = n => Number.isFinite(n) && n > 0 && Number.isInteger(n * 2);
const pointText = n => String(n).replace('.', ',');
const requireThat = (ok, message) => { if (!ok) throw new CheckError(message); };
class CheckError extends Error {}
async function sha(file, title='Datei', signal, progress) {
  // A file chooser may hand us a name before the OS can provide its bytes.
  // Stop waiting locally. A late read must never authorize the next step.
  const notice='Die '+title+' lässt sich nicht öffnen. Prüfe den Dateizugriff oder wähle eine lokale Kopie aus einem anderen Ordner.';
  progress?.(title+' wird auf diesem Gerät geöffnet …');
  let timer,abortRead;
  const deadline=new Promise((_,reject)=>{
    abortRead=()=>reject(signal.reason);
    signal?.addEventListener('abort',abortRead,{once:true});
    timer=setTimeout(()=>reject(new CheckError(notice)),12000);
  });
  let bytes;
  try{
    signal?.throwIfAborted();
    bytes=await Promise.race([file.arrayBuffer(),deadline]);
  }catch{
    signal?.throwIfAborted();
    throw new CheckError(notice);
  }finally{
    clearTimeout(timer);
    signal?.removeEventListener('abort',abortRead);
  }
  signal?.throwIfAborted();
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2,'0')).join('');
}
const localWorksheets = () => import('./worksheet-import.mjs');
function originalReader(file,api){
  return isPagePhoto(file)?(f,options)=>readPagePhoto(f,options,api.analyzeSheet):api.importWorksheet;
}

export async function inspectFiles({paper, key, bundle, signal, progress, onSheet, worksheets = localWorksheets}) {
  const abort = () => signal?.throwIfAborted();
  const max = 8 * 1024 * 1024;
  const sized = f => f?.size > 0 && f.size <= max;
  requireThat(sized(paper) && (!key || sized(key)) && paper.size + (key?.size || 0) <= max * 1.5,
    'Bitte Dateigröße prüfen. Je Datei sind 8 MiB möglich, insgesamt 12 MiB.');
  requireThat(!bundle || (bundle.size > 0 && bundle.size <= 1024 * 1024 && /\.json$/i.test(bundle.name)),
    'Bitte eine geprüfte GradeCrew-Datei bis 1 MiB wählen.');
  abort();
  const source = await sha(paper,'Probe',signal,progress), answer = key ? await sha(key,'Lösung',signal,progress) : null;
  abort();
  requireThat(source !== answer, 'Du hast zweimal dieselbe Datei ausgewählt. Bitte ersetze die Lösung oder entferne sie.');
  requireThat(!/(?:^|[\W_])(?:l(?:ö|oe)sung(?:en)?|musterl(?:ö|oe)sung(?:en)?|solution(?:s)?)(?=$|[\W_])/iu.test(paper.name) || !key || !/(?:^|[\W_])(?:probe|test|aufgaben)(?=$|[\W_])/iu.test(key.name),
    'Probe und Lösung wirken vertauscht. Bitte die Dateiauswahl prüfen und gegebenenfalls eindeutig benennen.');
  requireThat(!resemblesSolution(paper.name),'Diese Datei sieht wie ein Lösungsblatt aus. Wähle bitte das leere Aufgabenblatt.');
  let draft;
  if (bundle) {
    requireThat(key, 'Wähle auch die zugehörige Lösung. Die Fassung wird mit beiden Dateien abgeglichen.');
    requireThat(reviewed.has(await sha(bundle,'GradeCrew-Datei',signal,progress)), 'Diese Fassung ist unbekannt oder wurde geändert. Bitte wähle die unveränderte GradeCrew-Datei.');
    draft = JSON.parse(await bundle.text());
    requireThat(draft.sourceSha256 === source && draft.solutionSha256 === answer,
      'Die Fassung gehört nicht zu diesem Dateipaar. Bitte prüfe Probe und Lösung.');
  }
  abort();
  const result = {source, layout:null, solutionPages:null, draft};
  // A size limit on the local worksheet renderer must not become a new limit
  // on the existing Remy service. Do not silently skip a broken file, either.
  async function render(fn, file, title) {
    try { return await fn(file,{signal,onProgress:({page,total})=>progress?.(title+' · Seite '+page+' von '+total)}); }
    catch (error) {
      abort();
      if(bundle || !/^(?:Die Datei muss zwischen einer und acht Seiten haben|Die Seitenbilder sind zu groß|Ungewöhnliches Seitenformat)/u.test(error?.message))throw error;
      (result.omitted ||= []).push(title);
      return null;
    }
  }
  // Keep only counts. Do not retain, publish or log page images or key files.
  if (pdf(paper)||isPagePhoto(paper)) {
    progress?.('Die Vorschau für das Aufgabenblatt wird vorbereitet …');
    const raw = await render(originalReader(paper,await worksheets()),paper,'Probe');
    const sheet=raw&&await repairSheet(paper,raw,signal);
    abort();
    if(sheet) {
      requireThat(sheet.sourceSha256 === source, 'Das Original hat sich geändert. Bitte erneut auswählen.');
      onSheet?.(sheet);
      const tasks = sheet.pages.flatMap(p=>p.tasks);
      result.layout = {
        pages:sheet.pages.length,
        groups:tasks.length,
        fields:sheet.pages.reduce((n,p)=>n+p.fields.length,0),
        points:positive(sheet.totalPoints) ? sheet.totalPoints : null
      };
      // Keep question-level counts local. Neither serialize them in the request
      // nor retain the document, bounding boxes, labels or answer keys.
      const fields=sheet.pages.flatMap(p=>p.fields);
      if(tasks.length && tasks.every((t,i)=>t.task===i+1) &&
          fields.every(f=>Number.isSafeInteger(f.task)&&f.task>=1&&f.task<=tasks.length)){
        const counts=Array(tasks.length).fill(0);
        for(const f of fields)counts[f.task-1]++;
        Object.defineProperty(result.layout,'fieldCounts',{value:Object.freeze(counts)});
      }
    }
  }
  if (pdf(key)) {
    abort();
    const {importSolution} = await worksheets();
    const sheet = await render(importSolution,key,'Lösung');
    result.solutionPages = sheet?.pages.length ?? null;
  }
  abort();
  if(!bundle && answer){
    const pair=await verifiedPair(source,answer,result.layout,result.solutionPages);
    if(pair)Object.defineProperty(result,'pair',{value:pair});
    abort();
  }
  requireThat(!draft || result.layout?.points == null || result.layout.points === draft.totalPoints,
    'Die Gesamtpunktzahl stimmt nicht mit der geprüften Fassung überein.');
  return result;
}

export function asManualDraft(data, normalize, validate) {
  const {ok, meta, questions, report} = normalize(data);
  const scale = data.gradeScaleSnapshot;
  requireThat(ok && !report.warnings.length && !report.repairs.length &&
    questions.length > 0 && questions.length <= 100 && questions.length === data.questionCount &&
    questions.every((q,i) => {
      const row = data.questions[i];
      if (!positive(q.points) || q.points !== row.points || q.text !== row.text || q.type !== row.type) return false;
      if (q.type === 'text') return q.manualReview && JSON.stringify(q.acceptedAnswers) === JSON.stringify(row.acceptedAnswers);
      if (q.type === 'number') return q.numericAnswer === row.numericAnswer && q.tolerance === row.tolerance && q.unit === row.unit;
      if (q.type === 'visual') return q.visualTask === row.visualTask;
      return false;
    }) &&
    questions.reduce((n,q)=>n+q.points,0) === data.totalPoints &&
    scale?.id && data.gradeScaleId === scale.id && Array.isArray(scale.thresholds) &&
    scale.thresholds.length === 6 && scale.thresholds[5] === 0 &&
    scale.thresholds.every((t,i,all) => Number.isFinite(t) && t >= 0 && t <= 100 && (!i || t < all[i-1])) &&
    !validate(questions, 'de-DE'), 'Die Fassung lässt sich nicht verlustfrei übernehmen. Es wurde kein Test angelegt.');
  const quiz = {...meta, questionCount:questions.length,totalPoints:data.totalPoints,contentLocale:'de-DE',
    gradingLocale:'de-DE',gradeScaleId:scale.id,gradeScaleSnapshot:structuredClone(scale),
    shuffleQuestions:false,shuffleAnswers:false,published:false,showSolutions:false,
    solutionReleaseMode:'exam_after_end',resultMode:'points_grade'};
  return {quiz,questions};
}

const validId = id => typeof id==='string' && !!id.trim();
const tableBlocks = g => Array.isArray(g?.richBlocks) ? g.richBlocks.filter(b=>b?.kind==='table') : [];

// Detect structure without guessing which scoring rule applies. A completely
// blank row needs explicit numeric confirmation, never a default assignment.
function tableStructure(group,blankAllowed){
  const blocks=tableBlocks(group);
  if(!blocks.length || !validId(group.id))return null;
  const fields=[],lines=[];
  for(const [index,{columns,rows}] of blocks.entries()){
    if(!Array.isArray(columns)||!Array.isArray(rows)||!columns.length||!rows.length||
      Array.from(columns).some(c=>typeof c!=='string'||!c.trim()))return null;
    const table=index+1;
    for(const [r,row] of rows.entries()){
      if(!Array.isArray(row)||row.length!==columns.length||row.some(c=>typeof c!=='string')||
         (!blankAllowed && !row.some(c=>c.trim())))return null;
      const ids=[];
      for(const [i,value] of row.entries()){
        if(typeof value!=='string')return null;
        if(value.trim())continue;
        if(fields.length>=100)return null;
        const id=group.id+'-t'+table+'-r'+(r+1)+'-c'+(i+1);
        ids.push(id);
        const prefix=blocks.length>1?'Tabelle '+table+' · ':'';
        fields.push({id,table,row:r+1,column:i+1,type:'number',
          text:prefix+'Tabellenzeile '+(r+1)+' · Spalte '+(i+1)+' („'+columns[i].trim()+'“). Trage die fehlende Zahl ein.'});
      }
      if(ids.length)lines.push(ids);
    }
  }
  return fields.length?{fields,lines}:null;
}

// A separate rubric, never flattened to one independent score per cell.
// The source must have been reviewed by the caller before passing both flags.
export function confirmedTablePlan(group,confirmation){
  if(confirmation?.numericConfirmed!==true || confirmation.weightsConfirmed!==true ||
     !positive(group?.displayedPoints) || group.displayedPoints>100)return null;
  const {mode,weights}=confirmation;
  if(!['row','cell'].includes(mode)||!Array.isArray(weights))return null;
  const parts=tableStructure(group,true);
  if(!parts)return null;
  const units=mode==='row'?parts.lines:parts.fields.map(f=>[f.id]);
  if(units.length!==weights.length || !units.every((_,i)=>positive(weights[i])) ||
     weights.reduce((sum,n)=>sum+n,0)!==group.displayedPoints)return null;
  return {fields:parts.fields,criteria:units.map((fieldIds,i)=>({fieldIds,points:weights[i]}))};
}

// Preview only. The existing editor's single-action confirmation and bulk
// checkbox are required before applying equal weights to a single table.
export function numericCells(group) {
  if(tableBlocks(group).length!==1 || !positive(group.displayedPoints))return [];
  const cells=tableStructure(group,false)?.fields;
  if(!cells || cells.length<2 || cells.length>40)return [];
  const points=group.displayedPoints/cells.length;
  if(!positive(points)||points>100)return [];
  return cells.map(({row,column,text})=>({row,column,text,points}));
}

// The host has already checked that these are consecutive, unanswered parents
// at the end of the draft. Prepare the WHOLE change before touching any row.
export function planGroupAnswers(groups, existingCount) {
  if (!groups.length || !Number.isSafeInteger(existingCount) || existingCount < 0) return null;
  if(groups.some(g=>!validId(g?.id))||new Set(groups.map(g=>g.id)).size!==groups.length)return null;
  const plan=[];
  let next=1, total=0;
  for (const g of groups) {
    if (!Number.isSafeInteger(g.position) || g.position<1 ||
        !positive(g.displayedPoints) || g.displayedPoints>100) return null;
    const table=g.richBlocks?.some(b=>b.kind==='table');
    const rows=table ? numericCells(g) : [{
      points:g.displayedPoints, text:'Trage deine Lösung und deinen Rechenweg zur Aufgabe oben ein.'
    }];
    total+=rows.length;
    if (!rows.length || existingCount+total>100 || groups.length+total>100) return null;
    const position=Math.max(next,g.position);
    if (!Number.isSafeInteger(position+rows.length)) return null;
    const answers=rows.map(({text,points},i)=>({
      type:table?'number':'text',text,points,position:position+1+i,parentId:g.id
    }));
    plan.push({position,answers});
    next=position+1+answers.length;
  }
  return plan;
}

// Count public input controls, never accepted answers or grading criteria.
export function answerFieldCount(questions) {
  let count=0;
  for(const q of questions){
    if(q.type==='number' || q.type==='text'){count+=answerFieldLabels(q).length||1;continue;}
    if(q.type!=='visual')return null;
    let task;
    try {task=JSON.parse(q.visualTask);} catch {return null;}
    const rows=task?.spec?.rows;
    if(task?.format!=='table'||!Array.isArray(rows)||!rows.length||
       !rows.every(row=>Array.isArray(row)&&row.length&&row.length===rows[0].length&&row.every(c=>typeof c?.input==='boolean')))return null;
    const cells=rows.flat().filter(c=>c.input).length;
    if(!cells)return null;
    count+=cells+Number(hasWorkingNote(q));
  }
  return count;
}

export function equalShare(group,rows) {
  if(!positive(group.displayedPoints)||rows.length<2||!rows.every(q=>q.points==null))return null;
  const unit=group.displayedPoints/rows.length;
  return positive(unit)&&unit<=100?unit:null;
}

export function checkCoverage(groups, questions, layout) {
  const issues = [], hints = [];
  let points = 0, filled = 0, known = true;
  const ids = new Set(groups.map(g=>g.id));
  const allIds=new Set();
  for(const row of [...groups,...questions]){
    if(!validId(row.id)||allIds.has(row.id)){
      issues.push({message:'Eine Zuordnung fehlt oder ist doppelt. Prüfe die Kennungen von Aufgaben und Antworten.'});
      break;
    }
    allIds.add(row.id);
  }
  const fields=answerFieldCount(questions);
  const perGroup=Array.isArray(layout?.fieldCounts) ? layout.fieldCounts : [];
  const numbered=new Set();
  const actionable = q => typeof q.text === 'string' && q.text.trim() &&
    (['text','number','truefalse'].includes(q.type) || (['single','multi'].includes(q.type) &&
      q.options?.length >= 2 && q.options.every(o=>o.text?.trim())));
  const suppliedStep = row => [row.text,...(row.richBlocks||[]).filter(b=>b.kind==='paragraph').map(b=>b.text)]
    .some(text=>/\b(?:gegeben|gesucht)\s*:\s*[^\s._…–—-]/iu.test(text||''));
  if (!questions.length) issues.push({message:'Es fehlt eine Antwortaufgabe.'});
  for (const [i,q] of questions.entries()) {
    const title = 'Antwort '+(i+1);
    const blocks=q.richBlocks||[];
    if(suppliedStep(q))
      hints.push({id:q.id,format:'steps',message:title+' enthält ausgefüllte Angaben zu „Gegeben“ oder „Gesucht“. Soll die Klasse diese selbst bestimmen?'});
    if(blocks.some(b=>b.kind==='diagram'&&b.shapes?.some(s=>s.label?.trim())))
      hints.push({id:q.id,format:'labels',message:title+' zeigt Diagrammbeschriftungen. Prüfe, ob sie eine gesuchte Antwort vorwegnehmen.'});
    if (q.parentId && !ids.has(q.parentId)) issues.push({id:q.id,message:title+' ist keiner vorhandenen Hauptaufgabe zugeordnet.'});
    if (!actionable(q)) issues.push({id:q.id,message:title+' braucht eine vollständige Frage und ein Antwortformat.'});
    if (positive(q.points)) points += q.points;
    else {
      known = false;
      issues.push({id:q.id,missingPoints:true,format:'points',message:title+' braucht eine positive Punktzahl in halben Schritten.'});
    }
  }
  for (const [i,g] of groups.entries()) {
    const rows = questions.filter(q=>q.parentId===g.id);
    const title = 'Aufgabe '+(g.number || i+1);
    const number=Number(g.number);
    const expected=Number.isSafeInteger(number)&&number>0?perGroup[number-1]:null;
    if(perGroup.length && !Number.isSafeInteger(expected))
      hints.push({id:g.id,format:'answer',message:title+' · Die Zuordnung zum Original ist unklar. Prüfe Nummer und Teilaufgaben.'});
    if(Number.isSafeInteger(expected)){
      if(numbered.has(number))hints.push({id:g.id,message:title+' ist mehrfach nummeriert. Vergleiche die Zuordnung mit dem Original.'});
      numbered.add(number);
      const actual=answerFieldCount(rows);
      if(rows.length && expected>0 && actual!==expected)hints.push({id:g.id,format:'answer',
        message:title+' · '+expected+' mögliche Eingaben im Original, '+(actual==null?'Anzahl im Test unklar':actual+' im Test')+'. Prüfe die Zuordnung.'});
    }
    if(suppliedStep(g))hints.push({id:g.id,format:'steps',message:title+' enthält ausgefüllte Angaben zu „Gegeben“ oder „Gesucht“. Soll die Klasse diese selbst bestimmen?'});
    if(g.richBlocks?.some(b=>b.kind==='diagram'&&b.shapes?.some(s=>s.label?.trim())))
      hints.push({id:g.id,format:'labels',message:title+' zeigt Diagrammbeschriftungen. Prüfe, ob sie eine gesuchte Antwort vorwegnehmen.'});
    const share=equalShare(g,rows);
    if(share)issues.push({id:g.id,share,format:'points',message:title+' hat '+rows.length+' Antworten ohne Punktzahl. Bei gleicher Gewichtung je '+pointText(share)+' Punkte.'});
    if (!rows.length) issues.push({id:g.id,missing:true,cells:numericCells(g).length,format:g.richBlocks?.some(b=>b.kind==='table')?'table':'answer',message:title+' hat kein Antwortfeld.'});
    else if (rows.some(actionable)) filled++;
    if (!g.text?.trim()) issues.push({id:g.id,message:title+' braucht eine Hauptanweisung.'});
    if (g.displayedPoints != null) {
      const sum = rows.reduce((a,q)=>a+q.points,0);
      if (!positive(g.displayedPoints)) issues.push({id:g.id,format:'points',message:title+' hat ungültige Gruppenpunkte.'});
      else if (rows.length && rows.every(q=>positive(q.points)) && sum !== g.displayedPoints)
        issues.push({id:g.id,format:'points',message:title+' hat '+pointText(sum)+' statt '+pointText(g.displayedPoints)+' Punkte.'});
    }
    const hasTable=[g,...rows].some(r=>tableBlocks(r).length);
    if(rows.length===1 && rows[0].type==='text' && (hasTable||expected>1) &&
      rows[0].text?.trim()==='Trage deine Lösung und deinen Rechenweg zur Aufgabe oben ein.')
      issues.push({id:rows[0].id,format:hasTable?'table':'answer',message:title+' enthält nur einen allgemeinen Platzhalter. Ergänze passende Eingaben oder beschreibe ausdrücklich, wie alle Teile in diesem Feld beantwortet werden.'});
    if (rows.some(q=>q.type==='text') && hasTable)
      hints.push({id:g.id,format:'table',message:title+' enthält eine Tabelle. Prüfe, ob die freie Antwort für alle Einträge reicht.'});
  }
  if (layout?.points && known && layout.points !== points) issues.push({format:'points',message:'Die Vorlage hat '+pointText(layout.points)+' Punkte, der Entwurf '+pointText(points)+'.'});
  const assigned=new Set(issues.filter(row=>row.share).map(row=>row.id));
  const pendingIds=new Set(questions.filter(q=>assigned.has(q.parentId)).map(q=>q.id));
  const visible=issues.filter(row=> !(pendingIds.has(row.id)&&row.missingPoints));
  visible.sort((a,b)=>Number(!!b.missing)-Number(!!a.missing));
  // Layout heuristics alone are not proof that a task is missing.
  if (layout?.groups && layout.groups !== groups.length+questions.filter(q=>!q.parentId).length) hints.push({message:'Die vermutete Gruppenzahl im PDF weicht ab. Vergleiche die Nummerierung am Original.'});
  if(layout?.fields>0 && fields!==layout.fields)hints.push({format:'answer',
    message:fields==null?'Die Anzahl der Eingaben ist für dieses Format unklar. Prüfe die Schülervorschau.':
      fields+' Eingaben im Test und '+layout.fields+' mögliche Eingaben im Original. Prüfe, ob jede Teilaufgabe beantwortet werden kann.'});
  return {issues:visible,hints,points:known?points:null,filled,groups:groups.length,answers:questions.length,fields};
}

const el = (doc, tag, text='', cls='') => {
  const item=doc.createElement(tag);
  item.textContent=text;
  if (cls) item.className=cls;
  return item;
};
function button(doc,label,run) {
  const b=el(doc,'button',label,'button secondary');
  b.type='button';
  b.addEventListener('click',run);
  return b;
}
export function paperStyles(doc) {
  if (doc.querySelector('link[data-paper-check]')) return;
  const css = doc.createElement('link');
  css.rel='stylesheet';
  css.href=new URL('./paper-check.css',import.meta.url).href;
  css.dataset.paperCheck='';
  doc.head.append(css);
}
const plural=(count,one,many)=>count+' '+(count===1?one:many);

export function createCheck({dialog,active,openDraft,owned,refresh,done}) {
  const doc = dialog.ownerDocument;
  paperStyles(doc);
  const files=dialog.querySelector('.oldTestFiles');
  const lead=el(doc,'p','Prüfe zuerst die Dateien in diesem Browser. Anschließend kannst du Remy beauftragen.','paperLead');
  files.before(lead);
  const pack=el(doc,'details','','paperPackage');
  pack.dataset.telemetryPrivate='';
  const summary=el(doc,'summary','Geprüfte Fassung übernehmen');
  const info=el(doc,'p','Optional · Wähle die passende private GradeCrew-Datei zu Probe und Lösung. Damit öffnest du einen neuen Entwurf ohne Upload der Originale und ohne KI-Auftrag.');
  const input=el(doc,'input');
  input.type='file';
  input.accept='.json';
  input.setAttribute('aria-label','Geprüfte GradeCrew-Datei');
  const clearPack=button(doc,'Fassung entfernen',()=>clear(input));
  pack.append(summary,info,input,clearPack);
  const review=el(doc,'section','','paperScan');
  review.setAttribute('role','status');
  review.setAttribute('aria-live','polite');
  review.setAttribute('aria-atomic','true');
  review.dataset.telemetryPrivate='';
  review.tabIndex=-1;
  const autoOption=el(doc,'label','','paperLead');
  const autoModel=el(doc,'input');
  autoModel.type='checkbox';
  autoModel.autocomplete='off';
  autoOption.append(autoModel,doc.createTextNode(' Oskar bei Bedarf automatisch starten · einmal bis zu 2 USD. Nur der allgemeine Formatwunsch wird übertragen.'));
  autoOption.hidden=true;
  files.after(pack,autoOption,review);
  const paper=files.querySelector('[data-file=paper]'), key=files.querySelector('[data-file=solution]');
  const clearKey=button(doc,'Lösung entfernen',()=>clear(key));
  clearKey.classList.add('paperClear');
  files.querySelector('.oldTestOptional').after(clearKey);
  function clear(field) {
    field.value='';
    field.dispatchEvent(new doc.defaultView.Event('change',{bubbles:true}));
    field.focus();
  }
  let ready=null, operation=null, room=null, layers=null, native=null, sending=false;
  function reset(all=false) {
    autoModel.checked=false;
    native?.dispose();native=null;
    layers?.dispose();layers=null;
    room?.close(); room=null;
    operation?.abort();
    operation=null;
    ready=null;
    if(all) { input.value=''; pack.open=false; }
    review.replaceChildren();
    review.hidden=true;
    lead.textContent='Prüfe zuerst die Dateien in diesem Browser. Anschließend kannst du Remy beauftragen.';
  }
  input.addEventListener('change',()=>{reset();dialog.querySelector('[data-consent]').checked=false;refresh();});
  function paint({busy,start,sourceFile,solutionFile}) {
    sending=!!busy;
    const checked=!!ready && ready.paper===sourceFile && ready.key===solutionFile && ready.bundle===(input.files[0]||null);
    if(!busy) start.textContent=operation?'Bitte warten …':!checked?'Dateien prüfen':ready.result.draft?'Im Editor öffnen':'Mit Remy digitalisieren';
    if(operation||room) start.disabled=true;
    const originalReady=checked&&!!ready?.result.layout&&!ready?.bundle&&owned?.layered;
    if(originalReady)start.textContent='Mit KI neu erstellen';
    start.classList.toggle('paperAlternative',Boolean(originalReady));
    const locked=busy || !!operation;
    autoOption.hidden=!owned?.oskar||!owned?.layered||!pdf(sourceFile)||!!input.files[0]||checked;
    autoModel.disabled=locked||autoOption.hidden;
    if(!busy&&!operation&&!checked&&!autoOption.hidden&&autoModel.checked){
      start.textContent='Dateien prüfen und Oskar bei Bedarf starten';
      lead.textContent='Die Dateien bleiben zunächst hier. Nur wenn eine Aufgabe kein passendes Format hat, startet ein KI-Auftrag für eine Alternative.';
    }
    input.disabled=clearKey.disabled=clearPack.disabled=locked;
    clearPack.hidden=!input.files[0];
    clearKey.hidden=!solutionFile;
    summary.textContent=input.files[0]?'Geprüfte Fassung ausgewählt':'Geprüfte Fassung übernehmen';
    const opt=dialog.querySelector('[data-sheet-choice]');
    if(opt) opt.disabled=busy||!!input.files[0];
    if(opt && input.files[0]) opt.checked=false;
    if (busy)lead.textContent='Remy erhält die ausgewählten Dateien. Du kannst den Fortschritt hier verfolgen.';
    else if (!operation && checked && !ready.bundle)lead.textContent=originalReady?'Beim Aufbau in Remy bleiben die Dateien lokal. Nur „Mit KI neu erstellen“ sendet sie an den Dienst und kann Kontingent verbrauchen.':'Der Auftrag an Remy kann KI-Kontingent verbrauchen.';
    if (!busy && !operation && !checked && sourceFile) {
      lead.textContent=input.files[0]?'Erst die drei Dateien abgleichen, dann im Editor öffnen.':'Zuerst lokal prüfen. Erst ein zweiter Klick sendet deine Auswahl an Remy.';
    }
  }
  autoModel.addEventListener('change',refresh);
  function show(message,kind='') {
    review.hidden=false;
    review.dataset.kind=kind;
    review.replaceChildren(el(doc,'strong',message));
  }
  // This preview starts from the actual files. It never mutates the online draft.
  async function tryOriginal(control) {
    if(operation || room || !ready || !active() || !dialog.open || !control.isConnected)return;
    const token=ready;
    const current=()=>active() && dialog.open && ready===token && paper.files[0]===token.paper &&
      (key.files[0]||null)===token.key && (input.files[0]||null)===token.bundle;
    if(!current())return;
    const run=operation=new AbortController();
    const signal=run.signal;
    const showProgress=t=>{if(!signal.aborted&&current())control.textContent=t;};
    control.disabled=true;
    refresh();
    try{
      showProgress('Original wird gelesen …');
      const api=await localWorksheets(),{importSolution}=api;
      if(!current())return;
      const sheet=await repairSheet(token.paper,await originalReader(token.paper,api)(token.paper,{signal}),signal);
      if(!current()||sheet.sourceSha256!==token.result.source)return;
      const solution=pdf(token.key)&&token.result.solutionPages?await importSolution(token.key,{signal}):null;
      if(!current())return;
      let marks=[];
      try{
        showProgress('Punkte werden gelesen …');
        marks=await gcReadMarks(sheet,{signal,onProgress:({done,total})=>showProgress('Punkte · '+done+' von '+total)});
      }catch{if(signal.aborted)return}
      if(!current())return;
      room=openSheetRoom({doc,sheet,solution,marks,css:roomStyle,active:current,
        onExit:()=>{room=null;if(current()){refresh();control.focus()}}});
    }catch{
      if(current())lead.textContent='Probelauf nicht möglich. Prüfe die PDF und die erkannten Felder.';
    }finally{
      if(run===operation){operation=null;control.disabled=false;control.textContent='Original lokal ausprobieren';refresh()}
    }
  }
  function offerTemplate(pair){
    if(!pair || !owned)return;
    const entries=owned.list(pair);
    if(!entries.length)return;
    const choose=el(doc,'select');
    choose.setAttribute('aria-label','Eigener Test als Vorlage');
    for(const entry of entries){
      const option=el(doc,'option',entry.title);
      option.value=entry.id;choose.append(option);
    }
    const progress=el(doc,'p','Beide PDFs erkannt. Wähle eine eigene Fassung. Aufgaben und Punktwerte werden beim Öffnen geprüft. Beim Speichern übernimmt GradeCrew die Ausschnitte aus dem Aufgabenblatt und die Lösungen aus deiner Vorlage.');
    const open=button(doc,'Neue Kopie mit Emmi bearbeiten',async()=>{
      if(operation||room||!ready||!active()||!dialog.open||!open.isConnected)return;
      const token=ready, id=choose.value,run=operation=new AbortController();
      const current=()=>operation===run&&active()&&dialog.open&&ready===token&&token.result.pair===pair&&
        choose.value===id&&paper.files[0]===token.paper&&key.files[0]===token.key&&!input.files[0];
      try{
        choose.disabled=open.disabled=true;
        refresh();
        progress.textContent='Eigene Vorlage und Antwortfelder werden abgeglichen …';
        const elements=layers?await layers.extracted:null;
        if(!current())return;
        await owned.open(pair,id,current,token.paper,token.result.source,run.signal,elements);
        if(current())done();
      }catch{
        if(current())progress.textContent='Diese Kopie konnte nicht unverändert zugeordnet werden. Prüfe deinen Zugang oder wähle den ursprünglichen Entwurf.';
      }finally{
        if(operation===run){operation=null;choose.disabled=open.disabled=false;refresh();}
      }
    });
    review.append(progress,choose,open,el(doc,'p','Kein neuer KI-Auftrag. Die freiwillige Nebenrechnung bleibt lokal. Vor dem Speichern die Lösungen prüfen.'));
  }
  function present(result) {
    const {layout,draft,solutionPages}=result;
    if(layout) {
      show('Probe · '+plural(layout.pages,'Seite','Seiten')+(layout.points?' · '+pointText(layout.points)+' Punkte':''));
      review.append(el(doc,'p',plural(layout.groups,'Aufgabenbereich','Aufgabenbereiche')+' und '+plural(layout.fields,'Feld','Felder')+' im Seitenlayout erkannt. Die Zahl der Antworten kann im Editor abweichen.'));
    } else show('Dateiauswahl geprüft · Keine lokale Layoutanalyse der Probe.');
    if(layout?.fields>0 && layout.groups>0){
      const startLocal=button(doc,'Original lokal ausprobieren',()=>tryOriginal(startLocal));
      const extra=el(doc,'details','','paperPackage');
      extra.append(el(doc,'summary','Weitere Vorschauoptionen'),startLocal,el(doc,'p','Dieser separate Probelauf startet mit der erkannten Fassung und speichert keine Eingaben.'));
      review.append(extra);
    }
    if(result.omitted){
      review.dataset.kind='warn';
      review.append(el(doc,'p','Die lokale Vorschau reicht für diese Dateien nicht aus ('+result.omitted.join(', ')+'). Du kannst sie an Remy senden. Prüfe danach, ob alle Seiten übernommen wurden.'));
    }
    if(solutionPages) review.append(el(doc,'p','Lösung · '+plural(solutionPages,'Seite','Seiten')+' · nur für die Lehrkraft'));
    if(draft) {
      const count=answerFieldCount(draft.questions);
      if(count!=null && draft.questions.some(hasWorkingNote)){
        review.append(el(doc,'p',count+' Eingabefelder, davon eine freiwillige Nebenrechnung nur auf diesem Gerät. Sie wird nicht abgegeben. Die anderen Felder werden je Aufgabe zusammen übermittelt.'));
      }
      if(layout && count!=null && layout.fields!==count){
        review.dataset.kind='warn';
        review.append(el(doc,'strong',plural(count,'Eingabefeld','Eingabefelder')+' im Test · '+plural(layout.fields,'Feld','Felder')+' im Original'),
          el(doc,'p','Mehrere Rechenschritte teilen sich ein Textfeld. Prüfe in der Schülervorschau, ob alle Antworten Platz haben.'));
      }
      review.append(el(doc,'strong',draft.title),el(doc,'p',
        plural(draft.questionCount,'Editoraufgabe','Editoraufgaben')+' · '+pointText(draft.totalPoints)+' Punkte · eigener Notenschlüssel. Prüfe vor dem Speichern die Aufgaben und Musterlösungen.'));
      lead.textContent='Die Fassung passt zu beiden Originalen. Du kannst sie jetzt ohne KI im Editor öffnen.';
    } else {
      offerTemplate(result.pair);
      review.append(el(doc,'p','Remy erstellt einen Entwurf. Vergleiche anschließend Aufgaben, Punkte und Lösungen mit dem Original.'));
      lead.textContent='Bisher wurde nichts hochgeladen. Der Auftrag an Remy kann KI-Kontingent verbrauchen.';
    }
  }
  async function check(paperFile,keyFile) {
    const bundle=input.files[0]||null;
    const autoRequested=!autoModel.disabled&&autoModel.checked&&!bundle&&pdf(paperFile);
    autoModel.checked=false;
    const run=operation=new AbortController();
    const current=()=>run===operation && active() && !run.signal.aborted && dialog.open &&
      paper.files[0]===paperFile && (key.files[0]||null)===keyFile && (input.files[0]||null)===bundle;
    const progress=message=>{if(current())show(message);};
    refresh();
    try {
      if(ready?.result.draft && ready.paper===paperFile && ready.key===keyFile && ready.bundle===bundle) {
        progress('Zugang zum Editor wird geprüft …');
        await openDraft(ready.result.draft,current);
        if(current()) done();
      } else {
        ready=null;
        progress('Dateien werden lokal geprüft …');
        let original=null;
        const result=await inspectFiles({paper:paperFile,key:keyFile,bundle,signal:run.signal,progress,onSheet:s=>{original=s;}});
        if(!current())return;
        ready={paper:paperFile,key:keyFile,bundle,result};
        present(result);
        if(original&&!bundle&&owned?.layered){
          const token=ready;
          const live=()=>active()&&dialog.open&&ready===token&&paper.files[0]===paperFile&&
            (key.files[0]||null)===keyFile&&!input.files[0]&&!sending;
          const open=async make=>{
            if(operation||!live()||!dialog.querySelector('[data-consent]').checked)throw Error('Auswahl prüfen');
            const load=operation=new AbortController();
            const valid=()=>live()&&operation===load&&!load.signal.aborted&&dialog.querySelector('[data-consent]').checked;
            refresh();
            try{await owned.layered(make,valid);if(valid())done();}
            finally{if(operation===load){operation=null;refresh();}}
          };
          let allowed=autoRequested;
          const authorize=({limitMicros})=>{
            if(!allowed||!live()||!dialog.querySelector('[data-consent]').checked||
              !Number.isSafeInteger(limitMicros)||limitMicros<=0||limitMicros>2000000)return false;
            allowed=false;
            return true;
          };
          layers=mountPaperFlow({host:review,bridge:owned,file:paperFile,sheet:original,current:live,
            authorize:autoRequested?authorize:null,
            ideas:modelIdeas,open,reviewed:crops=>reviewedLayerPoints(result.pair,crops),readScores:(...args)=>gcReadMarks(...args)});
          native=offerNativePaper({host:review,sheet:original,extracted:layers.extracted,pair:result.pair,
            key:keyFile,worksheets:localWorksheets,current:live,open});
        }
        review.focus();
      }
    } catch (error) {
      if(!current())return;
      const message=error instanceof CheckError || /^(Bitte |Die Datei muss |Die Lösungsdatei |Das PDF ist |Ungültige Seitengröße|Dieses PDF kann |Die Seitenbilder |Ungewöhnliches Seitenformat)/.test(error?.message)
        ? error.message : ready?'Der Editor ist nicht verfügbar. Prüfe den Zugang zu deinem Konto.':'Die lokale Prüfung ist fehlgeschlagen. Prüfe die Dateien und deine Verbindung.';
      show(message,'warn');review.focus();
    } finally { if(operation===run){ operation=null; refresh(); } }
  }
  reset(true);
  return {paint,reset,beforeSend(paperFile,keyFile){
    if(operation||room)return false;
    if(ready && ready.paper===paperFile && ready.key===keyFile && !ready.bundle && !input.files[0])return true;
    void check(paperFile,keyFile);
    return false;
  },summary(){
    if(!ready || ready.bundle)return null;
    const {source,layout}=ready.result;
    return layout?{source,layout}:null;
  }};
}

// Fixed texts only. Never copy a problem title, answer, number, ID or message.
const modelIdeas = [
  {format:'table',title:'Tabelle ausfüllen',
   tip:'Vergleiche jede leere Zelle mit den Eingaben. Ergänze eindeutige Zahlenfelder. Fehlt diese Option, prüfe zuerst die Spalten und die Teilpunkte. Für gemischte Inhalte kannst du eine freie Antwort mit Zeile und Spalte vorsehen.',
   wish:'Erstelle ein Tabellenmodell mit festen Vorgaben und leeren Eingabezellen. Jede Eingabe braucht eine Zeilen- und Spaltenbezeichnung. Prüfe jede Zelle einzeln und zeige der Klasse keine Lösungen.'},
  {format:'points',title:'Teilpunkte verteilen',
   tip:'Addiere die Einzelpunkte. Verteile sie nur bei gleichwertigen Antworten gleich. Sonst trägst du die Gewichte einzeln in halben Schritten ein und vergleichst die Summe mit der Vorlage.',
   wish:'Entwirf eine Aufgabe mit mehreren Teilantworten und getrennt einstellbaren Gewichten in halben Punkten. Prüfe die Summe der Teilpunkte und zähle die Hauptanweisung nicht doppelt.'},
  {format:'labels',title:'Diagramm beschriften',
   tip:'Lass nur vorgegebene Beschriftungen stehen. Markiere gesuchte Stellen neutral und ergänze für jede Stelle eine Antwortmöglichkeit.',
   wish:'Entwirf ein Diagramm mit neutral markierten Stellen, die Lernende selbst beschriften. Jede Stelle soll auch per Tastatur erreichbar sein. Halte die gesuchten Begriffe in der Schüleransicht verborgen.'},
  {format:'steps',title:'Rechenweg gliedern',
   tip:'Entferne vorweggenommene Arbeitsschritte aus dem Aufgabentext. Lass die Klasse Angaben, Fragestellung und Rechenweg selbst formulieren.',
   wish:'Erstelle ein Modell für eine Sachaufgabe mit getrennten leeren Feldern für Gegebenes, Gesuchtes, Rechenweg und Antwort. Die Lehrkraft beurteilt die Zwischenschritte.'},
  {format:'answer',title:'Antwortfelder zuordnen',
   tip:'Ordne jeder Teilfrage ein ausfüllbares Feld zu. Prüfe Aufgabenfolge und Zuordnung am Original.',
   wish:'Entwirf ein Modell mit einer gemeinsamen Hauptanweisung und eigenen Eingabefeldern für jede Teilfrage. Die Zuordnung soll auf kleinen Bildschirmen und mit Tastatur verständlich bleiben.'}
];
export function modelSuggestions({issues,hints}) {
  const relevant=new Set([...issues,...hints].map(row=>row.format).filter(Boolean));
  if(!relevant.size && (issues.length || hints.length))relevant.add('answer');
  if(issues.some(row=>row.missing && row.format==='table' && !row.cells))relevant.add('points');
  return modelIdeas.filter(item=>relevant.has(item.format)).map(item=>({...item}));
}
function modelHelp(node,report) {
  const ideas=modelSuggestions(report);
  if(!ideas.length)return;
  const doc=node.ownerDocument;
  const help=el(doc,'details','','paperModels');
  // The form is opt-in. No automatic navigation, clipboard access or API calls.
  help.dataset.telemetryPrivate='';
  help.append(el(doc,'summary','Formathilfe und Modellwunsch für Oskar'));
  for(const idea of ideas)help.append(el(doc,'strong',idea.title),el(doc,'p',idea.tip));
  const select=el(doc,'select');
  const label=el(doc,'label','Optionaler Modellwunsch');
  const empty=el(doc,'option','Format auswählen …');
  empty.value='';
  select.append(empty);
  for(const idea of ideas){
    const option=el(doc,'option',idea.title);
    option.value=idea.format;
    select.append(option);
  }
  label.append(select);
  const preview=el(doc,'textarea');
  preview.readOnly=true;
  preview.rows=4;
  preview.setAttribute('aria-label','Anonymer Modellwunsch');
  const status=el(doc,'p');
  status.setAttribute('role','status');
  const selected=()=>ideas.find(idea=>idea.format===select.value);
  const copy=button(doc,'Wunsch kopieren',async()=>{
    const idea=selected();
    if(!idea)return;
    try{
      await doc.defaultView.navigator.clipboard.writeText(idea.wish);
      if(selected()===idea)status.textContent='Kopiert. Füge den Wunsch in „Was soll Oskar bauen?“ ein.';
    }catch{
      if(selected()!==idea)return;
      preview.value=idea.wish;
      preview.focus();preview.select();
      status.textContent='Text markiert. Bitte über das Gerätemenü kopieren.';
    }
  });
  const link=el(doc,'a','Oskars Werkstatt öffnen ↗');
  link.href='/remy-labor/studio/#bauen';
  link.target='_blank';link.rel='noopener noreferrer';
  link.referrerPolicy='no-referrer';
  const actions=el(doc,'div');
  actions.append(copy,link);
  function show(){
    const idea=selected();
    status.textContent='';
    preview.hidden=actions.hidden=!idea;
    preview.value=idea?.wish||'';
  }
  select.addEventListener('change',show);show();
  help.append(label,el(doc,'p','Du wählst einen anonymen Beispieltext. Es wird nichts an Oskar übertragen. Die Werkstatt öffnet in einem neuen Tab und erfordert Laborzugang. Prüfe dort vor „Ideen zeigen“ die Kosten. Dein Entwurf bleibt unverändert.'),preview,actions,status);
  node.append(help);
}

export function paintCoverage(node, report, {jump,add,split,layout}) {
  const doc=node.ownerDocument;
  paperStyles(doc);
  const {issues,hints,points,filled,groups,answers}=report;
  const title=issues.length?'Vor der Freigabe prüfen':'Antworten und Punkte';
  node.className='paperScan paperCoverage';
  node.dataset.kind=issues.length?'warn':'';
  node.setAttribute('aria-label','Abgleich mit dem Original');
  node.tabIndex=-1;
  const text=[groups?filled+' von '+groups+' Hauptaufgaben mit Antwort':'',plural(answers,'Antwortaufgabe','Antwortaufgaben'),
    points==null?'Punkte noch offen':pointText(points)+' Punkte'].filter(Boolean).join(' · ');
  node.replaceChildren(el(doc,'strong',title),el(doc,'p',text));
  if(layout) node.append(el(doc,'p',(report.fields==null?'Eingabezahl im Test unklar':plural(report.fields,'Eingabefeld','Eingabefelder')+' im Test')+' · '+plural(layout.fields,'mögliches Feld','mögliche Felder')+' im Original.'));
  if(!issues.length) node.append(el(doc,'p','Vergleiche noch die Inhalte und privaten Lösungen mit der Vorlage.'));
  const addRow=(host,row)=>{
    const line=el(doc,'div','','paperIssue');
    line.append(el(doc,'span',row.message));
    if(row.id) {
      if(row.missing && add){
        const actions=el(doc,'div','','paperActions');
        if(row.cells)actions.append(button(doc,row.cells+' Zahlenfelder ergänzen',()=>add(row.id,true)));
        actions.append(button(doc,row.format==='table'?'Ein gemeinsames Textfeld ergänzen':'Freie Antwort ergänzen',()=>add(row.id,false)));
        line.append(actions);
      }
      else if(row.share && split)line.append(button(doc,'Gleich verteilen',()=>split(row.id)));
      else line.append(button(doc,'Ansehen',()=>jump(row.id)));
    }
    host.append(line);
  };
  if(issues.length)addRow(node,issues[0]);
  if(hints.length)node.append(el(doc,'p','Vergleiche die Eingaben, Beschriftungen und sichtbaren Angaben mit dem Original.'));
  if(issues.length>1 || hints.length){
    const more=el(doc,'details');
    more.append(el(doc,'summary',[issues.length>1?plural(issues.length-1,'weiterer Prüfpunkt','weitere Prüfpunkte'):'',
      hints.length?plural(hints.length,'Hinweis','Hinweise'):''].filter(Boolean).join(' · ')));
    more.open=issues.length>1&&issues.length<=4;
    for(const row of [...issues.slice(1),...hints])addRow(more,row);
    node.append(more);
  }
  if(add)modelHelp(node,report);
}

// Prepare the whole set before mutating the new, unsaved copy. The solution PDF
// never reaches this function. Do not retain a partial layout after cancellation.
export async function attachOriginalPaper(draft,paper,source,current,signal,count,worksheets=localWorksheets,cropper=originalCrops,elements=null){
  const check=()=>{signal?.throwIfAborted();if(!current())throw Error('Auswahl geändert');};
  check();
  const {importWorksheet}=await worksheets();
  check();
  const sheet=await importWorksheet(paper,{signal});
  check();
  if(!source || sheet.sourceSha256!==source)throw Error('Aufgabenblatt geändert');
  const crops=await cropper(sheet);
  check();
  if(!crops.length || crops.length!==draft.questions.length)throw Error('Aufgaben fehlen');
  const media=await Promise.all(crops.map(async(crop,i)=>{
    const q=draft.questions[i];
    if(!q.text.startsWith(crop.id+')') || crop.fields.length!==count([q]))throw Error('Antwortfelder prüfen');
    const data=crop.imageDataUrl;
    return {imageDataUrl:data,imageByteSize:atob(data.split(',')[1]).length,imageAlt:await originalImageAlt(q,crop)};
  }));
  check();
  media.forEach((value,i)=>Object.assign(draft.questions[i],value));
  attachLayerCards(draft.questions,crops,sheet,elements);
}

// The two reviewed private packages and the original template with the expanded
// fields. Pin the entire ordered assessment, including the private answer key.
// A matching layout, number of points, file name or supplied metadata is never
// sufficient. No reference answer, original document or question ID is bundled.
const reviewedPaperKeys = new Set([
  '1001e4301948e839eaa69c0366936302dedc461560ab05199322fbd8b95aa6cc',
  '304d69efc97be8926a3a090fdc4999eec3ad01fd50ae4a495a428775f2847cd2',
  'f9dc7771c14c9c433eff10b7637f75c9a1a9f33860c1bfd90de9ab34268f1411',
  'f6346f9396a554d6e423b461d6d44dc51efe94fd23908564c7d05d672f9ffa89'
]);
const reviewedPaperBindings = new WeakMap();
function reviewedPaperKey(questions) {
  return JSON.stringify(questions.map(q => [q.type,q.points,q.text,
    q.type==='text' ? [q.manualReview,q.acceptedAnswers] :
    q.type==='number' ? [q.numericAnswer,q.tolerance,q.unit] :
    JSON.parse(q.visualTask).solution.cells.map(c=>[c.id,c.accepted])
  ]));
}
function reviewedPaperShape(q) {
  return JSON.stringify([q.type,q.points,q.text,q.manualReview,q.acceptedAnswers,
    q.imageDataUrl||'',q.imageAlt||'',q.imageUrl||'',q.audioDataUrl||'',q.audioScript||'']);
}
function reviewedPaperText(q) {
  return q.type==='text' && q.manualReview===true && !q.answerFormat && !q.scanMode &&
    !q.digitizationVersion && !q.reviewCriteria && !q.reviewCriteriaContract &&
    !q.essayRubric && !q.audioDataUrl && !q.audioScript && !q.imageUrl;
}
// The ten manual parts have 42 scoring steps. Four numeric parts and six
// table cells stay with the native grader. Do not double count the equations.
function reviewedPaperSteps(i) {
  if(i<3)return [['Ausgangszeile',.5],['Zwischenzeile',.5],['Gesuchte Größe',1]];
  if(i===3)return [['Beschriftung des großen Abschnitts',.5],['Beschriftung der Schraffur',.5]];
  if(i===4)return [['Beschriftung der Klammer',.5],['Beschriftung des rechten Abschnitts',.5]];
  if(i>=10 && i<14)return ['Gegeben','Gesucht','Ansatz','Durchführung','Ergebnis','Antwortsatz'].map(s=>[s,.5]);
  if(i===14)return [['A · Ansatz',.5],['A · Endpreis',1],['B · Ansatz',.5],['B · Endpreis',1],['Vergleich und Antwortsatz',1]];
  return [];
}
export async function bindReviewedPaperCriteria(questions) {
  if(!Array.isArray(questions) || questions.length!==15 || questions.some(q=>!q?.id) ||
    new Set(questions.map(q=>q.id)).size!==questions.length)return false;
  questions.forEach(q=>reviewedPaperBindings.delete(q));
  let key;
  try { key=reviewedPaperKey(questions); } catch { return false; }
  const digest=await sha(new Blob([key]));
  if(!reviewedPaperKeys.has(digest) || key!==reviewedPaperKey(questions))return false;
  const bindings=[];
  for(const [i,q] of questions.entries()) {
    const steps=reviewedPaperSteps(i);
    if(!steps.length)continue;
    if(!reviewedPaperText(q) || steps.reduce((sum,[,n])=>sum+n,0)!==q.points)return false;
    const criteria=steps.map(([name,n])=>name+' · '+pointText(n)+(n===1?' Punkt':' Punkte'));
    bindings.push([q,{id:q.id,shape:reviewedPaperShape(q),criteria}]);
  }
  for(const [q,binding] of bindings)reviewedPaperBindings.set(q,binding);
  return true;
}
// Only called for the private question write. Nothing is added to the
// editable question, public text, student paper or transferable draft.
// An edit or a cloned object loses this binding. Persisted criteria after
// re-opening remain subject to the existing owner-scoped legacy save guard.
export function preserveReviewedPaperCriteria(authored,q) {
  const binding=reviewedPaperBindings.get(q);
  if(binding && q.id===binding.id && reviewedPaperText(q) && reviewedPaperText(authored) &&
     binding.shape===reviewedPaperShape(q) && binding.shape===reviewedPaperShape(authored)) {
    authored.reviewCriteria=binding.criteria.slice();
  }
  return authored;
}
