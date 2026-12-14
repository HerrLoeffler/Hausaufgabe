'use strict';
const fs=require('node:fs');
const {createPublicKey}=require('node:crypto');
const {readSignedPolicy,digest,chooseRoutes,int,fail,id}=require('../../ai-gateway/lib/routing-policy.js');
const {priceUsage,reserveForRoute}=require('../../ai-gateway/lib/routing-cost.js');
const {createRoutingStore}=require('../../ai-gateway/lib/routing-store.js');
const {build,select,stage}=require('./roles.cjs');
const {send,decode}=require('./responses.cjs');

const issued=new WeakSet();
function freeze(obj){
  if(obj&&typeof obj==='object'&&!Object.isFrozen(obj)){
    for(const v of Object.values(obj))freeze(v);
    Object.freeze(obj);
  }
  return obj;
}
function approve({ctx,req,mode='team',uid,policy}){
  if(!select(ctx)||!policy||!id(uid))return null;
  const spec=build(ctx,req,mode);
  const key=spec.profileId+'-'+spec.scope.slice(0,20);
  // Only an exact, pre-reviewed synthetic body can reach the new provider route.
  const grant=policy.profiles.find(p=>p.id===key);
  if(!grant||grant.actorHash!==digest(uid))return null;
  const {profile:p,routes:[route]}=chooseRoutes(policy,key,spec.scope,{availableProviders:['openai']});
  if(p.bucket!=='evaluation'||policy.currency!=='USD'||p.dataPolicyId!=='synthetic-only'||p.job!=='crew-'+spec.role||
    p.maxCalls!==1||p.routes.length!==1||p.promptDigest!==spec.prompt||p.validatorVersion!=='crew-v1'||
    p.maxInputBytes<spec.bytes||p.maxOutputTokens!==spec.body.max_output_tokens||route.model!==spec.body.model||
    !route.price.input||!route.price.output||route.evidenceId==='simulation'||!id(p.limitEvidence)||
    p.aggregateUsageVerified!==true||!int(p.reservationMicros,1)||
    p.reservationMicros<reserveForRoute(route,spec.bytes,p.maxOutputTokens))fail('CREW_UNQUALIFIED');
  const prepared=freeze({spec,profile:p,route,policy,amount:p.reservationMicros,operationId:digest(['crew-v1',uid,key,spec.scope])});
  issued.add(prepared);
  return prepared;
}
function configured({ctx,req,uid,mode='team'},env=process.env){
  if(env.GCLOUD_PROJECT!==stage||env.GC_CREW_TEAM!=='synthetic-only'||ctx?.project!==env.GCLOUD_PROJECT||
     !select(ctx)||!env.GC_CREW_ROLES?.split(',').includes(ctx.role)||env.GC_CREW_ACTOR_HASH!==digest(uid||''))return null;
  const pub=createPublicKey(fs.readFileSync(env.GC_ROUTING_PUBLIC_KEY_FILE));
  const policy=readSignedPolicy(JSON.parse(fs.readFileSync(env.GC_CREW_POLICY_FILE,'utf8')),pub);
  return approve({ctx,req,uid,policy,mode});
}
function costOf(spec,route,r){
  const u=r?.usage;
  if(r?.model!==spec.body.model||r?.service_tier!=='default'||!int(u?.input_tokens,1)||!int(u.output_tokens)||
      !int(u.total_tokens,1)||u.total_tokens!==u.input_tokens+u.output_tokens||
      (u.input_tokens_details?.cache_write_tokens??0)!==0)return null;
  return priceUsage('openai',u,route.price);
}
async function perform(plan,{client,store,signal,db,onSettled}){
  if(!issued.has(plan))fail('CREW_UNQUALIFIED');
  const {spec,operationId,profile,route,policy,amount}=plan;
  const ledger=store||createRoutingStore(db);
  const started=Date.now();
  const expires=Math.min(route.expiresAt,route.price.expiresAt,policy.expiresAt);
  const time=Math.min(profile.deadlineMs,expires-started);
  if(time<100||signal?.aborted)fail('CREW_EXPIRED');
  await ledger.reserve({operationId,fingerprint:spec.scope,policyId:policy.id,profileId:profile.id,
    bucket:'evaluation',currency:policy.currency,amount,calls:1,budget:policy.budgets.evaluation,now:started});
  const receipt={job:profile.job,scopeDigest:spec.scope,model:route.model,priceId:route.price.id,
    actualMicros:null,outcome:'unresolved',durationMs:0,team:{mode:spec.mode,spawns:0,finished:0,delegated:false}};
  const controller=new AbortController();
  const limit=signal?AbortSignal.any([signal,controller.signal]):controller.signal;
  const timer=setTimeout(()=>controller.abort(),Math.max(1,started+time-Date.now()));
  let clean,error;
  try{
    if(limit.aborted||Date.now()>=started+time){receipt.actualMicros=0;fail('CREW_EXPIRED')}
    const aborted=new Promise((_,reject)=>limit.addEventListener('abort',()=>reject(Error('CREW_TIMEOUT')),{once:true}));
    const r=await Promise.race([send(spec,client,limit),aborted]);
    const used=costOf(spec,route,r);
    receipt.actualMicros=used;
    if(id(r?.id))receipt.responseId=r.id;
    if(used===null||used>amount||r.usage.output_tokens>spec.body.max_output_tokens)fail('CREW_COST');
    const {input_tokens,output_tokens,total_tokens}=r.usage;
    receipt.tokens={input_tokens,output_tokens,total_tokens};
    const {data,...observed}=decode(spec,r);
    receipt.team={...observed,mode:spec.mode};
    receipt.outcome='received';
    clean={data,team:receipt.team,model:route.model,costMicros:used,id:receipt.responseId||'',
      usage:{...receipt.tokens,providerRequests:[{responseId:receipt.responseId||'',model:route.model,phase:spec.profileId,durationMs:Date.now()-started}]}};
  }catch(e){
    if(receipt.actualMicros!==null)receipt.outcome='rejected';
    error=limit.aborted?'CREW_TIMEOUT':/^CREW_[A-Z_]+$/.test(e?.message)?e.message:'CREW_UNRESOLVED';
  }finally{
    clearTimeout(timer);
    receipt.durationMs=Date.now()-started;
    try{await ledger.settle(operationId,receipt)}catch{fail('CREW_ACCOUNTING')}
  }
  onSettled?.(receipt);
  if(error)fail(error);
  return clean;
}
async function run(params){
  const plan=approve(params);
  return plan?perform(plan,params):null;
}
module.exports={approve,configured,perform,run};
