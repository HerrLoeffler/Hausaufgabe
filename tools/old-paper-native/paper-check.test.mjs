import {test} from 'node:test';
import assert from 'node:assert/strict';
import {confirmedTablePlan,planGroupAnswers,answerFieldCount,inspectFiles,asManualDraft,checkCoverage,modelSuggestions,numericCells,equalShare} from './paper-check.mjs';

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

test('Trailing repair plans a separate number for every empty cell and preserves the next parent',()=>{
  const t={...table(),position:5}, other={...group(5,3),position:6};
  const source=structuredClone([t,other]);
  const plan=planGroupAnswers([t,other],3);
  assert.deepEqual(plan.map(p=>[p.position,p.answers.length]),[[5,6],[12,1]]);
  assert.deepEqual(plan[0].answers.map(a=>a.position),[6,7,8,9,10,11]);
  assert(plan[0].answers.every(a=>a.points===.5 && a.type==='number' && a.parentId===t.id));
  assert.equal(new Set(plan[0].answers.map(a=>a.text)).size,6);
  assert.equal(plan[1].answers[0].type,'text');
  assert.equal(plan[1].answers[0].position,13);
  assert.equal(plan.flatMap(p=>p.answers).reduce((n,a)=>n+a.points,0),6);
  assert.deepEqual([t,other],source);
});
test('Ambiguous tables never become one shared field by bulk action, no partial insert on overflow',()=>{
  const g={...table(),position:9};
  assert.equal(planGroupAnswers([g],95),null);
  assert.equal(planGroupAnswers([{...g,displayedPoints:2}],0),null);
  assert.equal(planGroupAnswers([{...g,position:Number.MAX_SAFE_INTEGER-5}],0),null);
  assert.equal(planGroupAnswers([{...g,richBlocks:[...g.richBlocks,...g.richBlocks]}],0),null);
  assert.equal(planGroupAnswers([g],94)[0].answers.length,6);
  const two=planGroupAnswers([{...group(1,2),position:2},{...group(2,1),position:8}],0);
  assert.deepEqual(two.map(p=>[p.position,p.answers[0].position]),[[2,3],[8,9]]);
});
test('Input count is based on explicit student fields and does not rely on the answer key',()=>{
 const v={format:'table',spec:{rows:[[{input:false},{input:true},{input:true}],[{input:false},{input:true},{input:true}]]},solution:{cells:[{}]}};
 const rows=[{type:'text'},{type:'number'},{type:'visual',visualTask:JSON.stringify(v)}];
 assert.equal(answerFieldCount(rows),6);
 for(const bad of ['{','{}',JSON.stringify({format:'points'}),JSON.stringify({format:'table',spec:{rows:[null]}})]){
   assert.equal(answerFieldCount([{type:'visual',visualTask:bad}]),null);
 }
 assert.equal(answerFieldCount([{type:'unknown'}]),null);
});
test('Filled-in instructions are flagged even on the parent and in its paragraphs',()=>{
 const g={...group(5,3),richBlocks:[{kind:'paragraph',text:'Gesucht: Preis'}]};
 const clean={...g,richBlocks:[],text:'Gegeben: ___ und gesucht: …'};
 const q=question(5,g.id,3);
 assert.deepEqual(checkCoverage([g],[q]).hints.map(h=>h.format),['steps']);
 assert.deepEqual(checkCoverage([clean],[q]).hints,[]);
});

