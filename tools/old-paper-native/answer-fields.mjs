// The labels are an editable last line of the public prompt. They survive
// GradeCrew's regular text-question serializer and carry no grading metadata.
export const paperFieldLimit = 28;
const note = 'Nebenrechnung (freiwillig, wird nicht gespeichert oder abgegeben)';
export const paperNoteText=note;
const groups = new WeakMap();
const lastLine = q => String(q?.text || '').trimEnd().split(/\r?\n/).pop().trim();
const workingNote = q => q?.type === 'visual' && lastLine(q) === note;
const textNote = q => q?.type==='text' && answerFieldLabels(q).at(-1)===note;
export const hasWorkingNote = q => workingNote(q)||textNote(q);
function submittedLabels(q){
  const labels=answerFieldLabels(q);
  return labels.at(-1)===note?labels.slice(0,-1):labels;
}
const fieldQuestion = q => q?.type === 'text' && q.answerFormat !== 'essay' &&
  !q.scanMode && q.audioPresentation !== 'listening-only' && q.manualReview !== false;

export function answerFieldLabels(q) {
  if (!fieldQuestion(q)) return [];
  const match = /^Antwortfelder:\s*(.+)$/u.exec(lastLine(q));
  if (!match) return [];
  const labels = match[1].split('·').map(label => label.trim());
  if (labels.length < 2 || labels.length > paperFieldLimit || new Set(labels).size !== labels.length ||
      labels.some(label => !label || label.length > 80 || /[:\u0000-\u001f]/u.test(label))) return [];
  return labels;
}

export function answerPrompt(q) {
  const text = String(q?.text || '');
  if (!workingNote(q) && !answerFieldLabels(q).length) return text;
  return text.trimEnd().split(/\r?\n/).slice(0, -1).join('\n').trimEnd() || text;
}

