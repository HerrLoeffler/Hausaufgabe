import {createOrchestrator} from '../../ai-gateway/lib/orchestrator.js';
import {scope,instruction,version,roles} from './pilot.mjs';

// Trusted dependencies only. No public handler. Approved adapter set already
// scoped by the caller to the synthetic lab. Recheck the selected route in gateway.
export function gatewayCall({policy,store,providers,operationId}){
  if(!/^[a-zA-Z0-9_-]{1,96}$/.test(operationId))throw Error('operation');
  return async({role,route,payload,signal})=>{
    if(!roles.includes(role)||!Array.isArray(payload)||!payload.length||payload.length>6)throw Error('plan');
    const chosen=providers.filter(p=>p.id===route.provider);
    if(chosen.length!==1)throw Error('provider');
    const engine=createOrchestrator({loadPolicy:async()=>policy,store,providers:chosen,
      disabledRoutes:()=>policy.profiles.find(p=>p.id===role).routes.filter(r=>r.id!==route.id).map(r=>r.id),
      validators:{[version]:out=>{
        if(typeof out.text!=='string'||out.text.length>4096)return false;
        let a;try{a=JSON.parse(out.text)}catch{return false}
        return Array.isArray(a)&&a.length<=6&&a.every(x=>Number.isInteger(x?.i)&&payload.some(p=>p.i===x.i));
      }}});
    const result=await engine.generate({operationId:operationId+'-'+role,profileId:role,scopeDigest:scope(role),
      system:instruction(role),messages:[{role:'user',content:JSON.stringify(payload)}]},{signal});
    if(result.routing.routeId!==route.id||result.model!==route.model||!result.routing.accountingRecorded)throw Error('receipt');
    return JSON.parse(result.text);
  };
}
