'use strict';
const essay = globalThis.GradeCrewEssay;
const $ = selector => document.querySelector(selector);
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const id = () => crypto.randomUUID?.() || Math.random().toString(36).slice(2);
const clone = value => JSON.parse(JSON.stringify(value));
const format = value => String(Math.round(value * 100) / 100).replace('.', ',');
let project = {version:1, task:'', rubric:essay.pictureStory(), works:[]};
let selected = null;
let pageIndex = 0;
let marking = false;
let ocrSelection = null;
let ocrSamples = [];
let busy = false;
const current = () => project.works.find(work => work.id === selected);
const currentRubric = work => work?.final?.rubric ?? project.rubric;
const earned = work => currentRubric(work).criteria.reduce((sum, criterion) => sum + (Number(work.scores[criterion.id]) || 0), 0);
const grade = (rubric, points) => {
  const index = rubric.gradeThresholds?.findIndex(limit => points / essay.total(rubric) * 100 >= limit);
  return index >= 0 ? index + 1 : null;
};
const native = (op, payload={}) => {
  const bridge = globalThis.webkit?.messageHandlers?.paper;
  if (!bridge) throw Error('Öffne das Korrekturlabor als Mac-App.');
  return bridge.postMessage({op, ...payload});
};
const notify = message => { $('#status').textContent = message; };
const markEdited = () => notify('Änderungen sind geöffnet. Mit „Projekt speichern“ sicherst du sie auf diesem Mac.');
const button = (action, label, cls='quiet', extra='') => `<button type="button" class="${cls}" data-act="${action}" ${extra}>${label}</button>`;
const view = (work, page) => {
  const marks = page.marks.map((mark, i) => `<button class="mark" data-act="mark-focus" data-index="${i}" aria-label="Korrekturvermerk ${i+1}">${i+1}</button>`).join('');
  const regions = (page.ocrMarks ?? []).map(() => '<span class="ocr-region" aria-hidden="true"></span>').join('');
  return `<figure class="preview" id="preview"><img id="scan" alt="Scan, Seite ${pageIndex+1}" src="data:image/jpeg;base64,${esc(page.image)}">${marks}${regions}</figure>`;
};
function render() {
  const work = current();
  $('#count').textContent = project.works.length;
  $('#works').innerHTML = project.works.map(item => `<button class="work" data-act="pick" data-id="${esc(item.id)}" aria-current="${item === work}"><strong>${esc(item.title)}</strong><small>${item.final?'Freigegeben':item.pages.every(page=>page.checked)?'Abschrift geprüft':'Abschrift offen'}${item.reference?' · Referenz':''}</small></button>`).join('');
  if (!work) { $('#detail').replaceChildren($('#empty').content.cloneNode(true)); return; }
  const page = work.pages[pageIndex];
  const rubric = currentRubric(work);
  const readonly = Boolean(work.final);
  const disabled = readonly ? 'disabled' : '';
  const data = work.proposal?.criteria ?? {};
  const confidence = page.firstLines?.filter(line => line.uncertain).map(line => line.text) ?? [];
  $('#detail').innerHTML = `<section class="panel work-top"><label class="title-edit">Bezeichnung<input id="work-title" maxlength="120" value="${esc(work.title)}" ${disabled}></label><div class="actions">${button('extra','Seiten ergänzen','quiet',disabled)}${button('remove-work','Arbeit entfernen','danger',disabled)}</div></section>
  <div class="columns"><section class="panel ${marking?'marking':''}"><div class="panel-head"><h2>Original & Abschrift</h2><span class="badge">${page.checked?'Seite geprüft':'Sichtung offen'}</span></div>
  <div class="pages" aria-label="Seiten">${work.pages.map((item, index) => `<button data-act="page" data-index="${index}" aria-current="${index===pageIndex}">${index+1}${item.checked?' ✓':''}</button>`).join('')}</div>${view(work,page)}
  <div class="actions paper-controls">${button('ocr',page.first===null?'Handschrift lesen':'Erneut lesen','quiet',disabled)}${button('mark','Vermerk ins Original','quiet',`${disabled} aria-pressed="${marking}"`)}${button('page-up','Seite nach vorn','quiet',pageIndex===0? 'disabled':disabled)}${button('page-remove','Seite entfernen','danger',work.pages.length===1?'disabled':disabled)}</div>
  ${ocrMarkup(page, disabled)}
  ${page.marks.map((m,i)=>`<div class="annotation"><label>Vermerk ${i+1}<input data-field="mark" data-index="${i}" value="${esc(m.text)}" maxlength="500" ${disabled}></label>${button('mark-delete','Entfernen','danger',`${disabled} data-index="${i}"`)}</div>`).join('')}
  <label class="transcript">Bearbeitbare Abschrift<textarea id="transcript" maxlength="20000" ${disabled}>${esc(page.text)}</textarea></label>
  ${page.first===null?'':`<details><summary>Erste Abschrift ansehen</summary><div class="first">${esc(page.first)}</div></details>`}
  ${confidence.length?`<p class="validation">Bitte im Original prüfen: ${esc(confidence.join(' · '))}</p>`:''}
  ${page.pending===null?'':`<p class="hint">Vorgeschlagene Abschrift</p><div class="first">${esc(page.pending)}</div><div class="actions">${button('apply-child','Übernehmen','quiet',disabled)}${button('reject-child','Verwerfen','quiet',disabled)}</div>`}
  <div class="actions paper-controls">${button('check',page.checked?'Erneut zur Sichtung':'Abschrift bestätigen','primary',disabled)}${button('child','Abschrift zum Nachlesen öffnen','quiet',disabled)}</div>
  </section><section class="panel"><div class="panel-head"><h2>Bewertungsbogen</h2><strong id="total">${format(earned(work))} / ${format(essay.total(rubric))} P.</strong></div><p class="note">${esc(rubric.title)}${readonly?' · freigegeben':''}</p>
  <div class="actions">${button('evaluate','KI-Vorschlag erstellen','quiet',disabled)}</div>${work.proposal?'<p class="hint suggestion">KI-Vorschlag. Bitte mit den Textbelegen prüfen.</p>':''}
  ${rubric.criteria.map(criterion=>criterionMarkup(work,criterion,data,disabled)).join('')}
  <label class="closing">Feedback an das Kind<textarea id="feedback" maxlength="10000" ${disabled}>${esc(work.feedback)}</textarea></label>
  <div class="actions result-actions">${readonly?button('reopen','Bewertung wieder öffnen'):button('final','Bewertung freigeben','primary')}${button('pdf','Korrektur-PDF speichern','quiet',readonly?'':'disabled')}${button('print','Drucken','quiet',readonly?'':'disabled')}</div>
  <div class="ref-box"><label class="check"><input type="checkbox" id="reference" ${work.reference?'checked':''}>Bereits korrigiert · als Vergleich verwenden</label>${work.reference?`<label>Punkte der Kollegin<input type="number" id="ref-points" min="0" max="100" step="0.5" value="${esc(work.referencePoints)}"></label><p class="hint" id="delta">${comparison(work)}</p>`:''}</div>
  </section></div>`;
  const image = $('#scan');
  const showMarks = () => {
    $('#preview').querySelectorAll('.mark').forEach((el, i) => {
      el.style.left = `${page.marks[i].x * 100}%`;
      el.style.top = `${page.marks[i].y * 100}%`;
    });
    $('#preview').querySelectorAll('.ocr-region').forEach((el, i) => {
      const area = page.ocrMarks[i].area;
      Object.assign(el.style, {left:`${area.x * 100}%`, top:`${area.y * 100}%`,
        width:`${area.width * 100}%`, height:`${area.height * 100}%`});
    });
  };
  image.addEventListener('load', showMarks, {once:true});
  showMarks();
  image.onclick = async event => {
    if (readonly || busy || (!marking && !ocrSelection)) return;
    const rect = image.getBoundingClientRect();
    if (ocrSelection?.area) return;
    if (ocrSelection) {
      const point = {x:(event.clientX - rect.left)/rect.width,y:(event.clientY - rect.top)/rect.height};
      if (!ocrSelection.start) {
        ocrSelection.start = point;
        notify('Klicke auf die gegenüberliegende Ecke des Ausschnitts.');
      } else {
        const area = OcrMemory.box(ocrSelection.start, point);
        ocrSelection = null;
        if (!area || area.width * rect.width < 5 || area.height * rect.height < 5) {
          notify('Der Ausschnitt ist zu klein. Bitte erneut markieren.');
          return;
        }
        try { await captureOCRMark(page, image, area); }
        catch (error) { notify(error.message); }
      }
      return;
    }
    page.marks.push({x:(event.clientX-rect.left)/rect.width,y:(event.clientY-rect.top)/rect.height,text:''});
    marking = false;
    render();
    const marks = $('#detail').querySelectorAll('[data-field="mark"]');
    marks[marks.length-1]?.focus();
    markEdited();
  };
}
function ocrMarkup(page, disabled) {
  const pair = page.ocrPair?.results ?? [];
  const [azure, google] = ['Azure','Google'].map(name => pair.find(entry => entry.engine === name));
  const hints = OcrMemory.hints(ocrSamples);
  const rows = OcrMemory.align(azure?.lines ?? [], google?.lines ?? []);
  const differences = rows.filter(row => row.azure?.text !== row.google?.text);
  const markRows = (page.ocrMarks ?? []).map((mark, i) => `<li>
    ${esc(OcrMemory.issues[mark.issue])}${mark.glyph ? ` · „${esc(mark.glyph)}“` : ''}
    ${button('ocr-forget','Entfernen','danger',`${disabled} data-index="${i}"`)}</li>`).join('');
  return `<section class="ocr-workbench">
    <h3>Lesarten und Zeichengedächtnis</h3>
    <div class="actions">
      ${button('ocr-config','OCR-Zugänge wählen','quiet')}
      ${button('ocr-pair','Azure und Google vergleichen','quiet',page.ocrPair ? 'disabled' : disabled)}
      ${button('ocr-area','Ausschnitt markieren','quiet',disabled)}
    </div>
    ${hints.length ? `<p>Auf früheren Seiten bestätigt: ${hints.map(hint=>esc(`${hint.label} (${hint.pages})`)).join(' · ')}</p>` : ''}
    ${pair.map((entry,i) => `<details><summary>${esc(entry.engine)} · ${entry.lines.length} Zeilen</summary>
      ${entry.error ? `<p>${esc(entry.error)}</p>` : `<div class="first">${esc(entry.lines.map(line=>line.text).join('\n'))}</div>${button('ocr-propose','Als Abschrift vorschlagen','quiet',`${disabled} data-index="${i}"`)}`}
      </details>`).join('')}
    ${pair.length === 2 ? `<details ${differences.length ? 'open' : ''}><summary>${differences.length} unterschiedliche Zeilen oder Fundstellen</summary>
      ${differences.slice(0,100).map(row=>`<div class="ocr-diff"><span>Azure: ${esc(row.azure?.text ?? '—')}</span><span>Google: ${esc(row.google?.text ?? '—')}</span></div>`).join('')}
      </details>` : ''}
    ${markRows ? `<ul class="ocr-labels">${markRows}</ul>` : ''}
  </section>`;
}
async function captureOCRMark(page, image, area) {
  const cropped = OcrMemory.crop(image, area);
  const shape = area.width <= 0.18 && area.height <= 0.18 ? OcrMemory.fingerprint(cropped) : null;
  busy = true;
  try {
    const pageHash = await native('ocrPageHash',{image: page.image});
    const suggestion = OcrMemory.match(shape, ocrSamples, pageHash);
    $('#modal-content').innerHTML = `<div class="modal-head"><h2>Lesestelle bestätigen</h2>${button('close','Schließen')}</div>
      <img class="ocr-crop" alt="Gewählter Bildausschnitt" src="${cropped.toDataURL('image/png')}">
      <label>Was ist hier zu sehen?<select id="ocr-issue">${Object.entries(OcrMemory.issues).map(([key,label])=>`<option value="${key}" ${key==='punctuation'?'selected':''}>${esc(label)}</option>`).join('')}</select></label>
      <label>Satzzeichen bestätigen<select id="ocr-glyph"><option value="">Kein sicheres Satzzeichen</option>${OcrMemory.glyphs.map(glyph=>`<option value="${esc(glyph)}">${esc(glyph)}</option>`).join('')}</select></label>
      ${suggestion ? `<p>Lokaler Formvergleich schlägt „${esc(suggestion)}“ vor. Prüfe den Ausschnitt.</p>` : ''}
      <label class="check"><input type="checkbox" id="ocr-share-shape">Bestätigten Befund auf diesem Mac für künftige Arbeiten merken</label>
      ${shape ? '' : '<p>Für den Formvergleich nur das einzelne Satzzeichen eng markieren.</p>'}
      ${button('ocr-confirm','Ausschnitt bestätigen','primary')}`;
    ocrSelection = {page, area, shape, pageHash};
    $('#modal').showModal();
  } finally { busy = false; }
}
async function saveOCRMark(page) {
  if (!ocrSelection || ocrSelection.page !== page || !ocrSelection.area) throw Error('Bitte markiere den Ausschnitt erneut.');
  const {area, shape, pageHash} = ocrSelection;
  const glyph = $('#ocr-glyph').value, issue = $('#ocr-issue').value;
  if (!OcrMemory.issues[issue] || (glyph && !OcrMemory.glyphs.includes(glyph))) throw Error('Unbekannter Lesebefund.');
  const remember = $('#ocr-share-shape')?.checked === true;
  const mark = {id:id(),area,glyph,issue,remember,confirmedAt:new Date().toISOString()};
  if (remember) {
    const sample={id:mark.id,pageHash,issue,...(glyph && shape ? {glyph,shape} : {})};
    await native('ocrRemember',{sample});
    ocrSamples.push(sample);
  }
  (page.ocrMarks ??= []).push(mark);
  ocrSelection = null;
  $('#modal').close();
  render();
  markEdited();
}
async function compareOCR(page) {
  if (page.ocrPair) return;
  if (!confirm('Diese Scanseite an Azure und Google zur Texterkennung senden? Für den Laborvergleich nur die dafür freigegebenen Seiten verwenden.')) return;
  notify('Azure und Google lesen dieselbe Seite …');
  const results = await native('ocrPair',{approved:true,image:page.image});
  page.ocrPair = {results, at:new Date().toISOString()};
  render();
  notify('Lesarten angezeigt. Deine bestätigte Abschrift bleibt erhalten. Speichere das Projekt für später.');
}
function criterionMarkup(work, criterion, data, disabled) {
  const hint = data[criterion.id];
  return `<div class="criterion"><div class="criterion-head"><div><small class="hint">${esc(criterion.group)}</small><h3>${esc(criterion.title)}</h3></div>${criterion.points?`<label class="point-entry"><input type="number" data-field="points" data-id="${esc(criterion.id)}" aria-label="Punkte für ${esc(criterion.title)}" min="0" step="0.5" max="${criterion.points}" value="${esc(work.scores[criterion.id]??'')}" ${disabled}> / ${format(criterion.points)}</label>`:'<small class="hint">Rückmeldung</small>'}</div>
  ${criterion.description?`<p class="hint">${esc(criterion.description)}</p>`:''}
  ${hint?`<div class="suggestion"><p class="evidence">${hint.points===null?'Offen':`${format(hint.points)} P. vorgeschlagen`} · ${esc(hint.reason)}${hint.quote?`<br>„${esc(hint.quote)}“`:''}</p>${criterion.points>0&&hint.points!==null?button('adopt','Punkte übernehmen','quiet',`${disabled} data-id="${esc(criterion.id)}"`):''}</div>`:''}
  <label>Kommentar<textarea data-field="comment" data-id="${esc(criterion.id)}" maxlength="1500" ${disabled}>${esc(work.comments[criterion.id]??'')}</textarea></label></div>`;
}
function comparison(work) {
  if (work.referencePoints === '') return 'Vergleichspunktzahl eintragen.';
  if (!work.final) return 'Die Abweichung erscheint nach der Freigabe.';
  const difference = earned(work) - Number(work.referencePoints);
  return `Differenz zur Kollegin: ${difference>0?'+':''}${format(difference)} P.`;
}
function makeWork(title, pages, sources=[]) {
  return {id:id(),title,pages:pages.map(page=>({image:page.image,text:page.text??'',first:null,firstLines:[],pending:null,checked:false,marks:[]})),sources,scores:{},comments:{},feedback:'',reference:false,referencePoints:'',proposal:null,final:null};
}
function choose(work) {
  ocrSelection=null; selected=work?.id ?? null; pageIndex=0; marking=false; render(); }
