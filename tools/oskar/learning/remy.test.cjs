'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {resolve}=require('node:path');
const {createHash}=require('node:crypto');
process.env.GCLOUD_PROJECT='gradecrew-staging-2026';

function compile(source,mocks={}){
 const module={exports:{}};
 const localRequire=id=>Object.hasOwn(mocks,id)?mocks[id]:require(id);
 Function('require','module','exports',source)(localRequire,module,module.exports);
 return module.exports
}
const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const evidence={
 hash,
 approved:state=>state?.approved||[],
 all:()=>[],
 write:()=>{}
};
const types=new Set(['single','text','multi','matching','markwords','ordering']);
const planner=()=>({
 types,
 similarity:()=>0,
 openSlots:(_input,plan)=>plan,
 context:()=>null,
 choose(cards,input){
  const goal=[input.topic,...(input.learningGoals||[]),input.notes].filter(Boolean).join(' ');
  if(!/mathe/i.test(input.subject)||!/fehler/i.test(goal)||/(?:\bohne\b|\bnur\b|\bnicht\b)/iu.test(goal))return null;
  const card=cards.find(candidate=>candidate.name==='Fehler aufspüren'&&candidate.examples?.some(example=>example.kind==='mix'&&/mathe/i.test(example.field)));
  if(!card)return null;
  const lesson=card.examples.find(example=>example.kind==='mix').lesson;
  return {key:card.key,version:card.version,name:card.name,reason:'Passende fiktive Lernprobe',score:2,
   idea:'Zeige einen plausiblen Denkfehler und verlange eine Korrektur mit Begründung.',
   use:lesson.use,limit:lesson.limit,transfer:lesson.transfer,studyHash:null,origin:null}
 }
});
const workerPath=process.env.OSKAR_REMY_UNDER_TEST||resolve(__dirname,'remy.cjs');
const remy=compile(readFileSync(workerPath,'utf8'),{'./evidence.cjs':evidence,'./planner.cjs':planner});

const clone=value=>value===undefined?undefined:structuredClone(value);
function database(initial={}){
 const docs=new Map(Object.entries(initial).map(([key,value])=>[key,clone(value)]));
 return {
  docs,
  doc:path=>({path}),
  async runTransaction(work){
   const tx={
    get:async ref=>({data:()=>clone(docs.get(ref.path))}),
    set:(ref,value)=>docs.set(ref.path,clone(value)),
    create:(ref,value)=>{if(docs.has(ref.path))throw Error('already exists');docs.set(ref.path,clone(value))}
   };
   return work(tx)
  }
 }
}
const uid='admin-1',binding='bind-1';
const memoryPath='aiRouting/oskar-rounds/admins/'+uid+'/learning/memory';
const grant=(key='method-1',proof='proof-1')=>({key,name:'Fehler aufspüren',version:2,proof,examples:[{
 kind:'mix',field:'Mathematik',lens:'Fehlersuche',lesson:{
  use:'Fehler in einer Prozentrechnung sichtbar machen und begründet korrigieren.',
  limit:'Nur verwenden, wenn die Rechnung vollständig in der Aufgabe steht.',
  transfer:'Auf vergleichbare Rechnungen mit eindeutig prüfbarem Denkweg übertragen.'
 }
}]});
const memory=(extra={})=>({schema:'learn.1',binding,serial:7,revision:3,grants:{'method-1':grant()},...extra});
const input=(extra={})=>({grade:'7',subject:'Mathematik',topic:'Prozentrechnung: einen Fehler korrigieren',
 learningGoals:['Fehler begründet verbessern'],notes:'',count:3,allowedTypes:['single'],...extra});
const freePlan={slots:[
 {index:0,points:1,recipeId:'dreisatz-direct',format:'table'},
 {index:1,points:1},
 {index:2,points:1}
]};
const question={type:'single',text:'Ein Schüler macht einen Fehler. Korrigiere und begründe die Rechnung.',
 options:[{text:'A',correct:true},{text:'B',correct:false}]};
const baseDocs=()=>({['users/'+uid]:{status:'active',role:'admin'},[memoryPath]:memory()});

test('active owner uses a matching memory grant without legacy progress, only in free slots',async()=>{
 const db=database(baseDocs());
 const selected=await remy.load(db,uid,input(),binding,{}, {plan:freePlan});
 assert.equal(selected.source,'memory');
 assert.equal(selected.key,'method-1');
 assert.deepEqual(selected.free,[2,3]);
 assert.equal(selected.proof,'proof-1');
 assert.equal(db.docs.has('taskLearningAdminCycles/'+uid+'/studio/board/oskar/progress'),false)
});

test('matching, explicit wishes and recipe slots remain protected',async()=>{
 const allRecipes={slots:[0,1,2].map(index=>({index,points:1,recipeId:'dreisatz-direct',format:'table'}))};
 const recipeContext={plan:allRecipes};
 assert.equal(await remy.load(database(baseDocs()),uid,input(),binding,{},recipeContext),null);
 assert.deepEqual(recipeContext.plan,allRecipes);
 assert.equal(await remy.load(database(baseDocs()),uid,input({notes:'Ohne Fehlersuche; nur normale Rechnungen.'}),binding,{}, {plan:freePlan}),null);
 assert.equal(await remy.load(database(baseDocs()),uid,input({subject:'Deutsch',topic:'Erzählperspektiven vergleichen'}),binding,{}, {plan:freePlan}),null);
 const malformed={...memory(),grants:{'method-1':grant('method-1','')}};
 assert.equal(await remy.load(database({['users/'+uid]:{status:'active',role:'admin'},[memoryPath]:malformed}),uid,input(),binding,{}, {plan:freePlan}),null);
 const alreadyRevoked=memory({revoked:{'method-1':{version:2,reason:'Negative Rückmeldung aus Remy',after:7}}});
 assert.equal(await remy.load(database({['users/'+uid]:{status:'active',role:'admin'},[memoryPath]:alreadyRevoked}),uid,input(),binding,{}, {plan:freePlan}),null)
});

