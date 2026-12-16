// Reviewed packages remain private. Public code knows only their digests.
// The digest is an allow-list for this optional route, not a permission grant.
const reviewed = new Set([
  'e90cfae8530e29918d61504f9582ca001ada6c8665d8ffb5acf57534cec3a1ba'
]);
const pdf = file => !!file && /\.pdf$/i.test(file.name);
const positive = n => Number.isFinite(n) && n > 0 && Number.isInteger(n * 2);
const pointText = n => String(n).replace('.', ',');
const requireThat = (ok, message) => { if (!ok) throw new CheckError(message); };
class CheckError extends Error {}
async function sha(file) {
  const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer());
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2,'0')).join('');
}
const localWorksheets = () => import('./worksheet-import.mjs');

export async function inspectFiles({paper, key, bundle, signal, progress, worksheets = localWorksheets}) {
  const abort = () => signal?.throwIfAborted();
  const max = 8 * 1024 * 1024;
  const sized = f => f?.size > 0 && f.size <= max;
  requireThat(sized(paper) && (!key || sized(key)) && paper.size + (key?.size || 0) <= max * 1.5,
    'Bitte Dateigröße prüfen. Je Datei sind 8 MiB möglich, insgesamt 12 MiB.');
  requireThat(!bundle || (bundle.size > 0 && bundle.size <= 1024 * 1024 && /\.json$/i.test(bundle.name)),
    'Bitte eine geprüfte GradeCrew-Datei bis 1 MiB wählen.');
  abort();
  const source = await sha(paper), answer = key ? await sha(key) : null;
  abort();
  requireThat(source !== answer, 'Du hast zweimal dieselbe Datei ausgewählt. Bitte ersetze die Lösung oder entferne sie.');
  requireThat(!/(?:^|[\W_])(?:l(?:ö|oe)sung(?:en)?|musterl(?:ö|oe)sung(?:en)?|solution(?:s)?)(?=$|[\W_])/iu.test(paper.name) || !key || !/(?:^|[\W_])(?:probe|test|aufgaben)(?=$|[\W_])/iu.test(key.name),
    'Probe und Lösung wirken vertauscht. Bitte die Dateiauswahl prüfen und gegebenenfalls eindeutig benennen.');
  let draft;
  if (bundle) {
    requireThat(key, 'Wähle auch die zugehörige Lösung. Die Fassung wird mit beiden Dateien abgeglichen.');
    requireThat(reviewed.has(await sha(bundle)), 'Diese Fassung ist unbekannt oder wurde geändert. Bitte wähle die unveränderte GradeCrew-Datei.');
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
  if (pdf(paper)) {
    const {importWorksheet} = await worksheets();
    const sheet = await render(importWorksheet,paper,'Probe');
    abort();
    if(sheet) {
      requireThat(sheet.sourceSha256 === source, 'Das Original hat sich geändert. Bitte erneut auswählen.');
      const tasks = sheet.pages.flatMap(p=>p.tasks);
      result.layout = {
        pages:sheet.pages.length,
        groups:tasks.length,
        fields:sheet.pages.reduce((n,p)=>n+p.fields.length,0),
        points:positive(sheet.totalPoints) ? sheet.totalPoints : null
      };
    }
  }
  if (pdf(key)) {
    abort();
    const {importSolution} = await worksheets();
    const sheet = await render(importSolution,key,'Lösung');
    result.solutionPages = sheet?.pages.length ?? null;
  }
  abort();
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

// A teacher explicitly chooses numeric cells and confirms equal point weights.
// Blank columns/rows without context are ambiguous and cannot be expanded.
export function numericCells(group) {
  const tables=group?.richBlocks?.filter(b=>b.kind==='table')||[];
  if(tables.length!==1 || !positive(group.displayedPoints))return [];
  const [{columns,rows}]=tables;
  if(!Array.isArray(columns)||!Array.isArray(rows)||!columns.length||!rows.length||
     columns.some(c=>typeof c!=='string'||!c.trim()))return [];
  const cells=[];
  for(const [r,row] of rows.entries()){
    if(!Array.isArray(row)||row.length!==columns.length||row.some(c=>typeof c!=='string')||!row.some(c=>c.trim()))return [];
    row.forEach((value,i)=>{
      if(!value.trim())cells.push({
        row:r+1,column:i+1,
        text:'Tabellenzeile '+(r+1)+' · Spalte '+(i+1)+' („'+columns[i].trim()+'“). Trage die fehlende Zahl ein.'
      });
    });
  }
  const points=group.displayedPoints/cells.length;
  if(cells.length<2||cells.length>40||!positive(points)||points>100)return [];
  return cells.map(c=>({...c,points}));
}

// The host has already checked that these are consecutive, unanswered parents
// at the end of the draft. Prepare the WHOLE change before touching any row.
export function planGroupAnswers(groups, existingCount) {
  if (!groups.length || !Number.isSafeInteger(existingCount) || existingCount < 0) return null;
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
    if(q.type==='number' || q.type==='text'){count++;continue;}
    if(q.type!=='visual')return null;
    let task;
    try {task=JSON.parse(q.visualTask);} catch {return null;}
    const rows=task?.spec?.rows;
    if(task?.format!=='table'||!Array.isArray(rows)||!rows.length||
       !rows.every(row=>Array.isArray(row)&&row.length&&row.every(c=>typeof c?.input==='boolean')))return null;
    const cells=rows.flat().filter(c=>c.input).length;
    if(!cells)return null;
    count+=cells;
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
    if (rows.some(q=>q.type==='text') && [g,...rows].some(r=>r.richBlocks?.some(b=>b.kind==='table')))
      hints.push({id:g.id,format:'table',message:title+' enthält eine Tabelle. Prüfe, ob die freie Antwort für alle Einträge reicht.'});
  }
  if (layout?.points && known && layout.points !== points) issues.push({format:'points',message:'Die Vorlage hat '+pointText(layout.points)+' Punkte, der Entwurf '+pointText(points)+'.'});
  const assigned=new Set(issues.filter(row=>row.share).map(row=>row.id));
  const pendingIds=new Set(questions.filter(q=>assigned.has(q.parentId)).map(q=>q.id));
  const visible=issues.filter(row=> !(pendingIds.has(row.id)&&row.missingPoints));
  visible.sort((a,b)=>Number(!!b.missing)-Number(!!a.missing));
  // Layout heuristics alone are not proof that a task is missing.
  if (layout?.groups && layout.groups !== groups.length+questions.filter(q=>!q.parentId).length) hints.push({message:'Die vermutete Gruppenzahl im PDF weicht ab. Vergleiche die Nummerierung am Original.'});
  return {issues:visible,hints,points:known?points:null,filled,groups:groups.length,answers:questions.length};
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
function styles(doc) {
  if (doc.querySelector('link[data-paper-check]')) return;
  const css = doc.createElement('link');
  css.rel='stylesheet';
  css.href=new URL('./paper-check.css',import.meta.url).href;
  css.dataset.paperCheck='';
  doc.head.append(css);
}
const plural=(count,one,many)=>count+' '+(count===1?one:many);

export function createCheck({dialog,active,openDraft,refresh,done}) {
  const doc = dialog.ownerDocument;
  styles(doc);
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
  files.after(pack,review);
  const paper=files.querySelector('[data-file=paper]'), key=files.querySelector('[data-file=solution]');
  const clearKey=button(doc,'Lösung entfernen',()=>clear(key));
  clearKey.classList.add('paperClear');
  files.querySelector('.oldTestOptional').after(clearKey);
  function clear(field) {
    field.value='';
    field.dispatchEvent(new doc.defaultView.Event('change',{bubbles:true}));
    field.focus();
  }
  let ready=null, operation=null;
  function reset(all=false) {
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
    const checked=!!ready && ready.paper===sourceFile && ready.key===solutionFile && ready.bundle===(input.files[0]||null);
    if(!busy) start.textContent=operation?'Bitte warten …':!checked?'Dateien prüfen':ready.result.draft?'Im Editor öffnen':'Mit Remy digitalisieren';
    if(operation) start.disabled=true;
    const locked=busy || !!operation;
    input.disabled=clearKey.disabled=clearPack.disabled=locked;
    clearPack.hidden=!input.files[0];
    clearKey.hidden=!solutionFile;
    summary.textContent=input.files[0]?'Geprüfte Fassung ausgewählt':'Geprüfte Fassung übernehmen';
    const opt=dialog.querySelector('[data-sheet-choice]');
    if(opt) opt.disabled=busy||!!input.files[0];
    if(opt && input.files[0]) opt.checked=false;
    if (busy)lead.textContent='Remy erhält die ausgewählten Dateien. Du kannst den Fortschritt hier verfolgen.';
    else if (!operation && checked && !ready.bundle)lead.textContent='Der Auftrag an Remy kann KI-Kontingent verbrauchen.';
    if (!busy && !operation && !checked && sourceFile) {
      lead.textContent=input.files[0]?'Erst die drei Dateien abgleichen, dann im Editor öffnen.':'Zuerst lokal prüfen. Erst ein zweiter Klick sendet deine Auswahl an Remy.';
    }
  }
  function show(message,kind='') {
    review.hidden=false;
    review.dataset.kind=kind;
    review.replaceChildren(el(doc,'strong',message));
  }
  function present(result) {
    const {layout,draft,solutionPages}=result;
    if(layout) {
      show('Probe · '+plural(layout.pages,'Seite','Seiten')+(layout.points?' · '+pointText(layout.points)+' Punkte':''));
      review.append(el(doc,'p',plural(layout.groups,'Aufgabenbereich','Aufgabenbereiche')+' und '+plural(layout.fields,'Feld','Felder')+' im Seitenlayout erkannt. Die Zahl der Antworten kann im Editor abweichen.'));
    } else show('Dateiauswahl geprüft · Keine lokale Layoutanalyse der Probe.');
    if(result.omitted){
      review.dataset.kind='warn';
      review.append(el(doc,'p','Die lokale Vorschau reicht für diese Dateien nicht aus ('+result.omitted.join(', ')+'). Du kannst sie an Remy senden. Prüfe danach, ob alle Seiten übernommen wurden.'));
    }
    if(solutionPages) review.append(el(doc,'p','Lösung · '+plural(solutionPages,'Seite','Seiten')+' · nur für die Lehrkraft'));
    if(draft) {
      const count=answerFieldCount(draft.questions);
      if(layout && count!=null && layout.fields!==count){
        review.dataset.kind='warn';
        review.append(el(doc,'strong',plural(count,'Eingabefeld','Eingabefelder')+' im Test · '+plural(layout.fields,'Feld','Felder')+' im Original'),
          el(doc,'p','Mehrere Rechenschritte teilen sich ein Textfeld. Prüfe in der Schülervorschau, ob alle Antworten Platz haben.'));
      }
      review.append(el(doc,'strong',draft.title),el(doc,'p',
        plural(draft.questionCount,'Editoraufgabe','Editoraufgaben')+' · '+pointText(draft.totalPoints)+' Punkte · eigener Notenschlüssel. Prüfe vor dem Speichern die Aufgaben und Musterlösungen.'));
      lead.textContent='Die Fassung passt zu beiden Originalen. Du kannst sie jetzt ohne KI im Editor öffnen.';
    } else {
      review.append(el(doc,'p','Remy erstellt einen Entwurf. Vergleiche anschließend Aufgaben, Punkte und Lösungen mit dem Original.'));
      lead.textContent='Bisher wurde nichts hochgeladen. Der Auftrag an Remy kann KI-Kontingent verbrauchen.';
    }
  }
  async function check(paperFile,keyFile) {
    const bundle=input.files[0]||null;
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
        const result=await inspectFiles({paper:paperFile,key:keyFile,bundle,signal:run.signal,progress});
        if(!current())return;
        ready={paper:paperFile,key:keyFile,bundle,result};
        present(result);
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
    if(operation)return false;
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
  styles(doc);
  const {issues,hints,points,filled,groups,answers}=report;
  const title=issues.length?'Vor der Freigabe prüfen':'Antworten und Punkte';
  node.className='paperScan paperCoverage';
  node.dataset.kind=issues.length?'warn':'';
  node.setAttribute('aria-label','Abgleich mit dem Original');
  node.tabIndex=-1;
  const text=[groups?filled+' von '+groups+' Hauptaufgaben mit Antwort':'',plural(answers,'Antwortaufgabe','Antwortaufgaben'),
    points==null?'Punkte noch offen':pointText(points)+' Punkte'].filter(Boolean).join(' · ');
  node.replaceChildren(el(doc,'strong',title),el(doc,'p',text));
  if(layout) node.append(el(doc,'p',plural(layout.fields,'Feld','Felder')+' auf dem Originalblatt. Das sind keine zusätzlichen Antwortfelder im Test.'));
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
  if(hints.length)node.append(el(doc,'p','Vergleiche sichtbare Angaben und Beschriftungen mit der Vorlage. Sind gesuchte Antworten schon eingetragen?'));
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
