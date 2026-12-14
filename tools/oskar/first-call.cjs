// Included in the versioned studio-service module. A bare laboratory allowance is
// insufficient to authorize the first Oskar call. Recompute the route on every write.
const firstOskarScope='b482fe90fe1345328d0c77c984cb5d9710e6a250d316cc1d3d67b7f4dd73f35a';
function matchesOskar(plan) {
 return plan?.spec?.mode==='team' && plan.spec.role==='oskar' &&
   plan.spec.scope===firstOskarScope && plan.spec.body.model==='gpt-6.3-astra';
}
async function readOskarRoute({db,tx,uid,c,journal}) {
 try {
  const request=journal.before({action:'trainingStudio',op:'generateTen',rev:0,brief:'',confirm:true});
  const plan=crew.labPlan('generateTen',uid,request);
  if(!matchesOskar(plan))return 'configuration';
  if(plan.amount+c.spent>c.limit)return 'limit';
  // Read the same ledger as the final transaction. This short-lived plan is
  // discarded. The only reachable real transaction method is get.
  const snapshot={get:ref=>tx.get(ref),set(){},create(){}};
  await crew.admitLab(plan,db,snapshot);
  return 'ready';
 } catch(e) {
  if(e.code==='BUDGET_EXHAUSTED')return 'limit';
  if(e.code==='OPERATION_ALREADY_CLAIMED')return 'recorded';
  return 'configuration';
 }
}
