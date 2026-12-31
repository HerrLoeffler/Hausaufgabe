import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import C from '../visual/core.js';
import * as visual from '../visual-tasks.mjs';
import { nativeQuestion } from '../visual/native-authoring.mjs';
import assessment from '../assessment-functions/lib/assessment-core.js';
import recipePlan from '../functions/lib/recipe-plan.js';

const { JSDOM }=createRequire(new URL('../tools/ui/package.json',import.meta.url))('jsdom');
const source=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');
// Same extraction pattern as tools/ui/regression.test.cjs. Only repository code runs.
function actual(file,names,context) {
  const script=source(file);
  const functions=names.map(name=>{
    const start=script.indexOf('function '+name+'(');
    assert.ok(start>=0,name);
    return script.slice(start,script.indexOf('\n}',start)+2);
  });
  runInNewContext(functions.join('\n'),context);
  return context;
}
const teacher=actual('app.js', ['randomId','round1','initializeTypeData','newQuestion','pushUnique',
  'canonicalImportToken','normalizeQuestionTypeLoose','looseField','numberLoose','normalizeImportedQuestion',
  'getQuestionAudioSrc','sanitizeQuestionForSave'],{crypto:globalThis.crypto,state:{questions:[]},...visual});
function importQuestion(raw) {
  const report={warnings:[],repairs:[]};
  const q=teacher.normalizeImportedQuestion(raw,0,report);
  assert.deepEqual(report,{warnings:[],repairs:[]});
  return q;
}
function setup(t){
  const window=new JSDOM('<div id="secureProgressText"></div><div id="secureOpenText"></div><div id="secureProgressFill"></div><main></main>',{runScripts:'outside-only'}).window;
  const {document,Event}=window;
  Object.assign(globalThis,{document,Event,GC2:C});
  window.GC2=C;
  for(const name of ['sequence-illustrations','renderers']) window.eval(source('visual/'+name+'.js'));
  globalThis.GCRenderer=window.GCRenderer;
  t.after(()=>window.close());
  return document.querySelector('main');
}
function pupil(q,host){
  const saved=JSON.parse(JSON.stringify(teacher.sanitizeQuestionForSave(q)));
  const {paper,gradingKey}=assessment.buildAssessmentContract([saved],'demo'.repeat(10));
  const ctx=actual('secure-student.js',['questionShell','renderQuestion','collectQuestionAnswer','collectAnswers',
    'answerIsComplete','applyDraft','refreshProgress'],{document,currentPaper:paper,...visual,
      $:id=>document.getElementById(id),CSS:{escape:id=>id},formatMathText:text=>text});
  host.replaceChildren(ctx.renderQuestion(paper[0],0));
  return {ctx,grade:()=>assessment.gradeSubmission(gradingKey,
    assessment.sanitizeAnswersForStorage(gradingKey,ctx.collectAnswers())).totalPoints};
}
const tick=()=>new Promise(resolve=>setImmediate(resolve));

test('Remy → editable signal → saved series circuit → secure student DOM → draft restoration → grading', async t=>{
  const host=setup(t);
  const request={topic:'Das gemeinsame Signal',subject:'NT',grade:'6',allowedTypes:['visual'],
    allowedVisualFormats:['table'],imageMode:'none',audioMode:'none',points:1,count:1};
  const q=importQuestion(recipePlan.materialize({},request,0,recipePlan.prepare(request).slots[0]));
  let changed=0;
  visual.renderVisualEditor(host,q,()=>changed++);
  await tick();
  const select=host.querySelector('fieldset select');
  assert.equal(select.value,'parallel');
  select.value='series';
  host.querySelector('fieldset button').click();
  assert.equal(changed,1);assert.equal(JSON.parse(q.visualTask).spec.circuit,'series');
  assert.match(visual.visualSolution(q),/Nur A geschlossen: aus/);
  const {ctx,grade}=pupil(q,host);
  assert.equal(host.querySelectorAll('[data-signal]').length,8);
  assert.equal(host.querySelectorAll('[aria-pressed=true]').length,0);
  assert.doesNotMatch(host.textContent,/Lösung|richtige Antwort/);
  const diagram=host.querySelector('svg').outerHTML;
  const pick=(id,v)=>host.querySelector('[data-signal="'+id+'"][data-mode="'+v+'"]');
  for(const i of [0,1,2,3]) {
    const b=pick('r'+i,'an');b.focus();b.click();
    assert.equal(document.activeElement,pick('r'+i,'an'));
  }
  assert.equal(grade(),0);
  const snapshot=JSON.parse(JSON.stringify(ctx.collectAnswers()));
  host.replaceChildren(ctx.renderQuestion(ctx.currentPaper[0],0));
  ctx.applyDraft(snapshot);
  assert.equal(host.querySelectorAll('[aria-pressed=true]').length,4);
  assert.equal(ctx.$('secureProgressText').textContent,'1 von 1 bearbeitet');
  pick('r0','an').click();ctx.refreshProgress();
  assert.equal(ctx.$('secureProgressText').textContent,'0 von 1 bearbeitet');
  for(const i of [0,1,2])pick('r'+i,'aus').click();
  assert.equal(host.querySelector('svg').outerHTML,diagram);
  assert.equal(grade(),1);
  const readOnly=document.createElement('section');
  visual.mountVisualQuestion(readOnly,ctx.currentPaper[0],snapshot.q1,{readOnly:true});
  assert.equal(readOnly.querySelectorAll('[data-signal]:disabled').length,8);
});

