'use strict';
// Run only in the existing operator context, after the single attempt, including after local variant selection.
// One consistent read, no model access, no writes and no provider/account identifiers in output.
const {createHash}=require('node:crypto');
const path=require('node:path');
const project='gradecrew-staging-2026';
const knownBindings=['c1239df1f6810e28c4fa3554f08fc8410557256ec5b8244c13ca656713bbc6e8',
  'e55d2a3b87e8cf13725715039588abb4c9a97f6591c5ed24df0ede0b14edce40'];
const expectedScope='b482fe90fe1345328d0c77c984cb5d9710e6a250d316cc1d3d67b7f4dd73f35a';
const sha=s=>createHash('sha256').update(s).digest('hex');
const absent=status=>({status,matched:false});
const requestId=v=>typeof v==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(v);
// tryIdeas assigns a new ID to each series. Follow only the recorded parent,
// never count a variant as an additional model result or look up a different owner.
async function generationEvent(read,base,state,deck) {
  let id=deck.id,revision=state.rev+1;
  const seen=new Set();
  while(requestId(id) && !seen.has(id) && seen.size<16) {
    seen.add(id);
    const event=await read(base+'/events/'+id);
    if(event?.status!=='done'||event.role!=='admin'||!Number.isSafeInteger(event.revision)||
       event.revision<1||event.revision>=revision||typeof event.record!=='string') return null;
    const record=JSON.parse(event.record);
    if(record?.id!==id||record.origin!=='Remy'||record.receipt?.requestHash!==expectedScope||
       !record.receipt.responseHash||record.receipt.responseHash!==deck.receipt?.responseHash||
       JSON.stringify(record.plans)!==JSON.stringify(deck.plans)) return null;
    if(event.op==='generateTen') return event;
    if(event.op!=='tryIdeas'||![10,20].includes(record.batch?.length)) return null;
    revision=event.revision;
    id=event.sourceId;
  }
  return null;
}
async function checkReceipt({db,uid,labDir,providerId,releaseBinding}) {
  if (db?.projectId!==project || typeof uid!=='string' || !/^[a-zA-Z0-9_-]{1,128}$/.test(uid)) return absent('wrong_context');
  try {
    const tools=path.resolve(labDir,'tools'),lab=tools+'/remy-mehrfeld30/training/';
    const {binding}=require(lab+'studio-service.cjs');
    const {build,claimId}=require(tools+'/crew-team/roles.cjs');
    const G=require(lab+'studio-core.cjs'),{research}=require(lab+'research.cjs');
    const {empty,responseHash}=require(lab+'evidence.cjs');
    const op='generateTen';
    const req=research(G,G.memory.defaults(),empty(),{action:'trainingStudio',op,brief:'',rev:0,confirm:true});
    const spec=build({project,role:'oskar',op},req);
    if(!knownBindings.includes(binding) || (releaseBinding && releaseBinding!==binding) || spec.scope!==expectedScope) return absent('wrong_version');
    return await db.runTransaction(async tx=>{
      const read=async p=>(await tx.get(db.doc(p))).data();
      const base='taskLearningAdminCycles/'+uid+'/studio/board';
      const [profile,claim,board,progress,limit]=await Promise.all([
        read('users/'+uid),read('aiRouting/operations/items/'+sha(claimId(uid,spec))),
        read(base),read(base+'/oskar/progress'),read('taskLearningAdminLimits/'+uid+'/studio/allowance')
      ]);
      if(profile?.role!=='admin'||profile.status!=='active') return absent('wrong_account');
      if(!claim) return absent('no_matching_operation');
      if(claim.fingerprint!==spec.scope||claim.job!=='crew-oskar'||claim.model!==spec.body.model||
         claim.scopeDigest!==spec.scope||claim.bucket!=='evaluation'||claim.reservedCalls!==1) return absent('other_operation');
      if(claim.state!=='settled'||claim.costKnown!==true||claim.overReservation!==false||
         claim.chargedMicros!==claim.actualMicros||!Number.isSafeInteger(claim.actualMicros)||claim.actualMicros<0)
        return absent('unsettled');
      if(claim.outcome!=='received') return absent('rejected');
      if(![board,progress].every(d=>d?.ownerId===uid&&d.binding===binding) ||
         limit?.binding!==binding||limit?.owner!==uid||limit.starts!==1||limit.reserved!==0||limit.spent!==claim.actualMicros)
        return absent('check_studio');
      const s=JSON.parse(board.body),last=JSON.parse(progress.body).last,d=s.discovery;
      if(s.pending||last?.op!==op||last.status!=='done'||d?.origin!=='Remy'||d.brief!==''||
         !Array.isArray(d.plans)||!d.plans.length||d.plans.length>10||!requestId(d.id))
        return absent('no_current_selection');
      const event=await generationEvent(read,base,s,d);
      if(event?.op!==op||event.status!=='done'||event.requestHash!==spec.scope||event.starts!==1||
         event.amount!==claim.reservedMicros||event.spent!==0||event.revision!==1) return absent('other_event');
      const digest=responseHash({id:claim.responseId,status:'completed'}),u=claim.tokens;
      if(!digest||!Number.isSafeInteger(u?.input_tokens)||u.input_tokens<=0||
         !Number.isSafeInteger(u?.output_tokens)||u.output_tokens<=0||u.total_tokens!==u.input_tokens+u.output_tokens||
         ![event.receipt,d.receipt,last.receipt].every(r=>r?.requestHash===spec.scope&&r.responseHash===digest&&
          r.input===u.input_tokens&&r.output===u.output_tokens&&r.cost===claim.actualMicros&&r.model===claim.model&&
          r.team?.delegated===claim.team?.delegated)) return absent('inconsistent_receipts');
      if(providerId!==undefined && (typeof providerId!=='string'||claim.responseId!==providerId))
        return absent('different_provider_record');
      return {status:providerId===undefined?'internal_match':'provider_id_match',matched:true,
        model:claim.model,ideas:d.plans.length,delegated:claim.team?.delegated===true,
        tokens:u.total_tokens,currency:claim.currency,costMicros:claim.actualMicros,answerHash:digest.slice(0,12)};
    },{readOnly:true});
  } catch { return absent('check_unavailable'); }
}
module.exports={checkReceipt};
