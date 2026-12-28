// Private authoring preview only. Never accept model code, data, rubrics, or point values from the client.
import {models as space} from './raum.mjs';
import {models as proof} from './probe.mjs';
import {review as monitor} from './ziel.mjs';
const catalog = [...space,...proof];
const byId = new Map(catalog.map(m=>[m.id,m]));
let cached;
function requireValue(test) { if (!test) throw new Error('Ungültiger oder überholter Laborauftrag.'); }
function fields(obj, names) {
  requireValue(obj && Object.getPrototypeOf(obj)===Object.prototype &&
    Object.keys(obj).length===names.length && names.every(k=>Object.hasOwn(obj,k)));
}
function source(id, seed) {
  if(id==='plural' && seed>=10) return 'Ausflug ans Meer · Satz aus dem API-Lauf. Die Pluralprobe wurde ergänzt.';
  if(id==='uhr') return 'England · Die Uhrzeit stammt aus einer bestandenen Zuordnung. Die neue Zeigeruhr wird gesondert geprüft.';
  if(id==='weg' && seed>=10) return 'Forschungstag im Wald · Koordinaten aus der API. Der zweite Weg kam im Labor hinzu.';
  return 'Lokale Variante des ursprünglichen Oskar-Entwurfs.';
}
export function execute(request) {
  requireValue(request && typeof request.op==='string');
  const op=request.op;
  if(op==='list'||op==='check') fields(request,['op']);
  else {
    requireValue(op==='open'||op==='score');
    fields(request,['op','id','seed',...(op==='score'?['revision','answer']:[])]);
    requireValue(byId.has(request.id) && Number.isInteger(request.seed) && request.seed>=0 && request.seed<20);
  }
  if(op==='check'||!cached) cached=monitor(catalog);
  if(op==='check') return structuredClone(cached);
  if(op==='list') return catalog.map(({id,title,subject,grade,action,transfer})=>({id,title,subject,grade,action,transfer}));
  const {id,seed}=request;
  const report=cached.reports.find(r=>r.id===id);
  requireValue(report && !report.issues.some(x=>x.seed===seed));
  const revision=report.signature;
  const model=byId.get(id);
  const {prompt,data}=model.make(seed);
  if(op==='open') return {id,seed,prompt,data:structuredClone(data),revision,source:source(id,seed)};
  const answer=request.answer;
  requireValue(request.revision===revision && answer!==undefined && new TextEncoder().encode(JSON.stringify(answer)).length<=4096);
  const manual=model.reviewReason?.(data,answer)||'';
  const points=model.gradeAnswer(data,answer);
  requireValue([0,1,2].includes(points));
  // An unrecognized translation requires a human decision.
  return {id,seed,revision,points:manual?null:points,manual,max:2};
}
