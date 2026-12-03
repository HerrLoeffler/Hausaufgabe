const pointText=v=>typeof v==='number'?String(v).replace('.',','):v;
const isCoordinate=v=>{try{const x=typeof v==='string'?JSON.parse(v):v;return x?.format==='coordinate'&&Array.isArray(x.spec?.points)&&Array.isArray(x.spec?.xRange)&&Array.isArray(x.spec?.yRange);}catch{return false;}};
function readable(value){
 if(value==null)return 'nicht erfasst';
 if(Array.isArray(value))return value.map((v,i)=>`${i+1}. ${readable(v)}`).join(' · ');
 if(typeof value==='object')return Object.entries(value).map(([k,v])=>`${k}: ${readable(v)}`).join(' · ');
 return String(value);
}
export function schoolAnswerText(q,raw){
  const choice=value=>/^(0|[1-9]\d*)$/.test(String(value))&&q.options?.[Number(value)]?.text||value;
  if(q.type==='ordering'&&Array.isArray(raw))return raw.length?raw.map(i=>q.items?.[Number(i)]??'[Originalbaustein fehlt]').join(' '):'Leer abgegeben';
  if(q.type==='matching'&&raw&&typeof raw==='object')return q.pairs.map((pair,i)=>`${pair.left} -> ${raw[i]!==undefined&&raw[i]!==''?q.pairs[Number(raw[i])]?.right??'[Originalzuordnung fehlt]':'nicht zugeordnet'}`).join(' · ');
  const answer=['single','dropdown'].includes(q.type)?choice(raw):q.type==='multi'&&Array.isArray(raw)?raw.map(choice):raw;
  return answer===''||Array.isArray(answer)&&answer.length===0?'Leer abgegeben':readable(answer??'Originalantwort nicht erfasst');
}
const encoder = new TextEncoder();

function safePdfText(font, value, onFallback) {
  let out = '';
  for (const char of String(value ?? '')) {
    if (char === '\n' || char === '\r' || char === '\t') { out += char === '\t' ? '  ' : char; continue; }
    try { if(!font.getCharacterSet().includes(char.codePointAt(0))) throw Error('missing glyph'); font.encodeText(char); out += char; } catch { out += '?'; onFallback(); }
  }
  return out;
}

