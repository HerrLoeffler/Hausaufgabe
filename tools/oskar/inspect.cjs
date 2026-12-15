'use strict';
// The same read-only handler that gates the admin button. No second route implementation.
const path=require('node:path');
const {auditBundle}=require('./staging-check.cjs');
const project='gradecrew-staging-2026';

async function inspectFirst({dir,db,uid,labDir}) {
  const reply=result=>({result,modelCalls:0,reservedByCheck:0,run:false});
  if (db?.projectId!==project || process.env.GCLOUD_PROJECT!==project) return reply('wrong_project');
  if (typeof uid!=='string' || !/^[A-Za-z0-9_-]{1,128}$/.test(uid)) return reply('account');
  try {
    const plan=auditBundle(dir);
    const {binding,handle}=require(path.resolve(labDir,'tools/remy-mehrfeld30/training/studio-service.cjs'));
    if (binding!==plan.binding || !plan.originalServiceManifest) return reply('version');
    const view={projectId:project,doc:name=>db.doc(name),collection:name=>db.collection(name),
      runTransaction:work=>db.runTransaction(tx=>work({get:ref=>tx.get(ref)}),{readOnly:true})};
    const v=await handle({db:view,uid,data:{action:'trainingStudio',op:'state'}});
    if(v.role!=='admin')return reply('account');
    const s=v.state,a=v.allowance;
    if(s.pending||a?.reserved)return reply('reconcile');
    if(s.rev||s.discovery||s.lastRead||s.sources?.length||s.oskar?.last||a?.starts||a?.spent)
      return reply('review_history');
    if(a?.enabled!==true)return reply('lab_configuration');
    return reply(({ready:'checks_passed',recorded:'reconcile',limit:'limit',version:'version'})[a.oskarRoute]||'configuration');
  } catch {return reply('check_unavailable');}
}
module.exports={inspectFirst};
