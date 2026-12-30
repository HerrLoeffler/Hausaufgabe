import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {scanRequest,mountPractice} from './phone-entry.mjs';
const {JSDOM}=createRequire(import.meta.url)(process.env.JSDOM_PATH||'jsdom');
const dom=new JSDOM('<body></body>',{pretendToBeVisual:true});
for(const k of ['window','document','MutationObserver'])globalThis[k]=dom.window[k];
const tick=()=>new Promise(resolve=>setTimeout(resolve,30));
test('Permission errors are distinguished and no retry is attempted',async()=>{
 for(const [cause,expected] of [['Scans sind nur für ausdrücklich freigegebene fiktive Testarbeiten verfügbar.',/diesen Test/],['Die Teilnahme stimmt nicht überein.',/selben Browser/],['unknown',/für diesen Versuch/]]){
  let count=0;
  await assert.rejects(scanRequest(async()=>{count++;throw {code:'permission-denied',cause:{message:cause}}},{}),expected);
  assert.equal(count,1);
 }
});
test('Local preview, no upload, dispose and disabled guards',async()=>{
 let starts=0;const host=document.createElement('div'),answer=document.createElement('textarea');
 document.body.replaceChildren(host,answer);
 const stop=mountPractice(host,answer,async o=>{
   assert.equal(o.practice,true);starts++;
   return {file:new Blob(['mock']),signature:[1],next:starts<2};
 });
 const button=host.querySelector('button');answer.disabled=true;button.click();answer.disabled=false;
 assert.equal(starts,0);button.click();await tick();
 assert.equal(host.querySelectorAll('img').length,2);
 host.querySelector('button:last-child:not(:first-child)').click();
 assert.equal(host.querySelectorAll('img').length,1);stop();assert.equal(host.children.length,0);
});
for(const file of process.argv.slice(2)){
 test(file+' actual render, saved draft, submission and scan controls',async()=>{
  const text=readFileSync(file,'utf8');
  function fn(name){const start=text.indexOf('function '+name+'(');assert.ok(start>=0);return text.slice(start,text.indexOf('\n}',start)+2)}
  const question={type:'text',id:'essay',text:'Titel',answerFormat:'essay',scanMode:'correct'};
  const root=pathToFileURL(file.replace(/(wilma\/)?secure-student.js$/,'')).href;
  const scanRoot=pathToFileURL('build-phone/').href;
  const source=[fn('renderQuestion'),fn('applyDraft'),fn('collectQuestionAnswer')].join('\n').replaceAll("import('/scan/", "import('"+scanRoot+"scan/");
  const setup={currentQuiz:{subject:'Deutsch'},currentPaper:[question],CSS:{escape:x=>x},firebaseConfig:{projectId:'gradecrew-staging-2026'},questionShell:()=>{
   const s=document.createElement('section');s.className='secureQuestion';s.dataset.qid='essay';s.innerHTML='<h2 id="task">Titel</h2>';return s;
  },refreshProgress(){},installTextAnswerCounter(){},mountMathAnswerTools(){throw Error('math in German essay')},api:{scanEvidence(){throw Error('practice called server')}}};
  const {renderQuestion,collectQuestionAnswer,applyDraft}=Function(...Object.keys(setup),'quizId',source+';return {renderQuestion,collectQuestionAnswer,applyDraft}')( ...Object.values(setup),'2E5GZ6V3');
  const section=renderQuestion(question,0);document.body.replaceChildren(section);await tick();
  const field=section.querySelector('.secureEssayInput'),zone=section.querySelector('.essayScanArea');
  assert.equal(zone.previousElementSibling.id,'task');assert.equal(zone.nextElementSibling,field);
  assert.equal(zone.querySelector('button').textContent,'Aufsatz live scannen');
  zone.innerHTML='<input type=file><textarea>Änderung</textarea>';
  applyDraft({essay:'Überschrift\n\nIch wahr da.'});
  assert.equal(collectQuestionAnswer(question,section),'Überschrift\n\nIch wahr da.');
  assert.equal(zone.querySelector('textarea').value,'Änderung');
  section.remove();await tick();
 });
}
