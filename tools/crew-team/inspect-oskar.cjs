'use strict';
// Private operator diagnostic. Never installed in the lab or exposed as a callable.
// A successful check is not a reservation or an instruction to start an operation.
const path=require('node:path');
const {digest}=require('../../ai-gateway/lib/routing-policy.js');
const {stage,build,claimId}=require('./roles.cjs');
const {labPlan,admitLab}=require('./adapters.cjs');
const expectedBinding='c1239df1f6810e28c4fa3554f08fc8410557256ec5b8244c13ca656713bbc6e8';
const expectedScope='b482fe90fe1345328d0c77c984cb5d9710e6a250d316cc1d3d67b7f4dd73f35a';
const report=result=>({result,reservedByCheck:0,run:false});

async function inspectOskar({db,uid,labDir,env=process.env}){
 if(db?.projectId!==stage||env.GCLOUD_PROJECT!==stage)return report('wrong_project');
 if(!uid||env.GC_CREW_TEAM!=='synthetic-only'||env.GC_CREW_ACTOR_HASH!==digest(uid)||
    !env.GC_CREW_ROLES?.split(',').includes('oskar'))return report('configuration');
 const dir=path.resolve(labDir,'tools/remy-mehrfeld30/training');
 const {binding,handle}=require(path.join(dir,'studio-service.cjs'));
 if(binding!==expectedBinding)return report('version');
 const G=require(path.join(dir,'studio-core.cjs'));
 const {research}=require(path.join(dir,'research.cjs')),{empty}=require(path.join(dir,'evidence.cjs'));
 const op='generateTen';
 const req=research(G,G.memory.defaults(),empty(),{action:'trainingStudio',op,brief:'',rev:0,confirm:true});
 const spec=build({project:stage,role:'oskar',op},req);
 if(spec.scope!==expectedScope)return report('version');
 const key=claimId(uid,spec);
 try{
  return await db.runTransaction(async tx=>{
   // Only the read operations of the real transaction are reachable from the service.
   const get=ref=>tx.get(ref);
   const view={projectId:stage,doc:n=>db.doc(n),collection:n=>db.collection(n),runTransaction:f=>f({get})};
   const v=await handle({db:view,uid,data:{action:'trainingStudio',op:'state'}});
   if(v.role!=='admin')return report('account');
   const previous=await get(db.doc('aiRouting/operations/items/'+digest(key)));
   if(previous.exists){
    const row=previous.data();
    return report(row.fingerprint===spec.scope&&row.state==='settled'&&row.costKnown===true&&
     !row.overReservation?'already_recorded':'reconcile');
   }
   if(v.state.pending||v.allowance.reserved)return report('reconcile');
   if(v.state.rev!==0||v.state.oskar?.last||v.state.discovery||v.state.lastRead||v.state.sources?.length||
      v.allowance.starts||v.allowance.spent)return report('review_history');
   const b=v.allowance;
   if(!b.enabled)return report('lab_configuration');
   let plan;
   try{plan=labPlan(op,uid,req,env)}catch{return report('configuration')}
   if(!plan||plan.operationId!==key)return report('configuration');
   if(b.spent+plan.amount>b.limit)return report('lab_limit');
   // Exercise the same admission code with discarded writes. No plan leaves this call.
   await admitLab(plan,view,{get,set(){},create(){}});
   return report('checks_passed');
  },{readOnly:true});
 }catch(e){
  if(e.code==='BUDGET_EXHAUSTED')return report('period_limit');
  if(e.code==='PRICE_BOUND_EXCEEDED'||e.code==='OPERATION_ALREADY_CLAIMED')return report('reconcile');
  return report('check_unavailable');
 }
}
module.exports={inspectOskar};