async function makePdf(record, PDFLib, options = {}) {
  const { PDFDocument, StandardFonts, rgb } = PDFLib;
  const document = await PDFDocument.create();
  document.setTitle(`GradeCrew Arbeit ${record.submission.id}`);
  document.setSubject('Technischer Testexport einer Schülerarbeit');
  if(options.fontkit) document.registerFontkit(options.fontkit);
  const regular = options.fontBytes ? await document.embedFont(options.fontBytes, {subset:true}) : await document.embedFont(StandardFonts.Helvetica);
  const bold = options.fontBytes ? regular : await document.embedFont(StandardFonts.HelveticaBold);
  const width = 595.28, height = 841.89, margin = 47;
  let unsupportedChars = false;
  let page, y;
  const nextPage = () => { page = document.addPage([width, height]); y = height - margin; page.drawText('GradeCrew · Testexport · keine Archivfreigabe', { x: margin, y: 23, size: 8, font: regular, color: rgb(.35,.4,.48) }); };
  const line = (value, { strong = false, size = 10, gap = 3 } = {}) => {
    const font = strong ? bold : regular;
    const text = safePdfText(font, value, () => { unsupportedChars = true; }).replace(/\r/g, '');
    const max = width - margin * 2;
    for (const paragraph of text.split('\n')) {
      let current = '';
      const words = paragraph.match(/\S+|\s+/g) || [''];
      for (const word of words) {
        if (font.widthOfTextAtSize(current + word, size) <= max) { current += word; continue; }
        if (current.trim()) { if (y < margin + 14) nextPage(); page.drawText(current.trimEnd(), { x: margin, y, size, font }); y -= size + gap; current = ''; }
        for (const char of word) {
          if (font.widthOfTextAtSize(current + char, size) > max && current) { if (y < margin + 14) nextPage(); page.drawText(current, { x: margin, y, size, font }); y -= size + gap; current = ''; }
          current += char;
        }
      }
      if (y < margin + 14) nextPage();
      if (current.trim()) page.drawText(current.trimEnd(), { x: margin, y, size, font });
      y -= size + gap;
    }
  };
  const section = title => { y -= 10; line(title, { strong: true, size: 13, gap: 5 }); y -= 3; };
  nextPage();
  line('Schülerarbeit · Einzelansicht', { strong: true, size: 18, gap: 8 }); y -= 7;
  line(`Test: ${record.quiz.title} · ${record.quiz.subject || 'Fach nicht erfasst'}`);
  line(`Kürzel/Name: ${record.submission.studentName}`);
  line(`Abgegeben: ${record.submission.submittedAtMillis ? new Date(record.submission.submittedAtMillis).toLocaleString('de-DE', { timeZone: 'Europe/Berlin' }) : 'nicht erfasst'}`);
  line(`Begonnen: ${record.submission.startedAtServerMillis ? new Date(record.submission.startedAtServerMillis).toLocaleString('de-DE', { timeZone: 'Europe/Berlin' }) : 'nicht erfasst'}`);
  line(`Exportiert: ${new Date(record.exportedAtMillis).toLocaleString('de-DE', { timeZone: 'Europe/Berlin' })}`);
  if(record.questions.some(q=>q.source!=='submission-snapshot'))line('Hinweis: Die ursprüngliche Aufgabenfassung ist nicht vollständig belegt.');
  line(`Punkte: ${pointText(record.submission.totalPoints ?? 'offen')} / ${pointText(record.submission.maxPoints ?? 'offen')} · Note: ${record.submission.grade ?? 'offen'} · ${record.submission.status === 'graded' ? 'Bewertung abgeschlossen' : 'Bewertung noch zu prüfen'}`);
  const thresholds=record.submission.gradeScaleSnapshot?.thresholds;
  if(Array.isArray(thresholds))line('Notenschlüssel: '+thresholds.map((value,index)=>`Note ${index+1} ab ${value} %`).join(' · '));
  else line('Notenschlüssel: nicht erfasst');
  section('Aufgaben und Antworten');
  for (const [index, question] of record.questions.entries()) {
    const q = question.data || {};
    const grading = record.submission.grading?.[question.id] || {};
    const title=`${index + 1}. ${q.type==='gapfill'?String(q.text||'').replace(/\[[^\]]+\]/g,'____'):q.text || q.title || 'Aufgabentext nicht erfasst'}`;
    // Keep the complete heading with at least the first answer and score lines.
    // Long answers may still flow naturally onto the following page.
    let headingLines=0;
    for(const paragraph of safePdfText(bold,title,()=>{unsupportedChars=true;}).replace(/\r/g,'').split('\n')){
      let current='';
      for(const word of paragraph.match(/\S+|\s+/g)||['']){
        if(bold.widthOfTextAtSize(current+word,11)<=width-margin*2){current+=word;continue;}
        if(current.trim()){headingLines++;current='';}
        for(const char of word){if(bold.widthOfTextAtSize(current+char,11)>width-margin*2&&current){headingLines++;current='';}current+=char;}
      }
      headingLines++;
    }
    if(y-margin<Math.min(height-margin*2,headingLines*14+52))nextPage();
    line(title, { strong: true, size: 11 });

    const rawAnswer=record.submission.answers?.[question.id];
    line(`Antwort: ${schoolAnswerText(q,rawAnswer)}`);
    line(`Korrektur: ${pointText(grading.awardedPoints ?? grading.autoPoints ?? 'offen')} / ${pointText(grading.maxPoints ?? q.points ?? 'offen')} Punkte${grading.needsReview ? ' · Prüfung ausstehend' : ''}`);
    if(q.type==='gapfill')line('Musterlösung: '+[...String(q.text||'').matchAll(/\[([^\]]+)\]/g)].map(m=>m[1].split('|').join(' / ')).join(' · '));
    if(q.type==='ordering')line('Musterlösung: '+q.items.join(' ')+(q.acceptedOrders?.length?' · Weitere zulässige Reihenfolgen: '+q.acceptedOrders.map(order=>(Array.isArray(order)?order:order.indices).map(i=>q.items[Number(i)]).join(' ')).join(' / '):''));
    if(q.type==='matching')line('Musterlösung: '+q.pairs.map(pair=>pair.left+' -> '+pair.right).join(' · '));
    const reference=q.reviewCriteria||q.rubric||q.expectedAnswer||q.acceptedAnswers||(q.options?q.options.filter(o=>o.correct).map(o=>o.text):null)||(typeof q.correctBoolean==='boolean'?(q.correctBoolean?'Wahr':'Falsch'):null)||(q.numericAnswer!==undefined?{Lösung:q.numericAnswer,Einheit:q.unit,Toleranz:q.tolerance}:null)||q.pairs||q.acceptedOrders||q.items||q.groups||q.markGroups||q.targetWords||q.fields||q.solution;
    if(reference&&(!['ordering','matching'].includes(q.type)||q.reviewCriteria||q.rubric))line(`Bewertungsmaßstab: ${readable(reference)}`);
    if(grading.comment || grading.teacherComment) line('Lehrkraft: '+(grading.comment || grading.teacherComment));
    if(q.audioScript || q.listeningText) line('Audiotranskript: '+(q.audioScript || q.listeningText));
    if (q.visualTask) {
      try {
        const visual = typeof q.visualTask === 'string' ? JSON.parse(q.visualTask) : q.visualTask;
        line(`Abbildung: ${visual.title || 'Interaktive Aufgabe'}`);
        if (visual.solution?.text) line(`Lösung: ${visual.solution.text}`);
        if(visual.format!=='coordinate'){line('Aufbau und Kriterien: '+readable(visual.spec));if(!visual.solution?.text)line('Lösung / Zielwerte: '+readable(visual.solution));}
        if(visual.format==='coordinate'&&Array.isArray(visual.spec?.points)&&Array.isArray(visual.spec.xRange)&&Array.isArray(visual.spec.yRange)){
          if(y<margin+240)nextPage();const originY=y-205,originX=margin+25,side=180;const xr=visual.spec.xRange,yr=visual.spec.yRange;
          if(xr[1]>xr[0]&&yr[1]>yr[0]){for(let i=0;i<=5;i++){const a=i*side/5;page.drawLine({start:{x:originX+a,y:originY},end:{x:originX+a,y:originY+side},thickness:.4,color:rgb(.7,.75,.8)});page.drawLine({start:{x:originX,y:originY+a},end:{x:originX+side,y:originY+a},thickness:.4,color:rgb(.7,.75,.8)});page.drawText(String(xr[0]+i*(xr[1]-xr[0])/5),{x:originX+a,y:originY-13,size:8,font:regular});page.drawText(String(yr[0]+i*(yr[1]-yr[0])/5),{x:originX-20,y:originY+a,size:8,font:regular});}for(const point of visual.spec.points){if(!Number.isFinite(point.x)||!Number.isFinite(point.y))continue;const x=originX+(point.x-xr[0])/(xr[1]-xr[0])*side,py=originY+(point.y-yr[0])/(yr[1]-yr[0])*side;if(x>=originX&&x<=originX+side&&py>=originY&&py<=originY+side){page.drawCircle({x,y:py,size:3,color:rgb(.1,.2,.5)});page.drawText(safePdfText(regular,point.label||'',()=>{unsupportedChars=true;}),{x:x+5,y:py+5,size:9,font:regular});}}y=originY-25;}
        }else line('Interaktive Zeichnung im PDF beschrieben; vollständige Struktur in work.json.');
      } catch { line('Interaktive Zeichnung im PDF nicht darstellbar; vollständige Rohdaten in work.json.'); }
    }
    if (JSON.stringify(q).includes('data:image/') || JSON.stringify(q).includes('data:audio/')) line('Bild- und Audiodateien liegen als Anlagen im Exportpaket. Audio ist im PDF nicht abspielbar.');
    for(const value of [q.imageDataUrl,q.imageUrl]){
      if(typeof value!=='string'||!/^data:image\/(png|jpeg);base64,/.test(value))continue;
      try{const bytes=Uint8Array.from(atob(value.split(',')[1]),c=>c.charCodeAt(0));const image=value.startsWith('data:image/png')?await document.embedPng(bytes):await document.embedJpg(bytes);const scale=Math.min((width-2*margin)/image.width,240/image.height,1);const h=image.height*scale;if(y-h<margin)nextPage();page.drawImage(image,{x:margin,y:y-h,width:image.width*scale,height:h});y-=h+12;}catch{line('Bild in dieser PDF nicht darstellbar; Originalanlage im Paket prüfen.');}
    }
    y -= 7;
  }
  section('Bewertungsverlauf');
  if (!record.events.length) line(record.provenance?.historyIncluded===false?'Bestätigter Stand. Der Änderungsverlauf wurde für diesen Export nicht abgerufen.':'Keine nachträgliche Korrektur als Ereignis erfasst.');
  for (const event of record.events) {
    const action=({confirmed:'Bewertung bestätigt',undo:'Bewertung zurückgenommen',deferred:'Zur Prüfung zurückgestellt'})[event.reason] || event.reason || 'Bewertung geändert';
    line(`${new Date(event.atMillis).toLocaleString('de-DE', { timeZone: 'Europe/Berlin' })} · Lehrkraft · ${action}`, { strong: true });
    if(event.questionId)line(`Aufgabe ${record.questions.findIndex(q=>q.id===event.questionId)+1 || 'nicht zugeordnet'}: vorher ${pointText(event.before.grading?.[event.questionId]?.awardedPoints ?? event.before.grading?.[event.questionId]?.autoPoints ?? 'nicht erfasst')}; danach ${pointText(event.after.grading?.[event.questionId]?.awardedPoints ?? event.after.grading?.[event.questionId]?.autoPoints ?? 'nicht erfasst')} Punkte. Gesamt danach: ${pointText(event.after.totalPoints ?? 'offen')}, Note ${event.after.grade ?? 'offen'}.`);
    else line(`Vorher: ${pointText(event.before.totalPoints ?? 'nicht erfasst')} Punkte; danach: ${pointText(event.after.totalPoints ?? 'nicht erfasst')} Punkte.`);
  }
  if(record.gaps.length){
    section('Nicht erfasste Angaben');
    for (const gap of record.gaps) line(`${gap.field}: ${gap.reason}`);
  }
  if (unsupportedChars) line('Einige Zeichen konnten im PDF nicht dargestellt werden. Originaltext steht in work.json.');
  const pages=document.getPages();pages.forEach((p,i)=>p.drawText(`${i+1} / ${pages.length}`,{x:width-margin-35,y:23,size:8,font:regular}));
  return { bytes: new Uint8Array(await document.save()), unsupportedChars };
}

