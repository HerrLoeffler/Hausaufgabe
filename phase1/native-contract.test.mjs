import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {nativeQuestion} from '../visual/native-authoring.mjs';
import * as editor from '../visual-tasks.mjs';
import C from '../visual/core.js';
import plan from '../functions/lib/recipe-plan.js';
import signal from '../functions/lib/signal-recipe.js';
import {normalizeQuestion,validateQuestion} from '../functions/lib/validation.js';
import assessment from '../assessment-functions/lib/assessment-core.js';
import server from '../functions/lib/visual-task.js';
import teacher from '../assessment-functions/lib/teacher-answer-decoder.js';

globalThis.GC2=C;
const input={topic:'Das gemeinsame Signal',subject:'NT',grade:'6',allowedTypes:['visual'],
  allowedVisualFormats:['table'],imageMode:'none',audioMode:'none',points:1,count:1};
const circuits=['parallel','series'];
const code=(mask)=>Object.fromEntries([0,1,2,3].map(i=>['r'+i,(mask & (1<<i))?'an':'aus']));
const draft=circuit=>nativeQuestion({recipe:'signal',circuit});
const secret='test'.repeat(10);
const publish=q=>assessment.buildAssessmentContract([{id:'q1',...q}],secret);

test('Remy schedules at most one exact one-point signal in the real plan, with no silent downgrade',()=>{
  for (const circuit of circuits){
    const req={...input,topic:circuit==='parallel'?'Parallelschaltung mit zwei Schaltern':'Schalter in Reihenschaltung'};
    const slot=plan.prepare(req).slots[0];assert.equal(slot.circuit,circuit);
    const q=normalizeQuestion(plan.materialize({type:'text'},req,0,slot));
    assert.deepEqual(validateQuestion(q,req),[]);
    assert.deepEqual(plan.slotErrors(q,slot),[]);
    for (const invalid of [{type:'text'},draft(circuit==='parallel'?'series':'parallel'),
       {...q,visualTask:JSON.stringify(C.example('table',{maxPoints:1}))},{...q,points:2}]){
      assert.ok(plan.slotErrors(invalid,slot).length);
    }
    const p=plan.prepare({...req,count:20,points:20});
    assert.equal(p.slots.filter(s=>s.recipeId===signal.ID).length,1);
    assert.equal(p.slots.length,20);
    assert.equal(p.slots.reduce((sum,s)=>sum+s.points,0),20);
  }
  for(const delta of [{allowedTypes:['text']},{allowedVisualFormats:['angle']},{subject:'Deutsch'},
    {generationMode:'variant'},{materialMode:'only'},{materials:[{}]},{imageMode:'exact'},{audioMode:'exact'},
    {audioAnswerQuestionCount:1},{topic:'Stromkreise'},{topic:'Keine Parallelschaltung mit Schaltern'},
    {topic:'Schalter in Reihenschaltung und Parallelschaltung'},{points:2},{notes:'[[GRADECREW_CONTENT_LOCALE=en-GB]]'}]){
    assert.ok(!plan.prepare({...input,...delta}).slots.some(s=>s.recipeId===signal.ID));
  }
});

test('Emmi changes topology and revision, retains the original, refuses a lost or mismatched signal',()=>{
  const question=draft('parallel');
  const edit=signal.revisionPlan({question,instruction:'Ändere die Schaltung auf Reihenschaltung.'},['visual'],['table']);
  assert.equal(edit.target,'series');
  const next=signal.signalQuestion(edit.target,{previous:question});
  assert.equal(JSON.parse(next.visualTask).revision,1);
  assert.deepEqual(signal.revisionErrors(edit,next),[]);
  assert.ok(signal.revisionErrors(edit,question).length);
  assert.ok(signal.revisionErrors(edit,{type:'text'}).length);
  assert.equal(signal.revisionPlan({question,instruction:'Keine Reihenschaltung'},['visual'],['table']).target,null);
  assert.equal(JSON.parse(question.visualTask).spec.circuit,'parallel');
  assert.notEqual(publish(question).authoringFingerprint,publish(next).authoringFingerprint);
});

