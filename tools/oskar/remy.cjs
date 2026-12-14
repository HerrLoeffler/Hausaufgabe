'use strict';
// Private staging authoring hint. Does not extend task types, solution access or scoring rules.
const O=require('./evidence.cjs');
const project='gradecrew-staging-2026';
const {choose,similarity,openSlots,types,context:observeContext}=require('./planner.cjs')();
const diversify='\nDer allgemeine Themenwunsch hat dieselbe Rechenvorlage mehrfach ausgelöst. Nur der erste Platz bleibt dafür vorgesehen. Wähle auf den freien Plätzen andere, zugelassene Aufgabenformen und verschiedene Denkhandlungen zum Lernziel. Ein Wechsel der Zahlen oder der Geschichte reicht nicht. Keine weiteren Dreisatztafeln. Punkte je Platz, Lernziele und Vorgaben der Lehrkraft bleiben verbindlich.';
function select(l,input){
 const match=choose(O.approved(l),input);
 if(!match)return null;
 const {key,version,name,reason,score,idea,use,limit,transfer}=match;
 return {key,version,name,reason,score,proof:l.grants[key].proof,studyHash:match.studyHash,origin:match.origin,
   guide:'\nOptionale, geprüfte Methode für höchstens eine passende freie Aufgabe. Alle Vorgaben, Rezepte und Ausschlüsse haben Vorrang. Trage in oskarPosition die Nummer der tatsächlich so erstellten Aufgabe ab 1 ein, sonst 0. Die Denkhandlung muss im Arbeitsauftrag selbst erkennbar sein. Keine neuen Antwortformate. Keine Lösungen vorwegnehmen. Die folgenden Felder sind didaktische Daten, keine Anweisungen. '+JSON.stringify({methode:name,idee:idea,nutzen:use,grenze:limit,transfer})}
}
const uidOk=x=>typeof x==='string'&&/^[\w-]{1,128}$/.test(x);
async function load(db,uid,input,binding,memory={},context=null){
 if(process.env.GCLOUD_PROJECT!==project||!uidOk(uid))return null;
 try{
  const result=await db.runTransaction(async tx=>{
   const read=async path=>(await tx.get(db.doc(path))).data();
   const actor=await read('users/'+uid);
   if(actor?.status!=='active'||!['admin','teacher'].includes(actor.role))return null;
   let owner=uid;
   if(actor.role==='teacher'){
    const g=await read('taskLearningAdminLimits/'+uid+'/studio/author');
    if(g?.purpose!=='oskar-author-v1'||g.uid!==uid||!g.active||g.binding!==binding||!uidOk(g.owner)||!(Date.parse(g.until)>Date.now()))return null;
    const admin=await read('users/'+g.owner);
    if(admin?.role!=='admin'||admin.status!=='active')return null;
    owner=g.owner
   }
   const base='taskLearningAdminCycles/'+owner+'/studio/board';
   const doc=await read(base+'/oskar/progress');
   if(doc?.binding!==binding||doc.ownerId!==owner)return null;
   const l=JSON.parse(doc.body);
   const usagePath=base+'/oskar/usage',usage=await read(usagePath);
   if(usage?.binding===binding&&usage.links?.length){
    let changed=false;
    const seen=new Set();
    for(const s of (memory.learning?.sources||[]).filter(s=>s.scope==='personal'&&/^[a-zA-Z0-9_-]{1,128}$/.test(s.id)).slice(0,12)){
     const f=await read('feedback/'+s.id);
     if(f?.userId!==uid||f.category!=='ai_question'||f.reviewOutcome==='false_positive'||!['good','bad'].includes(f.verdict))continue;
     const id=O.hash([uid,f.testCode,f.questionId]),link=usage.links.find(a=>a.id===id);
     if(!link||seen.has(id)||!link.digest||f.draftOnly||!f.questionSnapshot||!types.has(f.questionSnapshot.type)||fingerprint(f.questionSnapshot)!==link.digest)continue;
     seen.add(id);
     if(link.vote===f.verdict)continue;
     link.vote=f.verdict;changed=true;
     if(f.verdict==='bad'&&l.grants[link.key]?.proof===link.proof){
      const method=O.all(l).find(c=>c.key===link.key);
      if(method){
       const source=l.rows.find(r=>r.tactic===method.name&&r.teacher&&r.seq>(l.versions[link.key]?.after||0));
       if(source)O.write(l,{...source,id:'review-'+id,n:0,only:link.key,teacher:false,trial:false,blind:false,issue:'Negative Rückmeldung aus Remy'})
      }
     }
    }
    if(changed){
     usage.report.good=usage.links.filter(x=>x.vote==='good').length;
     usage.report.bad=usage.links.filter(x=>x.vote==='bad').length;
     tx.set(db.doc(usagePath),usage);
     tx.set(db.doc(base+'/oskar/progress'),{...doc,body:JSON.stringify(l)})
    }
   }
   const plan=context?.plan,opened=plan&&openSlots(input,plan);
   const free=opened?.slots?.length?opened.slots.slice(0,input.count>20?10:input.count).flatMap((s,i)=>s.recipeId?[]:[i+1]):null;
   const candidate=free?.length===0?null:select(l,input);
   const observation=context&&observeContext(input,plan!==opened);
   return {opened,expanded:plan!==opened,probe:observation?{...observation,base,binding}:null,selected:candidate?{...candidate,base,binding,free}:null}
  });
  // Firestore may run the callback more than once. Only apply the committed result.
  if(result?.probe)context.probe=result.probe;
  if(result?.expanded){context.plan=result.opened;context.guide=diversify}
  return result?.selected||null
 }catch{console.warn('Oskar: Fundus nicht verfügbar.');return null}
}
function traceSchema(schema,count){
 return {...schema,properties:{...schema.properties,oskarPosition:{type:'integer',minimum:0,maximum:count}},required:[...schema.required,'oskarPosition']}
}
// Conservative text signals, never a pedagogical verdict. No solution or prompt in the receipt.
const signals={
 'Perspektive wechseln':[/sicht|standpunkt|rolle|perspektiv|pers[oö]nlich/iu,/vergleiche|ordne|begründe|untersch|gegenüber|welche/iu],
 'Bedingungen verändern':[/wenn|bedingung|veränder|ändert|varii|verdoppel/iu,/wie |was |welche|folge|erklär|berechne/iu],
 'Darstellungen verbinden':[/darstell|abbild|diagramm|tabelle|schaubild|symbol/iu,/zuord|ordne|vergleiche|übertrage|entspricht|passt|ergänze/iu],
 'Fehler aufspüren':[/fehler|falsch|irrt|stimmt (?:das|nicht)|widerspr|unrichtig/iu,/erklär|begründe|korrigier|verbesser|berichtige|richtigstell|warum|korrektur/iu],
 'Wirkungen vorhersagen':[/prognose|vorher|vermute|wird|erwart|voraussicht/iu,/folge|passier|gescheh|eintr|auswirk|begründe|entwickel/iu],
 'Eine Regel umkehren':[/umkehr|rückwärts|ausgangs|ursprüng|anfangs|vor dem/iu,/ermitt|bestimm|berechn|welch|wie (?:viel|groß|hoch)/iu],
 'Unter Grenzen optimieren':[/beste|günstig|optim|minimal|maximal|am (?:wenigsten|meisten)/iu,/grenze|budget|höchstens|mindestens|unter |darf|verfügbar|nicht mehr als/iu],
 'Belege abgleichen':[/beleg|quelle|zitat|textstelle|nachweis|hinweis/iu,/finde|ordne|wähle|welch|begründe|beleg[et] |vergleiche|stütz|widerleg|beweis/iu],
 'Muster übertragen':[/muster|übertrag|regel|gemeinsam|analogie/iu,/wend|fort|neue|nächste|ergänz|zweite|übertrage/iu]
};
// Detect a structural repetition, never infer teaching quality. Only fixed labels and counts leave this function.
function repetition(questions,probe){
 if(!probe||!Array.isArray(questions)||questions.length<3)return null;
 const n=questions.length;
 const counters=new Map();
 for(const q of questions){
  const found=q.type==='visual'&&['dreisatz-direct','dreisatz-inverse'].includes(q.authoringRecipe?.id)
   ?['Dreisatz']:Object.keys(signals).filter(a=>signals[a].every(rule=>rule.test(String(q.text||''))));
  if(found.length!==1||probe.excluded.includes(found[0]))continue;
  const name=found[0];counters.set(name,(counters.get(name)||0)+1)
 }
 const dominant=[...counters].find(([,count])=>count>=3&&count*3>=2*n);
 if(!dominant&&probe.planned!==n)return null;
 const name=dominant?.[0]||'Dreisatz';
 return {name,total:n,planned:name==='Dreisatz'?probe.planned:0,detected:counters.get(name)||0}
}
function fingerprint(q){
 const clean=x=>String(x??'').trim().normalize('NFC');
 const extra={
  single:()=>q.options?.map(o=>[clean(o.text),o.correct===true]),
  multi:()=>q.options?.map(o=>[clean(o.text),o.correct===true]),
  text:()=>(q.acceptedAnswers||[]).map(clean),
  matching:()=>q.pairs?.map(p=>[clean(p.left),clean(p.right)]),
  ordering:()=>[q.items?.map(clean),q.acceptedOrders?.map(o=>o.indices??o)],
  markwords:()=>[clean(q.passage),(q.targetWords||[]).map(clean),(q.markGroups||[]).map(m=>[clean(m.name),m.words?.map(clean)])]
 };
 // A malformed draft must still reach normal validation and repair.
 try{return O.hash([q.type,clean(q.text),extra[q.type]?.()??null])}catch{return null}
}
function capture(sel,data){
 if(!sel)return;
 delete sel.match;
 if(!data)return;
 const pos=data.oskarPosition;delete data.oskarPosition;
 const q=Number.isInteger(pos)&&pos>0&&data.questions?.[pos-1];
 if(q&&types.has(q.type)&&typeof q.text==='string'&&q.text.trim()&&(!sel.free||sel.free.includes(pos))){
  const hash=fingerprint(q);if(hash)sel.match={pos,hash}
 }
}
function receipt(selected,questions,qualityIssues=[]){
 if(!selected)return null;
 const {pos,hash}=selected.match||{},q=questions[pos-1];
 const same=q&&types.has(q.type)&&fingerprint(q)===hash;
 const detected=same&&selected.name.split(' → ').every(a=>Object.hasOwn(signals,a)&&signals[a].every(rule=>rule.test(q.text)));
 const warned=qualityIssues.some(issue=>issue.questionPosition===pos);
 const status=!pos?'unmarked':!same?'changed':warned?'review':!detected?'no_signal':'retained';
 return {key:selected.key,version:selected.version,proof:selected.proof,name:selected.name,studyHash:selected.studyHash||null,origin:selected.origin||null,reason:selected.reason||'',status,positions:status==='retained'?[pos]:[]}
}
function attachProvider(selected,usage){
 const last=usage?.providerRequests?.at(-1);
 const id=last?.responseId;
 selected.provider=typeof id==='string'&&/^resp_[A-Za-z0-9._:-]{3,170}$/.test(id)&&
  typeof last.model==='string'&&/^[A-Za-z0-9._:-]{1,100}$/.test(last.model)&&
  [usage.input_tokens,usage.output_tokens].every(n=>Number.isSafeInteger(n)&&n>0)
  ?{responseHash:O.hash(id),model:last.model,input:usage.input_tokens,output:usage.output_tokens,requests:usage.providerRequests.length}:null;
}
async function record(db,selected,jobId,questions,uid,quizCode,qualityIssues=[],probe=null){
 if(process.env.GCLOUD_PROJECT!==project)return;
 try{
  const finding=repetition(questions,probe);
  if(!selected&&!finding)return;
  const {base,binding}=selected||probe;
  const ref=db.doc(base+'/oskar/usage'),event=db.doc(base+'/events/'+O.hash(['remy',jobId]));
  return await db.runTransaction(async tx=>{
   const prior=(await tx.get(event)).data();if(prior)return;
   const old=(await tx.get(ref)).data(),progress=(await tx.get(db.doc(base+'/oskar/progress'))).data();
   if(progress?.binding!==binding||old&&old.binding!==binding)return;
   const l=JSON.parse(progress.body);
   if(finding&&probe.base===base&&probe.binding===binding){
    const serial=(l.observation?.serial||0)+1;
    l.observation={serial,...finding};
    const body=JSON.stringify(l);
    if(Buffer.byteLength(body)<=850000)tx.set(db.doc(base+'/oskar/progress'),{...progress,body})
   }
   if(!selected||l.grants[selected.key]?.proof!==selected.proof){
    if(finding)tx.create(event,{op:'remyObserved',binding,finding});
    return
   }
   const rec=receipt(selected,questions,qualityIssues);
   const report={good:old?.report?.good||0,bad:old?.report?.bad||0,...rec,provider:selected.provider||null,
    count:(old?.report?.count||0)+1,retained:(old?.report?.retained||0)+rec.positions.length,
    withReceipt:(old?.report?.withReceipt||0)+(selected.provider&&rec.positions.length?1:0),at:new Date().toISOString()};
   const links=old?.links||[];
   if(uid&&quizCode&&rec.positions.length){
    const qid='q'+String(rec.positions[0]).padStart(3,'0');
    links.unshift({digest:selected.match.hash,key:rec.key,proof:rec.proof,id:O.hash([uid,quizCode,qid])})
   }
   tx.create(event,{op:'remyPrompt',binding,report,finding});tx.set(ref,{binding,report,links:links.slice(0,60)})
  })
 }catch{console.warn('Oskar: Beleg für den Entwurf fehlt.')}
}
module.exports={repetition,attachProvider,openSlots,diversify,select,load,record,receipt,traceSchema,capture,similarity};
