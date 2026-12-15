'use strict';
// A single invocation reserves and settles at most one external request. The scheduler has no retry.
const O=require('./evidence.cjs'),R=require('./research.cjs');
const isoDay=date=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin'}).format(date);
const phases=['Quellen','Recherche','Ideen','Gegenproben','Abgeschlossen'];
function start(day){
 return {day,phase:0,round:0,review:0,ideas:[],tests:[],top:[],discarded:[],sources:[],notes:[],received:0,starts:0,spent:0}
}
function select(G,n){
 // Round robin by task family. Never use frequency of approval as a quality signal.
 const bins=new Map(),picked=[];
 for(const p of n.ideas){
  if(!bins.has(p.kind))bins.set(p.kind,[]);
  bins.get(p.kind).push(p)
 }
 for(let pass=0;pass<20&&picked.length<20;pass++){
  for(const rows of bins.values()){
   if(!rows[pass])continue;
   const p=rows[pass];
   try{
    const t=G.discovery.batch(p,10);
    if(t.variety>=2)picked.push({p,n:t.batch.length,variety:t.variety});
   }catch{n.discarded.push([p.kind,'Varianten unklar'])}
   if(picked.length===20)break
  }
  if(pass>=n.ideas.length)break
 }
 n.tests=picked;n.phase=picked.length?3:4
}
function blind(G,c){
 const main=G.discovery.batch(c.p,10);
 const omit=new Set(main.batch.map(x=>x.i));
 const existing=new Set(main.batch.map(x=>JSON.stringify(G.creative.sample(x.plan,x.i).student)));
 const outside=G.discovery.batch(c.p,20).batch.filter(x=>!omit.has(x.i)&&!existing.has(JSON.stringify(G.creative.sample(x.plan,x.i).student)));
 const a=outside[0],b=outside.find(x=>x.plan.lens!==a.plan.lens&&JSON.stringify(G.creative.sample(x.plan,x.i).key)!==JSON.stringify(G.creative.sample(a.plan,a.i).key));
 if(!a||!b)throw Error('Keine unabhängige Gegenprobe.');
 return {id:'transfer',selected:0,plans:[c.p],brief:'',batch:[a,...main.batch.slice(1,-1),b],variety:main.variety}
}
function proposal(G,n,l){
 const state=G.memory.defaults();
 state.sources=n.sources;state.turn=n.round;
 state.structures=n.ideas.slice(-20).map(G.discovery.ruleKey);
 if(n.phase===1)return R.research(G,state,l,{op:'investigate'});
 if(n.phase===2){
  const copy={...l,studies:n.study?[n.study]:l.studies};
  const req=R.research(G,state,copy,{op:'generateTen',brief:''});
  const data=JSON.parse(req.input[1].content);
  data.forschung.schwerpunktJeIdee=Array.from({length:10},(_,i)=>R.plan(G,{...state,turn:n.round*10+i},l).route);
  if(Buffer.byteLength(JSON.stringify(data))>11500)delete data.fundus;
  req.input[1].content=JSON.stringify(data);
  return G.discovery.fit(req)
 }
 state.discovery=blind(G,n.tests[n.review]);
 return R.research(G,state,l,{op:'learnTen',id:'transfer'})
}
function conclude(n){
 const ok=n.tests.filter(x=>x.report?.ok).sort((a,b)=>Math.min(...b.report.scores)-Math.min(...a.report.scores)||b.variety-a.variety);
 const kinds=new Set();
 n.top=[];
 for(const row of ok){
  if(n.top.length===5)break;
  if(!kinds.has(row.p.kind)){kinds.add(row.p.kind);n.top.push(row)}
 }
 n.phase=4
}
function advance(G,n){
 if(n.phase<=1){n.phase++;return}
 if(n.phase===2){n.round++;if(n.round===10)select(G,n);return}
 if(++n.review===n.tests.length)conclude(n)
}
function accept(G,n,l,x,receipt,at){
 if(n.phase===1){
  const tmp={};R.study(G,{sources:n.sources,turn:n.round},tmp,x,receipt,at);
  n.study=tmp.studies[0];return
 }
 if(n.phase===2){
  if(!Array.isArray(x?.ideas)||x.ideas.length!==10)throw Error('Zehnerauftrag unvollständig');
  n.received+=10;
  const seen=new Set([...l.rows.map(O.situation),...n.ideas.map(O.situation)]);
  for(const row of x.ideas){
   try{
    if(!G.discovery.tracks.includes(row.kind)||!O.lenses.includes(row.lens)||row.steps?.length<2)throw Error();
    const p={...row,note:row.reason};
    G.discovery.inspect(p);
    if(seen.has(O.situation(p))){n.discarded.push([p.kind,'Wiederholung']);continue}
    n.ideas.push(p);seen.add(O.situation(p))
   }catch{n.discarded.push(['Entwurf','Nicht spielbar'])}
  }
  if(G.creative.clean(x.neu,240))n.notes.push(x.neu);
  return
 }
 const row=n.tests[n.review],state=G.memory.defaults();state.discovery=blind(G,row);
 G.discovery.accept(state,{op:'learnTen'},x,receipt);
 row.report=state.discovery.report;
 if(!row.report.ok)n.discarded.push([row.p.kind,row.report.revision])
}
const allowed=(c,uid,binding,now)=>c?.active===true&&c.purpose==='oskar-night-v1'&&c.owner===uid&&c.binding===binding&&Date.parse(c.until)>now.getTime()&&
 [c.limit,c.starts,c.spent,c.maxStarts,c.reserved].every(v=>Number.isSafeInteger(v)&&v>=0)&&!c.reserved&&c.starts<c.maxStarts&&c.maxStarts<=320&&c.limit<=6000000&&c.spent<c.limit;
