import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import assessment from '../../assessment-functions/lib/assessment-core.js';
import {paperNoteText} from './answer-fields.mjs';
import {originalImageAlt,readOriginalCrop} from './original-view.mjs';
import {paperFieldNames,paperPrompt,remyQuestion,remyGapRows,remyGapPreview,remySourceReady} from './remy-format.mjs';
const img='data:image/jpeg;base64,/9j/2Q==';
const source=()=>({id:'local1',type:'text',text:'Aufgabe 3 · Seite 2\nLies das Diagramm.\nAntwortfelder: 1. Links · 2. Rechts · '+paperNoteText,
  imageDataUrl:img,imageByteSize:4,imageAlt:'Aufgabenblatt, Seite 2',manualReview:true,acceptedAnswers:['alter Schlüssel'],
  solutionCriteria:[{secret:true}],paperPartsV1:'alt',points:2.5,position:3,_typeVersions:{gapfill:{text:'Privat'}}});
const multi=()=>({type:'multi',text:'Was stimmt?',options:['A','B','C'].map((text,i)=>({text,correct:i!==1,extra:'privat'}))});
const contract=q=>assessment.buildAssessmentContract([q],randomBytes(32).toString('hex'));
test('authoring does not guess an answer, and never carries an old key, marker, or annotation into a new type',async()=>{
 const q=source();q.imageAlt=await originalImageAlt(q,{imageDataUrl:img,width:120,height:60,fields:[{x:2,y:4,w:40,h:8}]});
 const original=structuredClone(q),next=remyQuestion(q,multi());
 assert.deepEqual(q,original);assert.ok(await readOriginalCrop(q));
 assert.deepEqual(next,{type:'multi',id:q.id,position:3,points:2.5,text:'Was stimmt?',imageDataUrl:img,imageByteSize:4,imageAlt:'Abbildung aus dem Aufgabenblatt',options:[
  {text:'A',correct:true},{text:'B',correct:false},{text:'C',correct:true}]});
 const {paper,gradingKey}=contract(next);assessment.assertNoSolutionLeak(paper);
 assert.equal(paper[0].image.src,img);assert.equal(paper[0].options.length,3);
 assert.equal(assessment.gradeQuestion(gradingKey[0],[paper[0].options[0].id,paper[0].options[2].id]).awardedPoints,2.5);
});
test('a worksheet prompt is editable without the answer-field marker, generated heading or free scratch space',()=>{
 const q=source();assert.deepEqual(paperFieldNames(q),['1. Links','2. Rechts']);
 assert.equal(paperPrompt(q),'Lies das Diagramm.');
 assert.deepEqual(paperFieldNames({...q,type:'visual',visualTask:JSON.stringify({format:'table',spec:{rows:[[{input:true},{input:false},{input:true}]]}})}),['Zeile 1, Spalte 1','Zeile 1, Spalte 3']);
 assert.deepEqual(paperFieldNames({...q,type:'number'}),['Antwort']);
 assert.equal(paperPrompt({...q,text:'Aufgabe 8 · Seite 3\nBearbeite die abgebildete Aufgabe.'}),'');
});
test('the gap editor creates fields in reading order and public rendering and grading separate the expected values',()=>{
 const rows=remyGapRows(paperFieldNames(source()));assert.equal(rows,'1. Links: [ ]\n2. Rechts: [ ]');
 assert.throws(()=>remyQuestion(source(),{type:'gapfill',text:rows}));
 const text='Zuerst [vier|4], dann [elf].';
 const q=remyQuestion(source(),{type:'gapfill',text,media:'none'});
 assert.equal(q.imageDataUrl,undefined);assert.deepEqual(q.gapColors,[]);
 assert.equal(remyGapPreview(text),'Zuerst ____, dann ____.');
 const {paper,gradingKey}=contract(q);assessment.assertNoSolutionLeak(paper);
 assert.equal(paper[0].segments.filter(x=>x.type==='gap').length,2);
 assert.doesNotMatch(JSON.stringify(paper),/vier|elf/);
 assert.equal(assessment.gradeQuestion(gradingKey[0],['4','elf']).awardedPoints,2.5);
});
test('old fields and partial bracket annotations cannot slip into the public prompt',()=>{
 for(const bad of ['[offen','a]','[ [A]]','[]','[a|]','[ ]','Keine Lücke','Antwortfelder: [a] · b','[x]\u0000'])
  assert.throws(()=>remyQuestion(source(),{type:'gapfill',text:bad}),bad);
});
test('native number needs an explicit value and accepts German decimals, a nonnegative tolerance and a unit',()=>{
 const value={type:'number',text:'Wie viel?',numericAnswer:'-1,5',unit:'m',tolerance:'0,1'};
 const n=remyQuestion(source(),value);
 assert.equal(n.numericAnswer,-1.5);assert.equal(n.tolerance,.1);assert.equal(n.unit,'m');
 for(const bad of ['',null,'1x','1 2','1e9','NaN','Infinity'])assert.throws(()=>remyQuestion(source(),{...value,numericAnswer:bad}));
 assert.throws(()=>remyQuestion(source(),{...value,tolerance:'-1'}));
});
test('one correct answer in single and dropdown, multiple answers in multi, no blank or duplicate options',()=>{
 for(const type of ['single','dropdown']){
  const value={...multi(),type};assert.throws(()=>remyQuestion(source(),value));
  value.options[2].correct=false;
  assert.equal(remyQuestion(source(),value).options.filter(o=>o.correct).length,1);
 }
 for(const options of [[],[{text:'A',correct:true}],multi().options.map(o=>({...o,correct:false})),multi().options.map(o=>({...o,text:' A '})),
  [...multi().options,{text:' '}],[...multi().options,{text:' b'}],Array.from({length:21},(_,i)=>({text:String(i),correct:i===0}))])
  assert.throws(()=>remyQuestion(source(),{...multi(),options}));
});
test('manual answer, binary and media retain only fields from the selected type',()=>{
 const q=source();const open=remyQuestion(q,{type:'text',text:'Erkläre.'});
 assert.deepEqual(open.acceptedAnswers,[]);assert.equal(open.manualReview,true);
 assert.equal(remyQuestion(q,{type:'truefalse',text:'Stimmt das?',correctBoolean:false}).correctBoolean,false);
 assert.throws(()=>remyQuestion(q,{type:'truefalse',text:'Stimmt das?'}));
 assert.throws(()=>remyQuestion(q,{...multi(),media:'crop',crop:'https://example.invalid/a'}));
 assert.throws(()=>remyQuestion(q,{...multi(),media:'other'}));
 assert.throws(()=>remyQuestion(q,{...multi(),type:'admin'}));
 assert.throws(()=>remyQuestion(q,{...multi(),text:' '}));
});
test('only imported source cards without active tasks, unrelated layers or audio can be converted',()=>{
 const q=source();assert.equal(remySourceReady(q),true);
 for(const patch of [{imageAlt:'Urlaub'}, {imageDataUrl:'https://example.invalid/'},{audioScript:'alt'},{solutionAudioDataUrl:'hidden'},
  {digitizationVersion:1},{scanMode:'view'},{type:'gapfill'},{_typeChanging:true},{points:0},{imageUrl:'http://example.invalid/x'}, {position:0}])
  assert.equal(remySourceReady({...q,...patch}),false,JSON.stringify(patch));
});

