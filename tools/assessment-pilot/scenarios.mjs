import {generateKeyPairSync,sign} from 'node:crypto';
import {readSignedPolicy,digest} from '../../ai-gateway/lib/routing-policy.js';
import {makeDraft,scope,roles,version,recipes} from './pilot.mjs';

// Ephemeral test key and invented costs, never export a policy or call a provider.
export function fixture(now=Date.now()){
  const {publicKey,privateKey}=generateKeyPairSync('ed25519');
  const expiresAt=now+60000;
  const zero={dailyMicros:0,monthlyMicros:0,dailyCalls:0};
  const profiles=roles.map((job,index)=>{
    const common={dataPolicyId:'synthetic-only',scopeDigest:scope(job),validatorVersion:version};
    const candidates=index?[['anthropic','claude-sonnet-5-5'],['google','gemini-3.8-flash']]:
      [['openai','gpt-6.3-astra'],['anthropic','claude-fable-5-2']];
    return {...common,id:job,job,promptDigest:digest([job,version]),modality:'text',bucket:'evaluation',
      maxCalls:1,maxInputBytes:8000,maxOutputTokens:1500,deadlineMs:3000,baselineRouteId:candidates[0][0],
      routes:candidates.map(([provider,model],k)=>({...common,provider,id:provider,model,expiresAt,
        evidenceId:'simulation',evidenceDigest:digest('simulation'),qualityEligible:true,enabled:true,
        forecastMicros:k+1,price:{id:'simulation',currency:'EUR',input:0,output:0,cacheRead:0,cacheWrite:0,expiresAt}}))};
  });
  const payload=JSON.stringify({version:1,id:'simulation',currency:'EUR',issuedAt:now,expiresAt,
    profiles,budgets:{production:zero,evaluation:zero}});
  return readSignedPolicy({payload,signature:sign(null,Buffer.from(payload),privateKey).toString('base64')},publicKey,now);
}
export const modes={normal:'Automatische Auswahl',local:'Nur Fundus',conflict:'Uneinigkeit',offline:'Alle APIs offline',
  reroute:'OpenAI offline',partial:'Ungültige Antwort',timeout:'Zweitprüfung hängt',blocked:'Vorlage gesperrt'};
// Deliberately separate solution method: only visible numbers from the fixed public stems.
function solve({i,text}){
  const [a,b]=text.match(/\d+/g).map(Number);
  return Math.round([a*b/100,a*100/b,b*100/a,a*(100-b)/100,a*(100+b)/100,a*(100+b)/100][i]*100)/100;
}
export async function simulate(mode,seed,validate){
  if(!Object.hasOwn(modes,mode))throw Error('unknown mode');
  const available=mode==='offline'?[]:mode==='reroute'?['anthropic','google']:['openai','anthropic','google'];
  return makeDraft({seed,validate,policy:fixture(),available,
    allowLocal:r=>mode==='local'||recipes.indexOf(r)<3,
    blocked:mode==='blocked'?[recipes[3]]:[],timeout:mode==='timeout'?15:1000,
    call:async({role,payload,signal})=>{
      if(role===roles[0])return payload.map(({i})=>({i,seed:mode==='partial'&&i===4?-1:(seed+9)%64}));
      if(mode==='timeout')return new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(Error('timeout'))));
      return payload.map(x=>({i:x.i,answer:solve(x)+(mode==='conflict'&&x.i===3?1:0)}));
    }});
}
