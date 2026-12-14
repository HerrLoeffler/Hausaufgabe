'use strict';
const {generateKeyPairSync,sign}=require('node:crypto');
const {digest,readSignedPolicy}=require('../../ai-gateway/lib/routing-policy.js');
const {build}=require('./roles.cjs');
const {job,source,answer}=require('./fixtures.cjs');
const {createRoutingStore}=require('../../ai-gateway/lib/routing-store.js');
const actor='test-teacher';
function policyFor(spec,edit=()=>{}){
  const {privateKey,publicKey}=generateKeyPairSync('ed25519'),now=Date.now(),expiresAt=now+120000;
  const astra=spec.body.model==='gpt-6.3-astra';
  const route={id:'reviewed-route',provider:'openai',model:spec.body.model,dataPolicyId:'synthetic-only',scopeDigest:spec.scope,
    validatorVersion:'crew-v1',evidenceId:'local-contract-test',evidenceDigest:digest('technical-test'),qualityEligible:true,enabled:true,
    expiresAt,forecastMicros:30000,price:{...(astra?
      {input:8000000,output:40000000,cacheRead:400000,cacheWrite:10000000}:
      {input:2000000,output:10000000,cacheRead:100000,cacheWrite:2500000}),id:'test',currency:'USD',expiresAt}};
  const profile={id:spec.profileId+'-'+spec.scope.slice(0,20),job:'crew-'+spec.role,dataPolicyId:'synthetic-only',bucket:'evaluation',modality:'text',
    scopeDigest:spec.scope,promptDigest:spec.prompt,validatorVersion:'crew-v1',maxCalls:1,maxInputBytes:100000,
    maxOutputTokens:spec.body.max_output_tokens,deadlineMs:1000,baselineRouteId:route.id,routes:[route],
    actorHash:digest(actor),reservationMicros:astra?480000:300000,aggregateUsageVerified:true,limitEvidence:'test-limit'};
  const data={id:'local-test',version:1,issuedAt:now,expiresAt,currency:'USD',profiles:[profile],
    budgets:{evaluation:{dailyMicros:500000,monthlyMicros:500000,dailyCalls:25},production:{dailyMicros:0,monthlyMicros:0,dailyCalls:0}}};
  edit(profile,data);
  const payload=JSON.stringify(data),signature=sign(null,Buffer.from(payload),privateKey).toString('base64');
  const envelope={payload,signature};
  return {policy:readSignedPolicy(envelope,publicKey),envelope,publicKey};
}
function database(){
 const rows=new Map();
 function doc(path){return {path,collection:name=>collection(path+'/'+name),get:async()=>({exists:rows.has(path),data:()=>structuredClone(rows.get(path))})}}
 function collection(path){return {doc:id=>doc(path+'/'+id)}}
 let running=Promise.resolve();
 const db={doc,collection,runTransaction:fn=>{
    const run=running.then(async()=>{
      const mutations=[];
      const tx={get:ref=>ref.get(),set:(ref,data)=>mutations.push(()=>rows.set(ref.path,structuredClone(data))),
        create:(ref,data)=>{if(rows.has(ref.path))throw Error('duplicate');tx.set(ref,data)},
        update:(ref,data)=>tx.set(ref,{...rows.get(ref.path),...data})};
      const value=await fn(tx);
      for(const mutate of mutations)mutate();
      return value;
    });
    running=run.catch(()=>{});
    return run;
 }};
 return {db,rows,operations:()=>[...rows.entries()].filter(([k])=>k.startsWith('aiRouting/operations/items/')).map(([,v])=>v)};
}
function fixture({context=job(),req=source(),mode='team',edit,respond=()=>answer(mode==='team')}={}){
 const spec=build(context,req,mode),auth=policyFor(spec,edit);
 const {db,rows,operations}=database(),calls=[];
 const client={responses:{create:async(...args)=>{calls.push(args);return respond(...args)}}};
 return {spec,auth,db,rows,operations,calls,params:{ctx:context,req,mode,uid:actor,policy:auth.policy,client,store:createRoutingStore(db)}};
}
module.exports={actor,policyFor,database,fixture};