const emptyTables=()=>({...group(1,6),richBlocks:Array.from({length:3},()=>({
  kind:'table',columns:['Prozentsatz','Preis'],rows:[['',''],['',''],['','']]
}))});
const confirmed=()=>({numericConfirmed:true,weightsConfirmed:true,mode:'row',weights:[.5,.5,1,.5,.5,1,.5,.5,1]});
test('Three fully blank tables can have paired fields and unequal row points without individual scoring',()=>{
 const g=emptyTables(),snapshot=structuredClone(g), plan=confirmedTablePlan(g,confirmed());
 assert.equal(plan.fields.length,18);
 assert.equal(plan.criteria.length,9);
 assert.equal(new Set(plan.fields.map(f=>f.id)).size,18);
 assert.equal(new Set(plan.fields.map(f=>f.text)).size,18);
 assert(plan.fields.every(f=>f.type==='number'&&!('points'in f)));
 assert.deepEqual(plan.criteria.map(c=>c.points),confirmed().weights);
 assert(plan.criteria.every(c=>c.fieldIds.length===2));
 assert.deepEqual(plan.criteria.flatMap(c=>c.fieldIds),plan.fields.map(f=>f.id));
 assert.deepEqual(g,snapshot);
 assert.deepEqual(numericCells(g),[]);
 assert.equal(planGroupAnswers([{...g,position:1}],0),null);
});
test('Explicit numeric and scoring confirmation required even with exact totals',()=>{
 const g=emptyTables();
 assert.equal(confirmedTablePlan(g),null);
 for(const invalid of [{numericConfirmed:false},{weightsConfirmed:false},{mode:'cell'},{mode:'unknown'},
  {weights:[1]},{weights:[.5,.5,1,.5,.5,1,.5,.5,.5]},{weights:[.25,.75,1,.5,.5,1,.5,.5,1]}]){
   assert.equal(confirmedTablePlan(g,{...confirmed(),...invalid}),null);
 }
 g.richBlocks[1].rows[2].pop();assert.equal(confirmedTablePlan(g,confirmed()),null);
});
test('Correctly preserve printed cells when individual weights have been confirmed',()=>{
 const g=table();
 const plan=confirmedTablePlan(g,{...confirmed(),mode:'cell',weights:Array(6).fill(.5)});
 assert.equal(plan.fields.length,6);assert.deepEqual(plan.fields.map(f=>f.column),[3,4,3,4,3,4]);
 assert(plan.criteria.every(c=>c.fieldIds.length===1 && c.points===.5));
});
test('Duplicate answer, duplicate parent and missing identifiers cannot pass',()=>{
 const g=group(1,2),q=question(1,g.id,1);
 for(const [groups,qs] of [[[g],[q,q]],[[g,g],[q,question(2,g.id,1)]],[[g],[{...q,id:'',points:2}]],
   [[g],[{...q,id:g.id,points:2}]],[[g],[{...q,parentId:'missing',points:2}]]]){
   assert(checkCoverage(groups,qs).issues.length);
 }
 assert.equal(planGroupAnswers([{...g,position:1},{...g,position:2}],0),null);
});
test('Equal total field and point counts do not hide a missing answer in another group',()=>{
 const a=group(1,1),b=group(2,1);
 const r=checkCoverage([a,b],[question(1,a.id,1),question(2,b.id,.5),question(3,b.id,.5)],
 {fields:3,groups:2,points:2,fieldCounts:[2,1]});
 assert.equal(r.points,2);assert.equal(r.fields,3);
 assert.deepEqual(r.hints.map(h=>h.id),[a.id,b.id]);
});
test('A generic fallback is not a silent substitute for multiple table entries',()=>{
 const g=table(),q={...question(1,g.id,3),text:'Trage deine Lösung und deinen Rechenweg zur Aufgabe oben ein.'};
 assert(checkCoverage([g],[q]).issues.some(r=>r.format==='table'));
 assert.equal(checkCoverage([g],[{...q,text:'Jede Zeile getrennt begründen.'}]).hints.length,1);
});
test('Unknown response counts stay unknown and irregular visual tables cannot be counted',()=>{
 const visual=rows=>({type:'visual',visualTask:JSON.stringify({format:'table',spec:{rows}})});
 assert.equal(answerFieldCount([visual([[{input:true}],[{input:true},{input:true}]])]),null);
 const q={...question(1,null,1),type:'single',options:[{text:'A'},{text:'B'}]};
 assert.equal(checkCoverage([],[q],{fields:2}).fields,null);
 assert(checkCoverage([],[q],{fields:2}).hints.length);
});
test('Layout retains frozen counts in memory only, even when task labels contain private text',async()=>{
 const source=(await inspectFiles({paper})).source;
 const worksheets=async()=>({importWorksheet:async()=>({sourceSha256:source,
    pages:[{tasks:[{task:1},{task:2}],fields:[{task:1,label:'private'},{task:2},{task:1}]}]})});
 const {layout}=await inspectFiles({paper:file('Probe.pdf','Auftrag'),worksheets});
 assert.deepEqual(layout.fieldCounts,[2,1]);
 assert(Object.isFrozen(layout.fieldCounts));
 assert.deepEqual(JSON.parse(JSON.stringify(layout)),{pages:1,groups:2,fields:3,points:null});
});
test('Duplicate printed task numbers or unknown mappings require acknowledgement',()=>{
 const groups=[group(1,2),{...group(2,2),number:'1'}];
 const qs=groups.map((g,i)=>question(i,g.id,2));
 const layout={fields:2,groups:2,fieldCounts:[1,1]};
 assert(checkCoverage(groups,qs,layout).hints.some(h=>/mehrfach/.test(h.message)));
 groups[1].number='3';
 assert(checkCoverage(groups,qs,layout).hints.some(h=>/Zuordnung/.test(h.message)));
});

import {bindReviewedPaperCriteria,preserveReviewedPaperCriteria} from './paper-check.mjs';

