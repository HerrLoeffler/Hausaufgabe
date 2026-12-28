import test from 'node:test';
import assert from 'node:assert/strict';
import {groupWilmaTasks,taskReviewPacket,checkTaskDecision,createTaskSession} from './wilma-tasks.mjs';

const question=(text='Wie viele?',points=2,id='q')=>({id,text,points,type:'text',acceptedAnswers:['sechs'],position:1});
const sub=(id,qs=[question()],value='6')=>({id,studentName:'Lernende '+id,teacherReviewSnapshotVersion:1,reviewQuestions:qs,answers:{q:value},grading:{q:{awardedPoints:0,maxPoints:2,needsReview:true}},status:'review'});
const snap=q=>JSON.stringify([q.text,q.points,q.acceptedAnswers]);
const reviewItem=(q,s)=>({question:q,requiresReview:s.grading.q.needsReview,technical:s.fault||false,sourceIssue:s.issue||false,answer:s.answers.q});
const make=rows=>groupWilmaTasks({submissions:rows,questionSnapshot:snap,reviewItem});
const fixture=()=>make([sub('a'),sub('b')])[0];
const request=(group,ids=['a','b'],hint='Wert und Rechenweg getrennt prüfen.')=>taskReviewPacket('test',group,ids,hint);
test('binds hints to frozen versions, never to an edited teacher draft',()=>{
 const rows=make([sub('a'),sub('b',[question('Wie viele?',3)]),sub('c'),sub('d',[question('Neuer Text')])]);
 assert.equal(rows.length,3);assert.deepEqual(rows[0].rows.map(r=>r.submission.id),['a','c']);
 assert.equal(rows[1].version,2);assert.equal(rows[0].versions,3);
 assert.throws(()=>request(rows[0]));
 assert.equal(request(rows[0],['a','c']).expectedQuestion,snap(question()));
});
test('refuses missing, duplicate, unavailable and unauthenticated original contexts',()=>{
 for(const bad of [{...sub('a'),teacherReviewSnapshotVersion:0},{...sub('a'),reviewContextUnavailable:true},sub('a',[]),sub('a',[question(),question()]),sub(''),{...sub('a'),reviewQuestions:null}]){
  assert.throws(()=>make([bad]));
 }
 assert.throws(()=>make([sub('a'),sub('a')]));
});
test('does not send names, consent to learning, or unrelated answers',()=>{
 const packet=request(fixture(),['b'],'  Richtige Einheiten anerkennen.  ');
 assert.deepEqual(packet.answerIds,['b']);assert.deepEqual(packet.expectedAnswers,{b:'6'});
 assert.equal(JSON.stringify(packet).includes('Lernende'),false);
 assert.equal(packet.teacherHint.text,'Richtige Einheiten anerkennen.');
 assert.equal(packet.teacherHint.remember,false);assert.equal(packet.teacherHint.shareConsent,false);
 assert.equal(packet.allowPaid,true);assert.equal(packet.maxPoints,2);
});
test('no silent provider starts and no unclear or oversized batches',()=>{
 for(const ids of [[],['a','a'],['unknown'],Array(11).fill('a')])assert.throws(()=>request(fixture(),ids));
 for(const hint of ['  ','x'.repeat(1601)])assert.throws(()=>request(fixture(),['a'],hint));
 for(const item of [{fault:true},{issue:true}])assert.throws(()=>request(make([{...sub('a'),...item}])[0],['a']));
 const outside=make([sub('a',[{...question(),answerFormat:'essay'}])])[0];
 assert.throws(()=>request(outside,['a']));
});
test('decimal point and comma accepted only for finite half points within the scale',()=>{
 for(const good of ['1.5','1,5',' 1,50 ','0','2,0'])assert.equal(checkTaskDecision(good,2),Number(good.replace(',','.')));
 for(const bad of ['','-1','1,7','0.25','1x','0x1','NaN','+0','2.5','1e0'])assert.throws(()=>checkTaskDecision(bad,2));
});
function sessionFixture({send,decision,valid=()=>true}={}){
 const group=fixture(),saved=[];
 const session=createTaskSession({groups:[group],quizId:'test',valid,review:send|| (async p=>({answers:p.answerIds.map(id=>({id,points:1.5,reason:'Ansatz richtig',status:'uncertain'})),teacherHint:p.teacherHint})),decide:decision|| (async p=>{saved.push(p);return{operationId:'op',revision:1,submissionId:p.submissionId,questionId:p.questionId,patch:{wilmaDecisionRevision:1,totalPoints:1.5}}}),onSave:()=>{}});
 return {session,group,saved};
}
test('suggestions do not change totals, decisions require a separate click, undo uses server receipt',async()=>{
 const {session,group,saved}=sessionFixture(),r=group.rows[0];
 await session.ask(group,['a'],'Rechenweg prüfen');
 assert.equal(saved.length,0);assert.equal(r.submission.totalPoints,undefined);
 assert.equal(r.proposal.points,1.5);assert.equal(group.rows[1].proposal,undefined);
 await session.save(group,r,'1,5');
 assert.equal(saved[0].decision.points,1.5);assert.equal(saved[0].decision.teacherHint,undefined);
 assert.equal(saved[0].questions[0].text,'Wie viele?');
 assert.equal(r.submission.totalPoints,1.5);
 await session.undo(group,r);assert.equal(saved[1].undoOperationId,'op');
 await assert.rejects(session.undo(group,r));
});
test('switches of account, class or quiz discard late suggestions and stale saves',async()=>{
 let alive=true;
 const {group,session,saved}=sessionFixture({valid:()=>alive,send:async()=>{alive=false;return{answers:[{id:'a',points:2}]}}});
 await assert.rejects(session.ask(group,['a'],'Ergebnis prüfen'));assert.equal(group.rows[0].proposal,undefined);
 await assert.rejects(session.save(group,group.rows[0],'1'));assert.equal(saved.length,0);
});
test('single outstanding operation, no blind duplicate submission after an ambiguous start',async()=>{
 let release;
 const {group,session}=sessionFixture({send:()=>new Promise((_,no)=>release=no)});
 const one=session.ask(group,['a'],'Pro Teil 1 P');
 await assert.rejects(session.ask(group,['b'],'Pro Teil 1 P'));
 await assert.rejects(session.save(group,group.rows[0],'1'));
 release(new Error('Netzwerk unterbrochen'));await assert.rejects(one);
 await assert.rejects(session.ask(group,['a'],'Pro Teil 1 P'));
});
test('rejects stale input before replacing suggestions',async()=>{
 const {group,session}=sessionFixture({send:async()=>{group.rows[0].submission.answers.q='4';return {answers:[{id:'a',points:2}]}}});
 await assert.rejects(session.ask(group,['a'],'Wert vergleichen'));assert.equal(group.rows[0].proposal,undefined);
});
test('unverified or conflicting decisions may never update the table',async()=>{
 const {group,session}=sessionFixture({decision:async()=>({operationId:'op',revision:3,submissionId:'b',questionId:'q',patch:{wilmaDecisionRevision:3}})});
 await assert.rejects(session.save(group,group.rows[0],'0'));assert.equal(group.rows[0].submission.wilmaDecisionRevision,undefined);
 await assert.rejects(session.save(group,fixture().rows[0],'0'));
});

