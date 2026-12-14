'use strict';
const O=require('./evidence.cjs'),R=require('./research.cjs');
const manual=['confirmFit','release','revise','withdraw'];
const tracks=['tryIdeas','skipIdea','pupilSubmit','learnTen'];
async function open({tx,db,base,binding,owner,G,state,admin,at}){
 const ref=db.doc(base+'/oskar/progress'),doc=(await tx.get(ref)).data();
 if(doc&&(doc.ownerId!==owner||doc.binding!==binding))throw Error('Stand des Fundus prüfen.');
 const ledger=doc?JSON.parse(doc.body):O.empty();
 const usage=admin?(await tx.get(db.doc(base+'/oskar/usage'))).data():null;
 function save(){
  const body=JSON.stringify(ledger);
  if(Buffer.byteLength(body)>850000)throw Error('Archivierung der Belege erforderlich.');
  tx.set(ref,{body,binding,ownerId:owner,at})
 }
 function enrich(view){
  if(admin&&view.state){
   view.state.oskar={...O.summary(ledger,state,usage?.binding===binding?usage.report:null),
    plan:R.plan(G,state,ledger),studies:ledger.studies||[],last:ledger.last||null}
  }
  return view
 }
 function local(d){
  if(!manual.includes(d.op))return false;
  if(!admin)throw Error('Nur im Adminbereich.');
  if(d.op==='confirmFit')O.observe(G,ledger,state,d,at);
  else O.decide(ledger,d);
  state.rev++;save();return true
 }
 function after(d){
  if(tracks.includes(d.op)){
   O.observe(G,ledger,state,d,at);
   save()
  }
 }
 function before(d){
  if(Buffer.byteLength(JSON.stringify(ledger))>810000)throw Error('Zuerst Belege archivieren.');
  return R.research(G,state,ledger,d)
 }
 function accept(d,x,receipt){
  if(d.op==='investigate')R.study(G,state,ledger,x,receipt,at);
  else{
   G.discovery.accept(state,d,d.op==='generateTen'?R.novel(G,state,ledger,x,d):x,receipt);
   if(d.op==='learnTen')O.observe(G,ledger,state,d,at)
  }
 }
 function finish(d,status,receipt){
  ledger.last={op:d.op,status,receipt,at};
  save()
 }
 return {enrich,local,after,before,accept,finish}
}
module.exports={open,manual};
