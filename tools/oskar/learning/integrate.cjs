'use strict';
// Private sources are inputs on the operator host. Never bundle those sources in this repository.
function once(s,from,to){
 if(s.split(from).length!==2)throw Error('Unerwartete Version an '+from.slice(0,55));
 return s.replace(from,()=>to)
}
function rounds(src){
 src=once(src,'function roundIdeas(r,spec,requestId){','function roundIdeas(r,spec,requestId,complete=false){');
 src=once(src,' return state.discovery.plans.map',' if(complete)return state.discovery.plans;\n return state.discovery.plans.map');
 src=once(src," const permitted=start?",` const L=require('./learning.cjs'),checking=d.op==='roundCheck',voting=d.op==='roundVote',morning=d.op==='roundMorning';
 const permitted=voting?['roundId','idea','vote','revision','day']:start?`);
 src=once(src," const initial=()=>",` const memoryRef=db.doc(base+'/learning/memory'),pointer=db.doc(base+'/learning/morning');
 const readMemory=async tx=>{
  const memory=(await tx.get(memoryRef)).data()||L.blank(binding);
  requireOk(memory.binding===binding&&memory.schema==='learn.1'&&Array.isArray(memory.rows),'Bitte Fundusversion prüfen.');
  return memory
 };
 const sheet=(day)=>db.doc(base+'/morning/'+day);
 const pack=value=>{const body=JSON.stringify(value);requireOk(Buffer.byteLength(body)<820000,'Bitte Belege archivieren.');return body};
 const initial=()=>`);
 src=once(src,' const state=k=>db.runTransaction',` const state=(k,day=null)=>db.runTransaction`);
 src=once(src,'  const selected=k||p.latest;',`  const m=await readMemory(tx);
  const marker=(await tx.get(pointer)).data();
  const ready=marker?.binding===binding&&marker.owner===uid&&/^\\d{4}-\\d{2}-\\d{2}$/.test(marker.day);
  if(morning&&!day){requireOk(ready);day=marker.day;k=marker.roundId}
  const selected=k||p.latest;`);
 src=once(src,`  }
  return {role:'admin',priorUnresolved,`,`   if(day){
    const sh=(await tx.get(sheet(day))).data();
    requireOk(sh?.owner===uid&&sh.binding===binding&&sh.status==='done'&&sh.roundId===selected);
    round.lab=L.view(JSON.parse(sh.lab),m);round.day=day
   }else if(v.lab&&v.labBinding===binding)round.lab=L.view(JSON.parse(v.lab),m)
  }
  return {role:'admin',memory:L.history(m),morning:ready?marker.day:null,priorUnresolved,`);
 src=once(src,' if(!start&&!recover)return state(d.roundId);',` async function evaluate(k){
  // Read only the saved immutable final message, even for an old completed round.
  const source=await db.runTransaction(async tx=>{
   await admin(tx);
   const v=(await tx.get(record(k))).data();owned(v,k);
   requireOk(v.status==='done');
   if(v.lab){requireOk(v.labBinding===binding,'Bitte Fundusversion prüfen.');return null}
   const snap=(await tx.get(evidence(k))).data();
   requireOk(snap?.scope===firstOskarScope&&hash(snap.body)===snap.hash);
   const response=JSON.parse(snap.body);
   return {digest:snap.hash,origin:response.responseHash||snap.hash,revision:v.revision,
    plans:roundIdeas(response,roundSpec(),k,true),memory:await readMemory(tx)}
  });
  if(!source)return;
  const lab=pack(L.start(GC,source.plans,source.memory,k,source.origin));
  await db.runTransaction(async tx=>{
   await admin(tx);
   const v=(await tx.get(record(k))).data();owned(v,k);
   if(v.lab)return;
   const snap=(await tx.get(evidence(k))).data(),m=await readMemory(tx);
   requireOk(v.revision===source.revision&&v.status==='done'&&snap?.hash===source.digest&&m.revision===source.memory.revision);
   tx.update(record(k),{lab,labBinding:binding})
  })
 }
 if(checking){requireOk(id(d.roundId));await evaluate(d.roundId);return state(d.roundId)}
 if(voting){
  requireOk(id(d.roundId)&&typeof d.revision==='string'&&typeof d.idea==='string'&&typeof d.vote==='string');
  requireOk(d.day===undefined||typeof d.day==='string'&&/^\\d{4}-\\d{2}-\\d{2}$/.test(d.day));
  const k=d.roundId;
  await db.runTransaction(async tx=>{
   await admin(tx);
   const v=(await tx.get(record(k))).data();owned(v,k);
   requireOk(v.status==='done'&&v.labBinding===binding);
   const target=d.day?sheet(d.day):record(k),row=d.day?(await tx.get(target)).data():v;
   if(d.day)requireOk(row?.owner===uid&&row.binding===binding&&row.status==='done'&&row.roundId===k);
   const lab=JSON.parse(row.lab),m=await readMemory(tx);
   try{L.decide(GC,lab,m,d)}catch{requireOk(false,'Bitte Auswahl und Belege neu prüfen.','failed-precondition')}
   const body=pack(lab);pack(m);
   tx.update(target,{lab:body});tx.set(memoryRef,m)
  });
  return state(k,d.day)
 }
 if(!start&&!recover)return state(d.roundId);`);
 src=once(src,'  tx.update(ref,changes);\n });\n return state(key);',`  tx.update(ref,changes);
 });
 // Learning has its own resumable operation. No model retry on a failed check.
 try{await evaluate(key)}catch{/* UI offers roundCheck if appropriate. */}
 return state(key);`);
 return src
}
function service(src,original){
 const updated=rounds(original);
 src=once(src,original,updated);
 // Extend only the existing round dispatch, never the paid allow-list.
 const action=/(['"])(?:roundState|roundStart|roundRecover)\1\s*,\s*(['"])(?:roundState|roundStart|roundRecover)\2\s*,\s*(['"])(?:roundState|roundStart|roundRecover)\3/g;
 const found=src.match(action);
 if(!found?.length||!found.every(entry=>['roundState','roundStart','roundRecover'].every(key=>entry.includes(key))))throw Error('Admin-Router prüfen.');
 src=src.replace(action,m=>m+",'roundCheck','roundVote','roundMorning'");
 return once(src,"'./studio-core.cjs',","'./learning.cjs','./transfer.cjs','./scorecard.cjs','./nightly.cjs','./studio-core.cjs',")
}
function workspace(src,ui){
 const admin=src.indexOf('function installOskar(');
 const a=src.indexOf('    async function load(',admin),b=src.indexOf('    function closeStudio(',a);
 if(admin<0||a<0||b<=a||!src.slice(a,b).includes('roundStart')||!src.slice(a,b).includes('roundRecover'))throw Error('Admin-Einstieg prüfen.');
 return src.slice(0,a)+ui+'\n'+src.slice(b)
}
module.exports={rounds,workspace,service};
