import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {resolve} from 'node:path';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {mkdtempSync,rmSync} from 'node:fs';
import {createRequire} from 'node:module';
import {generateKeyPairSync,sign} from 'node:crypto';
const dir=resolve(process.env.GC_BUILD||'build'),rem=dir+'/remy',wil=dir+'/wilma/lib/wilma';
const require=createRequire(import.meta.url);
const {validateTest}=require(rem+'/lib/validation.js');
const {recordQuestionFeedback}=require(rem+'/lib/question-feedback.js');
const {storedAiQuestion}=require(rem+'/lib/ai-job.js');
const {workerHook,routeRemy,matches}=await import(rem+'/tools/assessment-pilot/remy.mjs');
const {stage,hash,once,firestore}=await import(rem+'/tools/assessment-pilot/storage.mjs');
const {createReviewService}=await import(wil+'/core.mjs');
const {questionSnapshot}=await import(wil+'/source.mjs');
const contract=await import(wil+'/essay-criterion.mjs');
const {attach,reviewTwice,independentReader,reviewVersion,reviewScope,secondPrompt}=await import(dir+'/wilma/tools/assessment-pilot/wilma.mjs');
const {readSignedPolicy,digest}=require(dir+'/wilma/ai-gateway/lib/routing-policy.js');
// Disk-backed local test double for the subset of Firestore used by the production adapters.
function database(path=':memory:'){
 const sql=new DatabaseSync(path);
 sql.exec('CREATE TABLE IF NOT EXISTS docs (id TEXT PRIMARY KEY, body TEXT)');
 const get=k=>JSON.parse(sql.prepare('SELECT body FROM docs WHERE id=?').get(k)?.body||'null');
 const set=(k,v)=>sql.prepare('INSERT OR REPLACE INTO docs VALUES (?,?)').run(k,JSON.stringify(v));
 const doc=k=>({path:k,create:async v=>{assert.equal(get(k),null);set(k,v)},update:async v=>set(k,{...get(k),...v}),collection:n=>({doc:d=>doc(k+'/'+n+'/'+d)}),get:async()=>({exists:get(k)!=null,data:()=>get(k)})});
 const tx={get:ref=>ref.get(),create:(ref,v)=>{assert.equal(get(ref.path),null);set(ref.path,v)},update:(ref,v)=>set(ref.path,{...get(ref.path),...v}),set:(ref,v)=>set(ref.path,v)};
 let chain=Promise.resolve();
 const db={doc,runTransaction:fn=>{
   const promise=chain.then(async()=>{sql.exec('BEGIN');try{const result=await fn(tx);sql.exec('COMMIT');return result}
     catch(err){sql.exec('ROLLBACK');throw err}});
   chain=promise.catch(()=>{});return promise;
 },collection:name=>{
   const filters=[];
   return {doc:k=>doc(name+'/'+k),where(k,op,v){assert.equal(op,'==');filters.push([k,v]);return this},orderBy(){return this},limit(){return this},select(){return this},
     get:async()=>({docs:sql.prepare('SELECT body FROM docs WHERE id LIKE ?').all(name+'/%').map(r=>JSON.parse(r.body))
       .filter(r=>filters.every(([k,v])=>r[k]===v)).sort((a,b)=>b.createdAt-a.createdAt).map(r=>({data:()=>({...r,createdAt:{toMillis:()=>r.createdAt}})}))})}
 }};
 return {db,get,set,close:()=>sql.close()};
}
const uid='teacher1',project=stage;
const input={subject:'Mathematik',grade:'7',topic:'Prozentrechnung',difficulty:'mittel',region:'Bayern',schoolType:'Mittelschule',
 count:6,points:15,allowedTypes:['number'],imageMode:'none',audioMode:'none'};
