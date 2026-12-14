// Run from the gateway checkout. Inputs remain read-only. No network, deploy or config mutation.
import {mkdirSync,cpSync,readFileSync,writeFileSync,existsSync} from 'node:fs';
import {resolve,join,relative} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const here=fileURLToPath(new URL('../..',import.meta.url));
const [remy,wilma,out]=process.argv.slice(2).map(p=>resolve(p));
if(!out||existsSync(out)||[remy,wilma].some(p=>out.startsWith(p+'/')))throw Error('Use two source roots and a new output directory');
function read(root,file,expected){
 const bytes=readFileSync(join(root,file));
 if(createHash('sha256').update(bytes).digest('hex')!==expected)throw Error('Reconcile active source before building '+file);
 return bytes.toString();
}
function edit(source,start,insert){
 if(source.split(start).length!==2)throw Error('Unmatched anchor '+start);
 return source.replace(start,()=>insert);
}
let worker=read(remy,'index.js','475a7b282684abbab1d310cd6c0a561bc45301265068b9086b4d9e6969f25456');
let core=read(wilma,'lib/wilma/core.mjs','1511673c92fd73101bce74c3b671ad73310be0a37d1d61dff8f58fe00c3a9dce');
let runtime=read(wilma,'lib/wilma/runtime.mjs','10b81ec5d52415756ccf701ea39ff30d837771d4d2b63deca4f00384479076be');
read(wilma,'lib/wilma/essay-criterion.mjs','473963ce28ab4b08328e490e2765e54c20998aac91bb73e6e6ee723eb921aa96');
read(wilma,'lib/wilma/essay-criterion-contract.mjs','c570f3268b1bed18a158a89e2c5923646a392b1cfc2bde6c190345c5a2a6a775');
worker=edit(worker,'    const response = await generateTestForUser(uid, { ...job.input, materials: job.materials,',`    const poolResult = process.env.GCLOUD_PROJECT === "gradecrew-staging-2026" && process.env.GC_REMY_POOL_UID_SHA256
      ? await (await import("./tools/assessment-pilot/remy.mjs")).workerHook({db,job,jobId,uid,validate:validateTest,consume:consumeQuota})
      : null;
    const response = poolResult?.response ?? await generateTestForUser(uid, { ...job.input, materials: job.materials,`);
worker=edit(worker,'    const readyPatch = { generationStatus: "ready"',`    if (poolResult) await poolResult.bindQuiz(quiz.code);
    const readyPatch = { generationStatus: "ready"`);
core=edit(core,'createReviewService({projectId,','createReviewService({secondReview=null,projectId,');
core=edit(core,'  const freshDirect=receipt=>',`  const enrich=async receipt=>{
    if(!rubricEssay||projectId!=='gradecrew-staging-2026'||!secondReview||hint||data.criteria||originalContext.blocks?.length||originalContext.parent)return receipt;
    await assertResultAccess();
    let extra;
    try{extra=await secondReview({receipt,contexts:essayContexts,assignment:q.text,uid,project:projectId})}
    catch{return {...receipt,answers:receipt.answers.map(a=>({...a,status:a.status==='ungradable'?a.status:'uncertain',reason:'Zweitprüfung offen. Lehrkraft entscheidet.'}))}}
    await assertResultAccess();
    return extra;
  };
  const freshDirect=receipt=>`);
core=edit(core,')return freshDirect(cached);',')return enrich(freshDirect(cached));');
core=edit(core,'   memory.set(fingerprint,receipt);\n   return receipt;','   memory.set(fingerprint,receipt);\n   return enrich(receipt);');
runtime=edit(runtime,'createTeacherWilmaRuntime({projectId,','createTeacherWilmaRuntime({assessmentGateway=null,projectId,');
runtime=edit(runtime,'const review=createReviewService({projectId,',`const review=createReviewService({projectId,
    secondReview:projectId==='gradecrew-staging-2026'&&process.env.GC_WILMA_SECOND_UID_SHA256?async args=>{
      const storage=await import('../../tools/assessment-pilot/storage.mjs');
      if(process.env.GC_WILMA_SECOND_UID_SHA256!==storage.hash(args.uid))return args.receipt;
      const module=await import('../../tools/assessment-pilot/wilma.mjs');
      const contract=await import('./essay-criterion.mjs');
      const firstProvider=/^gpt-/.test(args.receipt.model||'')?'openai':null;
      const gateway=assessmentGateway||(await import('../../tools/assessment-pilot/configuration.mjs')).configured(db);
      const read=gateway&&firstProvider?module.independentReader({...gateway,firstProvider}):null;
      return module.attach({...args,firstProvider,read,store:storage.firestore(db),contract});
    }:null,`);
mkdirSync(out);
for(const [name,source] of [['remy',remy],['wilma',wilma]]){
 const dest=join(out,name);
 cpSync(source,dest,{recursive:true,filter:f=>!/(^|\/)node_modules(\/|$)|\/\./.test('/'+relative(source,f))});
 const entries=[...["lib/routing-store.js","lib/config.js","server.js","lib/providers/anthropic.js","lib/providers/gemini.js","lib/providers/openai.js","lib/anthropic-wif.js","lib/google-access-token.js","lib/providers/mistral.js","lib/router.js"].map(f=>'ai-gateway/'+f),'ai-gateway/lib/orchestrator.js','ai-gateway/lib/routing-policy.js','ai-gateway/lib/routing-cost.js',
   'shared/intelligence/quality-gate.mjs','shared/intelligence/context-contract.mjs',
   ...['storage','pilot','configuration',...(name==='remy'?['remy','adapter']:['wilma'])].map(n=>'tools/assessment-pilot/'+n+'.mjs')];
 for(const p of entries){
   if(existsSync(join(dest,p)))throw Error('Cannot overwrite '+p);
   cpSync(join(here,p),join(dest,p));
 }
}
// Match the test VM to the worker's existing import. Assertions stay unchanged.
for(const f of ['automatic-recipe-flow','feedback-learning-flow']){
 const file=join(out,'remy/test',f+'.test.js');
 writeFileSync(file,readFileSync(file,'utf8').replaceAll('vm.createContext({',"vm.createContext({teachingIntent:require('../lib/teaching-intent'),"));
}
writeFileSync(join(out,'remy/index.js'),worker);
writeFileSync(join(out,'wilma/lib/wilma/core.mjs'),core);
writeFileSync(join(out,'wilma/lib/wilma/runtime.mjs'),runtime);
console.log('Staging candidates only. Wilma is a lib overlay. No deployment.');

if(process.argv[5]){
 const web=resolve(process.argv[5]);
 const review=read(web,'essay-criterion-review.mjs','e516378c1f22c3a9e912fcb8e48ce8b07d13ed2d3ac1fe6142f161b0c2e25050');
 const client=read(web,'wilma-review-client.mjs','392fcfa308bab0e355be5acc27a32316b635da45df58a218608815c488b63d87');
 const panel=readFileSync(join(here,'tools/assessment-pilot/criterion-panel.mjs'),'utf8');
 mkdirSync(join(out,'web'));
 writeFileSync(join(out,'web/essay-criterion-review.mjs'),panel+'\n'+edit(review,'</td></tr>`;}).join(', '${secondOpinion(item,c,esc)}</td></tr>`;}).join('));
 writeFileSync(join(out,'web/wilma-review-client.mjs'),edit(client,'Object.assign(row,normalized);',
   "Object.assign(row,normalized);if(row.secondReview?.teacherRequired===true&&row.status==='clear')row.status='uncertain';"));
}
