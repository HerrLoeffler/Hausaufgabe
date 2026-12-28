'use strict';
// Mounted behind the existing authenticated remyMehrfeld30Review callable.
// Never accepts an owner, an assessment, a role, a prompt or a charge token.
const stage = 'gradecrew-staging-2026';
const shape = (x, ...keys) => !!x && typeof x === 'object' && !Array.isArray(x)
  && keys.length===Object.keys(x).length && keys.every(k=>Object.hasOwn(x,k));

function validRequest(r) {
  if (!r || typeof r.op!=='string') return false;
  if (['list','check'].includes(r.op)) return shape(r,'op');
  if (typeof r.id!=='string' || !/^[a-z][a-z0-9-]{0,40}$/.test(r.id) ||
      !Number.isInteger(r.seed) || r.seed<0 || r.seed>19) return false;
  if (r.op==='open') return shape(r,'op','id','seed');
  if (r.op!=='score' || !shape(r,'op','id','seed','revision','answer') ||
      typeof r.revision!=='string' || !/^[a-zA-Z0-9_-]{1,128}$/.test(r.revision)) return false;
  try {return Buffer.byteLength(JSON.stringify(r.answer))<=4096} catch {return false}
}

module.exports=async function handle({db,owner,uid,data,canReview,HttpsError},execute) {
  const deny=()=>{throw new HttpsError('permission-denied','Nur für das aktive Werkstattkonto.')};
  const invalid=()=>{throw new HttpsError('invalid-argument','Ungültiger Werkbankauftrag. Bitte die Aufgabe neu öffnen.')};
  if (db.projectId!==stage || process.env.GCLOUD_PROJECT!==stage ||
      typeof uid!=='string' || !/^[A-Za-z0-9_-]{1,128}$/.test(uid) ||
      owner?.path!=='remyMehrfeld30Reviewers/'+uid) deny();
  if (!shape(data,'action','request') || data.action!=='oskarWerkbank' || !validRequest(data.request)) invalid();
  // Same project-access gate as workshop.cjs, including the owner's existing
  // completed pilot. Read-only snapshot. No new grant or archive is created.
  const allowed=await db.runTransaction(async tx=>{
    const [u,g,a]=await Promise.all(['users/'+uid,'remyMehrfeld30Access/'+uid,'aiRouting/remy-labor-autopilot-v1']
      .map(async path=>(await tx.get(db.doc(path))).data()));
    return u?.status==='active' && u.role==='teacher' && g?.enabled===true &&
      canReview(uid,u,g) && a?.version===1 && a.uid===uid && a.active!==false &&
      a.enabled!==false && a.status==='complete' && a.phase==='end' && a.workshopEnabled!==false;
  },{readOnly:true});
  if (!allowed) deny();
  // This port only receives the narrow request. It cannot inherit auth, the DB,
  // secrets, budgets or the legacy generateRecipe action from the caller.
  try {
    const result=await execute(data.request);
    const wire=JSON.stringify(result);
    if (!wire || Buffer.byteLength(wire)>192*1024 ||
        /"(?:solution|alternative|wrong|partial|rubric|answerKey|secret|uid|owner)"\s*:/i.test(wire)) invalid();
    return JSON.parse(wire);
  } catch {invalid()}
};
