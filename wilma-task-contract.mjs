import {reviewExtended,extendedReference,extendedAnswerDisplay} from './wilma-extended-contract.mjs';
// Pure teacher-side task/answer contract. No transport, quota or grade writes.
export const reviewTypes=Object.freeze(['single','multi','dropdown','truefalse','number','text','gapfill','matching','ordering','grouping','markwords','visual','diagram','recipe','rhythm','pitch']);
export const reviewTypeFields=Object.freeze({single:['options'],multi:['options'],dropdown:['options'],truefalse:['correctBoolean'],number:['numericAnswer','tolerance','unit'],matching:['pairs'],ordering:['items','acceptedOrders'],grouping:['groups'],markwords:['passage','targetWords','markGroups'],visual:['visualTask','trainingPolicy','trainingRelation'],diagram:['paths','branchRoot','fields'],recipe:['recipe','display','solution'],rhythm:['display','solution','audio'],pitch:['display','solution']});
const norm=v=>String(v??'').normalize('NFKC').trim().toLocaleLowerCase('de-DE').replace(/\s+/g,' ');
const obj=v=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.getPrototypeOf(v)===Object.prototype;
const scalar=v=>typeof v==='string'||typeof v==='number'&&Number.isFinite(v);
const blank=v=>v===''||typeof v==='string'&&!v.trim();
const index=(v,n)=>scalar(v)&&!blank(v)&&/^(0|[1-9]\d*)$/.test(String(v))&&Number(v)<n?String(Number(v)):null;
const strings=a=>Array.isArray(a)&&a.length>0&&a.length<=100&&a.every(v=>typeof v==='string'&&v.trim());
const points=(good,total,max)=>Math.round(Math.max(0,Math.min(1,good/Math.max(1,total)))*max*2)/2;
const proposal=(value,reason,status='clear')=>({points:value,status,reason,origin:'accepted-rule'});
export function reviewTask(q,raw){
 if(['visual','diagram','recipe','rhythm','pitch','notice'].includes(q?.type))return reviewExtended(q,raw);
 const teacherReviewRequired=q?.type==='text',out=(state,reason,answer=raw,extra={})=>({state,reason,answer,teacherReviewRequired,proposal:['ready'].includes(state)?null:{points:null,status:'ungradable',reason},...extra});
 if(!reviewTypes.includes(q?.type))return out('context_missing','Aufgabentyp noch nicht sicher zugeordnet.');
 const max=Number(q.points);if(typeof q.text!=='string'||!q.text.trim()||!Number.isFinite(max)||max<=0||max>100||max*2%1)return out('context_missing','Aufgabe oder Punkterahmen fehlt.');
 const contextMissing=()=>out('context_missing','Originalaufgabe oder Lösung ist unvollständig.');
 let answer=raw,score=null,reason='Nach dem hinterlegten Lösungsschlüssel berechnet · bitte prüfen.';
 // Validate original context before interpreting any submitted index.
 if(['single','multi','dropdown'].includes(q.type)&&(!Array.isArray(q.options)||q.options.length<2||q.options.length>100||q.options.some(o=>typeof o?.text!=='string'||!o.text.trim())||!q.options.some(o=>o.correct===true)))return contextMissing();
 if(q.type==='truefalse'&&typeof q.correctBoolean!=='boolean')return contextMissing();
 if(q.type==='number'&&(q.numericAnswer===null||q.numericAnswer===''||!Number.isFinite(Number(q.numericAnswer))||q.tolerance!==undefined&&(!Number.isFinite(Number(q.tolerance))||Number(q.tolerance)<0)))return contextMissing();
 const gaps=q.type==='gapfill'?[...q.text.matchAll(/\[([^\]]+)\]/g)].map(m=>m[1].split('|')):[];
 if(q.type==='gapfill'&&!gaps.length)return contextMissing();
 if(q.type==='matching'&&(!Array.isArray(q.pairs)||q.pairs.length<2||q.pairs.length>100||q.pairs.some(p=>!norm(p?.left)||!norm(p?.right))))return contextMissing();
 if(q.type==='ordering'&&!strings(q.items))return contextMissing();
 if(q.type==='grouping'&&(!Array.isArray(q.groups)||q.groups.length<2||q.groups.some(g=>!norm(g?.name)||!strings(g?.items))))return contextMissing();
 const words=q.type==='markwords'&&typeof q.passage==='string'?(q.passage.match(/[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*/gu)||[]):[];
 if(q.type==='markwords'&&(!words.length||!Array.isArray(q.markGroups||[])||q.markGroups?.length&&q.markGroups.some(g=>!norm(g?.name)||!norm(g?.color)||!strings(g?.words))||!q.markGroups?.length&&!strings(q.targetWords)))return contextMissing();
 if(raw===undefined)return out('missing','Für diese Aufgabenfassung fehlt die gespeicherte Antwort. Originalabgabe prüfen; keine 0-Punkte-Annahme.');
 if(raw===null||JSON.stringify(raw).length>16000)return out('invalid','Antwortdaten sind unvollständig oder zu umfangreich. Originalabgabe prüfen.');
 const invalid=()=>out('invalid','Antwortdaten passen nicht zum ursprünglichen Aufgabenformat. Originalabgabe prüfen.');
 const choice=(v,n)=>blank(v)?'':index(v,n);
 if(q.type==='text'){
  if(typeof raw!=='string')return invalid();
  if(!norm(raw)){score=0;reason='Leer abgegeben · Lehrkraft prüft.';}
  else if((q.acceptedAnswers||[]).some(a=>norm(a)===norm(raw))){score=max;reason='Entspricht der hinterlegten Lösung · Lehrkraft prüft.';}
 }else if(q.type==='number'){
  if(!scalar(raw))return invalid();answer=String(raw).trim();const n=Number(answer.replace(',','.'));
  if(!answer)score=0;else if(Number.isFinite(n))score=Math.abs(n-Number(q.numericAnswer))<=Number(q.tolerance||0)+1e-9?max:0;
 }else if(q.type==='truefalse'){
  if(raw!==true&&raw!==false&&typeof raw!=='string')return invalid();answer=typeof raw==='boolean'?String(raw):raw.trim().toLowerCase();if(!['','true','false'].includes(answer))return invalid();score=answer&&answer===String(q.correctBoolean)?max:0;
 }else if(['single','dropdown'].includes(q.type)){
  answer=choice(raw,q.options.length);if(answer===null)return invalid();score=answer!==''&&q.options[Number(answer)].correct?max:0;
 }else if(q.type==='multi'){
  if(!Array.isArray(raw))return invalid();answer=raw.map(v=>index(v,q.options.length));if(answer.includes(null)||new Set(answer).size!==answer.length)return invalid();const correct=q.options.map((o,i)=>o.correct?String(i):null).filter(v=>v!==null),good=answer.filter(v=>correct.includes(v)).length;score=points(2*good-answer.length,correct.length,max);
 }else if(q.type==='gapfill'){
  if(!Array.isArray(raw)||raw.length>gaps.length||raw.some(v=>typeof v!=='string'))return invalid();answer=gaps.map((_,i)=>raw[i]??'');const good=answer.filter((v,i)=>norm(v)&&gaps[i].map(norm).includes(norm(v))).length;const unknown=answer.some((v,i)=>norm(v)&&!gaps[i].map(norm).includes(norm(v)));if(!unknown)score=points(good,gaps.length,max);
 }else if(q.type==='matching'){
  if(!obj(raw)&&!Array.isArray(raw))return invalid();if(Object.keys(raw).some(k=>index(k,q.pairs.length)===null))return invalid();answer={};for(let i=0;i<q.pairs.length;i++){if(raw[i]===null)return invalid();const v=raw[i]??'';answer[i]=choice(v,q.pairs.length);if(answer[i]===null)return invalid();}score=points(Object.entries(answer).filter(([k,v])=>v!==''&&k===v).length,q.pairs.length,max);
 }else if(q.type==='ordering'){
  if(!Array.isArray(raw))return invalid();answer=raw.map(v=>index(v,q.items.length));if(answer.includes(null)||new Set(answer).size!==answer.length||answer.length!==0&&answer.length!==q.items.length)return invalid();const refs=[q.items.map((_,i)=>String(i)),...(q.acceptedOrders||[]).map(o=>Array.isArray(o)?o:o?.indices)];if(refs.some(a=>!Array.isArray(a)||a.length!==q.items.length||new Set(a.map(String)).size!==a.length||a.some(v=>index(v,q.items.length)===null)))return contextMissing();if(!answer.length)score=0;else if(!q.manualReview)score=points(Math.max(...refs.map(order=>order.reduce((n,v,i)=>n+(String(v)===answer[i]),0))),q.items.length,max);
 }else if(q.type==='grouping'){
  if(!obj(raw))return invalid();const expected=Object.fromEntries(q.groups.flatMap((g,gi)=>g.items.map((_,ii)=>['g'+gi+'_i'+ii,String(gi)])));if(Object.keys(raw).some(k=>!Object.hasOwn(expected,k)))return invalid();answer={};for(const k of Object.keys(expected)){if(raw[k]===null)return invalid();answer[k]=choice(raw[k]??'',q.groups.length);if(answer[k]===null)return invalid();}score=points(Object.keys(expected).filter(k=>answer[k]!==''&&answer[k]===expected[k]).length,Object.keys(expected).length,max);
 }else if(q.type==='markwords'){
  if(q.markGroups?.length){if(!obj(raw))return invalid();const expected={};words.forEach((word,i)=>{const group=q.markGroups.find(g=>g.words.some(w=>norm(w)===norm(word)));if(group)expected[i]=group.color;});if(!Object.keys(expected).length)return contextMissing();if(Object.entries(raw).some(([k,v])=>index(k,words.length)===null||!q.markGroups.some(g=>g.color===v)))return invalid();answer={...raw};const good=Object.keys(raw).filter(k=>expected[k]===raw[k]).length;score=points(2*good-Object.keys(raw).length,Object.keys(expected).length,max);
  }else{if(!Array.isArray(raw))return invalid();answer=raw.map(v=>index(v,words.length));if(answer.includes(null)||new Set(answer).size!==answer.length)return invalid();const expected=words.map((w,i)=>q.targetWords.some(t=>norm(t)===norm(w))?String(i):null).filter(v=>v!==null);if(!expected.length)return contextMissing();const good=answer.filter(v=>expected.includes(v)).length;score=points(2*good-answer.length,expected.length,max);}
 }
 return out('ready','',answer,{proposal:score===null?null:proposal(score,reason),teacherReviewRequired});
}

export {extendedReference,extendedAnswerDisplay};