const syntheticRubricRows=()=>[2,2,2,1,1,.5,.5,.5,.5,3,3,3,3,3,4].map((points,i)=>({
  id:'item-'+i, text:'Dummy '+i, points,
  ...(i===9?{type:'visual',visualTask:'{"solution":{"cells":[]}}'}:
    i>=5&&i<=8?{type:'number',numericAnswer:i,unit:'%',tolerance:0}:
    {type:'text',manualReview:true,acceptedAnswers:['private example '+i]})
}));
test('identical point distribution and question formats do not authorize a new rubric',async()=>{
  const questions=syntheticRubricRows();
  assert.equal(await bindReviewedPaperCriteria(questions),false);
  for(const q of questions)assert.equal(preserveReviewedPaperCriteria({...q},q).reviewCriteria,undefined);
  assert.equal(await bindReviewedPaperCriteria(questions.slice(1)),false);
  questions[9].visualTask='bad';
  assert.equal(await bindReviewedPaperCriteria(questions),false);
});
test('private review criteria only survive on the same unedited item and never enter its public prompt',async t=>{
  // Stand in for a known digest here so the public test contains no private
  // assignments or solutions. The private fixture exercises the real digest.
  t.mock.method(crypto.subtle,'digest',async algorithm=>{
    assert.equal(algorithm,'SHA-256');
    return Uint8Array.from(Buffer.from('1001e4301948e839eaa69c0366936302dedc461560ab05199322fbd8b95aa6cc','hex')).buffer;
  });
  const qs=syntheticRubricRows(),before=JSON.stringify(qs);
  assert.equal(await bindReviewedPaperCriteria(qs),true);
  const rows=qs.map(q=>preserveReviewedPaperCriteria({...q},q));
  assert.deepEqual(rows.map(q=>q.reviewCriteria?.length||0),[3,3,3,2,2,0,0,0,0,0,6,6,6,6,5]);
  assert.equal(JSON.stringify(qs),before);
  for(const row of rows.filter(r=>r.reviewCriteria)){
    assert(!row.reviewCriteria.join('').includes('private example'));
    const total=row.reviewCriteria.reduce((s,c)=>s+Number(c.split(' · ').at(-1).split(' ')[0].replace(',','.')),0);
    assert.equal(total,row.points);
  }
  const q=qs[0];
  const clean={...q};delete clean.id;
  assert.equal(preserveReviewedPaperCriteria({...clean},q).reviewCriteria.length,3);
  assert.equal(preserveReviewedPaperCriteria({...clean},{...q}).reviewCriteria,undefined);
  assert.equal(preserveReviewedPaperCriteria({...clean,text:'Different'},q).reviewCriteria,undefined);
  for(const [k,v] of Object.entries({id:'another',points:4,text:'revision',acceptedAnswers:['changed'],imageDataUrl:'new crop',answerFormat:'essay',manualReview:false,reviewCriteria:['other']})){
    const old=q[k];q[k]=v;
    const output={...q};delete output.reviewCriteria;
    assert.equal(preserveReviewedPaperCriteria(output,q).reviewCriteria,undefined,k);
    q[k]=old;
  }
  qs[3].points=2;
  assert.equal(await bindReviewedPaperCriteria(qs),false);
  assert.equal(preserveReviewedPaperCriteria({...clean},q).reviewCriteria,undefined);
});

test('do not place an obvious solution file in the student sheet slot even when uploaded alone',async()=>{
  for(const name of ['Lösungen.pdf','Test_Loesungsblatt.pdf','Musterlösung.jpg','Exam-answers.png'])
    await assert.rejects(inspectFiles({paper:file(name,'dummy')}),/Lösungsblatt/);
});
test('a blocked file reads as a local, recoverable error and can be aborted',async()=>{
 const noAccess={name:'Schule.pdf',size:1024,arrayBuffer(){throw new DOMException('private input path','NotReadableError');}};
 await assert.rejects(inspectFiles({paper:noAccess}),e=>/Probe.*öffnen|Probe.*lesen/.test(e.message)&&!e.message.includes('private input path'));
 const ctl=new AbortController(),pending={...noAccess,arrayBuffer(){return new Promise(()=>{});}};
 const didNotRead=inspectFiles({paper:pending,signal:ctl.signal});ctl.abort();
 await assert.rejects(didNotRead,{name:'AbortError'});
});
test('a stalled paper read times out without rendering or starting a remote job',{timeout:1000},async t=>{
 t.mock.timers.enable({apis:['setTimeout']});
 const progress=[];
 let rendered=false;
 const stuck=inspectFiles({paper:{name:'Beispiel.pdf',size:24,arrayBuffer:()=>new Promise(()=>{})},progress:s=>progress.push(s),worksheets:()=>{rendered=true;}});
 t.mock.timers.tick(15001);
 await assert.rejects(stuck,/lokale Kopie/i);assert.ok(progress[0].includes('Probe'));assert.equal(rendered,false);
});
