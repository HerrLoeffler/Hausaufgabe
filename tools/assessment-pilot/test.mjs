import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {fixture,simulate,modes} from './scenarios.mjs';
import {roles,version,question,makeDraft,recipes,preference,evidence,select,reconcile} from './pilot.mjs';
const require=createRequire(import.meta.url);
const validator=process.env.REMY_ROOT?require(resolve(process.env.REMY_ROOT,'lib/validation.js')).validateTest:null;
function validate(t,opts){
  assert.equal(new Set(t.questions.map(q=>q.text)).size,t.questions.length);
  for(const q of t.questions)assert.ok(Number.isFinite(q.numericAnswer)&&q.numericAnswer>0);
  return validator?validator(t,opts):t.questions.length===6&&t.questions.reduce((n,q)=>n+q.points,0)===15?[]:['missing'];
}
for(const mode of Object.keys(modes))test(mode+' / 64 Varianten'+(validator?' · Remy':''),async()=>{
  for(let n=0;n<64;n++){
    const r=await simulate(mode,n,validate);
    assert.equal(r.publish,false);
    assert.equal(r.complete,mode!=='missing',JSON.stringify(r.issues));
    assert.equal(r.trace.length,['local','offline'].includes(mode)?0:mode==='budget'?1:2);
    if(mode==='budget')assert.equal(r.reservations,0);
    if(mode==='normal')assert.equal(r.receipts.length,2);
    const flagged=r.slots.filter(s=>s.review).map(s=>s.i);
    assert.deepEqual(flagged,({budget:[3,4,5],offline:[3,4,5],timeout:[3,4,5],partial:[4],conflict:[3],blocked:[3],missing:[3]})[mode]||[]);
    if(mode==='reroute')assert.deepEqual(r.trace.map(t=>t.model),['claude-fable-5-2','gemini-3.8-flash']);
    if(mode==='conflict')assert.deepEqual(r.slots[3].q,question(3,n));
    if(mode==='missing')assert.equal(r.slots[3].q,null);
    if(mode==='blocked')assert.equal(r.slots[3].origin,'Reserve');
  }
});
test('unsigned, unknown and expired routes unavailable',()=>{
  assert.throws(()=>select({},roles[0],['openai']));
  assert.throws(()=>select(fixture(),roles[0],['openai'],null,Date.now()+65000));
  assert.throws(()=>select(fixture(),'free_text_grading',['openai']));
  assert.throws(()=>select(fixture(),roles[1],['anthropic'],'anthropic'));
});
test('no key in blind payload, no retry after failure',async()=>{
  let count=0;
  const r=await makeDraft({seed:0,validate,allowLocal:()=>false,policy:fixture(),available:['openai','anthropic'],
    call:async({payload,role})=>{
      count++;
      if(role===roles[0])return payload.map(({i})=>({i,seed:4}));
      for(const row of payload)assert.deepEqual(Object.keys(row).sort(),['i','text','unit']);
      throw Error('outage');
    }});
  assert.equal(count,2);assert.ok(r.complete&&r.slots.every(s=>s.review&&s.reason==='Zweitprüfung fehlt'));
});
test('confidence gate never grants use and excludes repeats, silence and conflicts',()=>{
  const recipe=recipes[0],rows=Array.from({length:299},(_,i)=>({version,recipe,source:'adjudicated-holdout',caseId:String(i),outcome:'pass'}));
  const result=r=>evidence(r,recipe);
  assert.equal(result(rows.slice(1)).stretchTarget,false);
  assert.equal(result(rows).eligibleForReview,true);
  assert.equal(result(rows.slice(0,28)).eligibleForReview,false);
  assert.equal(result(rows.slice(0,29)).eligibleForReview,true);
  assert.equal(result(rows).runtimeAuthorized,false);
  assert.equal(result([...rows,...rows]).n,299);
  assert.equal(result(rows.map(r=>({...r,source:'used'}))).n,0);
  assert.ok(result([...rows,{...rows[0],outcome:'critical'}]).conflict);
  assert.equal(evidence(rows,recipe,.025).stretchTarget,false);
});
test('teacher data does not cross accounts',()=>{
  const recipe=recipes[0],row={teacher:'T',draft:'D',version,recipe,verdict:'good'};
  const r=preference([row,row,{...row,teacher:'A'},{...row,verdict:'bad'}],'T',recipe);
  assert.equal(r.seen,1);assert.ok(r.needsReview);
});
test('Wilma never issues final grade or invents zero',()=>{
  const a={score:2,quote:'Bach'};
  for(const b of [a,null,{...a,score:1},{...a,quote:'Wald'}]){
    const r=reconcile('Am Bach',3,a,b);assert.ok(r.teacherRequired);assert.equal(r.finalScore,null);
  }
  assert.deepEqual(reconcile('Am Bach',3,null,null).scores,[]);
  assert.equal(reconcile('Am Bach',3,a,{...a,score:1}).attention,'Abweichung');
});

test('an explicit personal rejection picks a reserve, not silence or a different account',async()=>{
  const event={version,teacher:'demo',draft:'D1',recipe:recipes[0],verdict:'bad'};
  for(let n=0;n<64;n++){
    const r=await simulate('local',n,validate,[event]);
    assert.ok(r.complete&&r.slots[0].origin==='Reserve'&&r.slots[0].review);
    assert.equal(r.reservations,0);
  }
  for(const e of [{...event,teacher:'else'},{...event,verdict:'used'},{...event,version:'old'}]){
    assert.equal((await simulate('local',1,validate,[e])).slots[0].origin,'Fundus');
  }
});
