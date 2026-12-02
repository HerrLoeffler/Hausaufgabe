import {visualEngine,scoreLearningTask} from './wilma-visual-contract.mjs';
const {core,parseVisualTask,decodeVisualAnswer}=visualEngine;
const object=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const scalar=v=>typeof v==='string'||typeof v==='number'&&Number.isFinite(v);
const validIds=(keys,values)=>keys.every(k=>values.includes(k));
function validVisualAnswer(t,a){
 if(a===null)return true;const s=t.spec;
 switch(t.format){
 case 'scale':case 'angle':return a===''||core.numeric(a)!==null;
 case 'hotspot':return Array.isArray(a)&&validIds(a,s.regions)&&new Set(a).size===a.length;
 case 'evidence':return Array.isArray(a)&&validIds(a,s.tokens.map(x=>x.id))&&new Set(a).size===a.length;
 case 'sequence':return Array.isArray(a)&&validIds(a,s.items.map(x=>x.id))&&new Set(a).size===a.length;
 case 'grid':return Array.isArray(a)&&new Set(a).size===a.length&&a.every(i=>Number.isInteger(i)&&i>=0&&i<s.rows*s.columns);
 case 'labeling':return object(a)&&validIds(Object.keys(a),s.regions)&&Object.values(a).every(v=>s.items.some(i=>i.id===v));
 case 'timeline':return object(a)&&validIds(Object.keys(a),s.ticks.map(x=>x.id))&&Object.values(a).every(v=>v===null||s.events.some(e=>e.id===v));
 case 'chart':return object(a)&&validIds(Object.keys(a),s.categories.map(x=>x.id))&&Object.values(a).every(scalar);
 case 'connections':return Array.isArray(a)&&a.every(e=>Array.isArray(e)&&e.length===2&&validIds(e,s.nodes.map(n=>n.id)));
 case 'coordinate':return Array.isArray(a)&&a.every(p=>object(p)&&Object.keys(p).every(k=>['x','y'].includes(k))&&scalar(p.x)&&scalar(p.y));
 case 'range':return object(a)&&Object.keys(a).every(k=>['start','end'].includes(k))&&Object.values(a).every(scalar);
 case 'table':return object(a)&&validIds(Object.keys(a),t.solution.cells.map(c=>c.id))&&Object.values(a).every(scalar);
 case 'correction':return object(a)&&Object.keys(a).every(k=>['id','text'].includes(k))&&(!a.id||s.rows.some(r=>r.id===a.id))&&(!Object.hasOwn(a,'text')||typeof a.text==='string');
 default:return false;
 }
}
const normalize=s=>String(s).trim().toLocaleLowerCase('de-DE').replace(/[.!?]+$/,'').replace(/\s+/g,' ');
// Exact pre-existing laboratory point rules; no new AI or implicit partial credit.
function scoreDiagram(q,answer){
 if(!answer||typeof answer!=='object'||Array.isArray(answer))return 0;
 return q.fields.reduce((total,f)=>{const value=answer[f.id];if(!['string','number'].includes(typeof value)||!String(value).trim())return total;
 if(f.mode==='number'){const raw=String(value).trim().replace(',','.');return /^[+-]?\d+(?:\.\d+)?$/.test(raw)&&Number(raw)===Number(f.accepted[0])?total+.5:total;}
 return f.accepted.some(candidate=>normalize(candidate)===normalize(value))?total+.5:total;},0);
}
function scorePairs(q,a){return Object.entries(q.solution).reduce((sum,[id,v])=>sum+(Object.hasOwn(a,id)&&a[id]===v?.valueOf()?0.5:0),0);}
export function reviewExtended(q,raw){
 const fail=(state,reason)=>({state,reason,answer:raw,teacherReviewRequired:false,proposal:{points:null,status:'ungradable',reason}});
 if(q.type==='notice')return fail('not_assessment','Hinweis oder Rückfrage · keine benotbare Aufgabe.');
 if(raw===undefined)return fail('missing','Für diese Aufgabenfassung fehlt die gespeicherte Antwort.');
 let a=raw,score,reference,format=q.type,teacherReviewRequired=false,semanticRequired=false;
 try{
 if(q.type==='visual'){
  const task=parseVisualTask(q.visualTask,{points:q.points});a=decodeVisualAnswer(raw);format=task.format;
  if(!validVisualAnswer(task,a))return fail('invalid','Visuelle Antwortdaten passen nicht zum Originalformat.');
  if(['relation-v1','relation-choice-v1'].includes(q.trainingPolicy))score=a===null?0:scoreLearningTask(q,a);else score=core.grade(task,a).points;
  if(!Number.isFinite(score)||score<0||score>q.points)return fail('context_missing','Bewertungsvertrag der visuellen Aufgabe prüfen.');
  if(score*2%1!==0)return {state:'ready',reason:'',answer:a,teacherReviewRequired:true,reference:core.solutionText(task),proposal:{points:Math.floor(score*2)/2,status:'uncertain',origin:'accepted-rule',reason:'Der ursprüngliche Rechenweg-Vertrag ergibt Zwischenpunkte außerhalb der Halbpunkte. Abgerundeter Vorschlag · bitte Raster prüfen.'}};
  reference=core.solutionText(task);
  const free=task.format==='table'?task.solution.cells.filter(c=>(c.answerMode||task.spec.answerMode)==='text').map(c=>({id:c.id,accepted:c.accepted})):task.format==='correction'&&task.spec.answerMode==='text'?[{id:'text',accepted:task.solution.accepted}]:[];
  teacherReviewRequired=free.length>0;
  semanticRequired=free.some(f=>a&&String(a[f.id]??'').trim()&&!f.accepted.some(v=>normalize(v)===normalize(a[f.id])));
 }else{
  if(typeof raw==='string'){try{a=JSON.parse(raw);}catch{return fail('invalid','Strukturierte Antwort ist nicht lesbar.');}}
  if(!object(a))return fail('invalid','Strukturierte Antwortdaten fehlen.');
  if(q.type==='diagram'){
   if(!Array.isArray(q.fields)||!q.fields.length||!Array.isArray(q.paths)||q.fields.some(f=>!f.id||!['number','text','choice'].includes(f.mode)||!Array.isArray(f.accepted)||!f.accepted.length)||q.points!==q.fields.length*.5)return fail('context_missing','Originalfelder, Pfade oder Bewertungsraster fehlen.');
   if(!validIds(Object.keys(a),q.fields.map(f=>f.id))||Object.values(a).some(v=>!scalar(v)))return fail('invalid','Unbekannte Felder in der Diagrammantwort.');teacherReviewRequired=q.fields.some(f=>f.mode==='text');semanticRequired=q.fields.some(f=>f.mode==='text'&&String(a[f.id]??'').trim()&&!f.accepted.some(v=>normalize(v)===normalize(a[f.id])));score=scoreDiagram(q,a);reference=q.fields.map(f=>f.label+': '+f.accepted.join(' / ')).join('\n');
  }else if(['recipe','rhythm','pitch'].includes(q.type)){
   if(!object(q.solution)||!Object.keys(q.solution).length||!object(q.display)||q.points!==Object.keys(q.solution).length*.5)return fail('context_missing','Originalaufbau oder Lösungsschlüssel fehlt.');
   if(!validIds(Object.keys(a),Object.keys(q.solution))||Object.values(a).some(v=>!scalar(v)))return fail('invalid','Unbekannte Antwortfelder.');score=scorePairs(q,a);reference=Object.entries(q.solution).map(([k,v])=>k+': '+v).join('\n');
  }else return fail('context_missing','Erweiterter Aufgabenvertrag fehlt.');
 }
 return {state:'ready',reason:'',answer:a,teacherReviewRequired,reference,format,proposal:semanticRequired?null:{points:score,status:'clear',origin:'accepted-rule',reason:'Nach dem ursprünglichen '+format+'-Bewertungsvertrag berechnet · bitte prüfen.'}};
 }catch{return fail('context_missing','Originalaufbau oder Lösungsschlüssel ist unvollständig.');}
}
export function extendedReference(q){try{if(q.type==='visual')return visualEngine.core.solutionText(visualEngine.parseVisualTask(q.visualTask,{points:q.points}));if(q.type==='diagram')return q.fields.map(f=>f.label+': '+f.accepted.join(' / ')).join('\n');if(['recipe','rhythm','pitch'].includes(q.type))return Object.entries(q.solution).map(([k,v])=>k+': '+v).join('\n');}catch{}return 'Originalaufbau oder Lösungsschlüssel fehlt.';}
export function extendedAnswerDisplay(q,raw){
 const r=reviewExtended(q,raw);if(r.state!=='ready')return r.reason;const a=r.answer,show=v=>v===undefined||v===null||v===''?'Leer':typeof v==='number'?String(v).replace('.',','):String(v);if(a===null)return 'Leer';
 if(q.type==='diagram')return q.fields.map(f=>f.label+': '+show(a[f.id])).join(' · ');
 if(q.type!=='visual')return Object.keys(q.solution).map((id,i)=>'Teil '+(i+1)+': '+show(a[id])).join(' · ');
 const t=parseVisualTask(q.visualTask,{points:q.points}),s=t.spec;
 switch(t.format){
 case'labeling':return s.regions.map((id,i)=>'Feld '+(i+1)+': '+show(s.items.find(x=>x.id===a[id])?.text)).join(' · ');
 case'timeline':return s.ticks.map(x=>x.label+': '+show(s.events.find(e=>e.id===a[x.id])?.text)).join(' · ');
 case'sequence':return a.length?a.map(id=>s.items.find(x=>x.id===id)?.caption||'Unbekannter Baustein').join(' → '):'Leer';
 case'scale':return show(a)+(s.unit?' '+s.unit:'');case'angle':return show(a)+'°';
 case'grid':return a.length?a.map(n=>'Zeile '+(Math.floor(n/s.columns)+1)+', Spalte '+(n%s.columns+1)).join(' · '):'Leer';
 case'chart':return s.categories.map(c=>c.label+': '+show(a[c.id])+(s.unit?' '+s.unit:'')).join(' · ');
 case'connections':return a.length?a.map(edge=>edge.map(id=>s.nodes.find(n=>n.id===id)?.label||'Unbekannter Knoten').join(s.directed?' → ':' — ')).join(' · '):'Leer';
 case'coordinate':return a.length?a.map((p,i)=>(s.labels[i]||'Punkt '+(i+1))+' ('+show(p.x)+' | '+show(p.y)+')').join(' · '):'Leer';
 case'evidence':return a.length?a.map(id=>s.tokens.find(x=>x.id===id)?.text||'Unbekannte Textstelle').join(' '):'Leer';
 case'range':return show(a.start)+' bis '+show(a.end)+(s.unit?' '+s.unit:'');
 case'table':return t.solution.cells.map((c,i)=>'Feld '+(i+1)+': '+show(a[c.id])).join(' · ');
 case'correction':return (a.id?'Zeile '+(s.rows.findIndex(row=>row.id===a.id)+1)+': ':'')+show(a.text);
 case'hotspot':return a.length?a.map(id=>'Bereich '+(s.regions.indexOf(id)+1)).join(' · '):'Leer';
 default:return 'Antwortformat prüfen.';
 }
}