test('Compass accepts keyboard and touch, redraws an edited map and keeps its prompt in sync', async t=>{
  const host=setup(t);
  const q=importQuestion(nativeQuestion({recipe:'compass',north:2,direction:4}));
  visual.renderVisualEditor(host,q,()=>{});await tick();
  const [north,direction]=host.querySelectorAll('fieldset select');
  north.value='6';direction.value='2';host.querySelector('fieldset button').click();
  assert.match(q.text,/östlich/);
  const {grade}=pupil(q,host);
  assert.equal(host.querySelectorAll('[data-hit]').length,8);
  host.querySelector('[data-hit="r2"]').dispatchEvent(new Event('click',{bubbles:true}));
  assert.equal(grade(),0);
  const correct=host.querySelector('[data-hit="r1"]');correct.focus();
  correct.dispatchEvent(new document.defaultView.KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
  assert.equal(grade(),1);
  assert.equal(document.activeElement.dataset.hit,'r1');
});

test('Article word choices remain reusable, picture sequence and number line retain their own controls', t=>{
  const host=setup(t);
  const {grade}=pupil(importQuestion(nativeQuestion({recipe:'article',variant:1})),host);
  assert.equal(host.querySelectorAll('.article-table svg').length,3);
  for(const [i,name] of ['die','der','die'].entries())host.querySelector('[data-signal="r'+i+'"][data-mode="'+name+'"]').click();
  assert.equal(grade(),3);
  host.querySelector('[data-signal="r2"][data-mode="das"]').click();
  assert.equal(grade(),2);
  pupil(importQuestion(nativeQuestion({recipe:'sequence',family:'plant-growth'})),host);
  assert.equal(host.querySelectorAll('[data-sequence-item] svg').length,4);
  pupil(importQuestion(nativeQuestion({recipe:'scale',value:8})),host);
  assert.ok(host.querySelector('svg'));
});

test('Visible editor action inserts all five families without raw JSON and rejects a duplicate before mutation', async t=>{
  const host=setup(t);
  const {nativeSelection,openNativeChooser}=await import('../visual/native-authoring.mjs');
  const template=source('index.html');
  assert.match(template,/id="nativeTaskBtn"[^>]*>Interaktive Aufgabe/);
  const w=document.defaultView;
  // jsdom has no modal top layer. The controls and handlers are the actual app code.
  w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};
  w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new Event('close'));};
  const items=[];
  const open=()=>openNativeChooser({insert:entries=>items.push(...nativeSelection(entries,items).map(importQuestion))});
  const submit=dialog=>dialog.querySelector('[type=submit]').click();
  for(const index of [0,1,2,3,4,5,6]){
    const dialog=open();
    const select=dialog.querySelector('select');select.selectedIndex=index;select.dispatchEvent(new Event('change'));
    assert.equal(dialog.querySelector('textarea').disabled,true);
    submit(dialog);assert.ok(!dialog.isConnected);
  }
  assert.equal(items.length,7);
  for(const q of items)assert.ok(pupil(q,host));
  const dialog=open();
  submit(dialog);
  assert.match(dialog.querySelector('[role=alert]').textContent,/schon enthalten/);
  assert.equal(items.length,7);
  const select=dialog.querySelector('select');select.selectedIndex=7;select.dispatchEvent(new Event('change'));
  const input=dialog.querySelector('textarea');
  input.value=JSON.stringify([{recipe:'scale',value:8},{recipe:'other'}]);submit(dialog);
  assert.equal(items.length,7);
  input.value=JSON.stringify([{recipe:'scale',value:8}]);submit(dialog);
  assert.equal(items.length,8);
});

test('Insertion remains visible during work, and re-enables after both kinds of pending edit', t=>{
  const host=setup(t);
  host.innerHTML='<div id="editorView"><button id="nativeTaskBtn">Interaktive Aufgabe</button></div>';
  const state={currentQuiz:{id:'draft'},user:{uid:'demo'}};
  const ctx=actual('app.js',['nativeTaskVisible','canInsertNativeTask','syncNativeTaskButton'],
    {state,guestTourRepo:null,$:id=>document.getElementById(id)});
  const button=ctx.$('nativeTaskBtn');
  for(const key of ['emmiRevisionRunning','aiVariantsRunning']){
    state[key]=true;
    ctx.syncNativeTaskButton();
    ctx.syncNativeTaskButton(); // e.g. a second refresh on applying the revised test
    assert.ok(!button.hidden && button.disabled && !ctx.canInsertNativeTask());
    state[key]=false;
    ctx.syncNativeTaskButton();
    assert.ok(!button.hidden && !button.disabled && ctx.canInsertNativeTask());
    assert.match(source('app.js'),new RegExp('state[.]'+key+' = false;\\s*syncNativeTaskButton[(][)]'));
  }
  state.currentQuiz.published=true;
  ctx.syncNativeTaskButton();
  assert.ok(button.hidden && button.disabled && !ctx.canInsertNativeTask());
});
