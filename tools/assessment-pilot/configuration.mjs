import {readFileSync} from 'node:fs';
import {createPublicKey} from 'node:crypto';
import {readSignedPolicy} from '../../ai-gateway/lib/routing-policy.js';
import {buildGateway} from '../../ai-gateway/server.js';
import {createRoutingStore} from '../../ai-gateway/lib/routing-store.js';
import {stage} from './storage.mjs';
import {recipes} from './pilot.mjs';

// Explicit opt-in; disabled and unconfigured both resolve to local/manual.
// Do not use the historical automatic runtime, which targets a different project.
export function configured(db,env=process.env){
 if(env.GCLOUD_PROJECT!==stage||env.GC_ASSESSMENT_EVAL!=='synthetic-only')return null;
 try{
   const key=createPublicKey(readFileSync(env.GC_ROUTING_PUBLIC_KEY_FILE));
   const policy=readSignedPolicy(JSON.parse(readFileSync(env.GC_ROUTING_POLICY_FILE,'utf8')),key);
   if(policy.profiles.some(p=>p.bucket!=='evaluation'||p.dataPolicyId!=='synthetic-only'||p.maxCalls!==1||
     p.routes.some(r=>r.evidenceId==='simulation'||!r.price.input||!r.price.output)))return null;
   const providers=buildGateway({env}).providers;
   const approvedCases=new Set((env.GC_SYNTHETIC_ESSAY_DIGESTS||'').split(',').filter(x=>/^[0-9a-f]{64}$/.test(x)));
   // No payment for parameter selection unless explicitly testing a synthetic transport.
   const localRecipes=env.GC_REMY_EVAL_TRANSPORT==='true'?recipes.slice(0,3):recipes;
   return {policy,providers,store:createRoutingStore(db),approvedCases,localRecipes};
 }catch{return null}
}
