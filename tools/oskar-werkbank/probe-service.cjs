'use strict';
// Private workshop only. No import of model code, prompt, grading policy or outcomes from a browser.
const experiment=require('./versuch.cjs'), delay=require('./nachlauf.cjs');
const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
function need(ok){
 if(!ok)throw Object.assign(Error('Bitte die aktuelle, technisch geprüfte Fassung öffnen.'),{safe:true});
}
async function probe({tx,rounds,d,mission,binding}){
 // Caller already validated stage, owner and current project grant in this very transaction.
 need(mission==='OSKAR-0b9f576c-v2'&&binding===d.binding&&/^[a-f0-9]{64}$/.test(binding)&&
      d.mission===mission&&typeof d.id==='string'&&uuid.test(d.id)&&d.op==='oskarDiscoverExperiment');
 const p=d.probe;
 need(p&&typeof p==='object'&&Object.getPrototypeOf(p)===Object.prototype&&Object.keys(p).length===3&&
      ['op','seed','actions'].every(k=>Object.hasOwn(p,k)));
 const {op,seed,actions}=p;
 need(['open','measure','score'].includes(op)&&Number.isInteger(seed)&&seed>=0&&seed<20&&
      Array.isArray(actions)&&actions.length<=3&&JSON.stringify(actions).length<500);
 const row=(await tx.get(rounds.doc(d.id))).data();
 need(row&&row.id===d.id&&row.status==='done'&&row.index===8&&row.reserved===0&&row.inFlight===false&&
      row.mission===mission&&row.missionBinding===binding);
 const review=row.ideas?.[0]?.review;
 need(review?.state==='verify'&&review.solved===true&&review.release===false&&
      review.technical?.passed===20&&review.technical.total===20&&review.recipe&&
      ['delay','experiment'].includes(row.result?.developer?.route));
 const isDelay=row.result.developer.route==='delay';
 const {make,run,inspect}=isDelay?delay:experiment;
 need(actions.length===({open:0,measure:isDelay?2:1,score:3})[op]);
 const recipe=row.result.developer.recipe;
 need(require('node:util').isDeepStrictEqual(recipe,review.recipe)&&inspect(recipe).passed===20);
 const head={mission,missionBinding:binding,id:row.id,seed,mode:op};
 if(op==='open')return {...head,payload:make(recipe,seed)};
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
