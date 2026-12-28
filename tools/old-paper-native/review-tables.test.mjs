import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {compareTaskCells,teacherTaskRubric} from './wilma-tasks.mjs';
import {blankNativeTable,compileNativeCard} from './native-tasks.mjs';
import {finishNativeStudentLayout,mountAnswerFields,showNativeTableTitle} from './answer-fields.mjs';
const lib=createRequire(new URL('../ui/package.json',import.meta.url));
const {JSDOM}=lib('jsdom');
const core=lib('../../assessment-functions/lib/visual/core.js');
function data(mode='numeric',title='Eingaben vergleichen'){
  const table=blankNativeTable();
  table.title=title;
  table.spec.answerMode=mode;
  if(mode==='text')delete table.spec.numericForm;
  table.solution.cells[0].accepted=mode==='numeric'?['7,50']:['gehe'];
  table.solution.cells[1].accepted=mode==='numeric'?['0']:['rufen','suchen'];
  table.solution.cells.reverse();
  return {type:'visual',table,text:'Ergänze die fehlenden Werte.',points:'2'};
}
const make=(mode,title)=>compileNativeCard(data(mode,title),'q',1);
test('cell comparison uses the key by cell id, honors decimals and does not lose zeroes',()=>{
 const q=make(),prev=structuredClone(q);
 const a={r2c2:0,r1c2:'7.5'};
 assert.deepEqual(compareTaskCells(q,JSON.stringify(a),core)?.map(c=>[c.row,c.column,c.actual,c.matches]),[[1,2,'7.5',true],[2,2,'0',true]]);
 const b=compareTaskCells(q,{r2c2:'1'},core);
 assert.deepEqual(b?.map(c=>[c.expected,c.actual,c.matches]),[['7,50','',false],['0','1',false]]);
 assert.deepEqual(q,prev);assert.deepEqual(a,{r2c2:0,r1c2:'7.5'});
});
test('text alternatives, missing answers and an invalid cell are distinguished without inferring solutions',()=>{
 const q=make('text');
 const b=compareTaskCells(q,{r1c2:'ging',r2c2:'suchen'},core);
 assert.deepEqual(b?.map(c=>[c.expected,c.matches]),[['gehe',false],['rufen / suchen',true]]);
 assert.deepEqual(compareTaskCells(q,undefined,core)?.map(c=>c.actual),['','']);
 for(const val of ['malformed',{x:'unexpected'},{r2c2:['rufen']},[]])assert.equal(compareTaskCells(q,val,core),null);
 assert.equal(compareTaskCells({type:'text'},'',core),null);
 assert.equal(compareTaskCells({...q,visualTask:'invalid'},'',core),null);
 assert.equal(compareTaskCells(q,'',{}),null);
 assert.equal(compareTaskCells(q,'',{grade:()=>({details:[{},{}]})}),null);
});
test('table and selection hints name only the verified scoring rule, and respect explicit criteria',()=>{
 const q=make('text');
 assert.match(teacherTaskRubric(q,'','Schlüssel'),/2 Zellen einzeln.*Zelle 1 Punkt.*Zeile und Spalte/);
 assert.match(teacherTaskRubric({...q,points:1},'','Werte'),/0,5 Punkte/);
 assert.equal(teacherTaskRubric({...q,points:1.5},'','Werte'),'Werte');
 assert.equal(teacherTaskRubric(q,'Eigene Vorgabe','Werte'),'Eigene Vorgabe\nWerte');
 assert.match(teacherTaskRubric({type:'multi',options:[{correct:true},{correct:false}]},'','A'),/Mindestens 0 Punkte/);
 assert.equal(teacherTaskRubric({type:'multi',options:[{correct:false}]},'',''),'');
 assert.throws(()=>make('text','  '),/Tabellentitel/);
});
test('the actual student view titles a table after re-mount without reusing a private answer',async()=>{
 const dom=new JSDOM('<section><div class="gc-visual"></div></section>');
 const doc=dom.window.document,section=doc.querySelector('section'),host=section.firstChild;
 const html='<div class="table-scroll"><table class="answer-table"><thead><tr><th>A</th><th>B</th></tr></thead><tbody><tr><td>Wort</td><td><input></td></tr></tbody></table></div>';
 const q=make('text','Verben <b>im Präsens</b>'),t=JSON.parse(q.visualTask);
 delete t.solution;delete t.rationale;q.visualTask=JSON.stringify(t);
 host.innerHTML=html;finishNativeStudentLayout(section,q);
 assert.equal(section.querySelector('caption').textContent,t.title);
 host.innerHTML=html;await Promise.resolve();
 assert.equal(section.querySelector('caption').textContent,t.title);
 finishNativeStudentLayout(section,q);
 assert.equal(section.querySelectorAll('caption').length,1);assert.equal(doc.querySelectorAll('style[data-remy-learner-table]').length,1);
 assert.equal(section.querySelector('b'),null);assert.doesNotMatch(section.textContent,/rufen|gehe/);
 const blank=doc.createElement('table');showNativeTableTitle(blank,{title:'Tabelle'});assert.equal(blank.caption,null);dom.window.close();
});
test('student preview names the gaps and preserves an existing accessible name and all field labels',()=>{
 const dom=new JSDOM('<section><div class="gapSentence"><input class="inlineGap"/><input class="inlineGap" aria-label="Wort 2"/></div></section>');
 const section=dom.window.document.querySelector('section');finishNativeStudentLayout(section,{type:'gapfill'});
 assert.deepEqual([...section.querySelectorAll('input')].map(e=>e.getAttribute('aria-label')),['Lücke 1','Wort 2']);
 assert(mountAnswerFields(section,{type:'text',text:'Prüfe.\nAntwortfelder: Korrektur · Begründung',manualReview:true}));
 assert.deepEqual([...section.querySelectorAll('textarea')].map(e=>e.getAttribute('aria-label')),['Korrektur','Begründung']);
 dom.window.close();
});