// Keep the serialized labels as the keys for restoring a previously started
// attempt. Only disambiguate generic, numbered fields on imported originals.
export function paperDisplayLabels(q) {
  const raw=answerFieldLabels(q);
  if(!/^(?:Originalaufgabe \[GC1:|Aufgabenblatt, Seite \d+$)/u.test(q.image?.alt||q.imageAlt||''))return raw;
  const lines=answerPrompt(q).split(/\r?\n/u).map(s=>s.trim());
  if(raw.length===4&&raw.join('|')==='1. Antwort|2. Antwort|3. Rechenweg|4. Antwort' &&
    lines.filter(s=>/^(Gegeben|Gesucht|Antwort):$/u.test(s)).join(' ')==='Gegeben: Gesucht: Antwort:')
    return ['1. Gegeben','2. Gesucht',raw[2],raw[3]];
  if(raw.length===3&&raw.join('|')==='1. Rechenweg|2. Rechenweg|3. Antwort'){
    const ab=lines.filter(s=>/^[\p{L}-]+ [AB]$/u.test(s));
    if(ab.length===2&&ab[0].endsWith(' A')&&ab[1]===ab[0].slice(0,-1)+'B')
      return ['1. Rechenweg A','2. Rechenweg B',raw[2]];
  }
  return raw;
}

// Keep same-type revisions editable when a rewriting service omits layout.
// A changed list of valid labels is itself a deliberate layout replacement.
export function preserveAnswerFields(sourceQuestion, nextQuestion) {
  if (!sourceQuestion || !nextQuestion || sourceQuestion.type !== nextQuestion.type ||
      !String(nextQuestion.text || '').trim()) return nextQuestion;
  const text = nextQuestion.text.trimEnd();
  const manual = {...nextQuestion, manualReview:true};
  if (fieldQuestion(manual) && sourceQuestion.manualReview === true && answerFieldLabels(sourceQuestion).length) {
    // The rewriting service can collapse all newlines to spaces.
    const marker = text.lastIndexOf('Antwortfelder:');
    const prompt = marker < 0 ? text : text.slice(0, marker).trimEnd();
    if (!prompt) return nextQuestion;
    const updated = marker < 0 ? '' : text.slice(marker);
    const line = answerFieldLabels({...manual,text:updated}).length ? updated : lastLine(sourceQuestion);
    return {...manual, text: prompt + '\n' + line};
  }
  if (workingNote(sourceQuestion)) {
    let task;
    try { task = JSON.parse(nextQuestion.visualTask); } catch { return nextQuestion; }
    if (task?.format !== 'table') return nextQuestion;
    const base = text.endsWith(note) ? text.slice(0, -note.length).trimEnd() : text;
    if (!base) return nextQuestion;
    const prompt = base + '\n' + note;
    return {...nextQuestion, text: prompt, visualTask: JSON.stringify({...task, prompt})};
  }
  return nextQuestion;
}

// One human-readable answer per native text question. Indent continuation
// lines so that even a pasted line starting with another label is reversible.
function encode(labels, values) {
  if (!values.some(value => value.trim())) return '';
  return labels.map((label, i) => label + ': ' + values[i].replaceAll('\n', '\n ')).join('\n');
}

function decode(labels, answer) {
  if (!answer) return labels.map(() => '');
  const lines = answer.split(/\n(?! )/u);
  if (lines.length !== labels.length || lines.some((line, i) => !line.startsWith(labels[i] + ': '))) return null;
  return lines.map((line, i) => line.slice(labels[i].length + 2).replaceAll('\n ', '\n'));
}

export function answerFieldsComplete(q, value) {
  const labels = submittedLabels(q);
  if (!labels.length) return undefined;
  const text = String(value ?? '');
  const values = decode(labels, text);
  return values ? values.some(value=>!!value.trim())&&values.every((value,i)=>!!value.trim()||/\(freiwillig\)$/iu.test(labels[i])) : !!text.trim();
}

export function answerFieldsValue(section) {
  const fields = groups.get(section);
  if (!fields) return undefined;
  if (fields.legacy) return fields.legacy.value;
  return encode(fields.labels, fields.inputs.map(input => input.value));
}

function syncLimits(fields) {
  const content = fields.inputs.map(input => input.value);
  const used = content.reduce((n, value) => n + value.replaceAll('\n', '\n ').length, 0);
  // One new character may be a line break and consume a second character.
  const room = Math.max(0, Math.floor((fields.capacity - used) / 2));
  for (const input of fields.inputs) input.maxLength = input.value.length + room;
}

export function restoreAnswerFields(section, value) {
  const fields = groups.get(section);
  if (!fields) return false;
  const text = String(value ?? '');
  const values = decode(fields.labels, text);
  if (values) {
    fields.legacy?.parentElement?.remove();
    fields.legacy = null;
    fields.grid.hidden = false;
    fields.grid.style.display = 'grid';
    fields.inputs.forEach((input, i) => { input.value = values[i]; });
    syncLimits(fields);
  } else {
    // Older, unstructured drafts must remain intact and editable.
    fields.grid.hidden = true;
    fields.grid.style.display = 'none';
    if (!fields.legacy) {
      const row = section.ownerDocument.createElement('label');
      row.textContent = 'Gespeicherte Antwort';
      const input = section.ownerDocument.createElement('textarea');
      input.rows = 6;
      input.maxLength = fields.limit;
      row.append(input);
      fields.grid.after(row);
      fields.legacy = input;
    }
    fields.legacy.value = text;
  }
  return true;
}

function tripleFieldGroup(labels){
  return labels.length===18&&labels.every((label,i)=>
    label==='abc'[Math.floor(i/6)]+') Zeile '+(1+Math.floor(i%6/2))+(i%2?' rechts':' links'));
}
export function learnerPrompt(q){
  const text=answerPrompt(q);
  if(!tripleFieldGroup(submittedLabels(q)))return text;
  const lines=text.split('\n');
  if(lines.length!==4||!lines[0].trim()||!lines.slice(1).every((s,i)=>s.startsWith('abc'[i]+') ')))return text;
  return lines[0];
}
// Expose the editable public title and make wide tables usable inside the
// actual student card, including a table redrawn when resuming an attempt.
const nativeTableObservers=new WeakMap();
export function showNativeTableTitle(table,task){
  const title=typeof task?.title==='string'?task.title.trim():'';
  if(!title||title==='Tabelle'||title===task.prompt?.trim()||title.length>80||table.caption)return;
  const caption=table.createCaption();
  caption.style.cssText='font-size:1rem;font-weight:650;line-height:1.35;text-align:left;overflow-wrap:anywhere;white-space:normal;padding:2px 0 11px';
  caption.textContent=title;
}
function styleStudentTable(section,q){
  let t;
  try{t=JSON.parse(q.visualTask);}catch{return;}
  if(t?.format!=='table'||t.spec?.layout||!Array.isArray(t.spec?.columns)||!/^(?:table-)[A-Za-z0-9_-]+$/u.test(t.id))return;
  const doc=section.ownerDocument;
  if(!doc.querySelector('style[data-remy-learner-table]')){
    const style=doc.createElement('style');style.dataset.remyLearnerTable='';
    style.textContent=`
      .gc-visual .table-scroll.gcLearnerTable{container-type:inline-size;max-width:100%;padding:clamp(7px,2vw,17px)}
      .gcLearnerTable .answer-table{table-layout:fixed;min-width:0;width:100%}
      .gcLearnerTable .answer-table :is(td,th){white-space:normal;overflow-wrap:anywhere;font-size:15px}
      .gcLearnerTable .answer-table td input{width:100%;min-width:0;min-height:44px;font-size:16px;padding:8px;box-sizing:border-box}
      @container (max-width: 600px){
        .gcLearnerTable .answer-table :is(th,td){padding:8px 6px}
        .gcLearnerTable .answer-table:is(.manyColumns,.veryWide){display:block}
        .gcLearnerTable .answer-table:is(.manyColumns,.veryWide) caption{display:block}
        .gcLearnerTable .answer-table:is(.manyColumns,.veryWide) thead{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
        .gcLearnerTable .answer-table:is(.manyColumns,.veryWide) tbody{display:grid;gap:12px}
        .gcLearnerTable .answer-table:is(.manyColumns,.veryWide) tr{display:grid;min-width:0;border:1px solid #d5e1f1;border-radius:10px;background:white}
        .gcLearnerTable .answer-table:is(.manyColumns,.veryWide) td[data-col]{display:grid;grid-template-columns:minmax(0,1.34fr) minmax(0,1fr);align-items:center;gap:6px;border:0;padding:8px}
        .gcLearnerTable .answer-table:is(.manyColumns,.veryWide) td+td[data-col]{border-top:1px solid #d5e1f1}
        .gcLearnerTable td[data-col]::before{content:attr(data-col);font-weight:650;color:#335477;hyphens:auto;font-size:14px}
      }
      @container (min-width:601px) and (max-width:780px){
        .gcLearnerTable .answer-table.veryWide :is(th,td){padding:6px}
      }
      @container (max-width:340px){
        .gcLearnerTable .answer-table:not(.manyColumns,.veryWide) :is(td,th){padding:7px 3px;font-size:14px}
        .gcLearnerTable .answer-table td input{padding:6px 3px}
      }
    `;
    doc.head.append(style);
  }
  const task={title:t.title,prompt:t.prompt},columns=t.spec.columns;
  function decorate(){
    const table=section.querySelector('.gc-visual .table-scroll table.answer-table');
    if(!table||table.parentElement.classList.contains('gcLearnerTable'))return;
    if(table.tHead?.rows[0]?.cells.length!==columns.length)return;
    const wide=columns.length>3;
    table.parentElement.classList.add('gcLearnerTable');
    if(wide)table.classList.add(columns.length>4?'veryWide':'manyColumns');
    showNativeTableTitle(table,task);
    Array.from(table.tHead.rows[0].cells).forEach(c=>{c.scope='col';});
    if(wide)for(const row of table.tBodies[0]?.rows||[]){
      Array.from(row.cells).forEach((cell,j)=>{cell.dataset.col=columns[j];});
    }
  }
  decorate();
  const Observer=doc.defaultView?.MutationObserver;
  if(!Observer)return;
  nativeTableObservers.get(section)?.disconnect();
  const observer=new Observer(decorate);
  observer.observe(section,{childList:true,subtree:true});nativeTableObservers.set(section,observer);
}
export function finishNativeStudentLayout(section,q){
  if(q.type==='visual'&&q.audioPresentation!=='listening-only')styleStudentTable(section,q);
  const alt=q.image?.alt||q.imageAlt||'';
  if(/ · Remy-Zeichnung in |^Zeichnung zur Aufgabe · Remy$/u.test(alt)){
    const img=section.querySelector('figure img');
    if(img){
      img.style.maxHeight='218px';
      img.style.objectFit='contain';
      img.style.maxWidth='100%';
    }
  }
  if(q.type==='gapfill'){
    const block=section.querySelector('.secureGapText,.gapSentence');
    if(block){
      for(const text of block.querySelectorAll('span'))text.style.whiteSpace='pre-line';
      const gap=/^en/i.test(section.ownerDocument.documentElement.lang)?'Gap ':'Lücke ';
      block.querySelectorAll('input.inlineGap').forEach((el,i)=>{
        if(!el.hasAttribute('aria-label')&&!el.hasAttribute('aria-labelledby'))el.setAttribute('aria-label',gap+(i+1));
      });
    }
  }else if(!q.digitizationVersion&&q.audioPresentation!=='listening-only'&&String(q.text||'').includes('\n')){
    const title=section.querySelector('h2,h3');
    if(title)title.style.whiteSpace='pre-line';
  }
}
function renderBar(grid, rows, q, labels) {
  if(labels.join('|')==='a) Linker Teil|a) Rechter Teil|a) Gleichung (freiwillig)|b) Ganzer Balken|b) Rechter Teil|b) Gleichung (freiwillig)'&&
    /preissenkung/iu.test(q.text)&&/preiserhöhung/iu.test(q.text)){
    const parts=['Preissenkung','Preiserhöhung'].map((name,i)=>{
      const section=grid.ownerDocument.createElement('div'),heading=grid.ownerDocument.createElement('strong');
      section.style.cssText='display:grid;min-width:0;gap:6px;grid-template-columns:repeat(2,minmax(0,1fr));align-content:start';
      renderBar(section,rows.slice(3*i,3*i+3),
        {text:i?'Der linke Teil steht für den alten Preis.':'Der ganze Balken steht für den alten Preis.'},
        [i?'Ganzer Balken':'Linker Teil','Rechter Teil','Gleichung in Worten']);
      section.style.gridTemplateColumns='minmax(0,1.35fr) minmax(0,1fr)';
      if(i===0)section.firstElementChild.style.minHeight='84px';
      heading.textContent=(i?'b) ':'a) ')+name;
      heading.style.gridColumn='1 / -1';section.prepend(heading);
      return section;
    });
    grid.style.gridTemplateColumns='repeat(auto-fit,minmax(min(100%,310px),1fr))';
    grid.style.gap='22px';
    grid.replaceChildren(...parts);return;
  }
  // Attach a diagram only when both the visible givens and the labels agree.
  if (labels.length !== 3 || labels[1] !== 'Rechter Teil' || labels[2] !== 'Gleichung in Worten') return;
  const whole = labels[0] === 'Linker Teil' && q.text.includes('Der ganze Balken steht für den alten Preis.');
  const left = labels[0] === 'Ganzer Balken' && q.text.includes('Der linke Teil steht für den alten Preis.');
  if (!whole && !left) return;
  grid.style.gridTemplateColumns = 'minmax(0, 3fr) minmax(0, 2fr)';
  const given = grid.ownerDocument.createElement('strong');
  given.textContent = 'alter Preis';
  given.style.cssText = 'display:grid;place-items:center;min-height:44px;text-align:center;padding:6px;color:#21334d';
  const [top, first, second] = whole ? [given, rows[0], rows[1]] : [rows[0], given, rows[1]];
  top.style.gridColumn = rows[2].style.gridColumn = '1 / -1';
  top.style.borderBottom = '2px solid currentColor';
  top.style.paddingBottom = '6px';
  first.style.background = whole ? '#e2f6ec' : '#fce8e7';
  second.style.background = whole ? 'repeating-linear-gradient(130deg,#dff3ea 0 6px,#b0dfcb 6px 9px)' : '#ffd2ce';
  for (const row of [first, second]) {
    row.style.padding = '8px';
    row.style.color = '#172d3a';
  }
  grid.replaceChildren(top, first, second, rows[2]);
}

export function mountAnswerFields(section, q) {
  const labels = submittedLabels(q);
  if (!labels.length) return false;
  if (groups.has(section)) return true;
  const doc = section.ownerDocument;
  const grid = doc.createElement('div');
  grid.className = 'gc-answer-fields';
  grid.setAttribute('role', 'group');
  grid.setAttribute('aria-label', 'Antwortfelder');
  grid.style.cssText = 'display:grid;gap:12px 8px;grid-template-columns:minmax(0,1fr);margin:12px 0;min-width:0';
  const pairs = labels.length % 2 === 0 && labels.every((label, i) =>
    label === 'Zeile ' + (1 + Math.floor(i / 2)) + (i % 2 ? ' rechts' : ' links'));
  const triple=tripleFieldGroup(labels);
  if (pairs||triple) grid.style.gridTemplateColumns = 'repeat(2,minmax(0,1fr))';
  const rows = [], inputs = [], shown=paperDisplayLabels(q);
  for (const label of labels) {
    const row = doc.createElement('label');
    row.style.cssText = 'display:grid;gap:5px;min-width:0;align-content:start;overflow-wrap:anywhere;font-weight:600';
    row.textContent = shown[inputs.length];
    const input = doc.createElement('textarea');
    input.setAttribute('aria-label',shown[inputs.length]);
    input.rows = pairs || triple || /^(?:[ab]\) )?(Linker Teil|Rechter Teil|Ganzer Balken)$/u.test(label) ? 1 :
      /^(?:\d+\. )?(?:Rechnung|Rechenweg)/u.test(label) ? 4 : 2;
    input.style.cssText = 'display:block;width:100%;box-sizing:border-box;min-width:0;min-height:44px;resize:vertical;font:inherit;font-weight:400;margin:0';
    input.autocomplete = 'off';
    row.append(input);
    grid.append(row);
    rows.push(row);
    inputs.push(input);
  }
  if(triple){
    const tasks=answerPrompt(q).split('\n').filter(t=>/^[abc]\) /u.test(t));
    for(let i=0;i<3;i++){
      const label=doc.createElement('strong');
      label.style.cssText='grid-column:1/-1;padding-top:8px;overflow-wrap:anywhere';
      label.textContent=tasks.length===3&&tasks[i].startsWith('abc'[i]+') ')?tasks[i]:'Teilaufgabe '+'abc'[i]+')';
      rows[6*i].before(label);
    }
  }
  renderBar(grid, rows, q, labels);
  const limit = Math.min(20000, Number(q.maxTextChars) || 20000);
  const capacity = limit - labels.join('\n').length - 2 * labels.length;
  if (capacity < labels.length) return false;
  const fields = {grid, labels, inputs, limit, capacity};
  syncLimits(fields);
  grid.addEventListener('input', () => syncLimits(fields));
  groups.set(section, fields);
  section.append(grid);
  if(textNote(q))mountWorkingNote(section,q);
  return true;
}

