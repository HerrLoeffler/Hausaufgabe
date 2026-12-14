'use strict';
const O=require('./evidence.cjs'),R=require('./research.cjs');
const N=require('./night.cjs');
const manual=['morning','confirmFit','release','revise','withdraw'];
const tracks=['tryIdeas','skipIdea','pupilSubmit','learnTen'];
async function open({tx,db,base,binding,owner,G,state,admin,at}){
 const ref=db.doc(base+'/oskar/progress'),doc=(await tx.get(ref)).data();
 if(doc&&(doc.ownerId!==owner||doc.binding!==binding))throw Error('Stand des Fundus prüfen.');
 const ledger=doc?JSON.parse(doc.body):O.empty();
 const nightly=admin?(await tx.get(db.doc(base+'/oskar/night'))).data():null;
 const night=nightly?.binding===binding?JSON.parse(nightly.body):null;
 const usage=admin?(await tx.get(db.doc(base+'/oskar/usage'))).data():null;
 function save(){
  const body=JSON.stringify(ledger);
  if(Buffer.byteLength(body)>850000)throw Error('Archivierung der Belege erforderlich.');
  tx.set(ref,{body,binding,ownerId:owner,at})
 }
 function enrich(view){
  if(admin&&view.state){
   view.state.oskar={...O.summary(ledger,state,usage?.binding===binding?usage.report:null),
    activity:ledger.activity||null,night:N.summary(night),plan:R.plan(G,state,ledger),studies:ledger.studies||[],last:ledger.last||null}
  }
  return view
 }
 function local(d){
  if(!manual.includes(d.op))return false;
  if(!admin)throw Error('Nur im Adminbereich.');
  if(d.op==='morning'){
   if(!night||d.day!==night.day||night.phase!==4||!Number.isInteger(d.index)||!night.top[d.index]?.report?.ok||!['try','reject','develop'].includes(d.vote)||night.top[d.index].decision)throw Error('Diese Auswahl ist nicht mehr aktuell.');
   const item=night.top[d.index],p=item.p;
   item.decision=d.vote;
   if(d.vote==='reject'){
    
    const temp={...state,discovery:{id:d.requestId,plans:[p],batch:[],selected:-1,skipped:{}}};
    G.discovery.apply(temp,{op:'skipIdea',id:d.requestId,index:0,vote:'Unklar'},d.requestId);
    O.observe(G,ledger,temp,{op:'skipIdea',index:0,requestId:d.requestId,vote:'Zurückgestellt'},at);
    state.lessons=temp.lessons
   }else{
    if(state.discovery?.batch?.length&&!state.discovery.report)throw Error('Zuerst die aktuelle Prüfserie abschließen.');
    G.discovery.retire(state);
    state.discovery={id:d.requestId,origin:'Nacht',plans:[p],brief:'',selected:-1,batch:[],skipped:{},hint:item.report.revision}
   }
   tx.set(db.doc(base+'/oskar/night'),{...nightly,body:JSON.stringify(night)})
  }else if(d.op==='confirmFit')O.observe(G,ledger,state,d,at);
  else O.decide(ledger,d);
  state.rev++;save();return true
 }
 function after(d){
  if(tracks.includes(d.op)){
   // tryIdeas rotates the series id but keeps its parent deck and research request.
   if(d.op==='tryIdeas'&&ledger.researchDeck&&ledger.researchDeck.id===d.id)ledger.researchDeck.id=state.discovery.id;
   O.observe(G,ledger,state,d,at);
   save()
  }
 }
 function before(d){
  if(Buffer.byteLength(JSON.stringify(ledger))>810000)throw Error('Zuerst Belege archivieren.');
  return R.research(G,state,ledger,d)
 }
 function accept(d,x,receipt,req){
  if(d.op==='investigate')R.study(G,state,ledger,x,receipt,at,JSON.parse(req.input[1].content).beobachtung||null);
  else{
   G.discovery.accept(state,d,d.op==='generateTen'?R.novel(G,state,ledger,x,d):x,receipt);
   if(d.op==='generateTen'){
    const study=ledger.studies?.[0],args=JSON.parse(req.input[1].content);
    ledger.researchDeck=study?.receipt?.requestHash&&args.forschung?.hypothese===study.hypothesis
     ?{id:state.discovery.id,studyHash:study.receipt.requestHash,responseHash:study.receipt.responseHash||null}:null
   }
   if(d.op==='learnTen')O.observe(G,ledger,state,d,at)
  }
 }
 function finish(d,status,receipt){
  const activity=ledger.activity||={done:0,rejected:0,identified:0};
  activity[status==='done'?'done':'rejected']++;
  if(receipt?.responseHash)activity.identified++;
  ledger.last={op:d.op,status,receipt,at};
  save()
 }
 return {enrich,local,after,before,accept,finish,lookup:{repeat:R.pending(ledger)?.name||null,serial:ledger.serial,rows:ledger.rows.slice(-6).map(r=>({issue:r.issue||'',kind:r.kind})),studies:[]}}
}
module.exports={open,manual,responseHash:O.responseHash};