test('All 32 complete tables, partial, missing and malformed answers agree on both real grading paths',()=>{
  for(const circuit of circuits){
    const q=draft(circuit);
    const {paper,gradingKey}=publish(q);
    assert.equal(assessment.assertNoSolutionLeak(paper),true);
    const payload=JSON.parse(paper[0].visualTask);
    for(const key of ['solution','review','provenance','rationale'])assert.ok(!Object.hasOwn(payload,key));
    assert.ok(!JSON.stringify(payload).includes('"accepted"'));
    const expected=circuit==='parallel'?14:8;
    const valid=code(expected);
    const grade=answer=>assessment.gradeSubmission(gradingKey,assessment.sanitizeAnswersForStorage(gradingKey,{q1:answer})).totalPoints;
    for(let i=0;i<16;i++){
      const answer=code(i);
      assert.equal(editor.visualAnswered(paper[0],answer),true);
      assert.equal(grade(answer),+(i===expected));
      assert.equal(editor.evaluateVisual(q,answer).awarded,grade(answer));
    }
    for(const malformed of [undefined,null,{},[],true,{r0:'aus'},{...valid,r1:null},{...valid,r1:''},
      {...valid,r0:['aus']},{...valid,r1:'ja'},{...valid,grade:1},{...valid,r0:' AUS '}]){
      assert.equal(editor.visualAnswered(paper[0],malformed),false);
      assert.equal(grade(malformed),0);
    }
    const stored=assessment.sanitizeAnswersForStorage(gradingKey,{q1:valid});
    assert.deepEqual(JSON.parse(teacher.decodeQuestionAnswer(q,stored.q1,secret)),valid);
  }
  const ordinary=C.example('table');
  assert.equal(C.grade(ordinary,{b:'0,5'}).points,1);
});

test('Server rejects key, label, application or geometry drift during publication',()=>{
  for(const mutate of [
    t=>t.spec.circuit='series',t=>t.spec.rows.pop(),t=>t.spec.circuit='anything',
    t=>t.spec.rows[0][0].text='Fraglich',t=>t.spec.rows[0][1].id='r9',
    t=>t.solution.cells[0].accepted=['an'],t=>t.solution.cells[0].accepted.push('an'),
    t=>t.spec.rows[0][1].text='an',t=>t.spec.rows[0][1].control='operation',
    t=>t.spec.layout='dreisatz',t=>t.spec.script='none',t=>t.maxPoints=2]){
    const q=draft('parallel'),t=JSON.parse(q.visualTask);mutate(t);
    const visualTask=JSON.stringify(t);
    assert.throws(()=>server.parseVisualTask(visualTask));
    assert.throws(()=>publish({...q,visualTask,points:t.maxPoints}));
  }
  for(const bad of [{recipe:'signal',circuit:'parallel',html:'wrong'},{recipe:'compass',north:1,direction:2},
    {recipe:'article',variant:5},{recipe:'scale',value:25},{recipe:'sequence',family:'unknown'}])assert.throws(()=>nativeQuestion(bad));
});

test('All closed imports are student-safe, survive the actual editor serializer, and are graded independently',()=>{
  const cases=[
    [{recipe:'scale',value:15},.75],[{recipe:'scale',value:7},.35],[{recipe:'scale',value:8},.4],[{recipe:'scale',value:16},.8],
    [{recipe:'article',variant:0},{r0:'die',r1:'der',r2:'das'}],
    [{recipe:'article',variant:1},{r0:'die',r1:'der',r2:'die'}],
    [{recipe:'article',variant:2},{r0:'die',r1:'der',r2:'der'}]];
  for(const [north,targets] of [[2,[3,5,7,1]],[4,[5,7,1,3]],[6,[7,1,3,5]]])
    targets.forEach((value,i)=>cases.push([{recipe:'compass',north,direction:i*2},['r'+value]]));
  for (const [family,order] of [['plant-growth',['seed','germination','seedling','flowering']],['butterfly',['egg','caterpillar','chrysalis','butterfly']]]){
    const source={recipe:'sequence',family};
    const cards=JSON.parse(nativeQuestion(source).visualTask).spec.items;
    cases.push([source,order.map(name=>cards.find(card=>card.illustration===name).id)]);
  }
  for(const [source,answer] of cases){
    const q=nativeQuestion(source);
    assert.equal(editor.normalizeVisualTask(q),q.visualTask);
    assert.deepEqual(validateQuestion(normalizeQuestion(q)),[]);
    const {paper,gradingKey}=publish(q);
    assert.ok(assessment.assertNoSolutionLeak(paper));
    assert.ok(editor.visualAnswered(paper[0],answer));
    assert.equal(assessment.gradeQuestion(gradingKey[0],answer).autoPoints,q.points);
    assert.equal(assessment.gradeQuestion(gradingKey[0],null).autoPoints,0);
  }
});