// The visual response accepts only the native table cell IDs. A free note
// must remain local, separate from the table and from the following question.
export function mountWorkingNote(section, q) {
  if (!hasWorkingNote(q)) return false;
  if (section.querySelector('.gc-working-note')) return true;
  const doc = section.ownerDocument;
  const row = doc.createElement('label');
  row.className = 'gc-working-note';
  row.style.cssText = 'display:grid;gap:6px;margin:12px 0;min-width:0';
  row.textContent = note;
  const input = doc.createElement('textarea');
  input.rows = 4;
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.style.cssText = 'width:100%;box-sizing:border-box;resize:vertical';
  for (const kind of ['input', 'change']) input.addEventListener(kind, event => event.stopPropagation());
  row.append(input);
  section.append(row);
  // The visual controller may mount after the section enters the document.
  const Observer = doc.defaultView?.MutationObserver;
  if (Observer) {
    new Observer(() => {
      const board = section.querySelector('.gc-visual');
      if (board && board.nextSibling !== row) board.after(row);
    }).observe(section, {childList:true});
  }
  return true;
}

// Do not let a routine rewording silently turn a structured answer into an
// automatically graded string, a different exercise or an empty grading key.
function tableSize(q) {
  try {
    const {format,spec,solution}=JSON.parse(q.visualTask);
    if(format!=='table'||!Array.isArray(solution?.cells))return 0;
    const count=spec.rows.flat().filter(c=>c.input===true).length;
    return solution.cells.length===count ? count : 0;
  } catch {return 0;}
}
export function checkedPaperRevision(source, next, targetType) {
  const count = answerFieldLabels(source).length;
  const table = workingNote(source);
  if (!count && !table || targetType && targetType !== source.type) return next;
  const repaired = preserveAnswerFields(source, next);
  if (source.type !== repaired?.type || textNote(source)!==textNote(repaired) || (count && count!==answerFieldLabels(repaired).length) ||
      (table && (!workingNote(repaired) || !tableSize(source) || tableSize(source)!==tableSize(repaired))) ||
      (count && source.acceptedAnswers?.length && !repaired.acceptedAnswers?.some(x=>String(x).trim()))) {
    throw Error('Emmis Vorschlag verliert Antwortfelder oder die Musterlösung. Die bisherige Aufgabe bleibt erhalten. Für einen Formatwechsel wähle den Typ direkt an der Aufgabe.');
  }
  return repaired;
}

