const DAY=86400000;
export function safeEvidenceLink(value){
 if(typeof value!=='string')return null;
 if(/^\.\/evidence\/[a-z0-9-]+\.txt$/.test(value))return value;
 try{const u=new URL(value);return u.protocol==='https:'&&u.hostname==='github.com'&&u.pathname.startsWith('/HerrLoeffler/Hausaufgabe/')&&!u.username&&!u.password?u.href:null;}catch{return null;}
}
export function evidenceBoard(bundle,workItems=[],now=Date.now()){
 const sources=new Map((bundle?.sources||[]).map(s=>[s.id,s]));
 const items=(bundle?.items||[]).map(item=>{
  const proofs=(item.sourceIds||[]).map(id=>sources.get(id));
  let proofProblem='';let stale=false;
  if(!proofs.length||proofs.some(s=>!s))proofProblem='Nachweis fehlt.';
  else for(const s of proofs){
   const at=Date.parse(s.at);const age=now-at;
   if(s.invalid||!Number.isFinite(at)||age < -DAY||!/^[a-f0-9]{64}$/.test(s.sha256||'')){proofProblem='Nachweis unvollständig oder nicht lesbar.';break;}
   if(s.environment!==item.environment){proofProblem='Nachweis gehört zu einer anderen Umgebung.';break;}
   if(age>14*DAY){stale=true;proofProblem='Beleg älter als 14 Tage. Stand erneut prüfen.';}
  }
  const expires=item.test?.expiresAt&&Date.parse(item.test.expiresAt);
  if(item.test?.expiresAt&&(!Number.isFinite(expires)||now>=expires)){proofProblem='Diese Vorschau ist abgelaufen.';stale=true;}
  const work=workItems.find(w=>w.key===item.workKey);
  const testable=!proofProblem&&['local','preview'].includes(item.test?.kind)&&Boolean(item.test.instructions?.length);
  return {...item,proofs:proofs.filter(Boolean),proofProblem,stale,testable,accepted:false,
   proofLabel:proofs.some(s=>s?.kind==='handoff')?'Aus Übergabe':'Beleg gelesen',workId:work?.id||null,review:work?.review||null,
   hasBlocker:Boolean(item.blocker||proofProblem),next:work?.next||item.next};
 });
 return {items,capturedAt:bundle?.capturedAt||null,counts:{works:items.filter(i=>i.works&&!i.proofProblem).length,blocked:items.filter(i=>i.hasBlocker).length,testable:items.filter(i=>i.testable).length}};
}
