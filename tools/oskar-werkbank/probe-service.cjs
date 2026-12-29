'use strict';
// Private workshop only. No submitted scripts, prompts, grading rules or points.
const experiment=require('./versuch.cjs'), delay=require('./nachlauf.cjs');
const same=require('node:util').isDeepStrictEqual;
const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const exact=(o,...keys)=>o&&Object.getPrototypeOf(o)===Object.prototype&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
function need(ok){
 if(!ok)throw Object.assign(Error('Bitte die aktuelle, technisch geprüfte Fassung öffnen.'),{safe:true});
}
// A few literal author shortcuts. Anything else needs clarification. Never persist free text.
function adapt(r,isDelay,wish){
 need(typeof wish==='string'&&wish.length>0&&wish.length<=120);
 const v=wish.toLowerCase().trim().replace(/[.!?]+$/,'').replace(/\s+/g,' ').replace(/^bitte /,'');
 const easy=/^mach(?:e)? (?:es|die aufgabe) (?:ein bisschen |etwas )?einfacher$/.test(v);
 const change=/^(?:andere zahlen|ändere die zahlen|nimm andere zahlen)$/.test(v);
 if(isDelay){
  if(easy)return {...r,lag:2,boost:2,step:10};
  if(change)return {...r,step:r.step===10?5:10};
  if(/^erhöhe (?:den )?nachlauf$/.test(v))return {...r,lag:r.lag+1};
  const match=v.match(/^setze (?:den )?nachlauf auf (\d+)(?: schritte)?$/);
  if(match)return {...r,lag:Number(match[1])};
 }else{
  if(change)return {...r,baseline:r.baseline>80?r.baseline-10:r.baseline+10};
  if(easy){
   // Keep the discriminating axis, direction of change and distinct hypotheses.
   const simpler={...r,baseline:40};
   for(const axis of ['x','y']){
    const a=axis+'A',b=axis+'B',u=r[a],v=r[b];
    simpler[a]=Math.sign(u);simpler[b]=Math.sign(v);
    if(u!==v&&simpler[a]===simpler[b])simpler[Math.abs(u)>Math.abs(v)?a:b]*=2;
   }
   return simpler;
  }
  const match=v.match(/^setze (?:den )?(?:startwert|ausgangswert) auf (\d+)$/);
  if(match)return {...r,baseline:Number(match[1])};
 }
 return null;
}
async function probe({tx,rounds,d,mission,binding}){
 // Stage, owner and current project grant checked in the caller's transaction.
 need(mission==='OSKAR-0b9f576c-v2'&&binding===d.binding&&/^[a-f0-9]{64}$/.test(binding)&&
      d.mission===mission&&typeof d.id==='string'&&uuid.test(d.id)&&d.op==='oskarDiscoverExperiment');
 const p=d.probe;
 need(exact(p,'op','seed','actions')||exact(p,'op','seed','actions','version')&&Number.isSafeInteger(p.version)&&p.version>=0);
 const {op,seed,actions}=p;
 need(['open','measure','score','edit','save','undo'].includes(op)&&Number.isInteger(seed)&&seed>=0&&seed<20&&
      Array.isArray(actions)&&actions.length<=3&&JSON.stringify(actions).length<500);
 const ref=rounds.doc(d.id);
 const row=(await tx.get(ref)).data();
 need(row&&row.id===d.id&&row.status==='done'&&row.index===8&&row.reserved===0&&row.inFlight===false&&
      row.mission===mission&&row.missionBinding===binding);
 const review=row.ideas?.[0]?.review;
 need(review?.state==='verify'&&review.solved===true&&review.release===false&&
      review.technical?.passed===20&&review.technical.total===20&&review.recipe&&
      ['delay','experiment'].includes(row.result?.developer?.route));
 const {route,recipe:base}=row.result.developer;
 const isDelay=route==='delay';
 const {make,run,inspect}=isDelay?delay:experiment;
 need(actions.length===({open:0,measure:isDelay?2:1,score:3,edit:0,save:1,undo:1})[op]);
 need(same(base,review.recipe)&&inspect(base).passed===20);
 const head={mission,missionBinding:binding,id:row.id,seed,mode:op};
 // Private child of the immutable reviewed round. Version never goes backwards, including undo.
 const drafts=ref.collection('drafts').doc('personal');
 const saved=await tx.get(drafts);
 const state=saved.exists?saved.data():{binding,route,base,version:0,recipe:base,history:[],release:false};
 need(state?.binding===binding&&state.route===route&&same(state.base,base)&&state.release===false&&
   Number.isSafeInteger(state.version)&&state.version>=0&&Array.isArray(state.history)&&state.history.length<=20&&
   inspect(state.recipe).passed===20);
 const {recipe,version}=state;
 need(p.version===undefined||p.version===version);
 const view=s=>({...head,payload:{route,recipe:s.recipe,version:s.version,canUndo:!!s.history.length}});
 const error=message=>({...head,payload:{error:message}});
 if(op==='edit')return view(state);
 if(op==='save'||op==='undo'){
  const a=actions[0];
  need(op==='undo'?exact(a,'version'):exact(a,'version','recipe')||exact(a,'version','wish'));
  if(a.version!==version)return error('Es gibt eine neuere Fassung. Öffne den Versuch erneut.');
  if(op==='undo'&&!state.history.length)return error('Keine frühere Fassung verfügbar.');
  const next=op==='undo'?state.history.at(-1):Object.hasOwn(a,'wish')?adapt(recipe,isDelay,a.wish):a.recipe;
  if(!next)return error(isDelay?'Welche Menge soll sich ändern? Versuche „Setze den Nachlauf auf 3 Schritte“.':'Was soll sich ändern? Versuche „Setze den Startwert auf 50“.');
  if(same(next,recipe))return error('Diese Einstellung gilt bereits. Die bisherige Fassung bleibt erhalten.');
  const check=inspect(next);
  if(check.passed!==20)return error(check.problems[0]||'Mindestens eine Variante konnte nicht gelöst werden.');
  const history=op==='undo'?state.history.slice(0,-1):[...state.history,recipe].slice(-20);
  const updated={binding,route,base,version:version+1,history,recipe:next,technical:check,release:false};
  tx.set(drafts,updated);
  return view(updated);
 }
 if(op==='open')return {...head,payload:{...make(recipe,seed),version}};
 need((p.version??0)===version);
 const sequence=isDelay?['stop','forecast','transfer']:['experiment','exclude','predict'];
 need(actions.every((a,k)=>a?.op===sequence[k]));
 let result;
 try{result=run(recipe,seed,actions)}catch{need(false)}
 need(Number.isInteger(result.reading));
 if(op==='measure')return {...head,payload:{reading:result.reading}};
 need(result.complete&&[0,1,2,3].includes(result.points));
 return {...head,payload:{points:result.points,complete:true}};
}
module.exports={probe};