function invalidate(work) {
  if (!work.proposal) return;
  work.proposal = null;
  $('#detail').querySelectorAll('.suggestion').forEach(element=>{element.hidden=true;});
  notify('Die Abschrift wurde geändert. Der alte KI-Vorschlag wurde entfernt. Eingetragene Punkte kannst du erneut prüfen.');
}
function showDialog(html) { $('#modal-content').innerHTML=html; if (!$('#modal').open) $('#modal').showModal(); }
function rubricDialog() {
  const rubric = clone(project.rubric);
  showDialog(`<div class="dialog-head"><h2>Bewertungsbogen</h2>${button('close','Schließen')}</div><form id="rubric-form"><div class="fields"><label>Titel<input name="title" maxlength="160" required value="${esc(rubric.title)}"></label><label>Aufgabenstellung und Erwartungshorizont<textarea name="task" maxlength="4500">${esc(project.task)}</textarea></label><label>Notenschlüssel (optional)<input name="scale" placeholder="90, 75, 60, 45, 20, 0" value="${esc(rubric.gradeThresholds?.join(', '))}"></label></div><div id="rows"></div><p id="rubric-message" class="validation" role="status"></p><div class="actions dialog-footer">${button('add-criterion','Kriterium hinzufügen')}${button('template','Vorlage Bildgeschichte')}<button class="primary">Bogen speichern</button></div></form>`);
  const form=$('#rubric-form');
  const row = criterion => `<div class="rubric-row" data-id="${esc(criterion.id)}"><div><label>Bereich<input name="group" maxlength="100" value="${esc(criterion.group)}"></label><label>Kriterium<input name="criterion" maxlength="120" required value="${esc(criterion.title)}"></label></div><label class="description">Was ist für Punkte nötig?<textarea name="description" maxlength="400">${esc(criterion.description)}</textarea></label><label>Max. Punkte<input type="number" name="points" min="0" max="100" step="0.5" required value="${esc(criterion.points)}"></label>${button('remove-criterion','Entfernen','danger')}</div>`;
  $('#rows').innerHTML=rubric.criteria.map(row).join('');
  $('#rows').addEventListener('click', event => { const pressed=event.target.closest('button'); if (pressed?.dataset.act==='remove-criterion') pressed.closest('.rubric-row').remove(); });
  form.querySelector('[data-act="add-criterion"]').onclick=()=>{
    if ($('#rows').children.length<20) $('#rows').insertAdjacentHTML('beforeend',row({id:id(),group:'',title:'',description:'',points:1}));
  };
  form.querySelector('[data-act="template"]').onclick=()=>{
    const example=essay.pictureStory();
    form.elements.title.value=example.title;
    $('#rows').innerHTML=example.criteria.map(row).join('');
  };
  form.onsubmit=event=>{
    event.preventDefault();
    try {
      const entries=[...$('#rows').children].map(el=>({id:el.dataset.id,group:el.querySelector('[name=group]').value,title:el.querySelector('[name=criterion]').value,description:el.querySelector('[name=description]').value,points:el.querySelector('[name=points]').value}));
      const textScale=form.elements.scale.value.trim();
      const newRubric=essay.normalize({version:1,title:form.elements.title.value,criteria:entries,...(textScale?{gradeThresholds:textScale.split(/[,;]/).map(value=>Number(value.trim()))}:{})});
      const task=form.elements.task.value;
      if (JSON.stringify(project.rubric)!==JSON.stringify(newRubric)||task!==project.task) {
        for (const work of project.works.filter(w=>!w.final)) {
          work.proposal=null;
          const unchanged=new Set(newRubric.criteria.filter(criterion=>JSON.stringify(criterion)===JSON.stringify(project.rubric.criteria.find(old=>old.id===criterion.id))).map(c=>c.id));
          for (const key of Object.keys(work.scores)) if (!unchanged.has(key)) delete work.scores[key];
          for (const key of Object.keys(work.comments)) if (!unchanged.has(key)) delete work.comments[key];
        }
      }
      project.rubric=newRubric;
      project.task=task;
      $('#modal').close(); render(); markEdited();
    } catch (error) { $('#rubric-message').textContent=error.message; }
  };
}
function demo() {
  const texts=['Auf dem Heimweg entdeckte Mina am Zaun eine winzige Feder. Sie steckte sie ein und ging in den Garten. Dort hörte sie ein leises Piepsen. Im hohen Gras saß ein Jungvogel.', 'Mina rief ihren Vater. Zusammen beobachteten sie aus der Ferne, wie ein Altvogel heranflog. Als der Jungvogel zu den Büschen hüpfte, gingen sie leise ins Haus.'];
  const pages=texts.map(text=>{
    const canvas=Object.assign(document.createElement('canvas'),{width:720,height:920});
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#fffcf2';ctx.fillRect(0,0,720,920);
    ctx.strokeStyle='#b9c9cc';
    for(let y=115;y<850;y+=48){ctx.beginPath();ctx.moveTo(55,y);ctx.lineTo(665,y);ctx.stroke();}
    ctx.fillStyle='#284260';ctx.font='italic 29px Georgia';
    let x=71,y=106;
    for(const word of text.split(' ')) {
      const width=ctx.measureText(`${word} `).width;
      if(x+width>650){x=71;y+=48;}
      ctx.fillText(word,x,y);x+=width;
    }
    return {image:canvas.toDataURL('image/jpeg',.9).split(',')[1],text};
  });
  const work=makeWork('Feder im Garten · fiktiv',pages);
  project.works.push(work);choose(work);
  notify('Fiktives Beispiel geöffnet. Prüfe beide Seiten und teste dann Bewertung und Druck.');
}
async function withBusy(run) {
  if (busy) return;
  busy=true;
  document.body.setAttribute('aria-busy','true');
  try { await run(); }
  catch (error) { notify(error.message || String(error)); }
  finally { busy=false; document.body.removeAttribute('aria-busy'); }
}
async function upload(work=null) {
  if (work?.final) return;
  const files=await native('import');
  if (!files.length) return;
  if (work) {
    for(const file of files){work.pages.push(...makeWork('',file.pages).pages);work.sources.push(file.source);}
    invalidate(work);
    render(); notify('Dateien zur ausgewählten Arbeit hinzugefügt.'); return;
  }
  if (files.length>1&&files.every(file=>file.kind==='image')&&confirm('Alle ausgewählten Fotos zu EINER Arbeit zusammenfassen?')) {
    project.works.push(makeWork(`Arbeit ${project.works.length+1}`,files.flatMap(file=>file.pages),files.map(file=>file.source)));
  } else {
    for(const file of files) project.works.push(makeWork(`Arbeit ${project.works.length+1}`,file.pages,[file.source]));
  }
  choose(project.works.at(-1));
  notify(`${files.length} Datei${files.length===1?'':'en'} übernommen. Originale bleiben im lokalen Projekt.`);
}
async function recognize(work,page) {
  if (page.text.trim()&&!confirm('Texterkennung erneut starten? Deine bearbeitete Abschrift bleibt erhalten.')) return;
  notify(`Seite ${pageIndex+1} wird auf diesem Mac gelesen …`);
  const lines=await native('ocr',{image:page.image});
  if (!lines.length) throw Error('Keine Zeile erkannt. Stelle den Scan schärfer bereit oder übertrage den Text manuell.');
  const recognized=lines.map(line=>line.text).join('\n');
  if (page.first===null) {page.first=recognized;page.firstLines=lines;}
  if (!page.text.trim()) {page.text=recognized;page.checked=false;invalidate(work);}
  else if (recognized!==page.text) {page.pending=recognized;}
  render();notify('Erkennung fertig. Bitte Abschrift mit dem Original vergleichen.');
}
async function evaluate(work) {
  if (!work.pages.every(page=>page.checked)) throw Error('Bestätige vor der KI-Korrektur die Abschrift jeder Seite.');
  const rubric = essay.normalize(project.rubric);
  const texts = work.pages.map(page=>page.text);
  const content = texts.join('\n\n');
  if (!content.trim()) throw Error('Die bestätigte Abschrift ist leer.');
  const signature = JSON.stringify([texts,rubric,project.task]);
  notify('Der Mac erstellt Vorschläge zu deinem Bogen …');
  const result=await native('evaluate',{texts, rubric, task:project.task});
  if (signature!==JSON.stringify([work.pages.map(page=>page.text),essay.normalize(project.rubric),project.task])) throw Error('Text oder Bogen hat sich geändert. Bitte neu starten.');
  const verified={};
  for(const item of result.criteria ?? []) {
    const criterion=rubric.criteria.find(c=>c.id===item.id);
    if(!criterion || Object.hasOwn(verified,item.id)) continue;
    const quote=typeof item.quote==='string'&&content.includes(item.quote.trim())?item.quote.trim():'';
    const valid=Number.isFinite(item.points)&&item.points>=0&&item.points<=criterion.points&&item.points*2%1===0;
    const points=valid&&criterion.points>0&&quote?item.points:null;
    verified[item.id]={points,quote,reason:String(item.reason??'').slice(0,1000)};
  }
  work.proposal={criteria:verified};
  if (!work.feedback.trim()) work.feedback=String(result.feedback??'').slice(0,10000);
  render(); notify('Vorschläge liegen vor. Punkte und Feedback bleiben bearbeitbar.');
}
function finalize(work) {
  if (!work.pages.every(page=>page.checked)) throw Error('Prüfe zuerst die Abschrift aller Seiten. Bei einer leeren Seite kannst du im Sichtungsdialog bestätigen.');
  const rubric=essay.normalize(project.rubric);
  const missing=rubric.criteria.find(c=>{
    const raw=work.scores[c.id];
    const score=Number(raw);
    return c.points>0&&(raw===''||raw===undefined||!Number.isFinite(score)||score<0||score>c.points||score*2%1!==0);
  });
  if (missing) throw Error(`Trage bei „${missing.title}“ gültige Punkte in 0,5-Schritten ein. 0 ist möglich.`);
  if (work.pages.some(page=>page.marks.some(mark=>!mark.text.trim()))) throw Error('Ergänze zu jedem Vermerk einen Text oder entferne leere Vermerke.');
  work.final={rubric,task:project.task,date:new Date().toISOString()};
  render();notify('Bewertung freigegeben. Du kannst sie jetzt speichern oder drucken.');
}
const report = work => {
  const rubric=work.final.rubric;
  const points=earned(work), note=grade(rubric,points);
  return {
    title:work.title,
    lines:[{title:rubric.title,text:`${format(points)} von ${format(essay.total(rubric))} Punkten${note?` · Note ${note}`:''}`},
      ...(work.final.task?[{title:'Aufgabe',text:work.final.task}]:[]),
      ...rubric.criteria.map(c=>({title:`${c.group?`${c.group} · `:''}${c.title}${c.points?` · ${format(Number(work.scores[c.id]))} / ${format(c.points)} P.`:''}`,text:work.comments[c.id]??''})),
      ...(work.feedback?[{title:'Feedback',text:work.feedback}]:[])],
    pages:work.pages.map(page=>({image:page.image,marks:page.marks})),
    date:new Date(work.final.date).toLocaleDateString('de-DE')
  };
};
function reviewChild(page) {
  showDialog(`<div class="dialog-head"><h2>Deinen Text nachlesen</h2>${button('close','Schließen')}</div><img class="child-image" alt="Handschriftliche Originalseite" src="data:image/jpeg;base64,${esc(page.image)}"><label>Vorschlag für die Abschrift<textarea id="child-text" rows="8" maxlength="20000">${esc(page.pending??page.text)}</textarea></label><p class="hint">Gleiche die Abschrift mit deiner Seite ab. Deine Lehrkraft prüft die Änderungen.</p>${button('send-child','Vorschlag speichern','primary')}`);
}
function importOriginalDialog() {
  showDialog(`<div class="dialog-head"><h2>Originalprobe für Remy</h2>${button('close','Schließen')}</div>
  <div class="fields"><p class="hint">Wähle die Vorlage der Lehrkraft. Prüfe den erkannten Wortlaut. Der aktuelle Bewertungsbogen wird mitgegeben.</p>
  ${button('original-files','Vorlage auswählen')}<label>Testtitel<input id="source-title" maxlength="160" value="${esc(project.original?.title||'')}"></label>
  <label>Originaler Aufgabenwortlaut<textarea id="source-text" rows="8" maxlength="20000">${esc(project.original?.text??project.task)}</textarea></label>
  <div id="source-preview"></div></div><div class="actions">${button('source-save','Als Aufgabenstellung übernehmen','primary')}${button('source-export','Aufgabe und Bogen kopieren')}${button('open-wilma','Wilma öffnen')}</div>`);
  renderOriginalPreview();
}
function renderOriginalPreview() {
  const host=$('#source-preview');
  if (!host) return;
  host.innerHTML=(project.original?.pages??[]).map((page,index)=>`<details><summary>Originalseite ${index+1}</summary><img class="child-image" alt="Originalseite ${index+1}" src="data:image/jpeg;base64,${esc(page.image)}"></details>`).join('');
}
async function readOriginal() {
  const files=await native('import');
  if (!files.length) return;
  const pages=files.flatMap(file=>file.pages);
  const sources=files.map(file=>file.source);
  let firstIssue='';
  for(const page of pages) {
    if (page.text.trim()) continue;
    try { page.text=(await native('ocr',{image:page.image})).map(line=>line.text).join('\n'); }
    catch (error) { firstIssue ||= error.message; }
  }
  const title=$('#source-title').value||files[0].name.replace(/\.[^.]+$/,'');
  const text=pages.map((page,index)=>page.text.trim()||`[Seite ${index+1}: Wortlaut ergänzen]`).join('\n\n');
  project.original={title,text,pages,sources};
  $('#source-title').value=title;
  $('#source-text').value=text;
  renderOriginalPreview();
  notify(firstIssue?`Original geöffnet. ${firstIssue}`:'Original geöffnet. Prüfe den Wortlaut und ergänze fehlende Bildbezüge.');
}
async function saveOriginal(exportToWilma) {
  const title=$('#source-title').value.trim(), text=$('#source-text').value.trim();
  if (!title||!text||/\[Seite \d+: Wortlaut ergänzen\]/.test(text)) throw Error('Bestätige Titel und vollständigen Wortlaut der Vorlage.');
  project.original={...project.original,title,text};
  if (exportToWilma) {
    const rubric=essay.normalize(project.rubric);
    const payload={title,subject:'Deutsch',questions:[{type:'text',answerFormat:'essay',text,essayRubric:rubric,points:essay.total(rubric),manualReview:true}]};
    await native('copy',{text:JSON.stringify(payload,null,2)});
    notify('Aufsatz und Bogen als GradeCrew-JSON kopiert. Direkter Import aus diesem Dialog ist auf Staging noch nicht verbunden.');
  } else {
    project.task=text;
    for (const work of project.works.filter(w=>!w.final)) invalidate(work);
    $('#modal').close(); markEdited();
  }
}
function projectFrom(raw) {
  if(raw?.version!==1||!Array.isArray(raw.works)||raw.works.length>100||typeof raw.task!=='string') throw Error('Dieses Projektformat kann nicht geöffnet werden.');
  raw.rubric=essay.normalize(raw.rubric);
  for(const work of raw.works) {
    if(typeof work.id!=='string'||typeof work.title!=='string'||!Array.isArray(work.pages)||!work.pages.length||!work.scores||!work.comments) throw Error('Mindestens eine Arbeit ist unvollständig.');
    if(work.final) work.final.rubric=essay.normalize(work.final.rubric);
    for(const page of work.pages) {
      if(typeof page.image!=='string'||!Array.isArray(page.marks)||typeof page.text!=='string') throw Error('Mindestens eine Seite ist unvollständig.');
      if (page.ocrMarks && (!Array.isArray(page.ocrMarks) || page.ocrMarks.some(mark => !mark?.area ||
          !OcrMemory.box(mark.area,{x:mark.area.x+mark.area.width,y:mark.area.y+mark.area.height})))) throw Error('Ungültiger OCR-Ausschnitt.');
      if (page.ocrPair && (!Array.isArray(page.ocrPair.results) ||
          page.ocrPair.results.some(entry => !['Azure','Google'].includes(entry?.engine) || !Array.isArray(entry.lines) ||
            entry.lines.some(line => typeof line?.text !== 'string')))) throw Error('Ungültiger OCR-Vergleich.');
    }
  }
  return raw;
}
const actions={
  'ocr-config':async()=>{if(await native('ocrAccess'))notify('Zugänge bis zum Schließen des Labors geladen.');},
  'ocr-pair':(_,page)=>compareOCR(page),
  'ocr-area':()=>{marking=false;ocrSelection={start:null};notify('Klicke auf die obere linke und dann auf die untere rechte Ecke.');},
  'ocr-confirm':(_,page)=>saveOCRMark(page),
  'ocr-forget':async(_,page,target)=>{
    const index=Number(target.dataset.index), mark=page.ocrMarks?.[index];
    if(!mark)return;
    if(mark.remember){await native('ocrForget',{id:mark.id});ocrSamples=ocrSamples.filter(sample=>sample.id!==mark.id);}
    page.ocrMarks.splice(index,1);render();markEdited();
  },
  'ocr-propose':(_,page,target)=>{
    const choice=page.ocrPair?.results[Number(target.dataset.index)];
    if(!choice?.lines.length)return;
    page.pending=choice.lines.map(line=>line.text).join('\n');render();markEdited();
  },
  upload:()=>upload(), extra:work=>upload(work), demo,
  rubric:rubricDialog, original:importOriginalDialog, 'original-files':readOriginal,
  'source-save':()=>saveOriginal(false),'source-export':()=>saveOriginal(true),'open-wilma':()=>native('wilma'),
  pick:(_,__,target)=>choose(project.works.find(item=>item.id===target.dataset.id)),
  page:(_,__,target)=>{pageIndex=Number(target.dataset.index);marking=false;ocrSelection=null;render();},
  'page-up':work=>{[work.pages[pageIndex-1],work.pages[pageIndex]]=[work.pages[pageIndex],work.pages[pageIndex-1]];pageIndex--;invalidate(work);render();markEdited();},
  'page-remove':work=>{if(!confirm('Diese Seite aus der Arbeit entfernen? Die Originaldatei bleibt im Projekt.'))return;work.pages.splice(pageIndex,1);pageIndex=Math.max(0,pageIndex-1);invalidate(work);render();markEdited();},
  'remove-work':work=>{if(!confirm('Diese Arbeit aus dem geöffneten Projekt entfernen?'))return;project.works=project.works.filter(item=>item!==work);choose(project.works[0]);markEdited();},
  ocr:recognize, child:(_,page)=>reviewChild(page), close:()=>{ocrSelection=null;$('#modal').close();},
  'send-child':(_,page)=>{page.pending=$('#child-text').value;$('#modal').close();render();markEdited();},
  'apply-child':(work,page)=>{page.text=page.pending;page.pending=null;page.checked=false;invalidate(work);render();markEdited();},
  'reject-child':(_,page)=>{page.pending=null;render();markEdited();},
  check:(work,page)=>{
    if (!page.checked&&!page.text.trim()&&!confirm('Diese Seite enthält keinen Text. Als leer bestätigen?'))return;
    page.checked=!page.checked;render();markEdited();
  },
  mark:()=>{ocrSelection=null;marking=!marking;render();if(marking)notify('Klicke auf die Stelle im Scan, die du kommentieren möchtest.');},
  'mark-focus':(_,__,target)=>$(`[data-field="mark"][data-index="${target.dataset.index}"]`)?.focus(),
  'mark-delete':(_,page,target)=>{page.marks.splice(Number(target.dataset.index),1);render();markEdited();},
  evaluate, adopt:(work,_,target)=>{
    const key=target.dataset.id;
    const proposal=work.proposal?.criteria[key];
    if (!proposal||proposal.points===null) return;
    work.scores[key]=proposal.points;
    if(!work.comments[key]?.trim())work.comments[key]=proposal.reason;
    render();markEdited();
  },
  final:finalize,
  reopen:work=>{
    if(!confirm('Freigabe aufheben und die Bewertung wieder bearbeiten?')) return;
    const next=project.rubric;
    const previous=work.final.rubric;
    for (const old of previous.criteria) {
      if(!next.criteria.some(item=>JSON.stringify(item)===JSON.stringify(old))) {delete work.scores[old.id];delete work.comments[old.id];}
    }
    work.final=null;work.proposal=null;render();markEdited();
  },
  pdf:async work=>{if(await native('pdf',{record:report(work)}))notify('Korrektur-PDF auf diesem Mac gespeichert.');},
  print:work=>native('print',{record:report(work)}),
  save:async()=>{if(await native('save',{project:JSON.stringify(project)}))notify('Projekt lokal gespeichert.');},
  load:async()=>{
    if(project.works.length&&!confirm('Anderes Projekt öffnen? Sichere gewünschte Änderungen vorher.'))return;
    const raw=await native('load'); if(raw===null)return;
    project=projectFrom(JSON.parse(raw));choose(project.works[0]);notify('Projekt geöffnet.');
  }
};
document.addEventListener('click',event=>{
  const target=event.target.closest('button[data-act]');
  if(!target||target.disabled) return;
  const action=actions[target.dataset.act];
  if(action) void withBusy(()=>action(current(),current()?.pages[pageIndex],target));
});
document.addEventListener('input',event=>{
  const target=event.target;
  const work=current();
  if(!work||!$('#detail').contains(target)) return;
  if(work.final&& !['reference','ref-points'].includes(target.id))return;
  const page=work.pages[pageIndex];
  if(target.id==='transcript'){
    page.text=target.value;page.checked=false;invalidate(work);
    $('#detail .badge').textContent='Sichtung offen';
    $('#detail [data-act=check]').textContent='Abschrift bestätigen';
  }
  if(target.id==='work-title')work.title=target.value;
  if(target.id==='feedback')work.feedback=target.value;
  if(target.id==='reference'){work.reference=target.checked;render();markEdited();return;}
  if(target.id==='ref-points'){work.referencePoints=target.value;$('#delta').textContent=comparison(work);}
  if(target.dataset.field==='mark')page.marks[target.dataset.index].text=target.value;
  if(target.dataset.field==='points'){
    work.scores[target.dataset.id]=target.value;
    $('#total').textContent=`${format(earned(work))} / ${format(essay.total(currentRubric(work)))} P.`;
  }
  if(target.dataset.field==='comment')work.comments[target.dataset.id]=target.value;
  markEdited();
});
render();

if (globalThis.webkit?.messageHandlers?.paper) {
  native('ocrSamples').then(items => {
    if (Array.isArray(items)) { ocrSamples = items; if (current()) render(); }
  }).catch(() => notify('Das lokale OCR-Gedächtnis kann gerade nicht gelesen werden.'));
}