test('Mirrored visual implementation stays byte-identical across independent packages',()=>{
  const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
  for(const dir of ['functions','assessment-functions'])assert.equal(read(dir+'/lib/visual/core.js'),read('visual/core.js'));
  assert.equal(read('functions/lib/visual-task.js'),read('assessment-functions/lib/visual-task.js'));
});

test('Changing the direction in free text or changing both prompt copies cannot invalidate the key silently',()=>{
  const q=nativeQuestion({recipe:'compass',north:6,direction:2});
  const other=q.text.replace('östlich','westlich');
  const altered={...q,text:other};
  assert.throws(()=>publish(altered));
  assert.throws(()=>editor.normalizeVisualTask(altered));
  assert.ok(validateQuestion(normalizeQuestion(altered)).length);
  const t=JSON.parse(q.visualTask);
  t.prompt=other;
  assert.throws(()=>publish({...altered,visualTask:JSON.stringify(t)}));
  assert.throws(()=>publish({...q,audioPresentation:'listening-only',audioInstruction:other}));
});

test('Automatic pilot needs explicit year six, no conflicting teacher notes and no reserved media slots',()=>{
  const hasSignal=delta=>plan.prepare({...input,...delta}).slots.some(s=>s.recipeId===signal.ID);
  for(const grade of [6,'6. Klasse','Klasse 6','6. Jahrgangsstufe'])assert.ok(hasSignal({grade,notes:'[[GRADECREW_CONTENT_LOCALE=de-DE]]'}));
  for(const grade of [undefined,'','5','7','16','5/6','6 und 7','Klasse 10'])assert.ok(!hasSignal({grade}));
  for(const notes of ['keine Schalteraufgabe','nur Freitext','Statt der Tabelle bitte eine Zeichnung','[[GRADECREW_CONTENT_LOCALE=de-DE]] Ohne Bilder'])assert.ok(!hasSignal({notes}));
  for(const key of ['imageQuestionCount','imageAnswerQuestionCount','audioQuestionCount','solutionAudioQuestionCount','audioAnswerQuestionCount'])assert.ok(!hasSignal({[key]:1}));
  for(const topic of ['Das gemeinsame Signal eines Zuges','Schalter in Reihenschaltung mit Widerständen','Schalter im Alltag','Schaltung ohne Lampen'])assert.ok(!hasSignal({topic}));
  for(const topic of ['Parallelschaltung mit vier Schaltern','Reihenschaltung mit 10 Schaltern','Parallelschaltung mit zwei Schaltern und zwei Lampen','Schalter in Reihe mit 2 Lampen'])assert.ok(!hasSignal({topic}));
  for(const topic of ['Schalter in Reihe','2 Schalter in Parallelschaltung mit 1 Lampe','Reihenschaltung mit zwei Schaltern und einer Lampe'])assert.ok(hasSignal({topic}));
  assert.ok(draft('parallel').visualTask);
});

test('Article points survive partial submission without marking empty fields complete',()=>{
  const q=nativeQuestion({recipe:'article',variant:0});
  const {paper,gradingKey}=publish(q);
  for(const [a,expected] of [[{},0],[{r0:'die'},1],[{r0:'die',r1:'der'},2],[{r0:'die',r1:'der',r2:''},2],
    [{r0:null,r1:'der',r2:'das'},2],[{r0:'der',r1:'der'},1],[{r0:['die'],r1:'der'},0],[{r0:'die',other:'das'},0]]){
    assert.equal(editor.visualAnswered(paper[0],a),false);
    assert.equal(editor.evaluateVisual(q,a).awarded,expected);
    const stored=assessment.sanitizeAnswersForStorage(gradingKey,{q1:a});
    assert.equal(assessment.gradeSubmission(gradingKey,stored).totalPoints,expected);
  }
  assert.equal(assessment.gradeQuestion(gradingKey[0],{r0:'die',r1:'der',r2:'das'}).autoPoints,3);
});
