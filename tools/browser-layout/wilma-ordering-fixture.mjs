import {installWilmaAnswerReview} from '/wilma-answer-review.mjs';
import {createWilmaAutoReview} from '/wilma-auto-review.mjs';
import {createWilmaReviewClient} from '/wilma-review-client.mjs';
import {questionSnapshot} from '/wilma-review-source.mjs';
if(!['127.0.0.1','localhost'].includes(location.hostname))throw Error('Synthetic localhost only');
const q={id:'q',type:'ordering',text:'Bilde einen grammatisch richtigen Aussagesatz.',items:['Das Kind','liest','am Abend','ein Buch.'],acceptedOrders:[],points:2,manualReview:true,reviewCriteria:['2 Punkte für einen vollständigen grammatisch richtigen Aussagesatz.']};
const ctx={actor:'fictional-owner',quiz:{id:'fictional-ordering'},questions:[q],submissions:[{id:'s',studentName:'Fiktiver Prüffall',status:'review',answers:{q:['2','1','0','3']},grading:{q:{awardedPoints:0,autoPoints:0,maxPoints:2,needsReview:true}}}]};let writes=0,ui;const preparation=new Map();
const client=createWilmaReviewClient({request:async data=>{const r=await fetch('/fixture/ordering',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});const result=await r.json();if(!r.ok)throw Object.assign(Error(result.message),{details:result.details});return result;}});
const scheduler=createWilmaAutoReview({getContext:()=>ctx,enabled:()=>true,parseGaps:()=>[],allowFreeLookups:true,serverBudgeted:true,allowAutomaticPaid:()=>false,onState:s=>{preparation.set(s.submissionId,s);ui?.refresh();},onIdle:()=>ui?.refresh(),analyzeAnswer:async p=>{
 const actor=ctx.actor,quiz=ctx.quiz.id,s=ctx.submissions.find(s=>s.id===p.submissionId),snapshot=questionSnapshot(q),answer=JSON.stringify(s.answers.q);
 const r=await client({quizId:quiz,questionId:q.id,answerIds:[s.id],expectedQuestion:snapshot,expectedAnswers:{[s.id]:s.answers.q},maxPoints:2,allowPaid:p.allowPaid});
 if(ctx.submissions.find(x=>x.id===p.submissionId)!==s||ctx.actor!==actor||ctx.quiz.id!==quiz||questionSnapshot(q)!==snapshot||JSON.stringify(s.answers.q)!==answer)return;
 for(const row of r.answers){if(row.id!==s.id)throw Error('Wrong submission');s.grading.q.reviewSuggestion={...row,source:r.source,requestId:r.requestId,cached:r.cached};}
 ui.refresh();
}});
ui=installWilmaAnswerReview({document,getContext:()=>ctx,parseGaps:()=>[],answerDisplay:(_,a)=>a.map(i=>q.items[Number(i)]).join(' → '),correctDisplay:()=>q.items.join(' → '),saveDecision:async()=>{writes++;throw Error('No grade writes in fixture');},openSubmission:()=>{},notify:()=>{},getPreparation:(_,sid)=>preparation.get(sid),isPreparing:()=>scheduler.isRunning(),isAutomaticPreview:()=>true,resumeAnswer:p=>scheduler.resume(p)});
ui.refresh();ui.openForQuestion('q');await scheduler.run();window.fixture={ctx,q,scheduler,ui,get writes(){return writes;}};document.body.dataset.fixtureReady='true';