const job={generationMode:'generated',input,materials:[],ownerId:uid};
const opts=(db,id='job1')=>({uid,job,jobId:id,db,validate:validateTest,consume:async()=>{}});
const env={GCLOUD_PROJECT:stage,GC_REMY_POOL_UID_SHA256:hash(uid)};
test('exact routing and explicit stage gate',async()=>{
 const sql=database();
 assert.equal(await workerHook(opts(sql.db),{}),null);
 assert.equal(await workerHook(opts(sql.db),{...env,GCLOUD_PROJECT:'hausaufgabe-40294'}),null);
 assert.equal(await workerHook({...opts(sql.db),uid:'other'},env),null);
 for(const change of [{notes:'Nur Rabatt'},{allowedTypes:['text']},{grade:8},{count:4},{difficulty:'schwer'},{points:10},{topic:'Prozentrechnung mit Zinsen'},{materialMode:'only'},{audioMode:'exact'},{learningGoals:['Transfer']}]){
   assert.equal(matches({...job,input:{...input,...change}}),false);
 }
 sql.close();
});
test('real Remy serializer and real feedback writer survive restart and corrected verdict',async()=>{
 const temp=mkdtempSync(join(tmpdir(),'gc-remy-')),path=join(temp,'local.db');
 let sql=database(path);
 try{
  const result=await workerHook(opts(sql.db),env);
  assert.equal(result.response.test.questions.length,6);
  assert.equal(result.response.meta.model,'fundus');
  const q=await storedAiQuestion(result.response.test.questions[0],0,{model:'fundus',promptVersion:'v1'});
  sql.set('quizzes/ABCDEF',{ownerId:uid});sql.set('quizzes/ABCDEF/questions/q001',q);
  await result.bindQuiz('ABCDEF');
  const feedback=async(verdict,n)=>recordQuestionFeedback({tx:{get:async k=>sql.get(k),set:sql.set},uid,admin:false,projectId:stage,now:n,toTimestamp:n=>n,
    data:{clientRequestId:'req'+n,testCode:'ABCDEF',questionId:'q001',questionPosition:1,verdict,feedbackAction:'keep',
    reason:verdict==='bad'?'unclear':'',questionSnapshot:{type:q.type,text:q.text,points:q.points,numericAnswer:q.numericAnswer}}});
  await feedback('bad',1000);
  assert.ok((await feedback('bad',1000)).duplicate);
  sql.close();sql=database(path);
  const two=await workerHook(opts(sql.db,'job2'),env);
  assert.match(two.response.test.questions[0].text,/Büchern/);
  const other='teacher2';
  const sep=await workerHook({...opts(sql.db),uid:other,job:{...job,ownerId:other}},{...env,GC_REMY_POOL_UID_SHA256:hash(other)});
  assert.match(sep.response.test.questions[0].text,/Kino/);
  await feedback('good',2000);
  const three=await workerHook(opts(sql.db,'job3'),env);
  assert.match(three.response.test.questions[0].text,/Kino/);
  assert.equal(three.response.meta.recipeSelection.positivePatterns,1);
  assert.deepEqual((await workerHook(opts(sql.db,'job2'),env)).response.test,two.response.test);
  await feedback('bad',3000);
  sql.set('quizzes/ABCDEF/questions/q001',{...q,text:'Jetzt anders'});
  assert.match((await workerHook(opts(sql.db,'job4'),env)).response.test.questions[0].text,/Kino/);
 }finally{sql.close();rmSync(temp,{recursive:true,force:true})}
});
test('request collision, concurrency and uncertain charge return saved draft',async()=>{
 const sql=database();let calls=0;
 const req={store:firestore(sql.db),uid,project,kind:'remy',id:'same',binding:'a',base:{n:6},
 run:async()=>{calls++;await new Promise(r=>setTimeout(r,5));throw Error('uncertain')}};
 const all=await Promise.all([once(req),once(req),once(req)]);
 assert.equal(calls,1);assert.ok(all.every(x=>x.data.n===6));
 assert.equal((await once(req)).phase,'manual');
 await assert.rejects(once({...req,binding:'b'}),/revision/);sql.close();
});
test('unavailable selection retains full server draft without paid provider',async()=>{
 const sql=database();
 const out=await routeRemy({...opts(sql.db),project,allow:true,gateway:{providers:[],localRecipes:[],policy:null}});
 assert.equal(out.response.test.questions.length,6);assert.ok(out.response.meta.qualityWarnings.length>1);sql.close();
});
const text='Der Bach rauschte laut. Ich hielt die Luft an.';
const question={id:'q1',type:'text',text:'Schreibe eine spannende Geschichte.',points:2,answerFormat:'essay',manualReview:true,
 essayRubric:{version:1,title:'Spannung',gradeThresholds:[91,80,65,50,25,0],criteria:[{id:'a',title:'Höhepunkt',points:2}]}};
