'use strict';
// An interrupted handoff can be checked without dispatching a deploy, a callable or a paid retry.
const fs=require('node:fs'),path=require('node:path');
const {createHash}=require('node:crypto');
const {checkReceipt}=require('./receipt-check.cjs');
const project='gradecrew-staging-2026', request='OSKAR-0b9f576c';
const hash=v=>createHash('sha256').update(v).digest('hex');
const assets={
  '/workspace.html':'3c56a7e382c16849e604f6ba81b559f24967267c16a756858ed2d8c6a62bb326',
  '/app.js':'1a962f26cc29db3743b2687f6fcb52b3fea70ad0748ef15700989a7f92538460',
  '/lab-entry.mjs':'e0f49ddc2c2314cfe80455452f8d4a1148b2e9eaf583e9577b3dfd272e58b4d9',
  '/remy-labor/pilot.mjs':'2260a7d5c97e722fd66dde63a8c98dcbe9c0172dec8591e48828cbe6cbd17ce8'
};
const knownBefore={
  '/lab-entry.mjs':'064d9f75d1cfb1945a6a1503ff395af13a2b9efbf2ac813fb74937db66688abb',
  '/remy-labor/pilot.mjs':'ac0795b46058ce5403d5faa4a5c89a3a675888fed4a4598edf3269a72da3b7cd'
};
const services=['remyMehrfeld30Review','processAiTestJob'];
const assetHash=(plan,name)=>plan.changes[name].raw;
async function hosting(plan) {
  const expectedFiles={...assets,'/app.js':plan.appSha256 || assets['/app.js'],
    '/lab-entry.mjs':assetHash(plan,'/lab-entry.mjs')};
  return Object.fromEntries(await Promise.all(Object.entries(expectedFiles).map(async ([name,expected])=>{
    try {
      const r=await fetch('https://'+project+'.web.app'+name,{method:'GET',cache:'no-store',
        credentials:'omit',redirect:'error',signal:AbortSignal.timeout(10000)});
      if(!r.ok||r.status!==200) return [name,'unavailable'];
      const actual=hash(new Uint8Array(await r.arrayBuffer()));
      return [name,actual===expected?'match':actual===knownBefore[name]?'previous':'different'];
    } catch { return [name,'unavailable']; }
  })));
}
function auditBundle(dir){
  const read=name=>fs.readFileSync(path.join(dir,name));
  const file=read('composition.json');
  const verifiedPlans=[
    'c064a60a4a0137b4dde28cba5c116cdc24e17180eee4a58566589d2452840700',
    '9f57a6735ec6325cba734e0aff14ff828959fad0d0e673bb6e86ad1dab089a71',
    'aa9722a2fef1b4019938a057300ec5d03ead2914fcb12e41a0d1d511a6d5a330',
    '0dba9fb8975c72d76aee40d558c1c6866370c8c5ed88820aefcf833a6f4eb5f5'
  ];
  if(!verifiedPlans.includes(hash(file))) throw Error('composition');
  const plan=JSON.parse(file);
  if(plan.request!==request||plan.execute!==false||plan.budgetChange!==0) throw Error('request');
  for(const name of services) if(hash(read(name+'.private.zip'))!==plan.services[name].archive) throw Error('service');
  for(const name of Object.keys(knownBefore)) if(hash(read('hosting'+name))!==assetHash(plan,name)) throw Error('entry');
  return plan;
}
function serviceStatus(r,name,plan){
  if(!r) return 'unavailable';
  const s=r.summary,e=r.effective;
  if(r.project!==project||r.n!==name||s?.project!==project||s.n!==name||s.ok!==true||s.state!=='ACTIVE'||
     s.ready!==true||s.sameSource!==true||e?.sameEntireZip!==true||!s.generation||s.generation!==e.generation||
     !s.size||s.size!==e.bytes||!s.sha256||s.sha256!==e.sha256||
     !s.revision?.startsWith(name.toLowerCase()+'-')||s.traffic?.length!==1||
     s.traffic[0]?.[0]!==s.revision||s.traffic[0]?.[1]!==100) return 'inconclusive';
  const service=plan.services[name];
  return s.sha256===service.archive?'match':s.sha256===service.source?'previous':'different';
}
// Supply freshly observed operator receipts. A previous local archive is not live evidence.
// Existing billing is read independently of hosting to cover a successful charge followed by rollback.
async function reconcile({dir,revisions={},account}){
  const result={request,execute:false,modelCalls:0};
  let plan;
  try { plan=auditBundle(dir); } catch {return {...result,status:'package_mismatch'};}
  result.receipt=account?await checkReceipt({...account,releaseBinding:plan.binding}):{status:'not_checked',matched:false};
  result.assets=await hosting(plan);
  result.services=Object.fromEntries(services.map(name=>[name,serviceStatus(revisions[name],name,plan)]));
  const ready=group=>Object.values(group).every(value=>value==='match');
  result.status=!ready(result.assets)?'check_hosting':!ready(result.services)?'check_services':
    !result.receipt.matched?'check_operation':result.receipt.status;
  return result;
}
module.exports={reconcile,auditBundle};
if(require.main===module){
  const [, ,dir,receipts]=process.argv;
  const revisions={};
  if(receipts) for(const name of services){
    try { revisions[name]=JSON.parse(fs.readFileSync(path.join(receipts,name+'-verified.json'),'utf8')); }
    catch { revisions[name]=null; }
  }
  reconcile({dir,revisions}).then(report=>{
    console.log(JSON.stringify(report));
    if(['package_mismatch','check_hosting','check_services'].includes(report.status)) process.exitCode=2;
  });
}