import {createHash} from 'node:crypto';
import {verifiedTaskImages,teacherTaskRubric} from './wilma-tasks.mjs';
const sampleImage='data:image/png;base64,QUJD';
const boundMedia=v=>({...question(),reviewMediaUnavailable:true,
  reviewMediaBinding:{imageDataUrl:createHash('sha256').update(JSON.stringify(v)).digest('hex')}});
test('image preview requires both the original task ID and the original media digest, never changing the submission',async()=>{
 const q=boundMedia(sampleImage),newer={...question('edited'),imageDataUrl:sampleImage};
 const queue=make([sub('a',[q]),sub('b',[{...q,text:'Other'}])]);
 const before=JSON.stringify(q);
 const found=await verifiedTaskImages(queue,[newer],()=>true);
 assert.equal(found.get(queue[0]),sampleImage);
 assert.equal(found.get(queue[1]),sampleImage);
 assert.equal(JSON.stringify(q),before);
 assert.equal(request(queue[0],['a']).expectedQuestion,snap(q));
 for(const candidates of [[],[{...newer,id:'old'}],[newer,newer],[{...newer,imageDataUrl:sampleImage+'ZA=='}],
  [{...newer,imageDataUrl:'https://example.invalid/i'}]]){
  assert.equal((await verifiedTaskImages(queue,candidates,()=>true)).size,0);
 }
});
test('binding alone never admits a URL or markup and late sessions receive no preview',async()=>{
 for(const data of ['https://example.invalid/a','data:image/svg+xml;base64,QUJD','data:image/png;base64,ab*','data:image/png;base64,']){
  const q=boundMedia(data),current=[{...q,imageDataUrl:data}];
  assert.equal((await verifiedTaskImages([{question:q}],current,()=>true)).size,0);
 }
 let live=true;
 const q=boundMedia(sampleImage),a=verifiedTaskImages([{question:q}],[{...q,imageDataUrl:sampleImage}],()=>live);
 live=false;
 assert.equal((await a).size,0);
});
test('private criteria for open gaps are always bound to the exact point count and answers',()=>{
 const q={type:'gapfill',text:'[a] [b] [c]',points:1.5};
 const hint=teacherTaskRubric(q,'','Lücke 1: a, Lücke 2: b, Lücke 3: c');
 assert.match(hint,/0,5/);assert.match(hint,/Lücke 2: b/);
 assert.equal(teacherTaskRubric({...q,points:2},'','x'),'x');
 assert.equal(teacherTaskRubric({type:'text'},'Weg','Wert'),'Weg\nWert');
 assert.equal(teacherTaskRubric({type:'gapfill',text:'[A] [B]',points:1},'',''),'');
});