function summary(n){
 return n?{day:n.day,phase:n.pending?'Abrechnung offen':n.stop||phases[n.phase],total:n.received,valid:n.ideas.length,review:n.review,
  tried:n.tests.length,top:n.top,notes:n.notes,spent:n.spent,starts:n.starts,declined:n.discarded.length,study:n.study||null}:null
}
async function tick({db,owner,binding,G,runner,parse,refresh,secret,now=new Date(),project}){
 if(project!=='gradecrew-staging-2026'||!owner||!/^[-\w]{1,128}$/.test(owner))return 'off';
 const day=isoDay(now),base='taskLearningAdminCycles/'+owner+'/studio/board';
 const ref=db.doc(base+'/oskar/night'),cap=db.doc('taskLearningAdminLimits/'+owner+'/studio/night');
 const active=async tx=>{const a=(await tx.get(db.doc('users/'+owner))).data();return a?.status==='active'&&a.role==='admin'};
 const save=(tx,n)=>{const body=JSON.stringify(n);if(Buffer.byteLength(body)>750000)throw Error('Nachtarchiv voll');tx.set(ref,{body,binding,day})};
 const t=await db.runTransaction(async tx=>{
  const c=(await tx.get(cap)).data();
  if(!allowed(c,owner,binding,now)||!await active(tx))return null;
  const old=(await tx.get(ref)).data(),p=(await tx.get(db.doc(base+'/oskar/progress'))).data();
  if(old&&old.binding!==binding||p&&p.binding!==binding)return null;
  const prior=old&&JSON.parse(old.body);
  if(prior?.pending||prior?.stop||prior?.day!==day&&prior?.phase<4)return null;
  const n=prior?.day===day?prior:start(day);
  if(n.phase===4)return null;
  const ledger=p?JSON.parse(p.body):O.empty();
  const id=O.hash([day,n.phase,n.round,n.review]),event=db.doc(base+'/events/'+id);
  if((await tx.get(event)).exists)return null;
  if(prior&&prior.day!==day)tx.set(db.doc(base+'/oskar/archive-'+prior.day),old);
  if(n.phase===1&&!n.sources.some(s=>s.state==='current'&&s.methods.length)){n.discarded.push(['Recherche','Keine aktuelle Quelle']);advance(G,n);save(tx,n);return null}
  let req;
  try{req=n.phase?proposal(G,n,ledger):null}
  catch{n.discarded.push(['Prüfung','Keine unabhängige Stichprobe']);advance(G,n);save(tx,n);return null}
  const amount=req?runner.reservationCost(req):0;
  if(req&&(Buffer.byteLength(JSON.stringify(req))>16384||!Number.isSafeInteger(amount)||amount<=0||amount+c.spent>c.limit)){
   n.stop='Kosten- oder Umfangsgrenze';save(tx,n);return null
  }
  n.pending=id;
  if(req){n.starts++;tx.update(cap,{reserved:amount,starts:c.starts+1})}
  tx.create(event,{op:'night',day,phase:n.phase,status:'reserved',amount,request:O.hash(req)});
  save(tx,n);return {req,id,amount,event,ledger,c}
 });
 if(!t)return 'idle';
 const {req,id,amount,event,ledger,c}=t;
 let answer;
 try{answer=req?await runner.sendReserved(req,secret):await require('./literature.cjs').update(refresh,ledger,[],runner.getLiterature)}catch{}
 return db.runTransaction(async tx=>{
  const doc=(await tx.get(ref)).data(),n=JSON.parse(doc.body),current=(await tx.get(cap)).data(),ev=(await tx.get(event)).data(),user=await active(tx);
  if(doc.binding!==binding||n.pending!==id||ev?.status!=='reserved')return 'held';
  let receipt=null,status='done';
  if(req){
   const u=answer?.usage,m=answer?.model;
   if(current?.binding!==binding||current.reserved!==amount||current.spent!==c.spent||current.starts!==c.starts+1||
    answer?.service_tier!=='default'||typeof m!=='string'||!(m===req.model||m.startsWith(req.model+'-'))||
    !Number.isSafeInteger(u?.input_tokens)||u.input_tokens<=0||!Number.isSafeInteger(u.output_tokens)||u.output_tokens<0||
    u.output_tokens>req.max_output_tokens||runner.usageCost(req.model,u)>amount){
    tx.update(event,{status:'uncertain'});return 'held'
   }
   const cost=runner.usageCost(req.model,u);
   receipt={model:m,input:u.input_tokens,output:u.output_tokens,cost,requestHash:ev.request,responseHash:O.responseHash(answer)};
   n.spent+=cost;tx.update(cap,{spent:c.spent+cost,reserved:0});
  }
  if(!user||current?.active!==true){n.stop='Pausiert';status='stopped'}
  else try{
   if(req)accept(G,n,ledger,parse(answer),receipt,now.toISOString());
   else n.sources=answer||[]
  }catch{status='rejected';n.discarded.push([phases[n.phase],'Antwort verworfen'])}
  delete n.pending;advance(G,n);save(tx,n);tx.update(event,{status,receipt});return status
 })
}
module.exports={start,select,blind,proposal,accept,advance,tick,summary,allowed};