const proposal=points=>({criteria:[{id:'a',points,status:'assessed',comment:'Die Gefahr wird hörbar.',evidence:['Der Bach rauschte laut.']}],issues:[]});
const ctx=contract.prepareEssayContext(question,text);
const first=contract.validateEssayProposal(proposal(2),ctx).essayAssessment;
const wilArgs=sql=>({contract,project,uid,store:firestore(sql.db),ctx,first,question:question.text,firstProvider:'openai'});
test('Wilma independent validation, no averaging and no automatic repeats',async()=>{
 const sql=database();let calls=0;
 const read=async({input})=>{calls++;assert.deepEqual(Object.keys(input),['assignment','text','contract']);return {provider:'anthropic',proposal:proposal(1)}};
 const a=await reviewTwice({...wilArgs(sql),read});
 assert.equal(a.items[0].attention,'priority');assert.equal(a.thresholdChange,true);
 assert.equal(a.finalScore,null);assert.ok(a.teacherRequired);
 await reviewTwice({...wilArgs(sql),read});assert.equal(calls,1);
 await assert.rejects(reviewTwice({...wilArgs(sql),read,ctx:contract.prepareEssayContext(question,text+' Neu.')}),/gehört/);
 assert.equal(calls,1);sql.close();
});
test('same provider, hallucinated quote, half-point violation, time limit and missing source',async()=>{
 for(const read of [async()=>({provider:'openai',proposal:proposal(1)}),async()=>({provider:'anthropic',proposal:proposal(1.3)}),
   async()=>{const p=proposal(1);p.criteria[0].evidence=['Erfundener Beleg'];return {provider:'anthropic',proposal:p}},()=>new Promise(()=>{})]){
   const sql=database();const r=await reviewTwice({...wilArgs(sql),read,deadline:10});
   assert.equal(r.state,'manual');assert.equal(r.items[0].first,2);assert.equal(r.items[0].second,null);sql.close();
 }
 assert.throws(()=>contract.prepareEssayContext(question,{scanMode:'view'}),/bestätigen/);
});
test('real Wilma review service retains first receipt and attaches independent second on cache and fresh paths',async()=>{
 const sql=database();let primary=0,secondary=0;const originals=[];
 const review=createReviewService({projectId:project,loadQuiz:async()=>({ownerId:uid,subject:'Deutsch'}),loadSubmission:async()=>({answers:{q1:text}}),
  loadQuestion:async()=>question,reserve:async()=>{},finish:async(id,r)=>originals.push(r),
  provider:async()=>{primary++;return {model:'gpt-5.6-luna',requestId:'fixture',answers:[{id:'a0',points:2,essay:proposal(2)}]}},
  secondReview:args=>attach({...args,contract,store:firestore(sql.db),firstProvider:'openai',read:async()=>{secondary++;return {provider:'anthropic',proposal:proposal(1)}}})});
 const data={quizId:'quiz1',questionId:'q1',expectedQuestion:questionSnapshot(question),answerIds:['s1'],expectedAnswers:{s1:text}};
 for(let i=0;i<2;i++){
  const r=await review({uid,data});assert.equal(r.answers[0].points,2);
  assert.equal(r.answers[0].secondReview.items[0].second,1);assert.equal(r.answers[0].status,'uncertain');
 }
 assert.equal(primary,1);assert.equal(secondary,1);assert.equal(originals[0].receipt.answers[0].secondReview,undefined);sql.close();
});