test('receipt writes exact method evidence back to the same memory document',async()=>{
 const db=database(baseDocs()),selected=await remy.load(db,uid,input(),binding,{}, {plan:freePlan});
 const data={oskarPosition:2,questions:[
  {type:'text',text:'Unverändert',acceptedAnswers:['x']},
  question,
  {type:'text',text:'Ende',acceptedAnswers:['y']}
 ]};
 remy.capture(selected,data);
 remy.attachProvider(selected,{providerRequests:[{responseId:'resp_test_123',model:'gpt-test'}],input_tokens:20,output_tokens:30});
 await remy.record(db,selected,'job-1',data.questions,uid,'T-1');
 const saved=db.docs.get(memoryPath);
 assert.equal(saved.grants['method-1'].proof,'proof-1');
 assert.equal(saved.links.length,1);
 assert.deepEqual(Object.fromEntries(['source','key','version','proof'].map(key=>[key,saved.links[0][key]])),{
  source:'memory',key:'method-1',version:2,proof:'proof-1'
 });
 assert.equal(saved.report.status,'retained');
 assert.deepEqual(saved.report.positions,[2]);
 assert.match(saved.links[0].digest,/^[a-f0-9]{64}$/)
});

async function recordedDb(){
 const db=database(baseDocs()),selected=await remy.load(db,uid,input(),binding,{}, {plan:freePlan});
 const questions=[
  {type:'text',text:'Start',acceptedAnswers:['x']},
  question,
  {type:'text',text:'Ende',acceptedAnswers:['y']}
 ];
 remy.capture(selected,{oskarPosition:2,questions});
 await remy.record(db,selected,'job-revoke',questions,uid,'T-1');
 return {db,questions}
}

test('exact negative teacher feedback revokes only its evidenced grant and advances revision once',async()=>{
 const {db}=await recordedDb();
 const other=grant('method-2','proof-2');
 other.name='Darstellungen verbinden';
 other.examples[0].lesson.use='Tabelle und Rechnung passend zuordnen.';
 const before=db.docs.get(memoryPath);
 before.grants['method-2']=other;
 db.docs.set(memoryPath,before);
 db.docs.set('feedback/fb-1',{userId:uid,category:'ai_question',verdict:'bad',testCode:'T-1',
  questionId:'q002',questionSnapshot:question});
 await remy.load(db,uid,input(),binding,{learning:{sources:[{scope:'personal',id:'fb-1'}]}},{plan:freePlan});
 const after=db.docs.get(memoryPath);
 assert.equal(after.grants['method-1'],undefined);
 assert.equal(after.grants['method-2'].proof,'proof-2');
 assert.equal(after.revision,4);
 assert.deepEqual(after.revoked['method-1'],{version:2,reason:'Negative Rückmeldung aus Remy',after:7});
 assert.equal(after.links[0].vote,'bad');
 assert.equal(after.report.bad,1);
 await remy.load(db,uid,input(),binding,{learning:{sources:[{scope:'personal',id:'fb-1'}]}},{plan:freePlan});
 assert.equal(db.docs.get(memoryPath).revision,4)
});

test('foreign feedback and stale proof cannot revoke a current method',async()=>{
 const foreign=await recordedDb();
 foreign.db.docs.set('feedback/fb-x',{userId:'other-user',category:'ai_question',verdict:'bad',
  testCode:'T-1',questionId:'q002',questionSnapshot:question});
 await remy.load(foreign.db,uid,input(),binding,{learning:{sources:[{scope:'personal',id:'fb-x'}]}},{plan:freePlan});
 assert.equal(foreign.db.docs.get(memoryPath).grants['method-1'].proof,'proof-1');
 assert.equal(foreign.db.docs.get(memoryPath).revision,3);

 const stale=await recordedDb(),changed=stale.db.docs.get(memoryPath);
 changed.grants['method-1']={...changed.grants['method-1'],version:3,proof:'proof-new'};
 stale.db.docs.set(memoryPath,changed);
 stale.db.docs.set('feedback/fb-old',{userId:uid,category:'ai_question',verdict:'bad',
  testCode:'T-1',questionId:'q002',questionSnapshot:question});
 await remy.load(stale.db,uid,input(),binding,{learning:{sources:[{scope:'personal',id:'fb-old'}]}},{plan:freePlan});
 const after=stale.db.docs.get(memoryPath);
 assert.equal(after.grants['method-1'].proof,'proof-new');
 assert.equal(after.revision,3);
 assert.equal(after.revoked?.['method-1'],undefined);
 assert.equal(after.links[0].vote,'bad')
});

test('inactive owners and unauthorized teacher links remain isolated',async()=>{
 const inactive=database({...baseDocs(),['users/'+uid]:{status:'disabled',role:'admin'}});
 assert.equal(await remy.load(inactive,uid,input(),binding,{}, {plan:freePlan}),null);
 const teacher='teacher-1',db=database({...baseDocs(),['users/'+teacher]:{status:'active',role:'teacher'}});
 assert.equal(await remy.load(db,teacher,input(),binding,{}, {plan:freePlan}),null)
});
