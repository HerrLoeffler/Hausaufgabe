'use strict';

const {writeFile}=require('node:fs/promises');
const {performance}=require('node:perf_hooks');
const {login,PROJECT,UID}=require('../../visual-pilot/access.cjs');

const endpoint='https://europe-west1-gradecrew-staging-2026.cloudfunctions.net/remyMehrfeld30Review';
if(PROJECT!=='gradecrew-staging-2026'||UID!=='gc-visual255-e2e')throw Error('Incorrect isolated test account.');
const call=async data=>{
 const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+await login()},
  body:JSON.stringify({data}),signal:AbortSignal.timeout(85000)});
 const body=await r.json();
 if(!r.ok||body.error)throw Error('Labor HTTP '+r.status+': '+(body.error?.message||'kein Beleg'));
 return body.result;
};
(async()=>{
 const [flag,file]=process.argv.slice(2);
 if(!['--status','--run'].includes(flag)||!file?.startsWith('/tmp/'))throw Error('Use --status or --run and an output path inside /tmp.');
 const start=performance.now();
 let state=await call({action:'trainingQuickStatus'});
 if(flag==='--run'&&state.status!=='finished'){
   for(let i=0;i<4;i+=2){
    const sample=state.batches??[];
    if(sample.some(b=>['uncertain','dispatching'].includes(b.status)))break;
    const indexes=[i,i+1].filter(n=>!sample.length||['pending','receipt-saved'].includes(sample[n]?.status));
    const done=await Promise.allSettled(indexes.map(batchIndex=>call({action:'trainingQuickRun',batchIndex})));
    state=await call({action:'trainingQuickStatus'});
    if(done.some(r=>r.status==='rejected'))break;
   }
 }
 const elapsedMs=Math.round(performance.now()-start);
 const evidence={...state,elapsedMs,observedAt:new Date().toISOString()};
 await writeFile(file,JSON.stringify(evidence,null,2)+'\n',{mode:0o600});
 const rows=(state.batches||[]).flatMap(b=>b.rows||[]);
 const metrics=Object.fromEntries(['machine-pass','route-only','blocked','missing'].map(k=>[k,rows.filter(r=>r.state===k).length]));
 console.log(JSON.stringify({status:state.status,batches:(state.batches||[]).map(b=>b.status),expected:state.expected,metrics,elapsedMs,
  spentMicros:state.spentMicros,reservedMicros:state.reservedMicros}));
})().catch(err=>{console.error(err.message);process.exitCode=1;});
