// Geometry describes where to answer. Neither points nor answer keys are inferred here.
const sheetRoles = new Set(['cell', 'box', 'line', 'grid', 'label', 'writing']);
const natural = value => Number.isSafeInteger(value) && value > 0;
const validHash = value => typeof value === 'string' && /^[a-f0-9]{64}$/i.test(value);
function ensure(value, message) {
  if (!value) throw new Error(message);
}
function inBounds(item, width, height) {
  const {x,y,w,h} = item;
  return [x,y,w,h].every(Number.isFinite) && x >= 0 && y >= 0 && w > 0 && h > 0 &&
    x+w <= width && y+h <= height;
}
function collision(a,b) {
  const dx = Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x);
  const dy = Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y);
  return dx > 0 && dy > 0 && dx*dy > .5*Math.min(a.w*a.h,b.w*b.h);
}

// Accept worksheet-import.mjs output. Copy the public properties only, never
// page images, answers, grading keys, or unknown metadata into descriptors.
export function buildFieldPlan(layout, {optionalIds=[]}={}) {
  ensure(Array.isArray(layout?.pages) && layout.pages.length, 'Keine Seiten erkannt.');
  const sourceSha256 = layout.sourceSha256 || '';
  ensure(!sourceSha256 || validHash(sourceSha256), 'Ungültige PDF-Prüfsumme.');
  const fields = [], groups = [], issues = [];
  const ids = new Set(), pages = new Set(), optional = new Set(optionalIds);
  if (!sourceSha256) issues.push('PDF-Prüfsumme fehlt. Eine Wiederaufnahme ist nicht möglich.');
  for (const p of layout.pages) {
    const {page,width,height} = p;
    ensure(natural(page) && !pages.has(page) && natural(width) && natural(height) &&
      Array.isArray(p.fields) && Array.isArray(p.tasks), 'Unvollständige oder doppelte Seite.');
    pages.add(page);
    const pageGroups = new Map(), cellIds = new Set(), boxes = new Set(), prior = [];
    for (const t of p.tasks) {
      ensure(natural(t.task) && !pageGroups.has(t.task), 'Doppelte oder ungültige Aufgabe auf Seite '+page+'.');
      const group = {task:t.task, page, fields:[], byRole:{}};
      pageGroups.set(t.task, group);
      groups.push(group);
    }
    if (!p.tasks.length) issues.push('Seite '+page+' enthält keinen erkannten Aufgabenbereich.');
    for (const raw of p.fields) {
      const {task,role,x,y,w,h,kind,label,table,row,column} = raw;
      const group = pageGroups.get(task);
      ensure(group, 'Ein Feld auf Seite '+page+' hat keine Aufgabe.');
      ensure(inBounds(raw,width,height), 'Antwortfläche außerhalb von Seite '+page+'.');
      ensure(sheetRoles.has(role) && ['input','textarea'].includes(kind), 'Unbekannter Feldtyp.');
      const id = raw.id ?? ('p'+page+'-t'+task+'-xy'+[x,y,w,h].join('-'));
      ensure(typeof id==='string' && /^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,127}$/.test(id) &&
        !(id in Object.prototype) && !ids.has(id), 'Doppelte oder ungültige Feldkennung.');
      ids.add(id);
      const box = [x,y,w,h].join(',');
      ensure(!boxes.has(box), 'Doppelte Antwortfläche auf Seite '+page+'.');
      boxes.add(box);
      const desc = {id,task,role,x,y,w,h,kind,page,optional:optional.has(id),
        label:typeof label==='string' && label.trim() ? label : 'Aufgabe '+task+' · Feld '+(group.fields.length+1),
        rect:{x:x/width,y:y/height,w:w/width,h:h/height}};
      if (role==='cell') {
        const cell = [task,table,row,column].join('/');
        ensure([table,row,column].every(natural) && !cellIds.has(cell), 'Ungültige oder doppelte Tabellenzelle.');
        cellIds.add(cell);
        Object.assign(desc,{table,row,column});
      }
      const clash = prior.find(other=>collision(other,desc));
      if (clash) issues.push('Überschneidung auf Seite '+page+' bei '+clash.id+' und '+id+'.');
      prior.push(desc);
      fields.push(desc);
      group.fields.push(desc);
      (group.byRole[role] ||= []).push(desc);
    }
    for (const g of pageGroups.values()) {
      if (!g.fields.length) issues.push('Aufgabe '+g.task+' auf Seite '+page+' hat kein erkanntes Eingabefeld.');
    }
  }
  for (const id of optional) ensure(ids.has(id), 'Unbekanntes freiwilliges Feld.');
  return {sourceSha256, fields, groups, issues, total:fields.length, required:fields.length-optional.size};
}

function cleanSheetAnswers(plan, answers, full) {
  ensure(answers && typeof answers==='object' && !Array.isArray(answers), 'Antworten fehlen.');
  const allowed = new Set(plan.fields.map(f=>f.id));
  for (const key of Object.keys(answers)) ensure(allowed.has(key),'Unbekannte Antwortkennung.');
  const clean = {};
  for (const {id} of plan.fields) {
    const supplied = Object.prototype.hasOwnProperty.call(answers, id);
    ensure(!full || supplied, 'Unvollständiger Speicherstand. Eine Antwortkennung fehlt.');
    const value = supplied ? answers[id] : '';
    ensure(typeof value==='string' || Number.isFinite(value), 'Ungültiger Antwortwert.');
    clean[id] = String(value);
  }
  return clean;
}

// Bind saves to the actual answer areas, including optional status. Changing
// display order or labels alone does not invalidate previously entered text.
function sheetSignature(plan) {
  return JSON.stringify(plan.fields.map(f=>[f.id,f.page,f.task,f.role,f.kind,f.x,f.y,f.w,f.h,
    f.table,f.row,f.column,f.optional]).sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0));
}
export function saveAnswers(plan, answers) {
  ensure(validHash(plan.sourceSha256),'Speichern erfordert die Prüfsumme der Vorlage.');
  return {version:1,sourceSha256:plan.sourceSha256,signature:sheetSignature(plan),
    answers:cleanSheetAnswers(plan,answers,false)};
}
export function restoreAnswers(plan, payload) {
  ensure(payload?.version===1 && validHash(plan.sourceSha256) &&
    payload.sourceSha256===plan.sourceSha256 && payload.signature===sheetSignature(plan),
    'Der Speicherstand gehört zu einer anderen Vorlage oder Feldaufteilung.');
  return cleanSheetAnswers(plan,payload.answers,true);
}
export function progress(plan,answers) {
  const values = cleanSheetAnswers(plan,answers,false);
  const missing = [];
  let optionalFilled = 0;
  for (const f of plan.fields) {
    const present = values[f.id].trim().length>0;
    if (f.optional) optionalFilled += Number(present);
    else if (!present) missing.push(f.id);
  }
  return {filled:plan.required-missing.length, required:plan.required, missing, optionalFilled};
}