test('signed Wilma selection uses the real provider adapter and routing ledger, without external traffic',async()=>{
 const sql=database(),base=wilArgs(sql);
 const {createAnthropicProvider}=require(dir+'/wilma/ai-gateway/lib/providers/anthropic.js');
 const {createRoutingStore}=require(dir+'/wilma/ai-gateway/lib/routing-store.js');
 const {publicKey,privateKey}=generateKeyPairSync('ed25519'),issuedAt=Date.now(),expiresAt=issuedAt+60000;
 const input={assignment:question.text,text,contract:contract.essayProviderTask(ctx)};
 const common={dataPolicyId:'synthetic-only',scopeDigest:reviewScope(ctx),validatorVersion:reviewVersion};
 const model='claude-sonnet-5-5',route={...common,id:'candidate',model,provider:'anthropic',enabled:true,expiresAt,
  qualityEligible:true,evidenceId:'simulation',evidenceDigest:digest('test'),forecastMicros:50,
  price:{currency:'EUR',id:'test',expiresAt,input:1000000,output:1000000,cacheRead:0,cacheWrite:0}};
 const budget={dailyMicros:50000,monthlyMicros:50000,dailyCalls:1};
 const payload=JSON.stringify({version:1,id:'fixture',issuedAt,expiresAt,currency:'EUR',budgets:{production:{dailyMicros:0,monthlyMicros:0,dailyCalls:0},evaluation:budget},
  profiles:[{...common,id:'essay-second',job:'free_text_grading',promptDigest:digest(secondPrompt),modality:'text',bucket:'evaluation',maxCalls:1,maxInputBytes:15000,maxOutputTokens:3000,
    deadlineMs:2500,baselineRouteId:route.id,routes:[route]}]});
 const policy=readSignedPolicy({payload,signature:sign(null,Buffer.from(payload),privateKey).toString('base64')},publicKey);
 let calls=0;
 const provider=createAnthropicProvider({config:{defaultModel:model,baseUrl:'https://example.invalid'},tokenProvider:{getAccessToken:async()=>'synthetic'},
   fetchImpl:async(url,request)=>{
     calls++;const body=JSON.parse(request.body);
     assert.equal(body.model,model);assert.ok(!request.body.includes('firstProvider'));
     assert.ok(!request.body.includes('Die Gefahr wird hörbar.'));
     return {ok:true,json:async()=>({model,stop_reason:'end_turn',usage:{input_tokens:10,output_tokens:20},
      content:[{type:'text',text:JSON.stringify(proposal(1))}]})};
   }});
 const store=createRoutingStore(sql.db,{namespace:'aiRoutingTest'});
 const read=independentReader({policy,providers:[provider],store,approvedCases:new Set([hash(input)]),firstProvider:'openai'});
 await assert.rejects(read({input:{...input,text:'Unbekannt'},ctx,operationId:'unknown'}),/case/);
 const outcome=await reviewTwice({...base,read});
 assert.equal(outcome.items[0].second,1);assert.equal(calls,1);
 await assert.rejects(read({input,ctx,operationId:'extra'}),/BUDGET_EXHAUSTED/);
 assert.equal(calls,1);sql.close();
});

test('visible criterion keeps first score and displays competing evidence only to reviewer',async()=>{
 const web=dir+'/web-test';
 const {mkdirSync,copyFileSync}=require('node:fs');
 mkdirSync(web,{recursive:true});
 for(const name of ['essay-criterion-review.mjs','wilma-review-client.mjs'])copyFileSync(dir+'/web/'+name,web+'/'+name);
 for(const name of ['essay-contract.js','essay-rubric.mjs','essay-criterion-contract.mjs','wilma-teacher-hints.mjs',
  'wilma-review-source.mjs','wilma-task-contract.mjs','wilma-extended-contract.mjs','wilma-visual-contract.mjs'])
  copyFileSync(resolve(process.env.GC_WEB_ROOT,name),web+'/'+name);
 const {createWilmaReviewClient}=await import(web+'/wilma-review-client.mjs');
 const {essayDraft,renderEssayCriteria}=await import(web+'/essay-criterion-review.mjs');
 const sql=database(),secondReview=await reviewTwice({...wilArgs(sql),read:async()=>{
   const p=proposal(1);p.criteria[0].comment='<Bild> & noch ein Hinweis';
   return {provider:'anthropic',proposal:p};
 }});
 const client=createWilmaReviewClient({request:async()=>({source:'wilma-ai',answers:[{id:'one',status:'uncertain',reason:'Prüfen',points:2,essayAssessment:first,secondReview}]})});
 const received=await client({expectedAnswers:{one:text},answerIds:['one'],maxPoints:2,essayQuestion:question});
 const item={question,answer:text,submission:{},proposal:received.answers[0]};
 assert.equal(item.proposal.status,'uncertain');
 const draft=essayDraft(item),html=renderEssayCriteria(item,draft);
 assert.equal(draft.criteria[0].points,2);assert.match(html,/Abweichung · 2 und 1 P/);
 assert.match(html,/&lt;Bild&gt; &amp;/);assert.match(html,/Möglicher Notenwechsel/);
 assert.ok(!html.includes('<Bild>'));assert.equal(draft.criteria[0].points,2);
 secondReview.items[0].secondEvidence[0].quote='Unbelegt';
 assert.match(renderEssayCriteria(item,draft),/Zweitprüfung offen/);
 assert.doesNotMatch(renderEssayCriteria({...item,confirmed:true,grading:{}},draft),/Zweitprüfung offen/);
 sql.close();
});

