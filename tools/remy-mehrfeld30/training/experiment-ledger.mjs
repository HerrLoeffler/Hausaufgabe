import {createHash} from 'node:crypto';
import {CRITERIA,evaluate} from '../live-review.mjs';

const key=v=>typeof v==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,95}$/.test(v);
const plain=(v,max=1200)=>typeof v==='string'&&v.trim().length>0&&v.length<=max;
const norm=v=>v.normalize('NFKC').trim().toLowerCase().replace(/\s+/gu,' ');
const counter=v=>Number.isSafeInteger(v)&&v>=0;
const canonical=v=>v===null||typeof v!=='object'?JSON.stringify(v):Array.isArray(v)?'['+v.map(canonical).join(',')+']':
 '{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}';

export function createRun(id,cases){
 if(!key(id)||!Array.isArray(cases)||!cases.length||cases.length>1000)throw Error('Invalid run or case limit');
 const ids=new Set(),families=new Map();
 for(const c of cases){
  if(!key(c?.id)||ids.has(c.id)||!plain(c.subject,60)||!key(c.family)||!['development','holdout'].includes(c.cohort))throw Error('Invalid case');
  if(families.has(c.family)&&families.get(c.family)!==c.cohort)throw Error('Holdout family overlaps development');
  ids.add(c.id);families.set(c.family,c.cohort);
 }
 return {id,schema:1,cases:structuredClone(cases),events:[]};
}

function fingerprint(signature){
 const names=['objective','material','interaction'];
 if(!signature||Object.keys(signature).length!==names.length||!names.every(k=>plain(signature[k],250)))throw Error('Invalid task signature');
 return createHash('sha256').update(canonical(names.map(k=>norm(signature[k])))).digest('hex');
}

export function record(run,input){
 if(run?.schema!==1||!key(input?.id))throw Error('Invalid receipt');
 const {events,cases}=run,old=events.find(e=>e.id===input.id);
 if(old){
   if(canonical(old)!==canonical(input))throw Error('Receipt reused with different content');
   return run;
 }
 if(events.length>=25000)throw Error('Event limit reached');
 const e=structuredClone(input);
 const sameCase=events.filter(x=>x.caseId===e.caseId);
 const candidate=sameCase.findLast(x=>x.kind==='candidate');
 const found=cases.find(x=>x.id===e.caseId);
 if(e.kind==='candidate'){
  if(!found||!key(e.revision)||!key(e.recipeVersion))throw Error('Invalid candidate');
  fingerprint(e.signature);
  if(sameCase.some(x=>x.kind==='candidate'&&x.revision===e.revision))throw Error('Candidate revision already exists');
  if(candidate&&fingerprint(candidate.signature)!==fingerprint(e.signature))throw Error('New task identity requires its own planned case');
 }else if(e.kind==='verdict'){
  if(!candidate||candidate.revision!==e.revision)throw Error('Stale or unknown candidate');
  if(!CRITERIA.some(x=>x.id===e.criterion)||!key(e.reviewer)||!['pass','fail','review'].includes(e.state)||!plain(e.evidence)||
    (e.severity!==undefined&&!['critical','ordinary'].includes(e.severity))||(e.severity==='critical'&&e.state!=='fail'))throw Error('Invalid verdict');
  if(sameCase.some(x=>x.kind==='verdict'&&x.revision===e.revision&&x.reviewer===e.reviewer&&x.criterion===e.criterion))throw Error('Reviewer already judged criterion');
 }else if(e.kind==='transfer'){
  if(!key(e.recipeVersion)||!['pass','fail'].includes(e.state)||!plain(e.evidence)||!Array.isArray(e.scope)||!e.scope.length||
    new Set(e.scope).size!==e.scope.length||!e.scope.every(id=>cases.some(c=>c.id===id&&c.cohort==='holdout')))throw Error('Invalid holdout evidence');
  if(e.state==='pass'&&!cases.filter(c=>c.cohort==='holdout').every(c=>e.scope.includes(c.id)))throw Error('Incomplete holdout cannot pass');
  if(events.some(x=>x.kind==='transfer'&&x.recipeVersion===e.recipeVersion))throw Error('Transfer for recipe already recorded');
 }else if(e.kind==='comparison'){
  if(!key(e.baseline)||!key(e.candidate)||e.baseline===e.candidate||!plain(e.evidence)||!Array.isArray(e.scope)||!e.scope.length||
    new Set(e.scope).size!==e.scope.length||![e.before,e.after,e.regressions,e.critical].every(n=>counter(n)&&n<=e.scope.length))throw Error('Invalid comparison');
  if(!e.scope.every(id=>cases.some(c=>c.id===id&&c.cohort==='development')))throw Error('Only development cases may guide recipe selection');
 }else if(e.kind==='provider-receipt'){
  if(!found||!key(e.operationId)||!counter(e.costMicros)||events.some(x=>x.kind===e.kind&&x.operationId===e.operationId))throw Error('Invalid or already counted provider receipt');
 }else throw Error('Unsupported event');
 if(canonical(e).length>12000)throw Error('Event too large');
 return {...run,events:[...events,e]};
}
export function snapshot(run){
 const candidates=new Map(),verdicts=new Map(),transfers=new Map(),comparisons=[],signatures=new Set();
 let judgments=0,modelCalls=0,spentMicros=0,versions=0;
 for(const e of run.events){
  if(e.kind==='candidate'){versions++;signatures.add(fingerprint(e.signature));candidates.set(e.caseId,e);}
  if(e.kind==='verdict'){judgments++;const list=verdicts.get(e.caseId)??[];list.push({...e,version:e.revision});verdicts.set(e.caseId,list);}
  if(e.kind==='transfer')transfers.set(e.recipeVersion,{...e,criterion:'transfer',version:e.recipeVersion});
  if(e.kind==='comparison')comparisons.push({...e,decision:e.after>e.before&&!e.regressions&&!e.critical?'candidate-for-holdout':'keep-baseline'});
  if(e.kind==='provider-receipt'){modelCalls++;spentMicros+=e.costMicros;}
 }
 const latest=[...candidates.values()].map(e=>({caseId:e.caseId,revision:e.revision,
  decision:evaluate({version:e.revision,recipeVersion:e.recipeVersion,verdicts:verdicts.get(e.caseId)??[],transfer:transfers.get(e.recipeVersion)}).state}));
 const latestFingerprints=new Set([...candidates.values()].map(c=>fingerprint(c.signature)));
 return {caseCount:run.cases.length,versions,unique:signatures.size,duplicates:candidates.size-latestFingerprints.size,judgments,modelCalls,spentMicros,
  developmentCaseIds:run.cases.filter(c=>c.cohort==='development').map(c=>c.id),latest,comparisons};
}