export function bindPaperKey(host, q, label, manual, mark) {
  const compound=answerFieldLabels(q).length>0;
  if(q.manualReview!==true||!compound&&(!q.acceptedAnswers?.length||q.answerFormat||q.scanMode||q.digitizationVersion))return;
  const doc=host.ownerDocument;
  const title=doc.createElement('span');
  title.textContent='Musterlösung und Bewertungshinweise · nur für die Lehrkraft';
  const values=q.acceptedAnswers||[];
  const items=values.length?values:[''];
  label.replaceChildren(title);
  items.forEach((value,i)=>{
    const box=doc.createElement('textarea');
    box.setAttribute('aria-label','Musterlösung und Bewertungshinweise '+(i+1));
    box.rows=3;
    box.maxLength=1000;
    box.value=value;
    box.addEventListener('input',()=>{
      q.acceptedAnswers=Array.from(label.querySelectorAll('textarea'),el=>el.value).filter(s=>s.trim());
      mark();
    });
    label.append(box);
  });
  const control=manual.querySelector('input');
  control.checked=true;
  if(!compound){
    control.addEventListener('change',()=>{
      title.textContent=control.checked?'Musterlösung und Bewertungshinweise · nur für die Lehrkraft':'Automatischer Textvergleich · je Feld eine zulässige Antwort';
    });
    return;
  }
  control.disabled=true;
  control.title='Die Antwortfelder werden gemeinsam geprüft.';
}
export function mountFieldEditor(host, q, changed, beforeEdit=()=>{}) {
  if(q.type!=='text' || q.answerFormat==='essay' || q.audioPresentation==='listening-only' || q.scanMode) return;
  const labels=answerFieldLabels({...q,manualReview:true});
  const doc=host.ownerDocument;
  const tools=doc.createElement('details');
  const summary=doc.createElement('summary');
  summary.textContent=labels.length ? labels.length+' Antwortfelder bearbeiten' : 'Mehrere Antwortfelder anlegen';
  const hint=doc.createElement('p');
  hint.textContent='Pro Zeile eine Bezeichnung. Die Klasse füllt jedes Feld einzeln aus. Alle Schritte werden zusammen als Freitext zur manuellen Prüfung abgegeben.';
  const edit=doc.createElement('textarea');
  edit.rows=Math.max(3,labels.length);
  edit.setAttribute('aria-label','Beschriftungen der Antwortfelder');
  edit.placeholder='Gegeben\nGesucht\nRechenweg\nAntwortsatz';
  edit.value=labels.join('\n');
  edit.style.width='100%';
  const submit=doc.createElement('button');
  submit.type='button';
  submit.className='button secondary';
  submit.textContent='Felder übernehmen';
  const error=doc.createElement('p');
  error.setAttribute('role','alert');
  const source=q.text;
  const save=remove=>{
    if(source!==q.text && JSON.stringify(labels)!==JSON.stringify(answerFieldLabels({...q,manualReview:true}))){error.textContent='Die Feldliste wurde im Fragetext geändert. Bitte die Aufgabe erneut öffnen.';return;}
    const plain=answerPrompt({...q,manualReview:true}).trimEnd();
    const rows=edit.value.split('\n').map(s=>s.trim()).filter(Boolean);
    const text=remove?plain:plain+'\nAntwortfelder: '+rows.join(' · ');
    if(!plain.trim() || /^Antwortfelder:/mu.test(plain)){
      error.textContent='Gib zuerst einen Aufgabentext ohne eigene Feldliste ein.';return;
    }
    if(!remove && (!rows.length || rows.length!==answerFieldLabels({...q,text,manualReview:true}).length)){
      error.textContent='Bitte 2 bis '+paperFieldLimit+' verschiedene Bezeichnungen mit je höchstens 80 Zeichen ohne Doppelpunkt und Mittelpunkt eingeben.';return;
    }
    if(text.length>2000){error.textContent='Bitte kürze die Aufgabe einschließlich Feldliste auf 2.000 Zeichen.';return;}
    beforeEdit(q);
    q.text=text;
    q.manualReview=true;
    changed();
  };
  submit.onclick=()=>save(false);
  tools.append(summary,hint,edit,submit);
  if(labels.length){
    const remove=doc.createElement('button');
    remove.type='button';
    remove.className='button secondary';
    remove.textContent='Ein gemeinsames Textfeld';
    remove.onclick=()=>save(true);
    tools.append(remove);
  }
  tools.append(error);
  host.append(tools);
}
