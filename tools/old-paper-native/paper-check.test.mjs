import {test} from 'node:test';
import assert from 'node:assert/strict';
import {inspectFiles,asManualDraft,checkCoverage,modelSuggestions,numericCells,equalShare} from './paper-check.mjs';

const file=(name,text)=>new File([text],name);
const paper=file('Übung.docx','Auftrag'),key=file('Antwort.docx','Quelle');
const group=(number,displayedPoints)=>({id:'group'+number,number,text:'Arbeitsauftrag',displayedPoints});
const question=(num,parentId,points)=>({id:'answer'+num,type:'text',text:'Antwort',parentId,points});
const table=()=>({...group(4,3),richBlocks:[{kind:'table',columns:['Beschreibung','Merkmal','Wert','Ergebnis'],
  rows:[['X','a','',''],['Y','b','',''],['Z','c','','']]}]});

test('Do not infer PDF geometry for other materials',async()=>{
  const result=await inspectFiles({paper,key});
  assert.equal(result.layout,null);
  assert.equal(result.solutionPages,null);
  assert.equal(result.draft,undefined);
  assert(!('answer' in result));
});
test('Reject duplicate bytes even under another name',async()=>{
  await assert.rejects(inspectFiles({paper,key:file('Beispiel.pdf','Auftrag')}),/zweimal/);
});
test('Flag apparent role swap before any renderer runs',async()=>{
  await assert.rejects(inspectFiles({paper:file('Mein_Loesungen_1.pdf','a'),key:file('Mein_Probe_1.pdf','b')}),/vertauscht/);
});
test('Package is never a fallback for loose JSON',async()=>{
  await assert.rejects(inspectFiles({paper,key,bundle:file('eigene.json','{}')}),/unbekannt/);
  await assert.rejects(inspectFiles({paper,bundle:file('eigene.json','{}')}),/Lösung/);
});
test('Reject empty documents and oversize inputs',async()=>{
  await assert.rejects(inspectFiles({paper:file('Leer.pdf','')}),/Dateigröße/);
  await assert.rejects(inspectFiles({paper:{size:8_000_000},key:{size:8_000_000}}),/Dateigröße/);
});
test('Cancellation stops parsing',async()=>{
  const ctl=new AbortController();ctl.abort();
  await assert.rejects(inspectFiles({paper,key,signal:ctl.signal}),{name:'AbortError'});
});
test('Layout summary excludes private images, prompt text and keys',async()=>{
  const source=(await inspectFiles({paper})).source;
  const worksheets=async()=>({
    importWorksheet:async()=>({sourceSha256:source,pages:[{tasks:[{}],fields:[{},{}],image:'hidden'}]}),
    importSolution:async()=>({pages:[{image:'private'}]})
  });
  const result=await inspectFiles({paper:file('Übung.pdf','Auftrag'),key:file('Muster.pdf','Quelle'),worksheets});
  assert.deepEqual(result.layout,{pages:1,groups:1,fields:2,points:null});
  assert.equal(result.solutionPages,1);
  assert.doesNotMatch(JSON.stringify(result),/hidden|private|Quelle|Auftrag/);
});
test('Reject a layout generated from stale source bytes',async()=>{
  const worksheets=async()=>({importWorksheet:async()=>({sourceSha256:'stale'})});
  await assert.rejects(inspectFiles({paper:file('Papier.pdf','f'),worksheets}),/geändert/);
});
test('Unanswered middle table and missing child points are separately repairable',()=>{
  const groups=[group(1,null),group(2,2),group(3,2),table()];
  const rows=[
    ...[1,2,3].map(n=>question(n,'group1',2)),
    ...[4,5].map(n=>({...question(n,'group2',null),richBlocks:[{kind:'diagram',shapes:[{label:'Wert'}]}]})),
    ...[6,7,8,9].map(n=>question(n,'group3',null)),
    ...[10,11,12,13].map(n=>({...question(n,null,3),text:'Gegeben: 10. Gesucht: Wert'})),
    question(14,null,4)
  ];
  const first=checkCoverage(groups,rows);
  assert.equal(first.filled,3);assert.equal(first.points,null);assert.equal(first.issues.length,3);
  assert.equal(first.issues[0].cells,6);
  assert.deepEqual(first.issues.slice(1).map(row=>row.share),[1,.5]);
  assert.equal(first.hints.length,6);
  const expanded=rows.concat(numericCells(groups[3]).map((v,i)=>({...question(15+i,'group4',v.points),type:'number',text:v.text})));
  for(const g of groups.slice(1,3)){
    const children=expanded.filter(q=>q.parentId===g.id);
    const unit=equalShare(g,children);
    children.forEach(q=>q.points=unit);
  }
  const after=checkCoverage(groups,expanded,{groups:9,points:29});
  assert.equal(after.filled,4);assert.equal(after.answers,20);assert.equal(after.points,29);
  assert.equal(after.hints.length,6);assert.deepEqual(after.issues,[]);
});
test('No guessed distribution for partial scores or non-half steps',()=>{
  assert.equal(equalShare(group(2,2),[{points:1},{points:null}]),null);
  assert.equal(equalShare(group(3,1),[{points:null},{points:null},{points:null}]),null);
  assert.equal(equalShare(group(2,null),[{points:null},{points:null}]),null);
});
test('No automatic table expansion when ambiguous',()=>{
  const a=table();a.richBlocks[0].rows[0].fill('');
  assert.deepEqual(numericCells(a),[]);
  assert.deepEqual(numericCells({...table(),displayedPoints:2}),[]);
  const b=table();b.richBlocks.push(...b.richBlocks);
  assert.deepEqual(numericCells(b),[]);
});
test('Missing parent, empty question, points conflict and partial table are visible',()=>{
  const g=table(),q=question(1,g.id,2);
  assert.match(checkCoverage([g],[q]).issues[0].message,/statt/);
  assert.equal(checkCoverage([g],[q]).hints.length,1);
  assert(checkCoverage([],[q]).issues.length);
  assert(checkCoverage([], [{...q,parentId:null,text:'   '}]).issues.length);
  assert(checkCoverage([], [{...q,parentId:null,type:'single',options:[]}]).issues.length);
  assert(checkCoverage([], [{...q,parentId:null,points:.25}]).issues.length);
  assert(checkCoverage([], [{...q,parentId:null,points:2}],{points:3}).issues.length);
  assert.equal(checkCoverage([], [{...q,parentId:null,text:'Gegeben: ___ · Gesucht: ___'}]).hints.length,0);
});
test('Private import preserves grade scale without leaking source fields to a quiz',()=>{
  const data={questions:[{type:'text',text:'Erkläre.',points:1,manualReview:true,acceptedAnswers:['Bewertung']}],questionCount:1,
    totalPoints:1,gradeScaleId:'neu',gradeScaleSnapshot:{id:'neu',name:'Beispiel',thresholds:[90,80,70,60,50,0]},solutionSha256:'not copied'};
  const normalized={ok:true,report:{warnings:[],repairs:[]},questions:data.questions,meta:{title:'Test'}};
  const normalize=()=>normalized;
  const {quiz}=asManualDraft(data,normalize,()=>'');
  assert.equal(quiz.showSolutions,false);assert.equal(quiz.published,false);assert.equal(quiz.shuffleQuestions,false);
  assert.deepEqual(quiz.gradeScaleSnapshot,data.gradeScaleSnapshot);assert(!('solutionSha256' in quiz));
  assert.throws(()=>asManualDraft({...data,totalPoints:2},normalize,()=>''),/verlustfrei/);
  assert.throws(()=>asManualDraft(data,normalize,()=> 'ungültig'),/verlustfrei/);
  normalized.report.repairs.push('geändert');
  assert.throws(()=>asManualDraft(data,normalize,()=>''),/verlustfrei/);
});
test('Local PDF layout limits do not remove the original upload route, corrupt files still fail',async()=>{
  const unsupported=async()=>{throw Error('Die Datei muss zwischen einer und acht Seiten haben.')};
  const worksheets=async()=>({importWorksheet:unsupported,importSolution:unsupported});
  const docs={paper:file('Probe.pdf','p'),key:file('Lösung.pdf','l')};
  const summary=await inspectFiles({...docs,worksheets});
  assert.deepEqual(summary.omitted,['Probe','Lösung']);
  assert.equal(summary.layout,null);assert.equal(summary.solutionPages,null);
  await assert.rejects(inspectFiles({...docs,worksheets:async()=>({importWorksheet:()=>{throw Error('Ungültig')}})}),/Ungültig/);
});
test('Model help shows relevant ideas once, with no draft data in the text',()=>{
  const marker='PRIVATE_123';
  const g=table();g.number=marker;g.id=marker;g.richBlocks[0].columns[1]=marker;
  const item={...question(1,null,null),text:'Gegeben: '+marker,acceptedAnswers:[marker],
    richBlocks:[{kind:'diagram',shapes:[{label:marker}]}]};
  const suggestions=modelSuggestions(checkCoverage([g],[item,{...item,id:'other'}]));
  assert.deepEqual(suggestions.map(x=>x.format),['table','points','labels','steps']);
  assert.doesNotMatch(JSON.stringify(suggestions),/PRIVATE_123|other/);
  assert(suggestions.every(x=>x.wish.length>=5 && x.wish.length<=500));
  assert.deepEqual(modelSuggestions({issues:[{format:marker,message:marker}],hints:[]}),[]);
});
test('Ambiguous cells and non-half weights suggest individual scoring',()=>{
  const g=table();
  const formats=()=>modelSuggestions(checkCoverage([g],[])).map(x=>x.format);
  assert.deepEqual(formats(),['table']);
  g.displayedPoints=2;
  assert.deepEqual(formats(),['table','points']);
  assert.equal(modelSuggestions(checkCoverage([group(1,1)],[1,2,3].map(i=>question(i,'group1',null))))[0].format,'points');
});
test('Model help disappears after repair and cannot retain user changes',()=>{
  const report=checkCoverage([group(1,1)],[]);
  modelSuggestions(report)[0].wish='private words';
  assert.doesNotMatch(modelSuggestions(report)[0].wish,/private words/);
  assert.deepEqual(modelSuggestions(checkCoverage([group(1,1)],[question(1,'group1',1)])),[]);
});
