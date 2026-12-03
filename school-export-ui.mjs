import {buildSchoolPackage} from './school-work-export.mjs';
import {buildSchoolClassPackage} from './school-class-export.mjs';
let dependencies;
function script(src,name){return globalThis[name]?Promise.resolve(globalThis[name]):new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=new URL(src,import.meta.url).href;s.onload=()=>resolve(globalThis[name]);s.onerror=reject;document.head.append(s);});}
const save=(bytes,name,type)=>{const url=URL.createObjectURL(new Blob([bytes],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);};
export function installSchoolExports({container,getContext,request,notify=()=>{}}){
 if(!container)return;
 const {quiz,submissions}=getContext();
 if(!submissions?.length||(!quiz?.schoolExportSynthetic&&(!getContext().actor||quiz?.ownerId!==getContext().actor||!submissions.some(s=>s.teacherReviewSnapshotVersion===1))))return;
 const panel=document.createElement('div');panel.className='schoolExportToolbar';panel.style.cssText='display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:12px 0';
 const status=document.createElement('p');status.role='status';
 async function run(ids,kind,button){
  button.disabled=true;status.textContent='Verbindlichen Bewertungsstand prüfen …';
  try{
   const ctx=getContext(),quizId=ctx.quiz.id,actor=ctx.actor,epoch=ctx.epoch;
   dependencies??=Promise.all([script('./assets/vendor/pdf-lib-1.17.1.min.js','PDFLib'),script('./assets/vendor/jszip-3.10.1.min.js','JSZip'),script('./assets/vendor/fontkit-1.1.1.min.js','fontkit'),fetch(new URL('./assets/fonts/NotoSans-Regular.ttf',import.meta.url)).then(r=>{if(!r.ok)throw Error('PDF-Schrift fehlt.');return r.arrayBuffer();})]).then(([PDFLib,JSZip,fontkit,font])=>({PDFLib,JSZip,fontkit,fontBytes:new Uint8Array(font)}));
   const record=await request({action:'export',quizId,submissionIds:ids});const libs=await dependencies;
   status.textContent='Dateien erstellen und auf Vollständigkeit prüfen …';
   const output=kind==='class'?await buildSchoolClassPackage(record.records,libs):await buildSchoolPackage(record.records[0],libs);
   if(record.records.every(r=>r.provenance?.source==='private-original-snapshot')){
    const outer=await libs.JSZip.loadAsync(output.bytes),records=kind==='class'?await Promise.all(Object.values(outer.files).filter(f=>!f.dir&&f.name.startsWith('works/')).map(async f=>{const inner=await libs.JSZip.loadAsync(await f.async('uint8array'));return JSON.parse(await inner.file('work.json').async('string'));})):[JSON.parse(await outer.file('work.json').async('string'))];
    if(records.some(r=>r.gaps.some(g=>g.reason!=='interactive-diagram-described-only-in-pdf')))throw Error('Export enthält fehlende Medien oder nicht darstellbare Zeichen. Bitte zuerst prüfen.');
   }
   if(getContext().quiz?.id!==quizId||getContext().actor!==actor||getContext().epoch!==epoch)throw Error('Test wurde gewechselt.');
   await request({action:'export',quizId,submissionIds:ids,expectedStates:record.states});
   if(getContext().quiz?.id!==quizId||getContext().actor!==actor||getContext().epoch!==epoch)throw Error('Konto oder Test wurde gewechselt.');
   const stem=kind==='class'?`gradecrew-klasse-${quizId}`:`gradecrew-arbeit-${ids[0]}`;
   if(kind==='pdf')save(output.pdf,stem+'.pdf','application/pdf');else{save(output.bytes,stem+'.zip','application/zip');save(new TextEncoder().encode(JSON.stringify(output.receipt,null,2)),stem+'-pruefbeleg.json','application/json');}
   status.textContent='Export erstellt und Paket geprüft. Enthaltene Hinweise und Medien bitte mitprüfen.';
  }catch(e){status.textContent=e.message||'Export fehlgeschlagen.';notify(status.textContent);}finally{button.disabled=false;}
 }
 const add=(text,ids,kind)=>{const b=document.createElement('button');b.type='button';b.className='button secondary';b.textContent=text;b.onclick=()=>run(ids,kind,b);panel.append(b);};
 add('Klassenmappe exportieren',submissions.map(s=>s.id),'class');
 const label=document.createElement('label');label.textContent='Einzelarbeit: ';const select=document.createElement('select');for(const s of submissions){const option=document.createElement('option');option.value=s.id;option.textContent=s.studentName;select.append(option);}label.append(select);panel.append(label);
 for(const [title,kind] of [['Einzel-PDF herunterladen','pdf'],['Arbeit mit Anlagen herunterladen','work']]){const b=document.createElement('button');b.className='button secondary';b.textContent=title;b.onclick=()=>run([select.value],kind,b);panel.append(b);}

 const link=document.createElement('a');link.href=new URL('./school-export-check.html',import.meta.url).href;link.target='_blank';link.rel='noopener';link.textContent='Paket lokal prüfen';panel.append(link,status);container.prepend(panel);
}
