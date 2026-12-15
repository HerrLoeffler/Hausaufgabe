'use strict';
// A series is one observation. Never award success per question, per click or per correct answer.
const {createHash}=require('node:crypto');
const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
function responseHash(v){
 const id=v?.id??(v?.team?v?.usage?.providerRequests?.at(-1)?.responseId:null);
 return v?.status==='completed'&&typeof id==='string'&&/^resp_[A-Za-z0-9._:-]{3,170}$/.test(id)?hash(id):null
}
const lenses=['Direkt','Fehlersuche','Gegenprobe'];
const tools={choice:'Auswahl',number:'Zahlenfeld',signed:'Zahlenfeld mit Vorzeichen',order:'Reihenfolge',particle:'Teilchenbild',molecule:'Teilchenzahl',lever:'Hebelposition',text:'Textfeld'};
const schema='oskar.1';
const empty=()=>({schema,rows:[],versions:{},grants:{},serial:0});
const distinct=a=>[...new Set(a)];
const goal=r=>[r.kind,...(r.kind==='system'?r.steps:[...r.steps].sort())].join('/');
const situation=r=>goal(r)+'/'+r.lens;
const key=(type,name)=>hash([schema,type,name]).slice(0,24);
const good=r=>!r.issue&&r.blind&&r.teacher&&r.trial;
function tags(r){
 return [
  ['Aufgabenmuster',goal(r),r.title||r.label],
  ['Baukasten',r.kind,r.label],
  ['Ansicht',r.view,r.view],
  ...distinct(r.tools).map(t=>['Eingabe',t,tools[t]||t]),
  ...(r.tactic?[['Methode',r.tactic,r.tactic]]:[])
 ];
}
function all(l){
 if(l.schema!==schema)throw Error('Stand des Fundus prüfen.');
 const groups=new Map();
 for(const row of l.rows)for(const [type,name,title] of tags(row)){
  const id=key(type,name),version=l.versions[id]||{v:1,after:0};
  if(row.only&&row.only!==id)continue;
  if(!groups.has(id))groups.set(id,{key:id,type,name,title,version:version.v,items:[]});
  if(row.seq>version.after)groups.get(id).items.push(row);
 }
 const result=[];
 for(const {items,...card} of groups.values()){
  const bySituation=new Map(),failed=new Set(),pending=new Set();
  for(const r of items){
   const id=situation(r);
   if(r.issue){failed.add(id);continue}
   if(good(r))bySituation.set(id,r);
   else if(r.blind)pending.add(id)
  }
  for(const id of failed)bySituation.delete(id);
  const passed=[...bySituation.values()],fields=distinct(passed.map(r=>r.field)),modes=distinct(passed.map(r=>r.lens));
  const diff=distinct(passed.map(goal)).length;
  const need=[],issues=distinct(items.map(r=>r.issue).filter(Boolean));
  if(failed.size)need.push('Neue Fassung nach Korrektur prüfen');
  if(passed.length<3)need.push((3-passed.length)+' weitere bestätigte Situation'+(passed.length===2?'':'en'));
  if(modes.length<2)need.push('Denkauftrag wechseln');
  if(card.type==='Methode'&&fields.length<2)need.push('In einem anderen Fach erproben');
  if(!['Methode','Aufgabenmuster'].includes(card.type)&&diff<2)need.push('Zweite Schrittfolge testen');
  const ready=!need.length,grant=l.grants[card.key],live=Boolean(ready&&grant&&grant.version===card.version);
  const level=failed.size?'Überarbeiten':live?'Für Remy freigegeben':ready?'Bereit zur Integration':passed.length>=2?'Im Transfer':passed.length?'Erprobt':pending.size?'Gegengeprüft':items.length?'In Prüfung':'Neue Fassung';
  const latest=passed.at(-1);
  result.push({...card,ready,live,level,need,fields,modes,runs:items.length,passed:passed.length,issues,
   checked:distinct(items.filter(r=>r.blind).map(situation)).length,
   situations:distinct(items.map(situation)).length,failed:failed.size,
   trials:items.filter(i=>i.trial).length,variants:items.reduce((sum,r)=>sum+r.n,0),
   examples:passed.slice(-4).map(r=>[r.field,r.lens,r.title||r.label]),
   lesson:live?grant.lesson:latest?.lesson||null});
 }
 return result.sort((a,b)=>Number(b.ready&&!b.live)-Number(a.ready&&!a.live)||b.passed-a.passed||b.runs-a.runs)
}
function write(l,row){
 const old=l.rows.find(r=>r.id===row.id);
 if(old){
  if(old.issue&&!row.issue)return;
  if(situation(old)!==situation(row))throw Error('Die Serie hat sich geändert.');
  Object.assign(old,row,{seq:old.seq})
 }else l.rows.push({...row,seq:++l.serial});
 // Grants are snapshots. A newly generated example can neither silently change nor resurrect one.
 for(const c of all(l))if(!c.live)delete l.grants[c.key];
}
function decide(l,d){
 const c=all(l).find(c=>c.key===d.key);
 if(!c||d.confirm!==true)throw Error('Bitte die aktuelle Fassung prüfen.');
 if(d.op==='release'&&c.type==='Methode'&&c.ready&&!c.live&&c.lesson){
  // Freeze one confirmed example per kind and lens. New evidence cannot change an active grant.
  const unique=new Map();
  for(const r of l.rows)if(r.tactic===c.name&&good(r)&&r.lesson&&r.seq>(l.versions[c.key]?.after||0)){
   const {kind,field,lens,lesson}=r;
   unique.set(kind+'/'+lens,{kind,field,lens,lesson,studyHash:r.studyHash||null,origin:r.origin||null})
  }
  const examples=[...unique.values()];
  l.grants[c.key]={version:c.version,lesson:c.lesson,fields:c.fields,modes:c.modes,examples,proof:hash([c.key,c.version,c.lesson,c.examples,examples])};
 }else if(d.op==='withdraw'&&c.live)delete l.grants[c.key];
 else if(d.op==='revise'&&c.failed){
  l.versions[c.key]={v:c.version+1,after:l.serial};delete l.grants[c.key]
 }else throw Error('Diese Fassung ist dafür noch nicht bereit.')
}
function trialOf(state){
 const records=Object.values(state.pupil?.records||{});
 // The assigned tester has to actually try every field, including the other lenses.
 return records.some(r=>r.submitted.length>=3&&r.submitted[0].filled.every(Boolean)&&new Set(r.submitted.flatMap((x,i)=>x.filled.every(Boolean)&&!x.issue?[state.discovery.batch[i].plan.lens]:[])).size===3)
}
function observe(G,l,state,d,at){
 const deck=state.discovery;
 if(!deck)return;
 const skip=d.op==='skipIdea',index=skip?d.index:deck.selected,p=deck.plans[index];
 if(!p||(!skip&&!deck.batch.length))return;
 const report=!skip&&deck.report||null,t=!skip&&G.pupilSummary(state);
 const previous=l.rows.find(r=>r.id===deck.id);
 const research=l.researchDeck?.id===deck.id?l.researchDeck:null;
 const origin={study:research?.responseHash||null,ideas:deck.receipt?.responseHash||null,review:report?.receipt?.responseHash||null};
 const separate=origin.review&&origin.review!==origin.ideas&&origin.review!==origin.study;
 const row={id:skip?d.requestId:deck.id,at,kind:p.kind,label:G.creative.kinds[p.kind][0],field:G.discovery.fields[p.kind],title:p.title,
  tools:distinct(G.creative.sample(p,skip?13:deck.batch[0].i).student.steps.map(s=>s.type)),view:p.view,steps:p.steps,lens:p.lens||'Direkt',
  studyHash:research?.studyHash||null,origin,
  n:skip?0:deck.batch.length,tactic:report?.tactic||null,blind:Boolean(report?.ok&&report.receipt?.requestHash&&report.matches.every(Boolean)&&separate),
  trial:!skip&&trialOf(state),teacher:!skip&&!!previous?.teacher,
  lesson:report?.ok?{use:report.use,limit:report.limit,transfer:report.transfer}:null};
 if(skip){
  const negatives=l.rows.filter(r=>situation(r)===situation(row));
  for(const r of negatives)r.issue=d.vote;
  row.issue=d.vote
 }else if(t?.blocked)row.issue=Object.keys(t.issues).filter(k=>t.issues[k]).join(', ');
 else if(report?.ok&&!separate)row.issue='Eigene Antwortkennung der Gegenprobe fehlt';
 else if(report&&!report.ok)row.issue=report.matches.every(Boolean)?'Fachprüfung':'Lösungen uneinig';
 if(d.op==='confirmFit'){
  if(!row.blind||!row.trial||row.issue||d.id!==deck.id||d.confirm!==true||previous?.issue||previous?.teacher)throw Error('Zuerst Gegenprobe und drei Prüfweisen im Testzugang abschließen.');
  row.teacher=true
 }
 write(l,row);
}
function approved(l,cards=all(l)){
 return cards.filter(c=>c.type==='Methode'&&c.live).map(({key,name,version})=>({
  key,name,version,examples:l.grants[key].examples||[]
 }))
}
function summary(l,state,usage){
 const current=l.rows.find(r=>r.id===state.discovery?.id);
 const cards=all(l);
 return {cards,approved:approved(l,cards),total:l.rows.length,current:current?{blind:current.blind,trial:current.trial,teacher:current.teacher,issue:current.issue||'',keys:tags(current).map(([t,n])=>key(t,n))}:null,
 usage:usage||null,recent:l.rows.slice(-6).reverse().map(r=>({title:r.title,field:r.field,mode:r.lens,reason:r.issue||'',ok:!!good(r)}))}
}
module.exports={approved,responseHash,hash,lenses,schema,empty,goal,situation,all,write,decide,observe,summary};