function safeAssetName(kind, mime, questionIndex, assetIndex) {
  const extension = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'audio/mpeg': 'mp3', 'audio/wav': 'wav', 'audio/ogg': 'ogg' }[mime];
  return extension ? `assets/${kind}-${String(questionIndex + 1).padStart(3, '0')}-${String(assetIndex).padStart(3, '0')}.${extension}` : null;
}
function mediaFiles(record) {
  const files = [];
  const missing = [];
  record.questions.forEach((question, questionIndex) => {
    let assetIndex = 0;
    const visit = (value, path) => {
      if (typeof value === 'string') {
        const match = /^data:(image\/(?:png|jpeg|webp)|audio\/(?:mpeg|wav|ogg));base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
        if (match) {
          const name = safeAssetName(match[1].startsWith('audio/') ? 'audio' : 'image', match[1], questionIndex, ++assetIndex);
          const binary = atob(match[2]);
          const bytes = Uint8Array.from(binary, char => char.charCodeAt(0));
          files.push({ name, bytes, source: path, mime: match[1] });
        } else if (/^data:(?:image|audio)\//i.test(value)) missing.push({ field: path, reason: 'unsupported-inline-media-type' });
        else if (/^(https?:|gs:|storage:)/i.test(value) && /(?:image|audio|media|asset|src|path|url)/i.test(path)) missing.push({ field: path, reason: 'external-asset-not-embedded' });
      } else if (Array.isArray(value)) value.forEach((item, index) => visit(item, `${path}[${index}]`));
      else if (value && typeof value === 'object') Object.entries(value).forEach(([key, item]) => visit(item, `${path}.${key}`));
    };
    visit(question.data, `questions[${questionIndex}].data`);
  });
  return { files, missing };
}

async function hash(bytes, cryptoApi) {
  const digest = await cryptoApi.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}

export async function buildSchoolPackage(record, { PDFLib, JSZip, cryptoApi = globalThis.crypto, fontkit, fontBytes }) {
  if (record?.schema !== 'gradecrew.school-work-export' || record.schemaVersion !== 1 || !PDFLib || !JSZip || !cryptoApi?.subtle) throw Error('Ungültiger Schulexport.');
  const media = mediaFiles(record);
  if (media.files.reduce((sum, item) => sum + item.bytes.length, 0) > 8_000_000) throw Error('Die Medien sind für diesen Testexport zu groß.');
  const visualGaps = record.questions.flatMap((question, index) => question.data?.visualTask && !isCoordinate(question.data.visualTask) ? [{ field: `questions[${index}].visualTask`, reason: 'interactive-diagram-described-only-in-pdf' }] : []);
  const enriched = { ...record, gaps: [...record.gaps, ...media.missing, ...visualGaps] };
  const rendered = await makePdf(enriched, PDFLib, {fontkit,fontBytes});
  if (rendered.unsupportedChars) enriched.gaps.push({ field: 'work.pdf', reason: 'unsupported-characters-see-work-json' });
  const pdf = rendered.bytes;
  const work = encoder.encode(JSON.stringify(enriched, null, 2) + '\n');
  const zip = new JSZip();
  const files = [{ name: 'work.json', bytes: work }, { name: 'work.pdf', bytes: pdf }, ...media.files];
  const manifest = { schema: 'gradecrew.school-work-package', schemaVersion: 1, exportedAtMillis: record.exportedAtMillis, files: [] };
  for (const file of files) {
    zip.file(file.name, file.bytes, { binary: true, createFolders: false });
    manifest.files.push({ path: file.name, sha256: await hash(file.bytes, cryptoApi), bytes: file.bytes.length, ...(file.source ? { source: file.source, mime: file.mime } : {}) });
  }
  const manifestBytes = encoder.encode(JSON.stringify(manifest, null, 2) + '\n');
  zip.file('manifest.json', manifestBytes, { binary: true, createFolders: false });
  const bytes = await zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE', compressionOptions: { level: 6 } });
  const receipt = await verifySchoolPackage(bytes, { JSZip, cryptoApi });
  return { bytes, pdf, manifest, receipt };
}

export async function verifySchoolPackage(bytes, { JSZip, cryptoApi = globalThis.crypto }) {
  if (!(bytes instanceof Uint8Array) || bytes.length > 32_000_000 || !cryptoApi?.subtle) throw Error('Paketprüfung fehlgeschlagen: Paketgröße');
  const reopened = await JSZip.loadAsync(bytes);
  if (Object.keys(reopened.files).length > 1001) throw Error('Paketprüfung fehlgeschlagen: zu viele Dateien');
  const manifestFile = reopened.file('manifest.json');
  if (!manifestFile) throw Error('Paketprüfung fehlgeschlagen: manifest.json');
  if (manifestFile._data?.uncompressedSize > 1_000_000) throw Error('Paketprüfung fehlgeschlagen: Manifestgröße');
  const rawManifest = await manifestFile.async('uint8array');
  if (rawManifest.length > 1_000_000) throw Error('Paketprüfung fehlgeschlagen: Manifestgröße');
  const checkedManifest = JSON.parse(new TextDecoder().decode(rawManifest));
  if (checkedManifest.schema !== 'gradecrew.school-work-package' || checkedManifest.schemaVersion !== 1 || !Array.isArray(checkedManifest.files) || checkedManifest.files.length > 1000) throw Error('Paketprüfung fehlgeschlagen: Manifestformat');
  const expected = new Set(['manifest.json']);
  let totalBytes = 0;
  for (const entry of checkedManifest.files) {
    if (!entry || typeof entry.path !== 'string' || !/^(work\.(?:json|pdf)|assets\/[A-Za-z0-9_-]+\.(?:png|jpg|webp|mp3|wav|ogg))$/.test(entry.path) || expected.has(entry.path)) throw Error('Paketprüfung fehlgeschlagen: Dateipfad');
    if (!Number.isSafeInteger(entry.bytes) || entry.bytes < 0 || entry.bytes > 16_000_000 || typeof entry.sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(entry.sha256)) throw Error('Paketprüfung fehlgeschlagen: Dateiangabe');
    expected.add(entry.path);
    totalBytes += entry.bytes;
    if (totalBytes > 24_000_000) throw Error('Paketprüfung fehlgeschlagen: Gesamtgröße');
    if (reopened.file(entry.path)?._data?.uncompressedSize !== entry.bytes) throw Error(`Paketprüfung fehlgeschlagen: Dateigröße ${entry.path}`);
    const value = await reopened.file(entry.path)?.async('uint8array');
    if (!value || value.length !== entry.bytes || await hash(value, cryptoApi) !== entry.sha256) throw Error(`Paketprüfung fehlgeschlagen: ${entry.path}`);
  }
  if (!expected.has('work.json') || !expected.has('work.pdf')) throw Error('Paketprüfung fehlgeschlagen: Pflichtdatei');
  const actual = Object.values(reopened.files).filter(file => !file.dir).map(file => file.name);
  if (actual.length !== expected.size || actual.some(path => !expected.has(path))) throw Error('Paketprüfung fehlgeschlagen: zusätzliche Datei');
  const work = JSON.parse(await reopened.file('work.json').async('string'));
  if (work?.schema !== 'gradecrew.school-work-export' || work.schemaVersion !== 1 || work.exportedAtMillis !== checkedManifest.exportedAtMillis || !work.submission?.id || !work.quiz?.id) throw Error('Paketprüfung fehlgeschlagen: Arbeitsdaten');
  return { schema: 'gradecrew.school-work-verification', schemaVersion: 1, verifiedAtMillis: Date.now(), packageSha256: await hash(bytes, cryptoApi), manifestSha256: await hash(rawManifest, cryptoApi), checkedFiles: checkedManifest.files.length, valid: true };
}

async function loadVendor(src, globalName) {
  if (globalThis[globalName]) return globalThis[globalName];
  await new Promise((resolve, reject) => {
    const script = document.createElement('script'); script.src = src; script.defer = true;
    script.onload = resolve; script.onerror = () => reject(Error(`Bibliothek konnte nicht geladen werden: ${globalName}`));
    document.head.append(script);
  });
  return globalThis[globalName];
}

export async function downloadSchoolPackage(record) {
  const PDFLib = await loadVendor('./assets/vendor/pdf-lib-1.17.1.min.js', 'PDFLib');
  const JSZip = await loadVendor('./assets/vendor/jszip-3.10.1.min.js', 'JSZip');
  const packageResult = await buildSchoolPackage(record, { PDFLib, JSZip });
  const save = (bytes, name, type) => {
    const url = URL.createObjectURL(new Blob([bytes], { type }));
    const link = document.createElement('a'); link.href = url; link.download = name; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  };
  const stem = `gradecrew-arbeit-${String(record.quiz.id).replace(/[^A-Za-z0-9_-]/g, '')}-${String(record.submission.id).replace(/[^A-Za-z0-9_-]/g, '')}`;
  save(packageResult.bytes, `${stem}.zip`, 'application/zip');
  save(encoder.encode(JSON.stringify(packageResult.receipt, null, 2) + '\n'), `${stem}-pruefbeleg.json`, 'application/json');
  return packageResult.receipt;
}
