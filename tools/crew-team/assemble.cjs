'use strict';
// Private, offline staging assembly. Only the changed files listed in the manifest are candidates.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'../..');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const read=f=>fs.readFileSync(f,'utf8');
const service='tools/remy-mehrfeld30/training/studio-service.cjs';
const libFiles=['roles','responses','runtime','adapters'].map(n=>'tools/crew-team/'+n+'.cjs');
const common=[...libFiles,...['routing-policy','routing-cost','routing-store'].map(n=>'ai-gateway/lib/'+n+'.js')];
const pool=[...['storage','pilot','configuration','remy','adapter'].map(n=>'tools/assessment-pilot/'+n+'.mjs'),
 'shared/intelligence/quality-gate.mjs','shared/intelligence/context-contract.mjs',
 ...['server','lib/config','lib/anthropic-wif','lib/google-access-token','lib/orchestrator','lib/router',
   'lib/providers/anthropic','lib/providers/gemini','lib/providers/mistral','lib/providers/openai'].map(n=>'ai-gateway/'+n+'.js')];
function check(value,why){if(!value)throw Error('Reconcile '+why)}
function replace(s,old,insert){
  check(s.split(old).length===2,'anchor '+old.slice(0,60));
  return s.replace(old,()=>insert);
}
function changeLab(s){
 const edit=(a,b)=>{s=replace(s,a,b)};
 edit('const binding=hash([',"const crew=require('../../crew-team/adapters.cjs');\nconst binding=hash(["+
   common.map(f=>JSON.stringify(path.posix.relative(path.posix.dirname(service),f).replace(/^(?!\.)/,'./'))).join(',')+',');
 edit('data:d,secret,transport=sendReserved','data:d,secret,teamClient,transport=sendReserved');
 edit('let req=null,amount=0;', 'let req=null,amount=0,teamPlan=null;');
 edit('    amount=reservationCost(req);',`    if(discovery)teamPlan=crew.labPlan(d.op,uid,req);
    amount=teamPlan?teamPlan.amount:reservationCost(req);`);
 edit('    tx.update(cap,{reserved:amount,starts:c.starts+1});',`    if(teamPlan)await crew.admitLab(teamPlan,db,tx);
    tx.update(cap,{reserved:amount,starts:c.starts+1});`);
 edit('instructions:JSON.stringify(req.input),requestHash:hash(JSON.stringify(req))',
    "instructions:teamPlan?'':JSON.stringify(req.input),requestHash:teamPlan?teamPlan.spec.scope:hash(JSON.stringify(req))");
 edit('return {req,ref,history','return {teamPlan,req,ref,history');
 edit('const {req,ref,history','const {teamPlan,req,ref,history');
 edit('response=await transport(req,secret)',"response=teamPlan?await crew.labResult(teamPlan,{db,client:teamClient,secret,OpenAI:require('openai')}):await transport(req,secret)");
 edit('const u=response?.usage,m=response?.model,model=req.model;',`const u=response?.usage,m=response?.model,model=teamPlan?.spec.body.model||req.model;
   const posted=teamPlan?response?.costMicros:null;`);
 edit('u.output_tokens<=req.max_output_tokens&&usageCost(model,u)<=amount;',
    "u.output_tokens<=(teamPlan?.spec.body.max_output_tokens||req.max_output_tokens)&&(teamPlan?Number.isSafeInteger(posted)&&posted>=0&&posted<=amount:usageCost(model,u)<=amount);");
 edit('const cost=usageCost(model,u);receipt={model:m,','const cost=teamPlan?posted:usageCost(model,u);receipt={...(teamPlan?{team:response.team}:{}),model:m,');
 return s;
}
function changeWorker(s,binding){
 const edit=(a,b)=>{s=replace(s,a,b)};
 edit('OSKAR_BINDING',binding);
 edit('async function structuredResponse({ schema,',`async function structuredResponse({ crewContext, schema,`);
 edit('    return await requestStructured(params => getOpenAI().responses.create(params, { timeout: 180000, maxRetries: 2 }), {',`    const runDraft=crewContext?require('./tools/crew-team/adapters.cjs').draft({...crewContext,getClient:getOpenAI,getDb:getFirestore},requestStructured):requestStructured;
    return await runDraft(params => getOpenAI().responses.create(params, { timeout: 180000, maxRetries: 2 }), {`);
 edit('    const first = await generateTestInBatches(input,',`    let draftModel;
    const first = await generateTestInBatches(input,`);
 edit('      const generated=await structuredResponse({schema:trace?',`      const crew=typeof process!=='undefined'&&process.env.GC_CREW_TEAM==='synthetic-only'?require('./tools/crew-team/adapters.cjs'):null;
      const crewContext=crew?{uid,ctx:crew.remy(input,batch.batchOffset,plan.slots.some(s=>s.recipeId),materials.length>0)}:null;
      const generated=await structuredResponse({crewContext,schema:trace?`);
 edit('      if(trace)tracing.capture(oskar,generated.data);',`      if(generated.team)draftModel=generated.model;
      if(trace)tracing.capture(oskar,generated.data);`);
 const start=s.indexOf('    const usage = { ...first.usage }'),end=s.indexOf('\nexports.generateTest =',start);
 check(start>=0&&end>start,'draft usage');
 // Mixed reviews retain the exact model on each provider request.
 s=s.slice(0,start)+s.slice(start,end).replaceAll('model: TEXT_MODEL','model: draftModel||TEXT_MODEL')+s.slice(end);
 edit('    const response = await generateTestForUser(uid, { ...job.input,',`    const poolResult=process.env.GCLOUD_PROJECT==='gradecrew-staging-2026'&&process.env.GC_REMY_POOL_UID_SHA256
      ?await (await import('./tools/assessment-pilot/remy.mjs')).workerHook({db,job,jobId,uid,validate:validateTest,consume:consumeQuota}):null;
    const response = poolResult?.response ?? await generateTestForUser(uid, { ...job.input,`);
 edit('    const readyPatch = {','    if(poolResult)await poolResult.bindQuiz(quiz.code);\n    const readyPatch = {');
 return s;
}
function changeMain(s){
 const pos=s.indexOf('const reviseWholeTest = onCall');
 check(pos>0,'Emmi');const rest=s.slice(pos);
 const next=replace(rest,'    const { data, usage } = await requestStructured(',`    const crew=typeof process!=='undefined'&&process.env.GC_CREW_TEAM==='synthetic-only'?require('./tools/crew-team/adapters.cjs'):null;
    const runDraft=crew?crew.draft({uid,ctx:crew.emmi(clean),getClient:getOpenAI,getDb:getFirestore},requestStructured):requestStructured;
    const { data, usage, model:editedModel=TEXT_MODEL } = await runDraft(`);
 return s.slice(0,pos)+next.replace('      model: TEXT_MODEL\n    });','      model: editedModel\n    });')
   .replace('        model: TEXT_MODEL,\n        revisionVersion:', '        model: editedModel,\n        revisionVersion:');
}
function assemble(lab,worker,out){
  // A copied directory symlink must never redirect output writes back to the input.
  [lab,worker]=[lab,worker].map(x=>fs.realpathSync(x));
  out=path.resolve(out);
  out=path.join(fs.realpathSync(path.dirname(out)),path.basename(out));
  check(!fs.existsSync(out)&&![lab,worker].some(r=>out===r||out.startsWith(r+path.sep)),'fresh output directory');
  const src=read(path.join(lab,service)),main=read(path.join(worker,'main.js'));
  // Keep the original test fixtures isolated from the updated Oskar service/worker pair.
  const current=sha(src)==='c1beca146b1a25561aed6fd5cdb886341de756a6d04504229ba83d50b71128ef';
  check(current||['7b70950c256adb6b32d7cc7eade8da671f466c71b278d0b176b99ff2f8394748','3e3d838e3dc47294bb9bcf9e23add730ffbbd7055fec144c2010483c75902446'].includes(sha(src)),'Oskar handler');
  check(sha(main)==='f38a6667a35a3926454d6a0eb8e082edf1d4aa75e1aa2b37aab32e7f33bea023','Emmi entry');
  const old=require(path.join(lab,service)).binding;
  const before=read(path.join(worker,'index.js'));
  const normalized=replace(before,old,'OSKAR_BINDING');
  const known=new Map([
    ['b137495612de894fa1fb69bf558a0e2f90b5c038f4be8ca560f2ea6cc0e2726d','24e7b8f8fa0e34e4b83e0c1042c0543a2aaedb248732b9df6ae9f1a802b41d23'],
    ['0e633d603693a870d502d70ca9cac0bf21e1e43a184fd15de5d7eea74f87c3d7','d4223b1db39a99e425614d17bc64eb88d5aa32c8d696b194ccffa1fdb9151383']
  ]);
  if(current)check(known.has(old),'Oskar version');
  check(sha(normalized)===(current?known.get(old):'b0efd261c4729c9588d93d930666012c169673968ccc4c0a669bda24eacb6cbf'),'Remy handler');
  const manifest={project:'gradecrew-staging-2026',priorBinding:old,changed:{},before:{[service]:sha(src),'main.js':sha(main),'index.js':sha(before)}};
  fs.mkdirSync(out,{mode:0o700});
  function put(dir,name,body){
    const target=path.join(out,dir,name);
    fs.mkdirSync(path.dirname(target),{recursive:true});
    fs.writeFileSync(target,body);manifest.changed[dir+'/'+name]=sha(body);
  }
  for(const [dir,from,files] of [['oskar',lab,common],['remy',worker,[...common,...pool]]]){
    fs.cpSync(from,path.join(out,dir),{recursive:true,filter:f=>{
      if(path.relative(from,f).split(path.sep).some(p=>p.startsWith('.')||p==='node_modules'))return false;
      check(!fs.lstatSync(f).isSymbolicLink(),'source link');
      return true;
    }});
    for(const f of files){
      check(!fs.existsSync(path.join(out,dir,f)),'preexisting file '+f);
      put(dir,f,fs.readFileSync(path.join(root,f)));
    }
  }
  if(current){
    const html=path.join(path.dirname(service),'studio.html');
    put('oskar',html,replace(read(path.join(lab,html)),"add(api,'p','',message);",`add(api,'p','',message);
 if(v?.team?.mode==='team'){
  const count=v.team.finished;
  const note=v.team.delegated&&Number.isInteger(count)&&count>0?
   'Oskars Team · '+count+(count===1?' bestätigte Teilantwort':' bestätigte Teilantworten'):
   'Keine bestätigte Teilantwort. Der Entwurf zählt nicht als Teamleistung.';
  add(api,'p','',note);
 }`));
  }
  put('oskar',service,changeLab(src));
  manifest.binding=require(path.join(out,'oskar',service)).binding;
  check(manifest.binding!==old,'version change');
  put('remy','index.js',changeWorker(normalized,manifest.binding));
  put('remy','main.js',changeMain(main));
  for(const file of [service,'index.js','main.js']){
    const src=path.join(out,file===service?'oskar':'remy',file);
    require('node:child_process').execFileSync(process.execPath,['--check',src]);
  }
  fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
  return manifest;
}
if(require.main===module)console.log(JSON.stringify(assemble(...process.argv.slice(2))));
module.exports={assemble};