test('suggests the printed field names only for unedited, unambiguous original prompts',()=>{
 const stem='Aufgabe 8 · Seite 4\nWas kostet die Ware?\nGegeben:\nmit Preisangabe\nGesucht:\nAntwort:\n';
 const labels='Antwortfelder: 1. Antwort · 2. Antwort · 3. Rechenweg · 4. Antwort';
 const q={...source(),text:stem+labels};
 assert.deepEqual(paperFieldNames(q),['1. Gegeben','2. Gesucht','3. Rechenweg','4. Antwort']);
 assert.equal(paperFieldNames({...q,text:q.text.replace('1. Antwort','1. Nettopreis')})[0],'1. Nettopreis');
 for(const patch of [q.text.replace('Gesucht:', 'Angaben:'),q.text.replace('Gegeben:', 'Gesucht:')])
   assert.equal(paperFieldNames({...q,text:patch})[0],'1. Antwort');
 assert.equal(paperFieldNames({...q,imageAlt:'Beispiel'})[0],'1. Antwort');
 assert.deepEqual(paperFieldNames({...q,text:'Aufgabe 2 · Seite 1\nFahrrad A\nFahrrad B\nAntwort:\nAntwortfelder: 1. Rechenweg · 2. Rechenweg · 3. Antwort'}),
   ['1. Rechenweg A','2. Rechenweg B','3. Antwort']);
});
test('teacher crops include both price boxes, handle rounding and reject margins outside their image',async()=>{
 const {paperRegion}=await import('./remy-format.mjs');
 assert.deepEqual(paperRegion(1400,940,[2,17,2,52]),{x:28,y:160,w:1344,h:291});
 assert.deepEqual(paperRegion(1400,766,[67,10,2,54]),{x:938,y:77,w:434,h:275});
 assert.deepEqual(paperRegion(320,199,[0,0,0,0]),{x:0,y:0,w:320,h:199});
 for(const edges of [[48,0,52,1],[5,20,3,82],[-1,0,0,0],[0,0,0,100],[0.2,0,0,0],[0,0],[0,0,0,NaN]])assert.equal(paperRegion(1400,940,edges),null);
 assert.equal(paperRegion(0,0,[0,0,0,0]),null);
});