test('revocation beats replay, no unwanted template if reserve also blocked',async()=>{
 const sql=database(),args=opts(sql.db);
 const first=await workerHook(args,env);
 assert.match(first.response.test.questions[0].text,/Kino/);
 const second=await workerHook(args,{...env,GC_REMY_BLOCKED_RECIPES:'Anteil'});
 assert.match(second.response.test.questions[0].text,/Büchern/);
 const partial=await workerHook(args,{...env,GC_REMY_BLOCKED_RECIPES:'Anteil,Anteil-reserve'});
 assert.equal(partial.response.test.questions.length,5);
 assert.equal(partial.response.meta.pedagogicalPool.complete,false);
 await assert.rejects(workerHook(args,{...env,GC_REMY_BLOCKED_RECIPES:'Typo'}),/Vorlagensperre/);
 sql.close();
});
test('positive reserve feedback affects selection but never bypasses a block',async()=>{
 const {makeDraft,version,recipes}=await import(rem+'/tools/assessment-pilot/pilot.mjs');
 const cfg={teacher:uid,history:[{teacher:uid,draft:'x',version,recipe:'Anteil-reserve',verdict:'good'}],validate:validateTest,allowLocal:()=>true};
 for(let seed=0;seed<64;seed++){
  const result=await makeDraft({...cfg,seed});
  assert.equal(result.slots[0].origin,'Reserve');
  assert.equal((await makeDraft({...cfg,seed,blocked:['Anteil-reserve']})).slots[0].origin,'Fundus');
  const reserve=await makeDraft({...cfg,seed,blocked:recipes});
  assert.equal(reserve.complete,true);
  for(const s of reserve.slots){
   const [x,y]=s.q.text.match(/\d+/g).map(Number);
   const answer=[x*y/100,x*100/y,y*100/x,x*(100-y)/100,x*(100+y)/100,x*(100+y)/100][s.i];
   assert.equal(s.q.numericAnswer,answer);
  }
 }
});

test('actual queued Remy handler creates six editable questions once with no model or media call',async()=>{
 const fs=require('node:fs'),source=fs.readFileSync(rem+'/index.js','utf8');
 const start=source.indexOf('exports.processAiTestJob = onTaskDispatched(');
 const end=source.indexOf('// A killed worker',start);
 assert.ok(end>start&&start>0);
 const file=rem+'/isolated-job-test.cjs';
 const handler=source.slice(start,end);
 fs.writeFileSync(file,"module.exports = deps=>{ const {"+[
  'onTaskDispatched','OPENAI_API_KEY','REGION','getFirestore','Timestamp','requireAiUser','billingRuntime','releaseAiJob',
  'validateTest','consumeQuota','createAiQuiz','generateTestForUser','process','DigitizationError'
 ].join(',')+"}=deps;const {quizForGeneratedTest,storedAiQuestion,imageCount,audioCount}=require('./lib/ai-job');const {answerAudioIndexes}=require('./lib/audio-answers');const {planSolutionAudioIndexes}=require('./lib/solution-audio');const exports={};"+handler+";return exports.processAiTestJob;}");
 const sql=database(),id='SyntheticJob001';
 const prev=process.env;process.env={...env};
 try{
   sql.set('aiJobs/'+id,{...job,status:'queued'});let quota=0,external=0,quizzes=0;
   const run=require(file)({process:{env},DigitizationError:Error,onTaskDispatched:(config,fn)=>fn,
    getFirestore:()=>sql.db,Timestamp:{now:()=>1},requireAiUser:async()=>({profile:{}}),
    billingRuntime:{enabledFor:async()=>false,reserveGeneration:async()=>false,releaseGeneration:async()=>{}},
    releaseAiJob:async()=>{},validateTest,consumeQuota:async()=>{quota++},
    createAiQuiz:async(db,uid,id,q)=>{quizzes++;sql.set('quizzes/DEMO',{...q,ownerId:uid});return {code:'DEMO',ref:db.doc('quizzes/DEMO')}},
    generateTestForUser:async()=>{external++;throw Error('Unexpected API')}});
   await run({data:{jobId:id}});await run({data:{jobId:id}});
   assert.equal(sql.get('aiJobs/'+id).status,'ready');
   const quiz=sql.get('quizzes/DEMO');
   assert.equal(quiz.totalPoints,15);assert.equal(quiz.questionCount,6);assert.equal(quiz.published,false);
   for(let i=1;i<=6;i++)assert.equal(sql.get('quizzes/DEMO/questions/q00'+i).type,'number');
   assert.deepEqual([quota,external,quizzes],[1,0,1]);
 }finally{process.env=prev;sql.close();fs.rmSync(file,{force:true})}
});
