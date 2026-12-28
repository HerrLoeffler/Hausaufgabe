import test from 'node:test';
import assert from 'node:assert/strict';
import {readNativeSet,printedTasks,nativeLines,printDocument,readPrintedGrades} from './native-reading.mjs';
import {answerFieldsComplete,answerPrompt,answerFieldLabels,learnerPrompt} from './answer-fields.mjs';
import {nativePriceSet,readPriceValues,priceDreisatz} from './native-price.mjs';
import {guessNativeArt,nativeIllustration,nativeDrawingSource} from './native-art.mjs';
import {twoWheels} from './native-vision.mjs';
import {nativeDraft,nativeEditorReady,nativeFromSaved,asNativeType,compileNativeCard,nativeStatus,blankNativeTable,updateNativeGaps} from './native-tasks.mjs';

const printed=lines=>({rows:lines.map((text,i)=>({text,left:.075,page:1,top:.1+.028*i})),missing:[],scanned:false});
const headings=['Kreuze alle richtigen Aussagen an.','Wie viel bezahlst du in Euro?','Ergänze die Lücken.','Stimmt die Aussage?',
  'Wähle genau eine Antwort.','Wähle aus der Liste.','Begründe deinen Lösungsweg.'];
const points=[2,1,3,1,2,1,2];
const body=[
  ['a) Zwei und drei','b) Vier','c) Fünf'],['Ein Karton kostet 1,70 €. Du kaufst zwei.','Preis: _____ €'],
  ['___ und _____ ergeben _____.'],['Dreimal zwei ist acht.','Richtig  Falsch'],['a) Rot','b) Blau'],
  ['a) A','b) B'],['Schreibe einen Satz.']
];
const samples=['a und c','3,40 €','1 | 2 | 3','falsch','b','a','Verschiedene Wege möglich.'];
const doc=(key=false)=>printed(['Leistungsnachweis im Fach Mathematik','Thema: Einkaufen','Klasse 7','Name: privates Beispiel',
  ...body.flatMap((rows,i)=>[String(i+1)+'. '+headings[i]+' '+points[i]+' P.',
    ...key?['Lösung: '+samples[i],...i===6?['Geheimer Maßstab.']:[]]:rows]),'Viel Erfolg!','1 2 3 4 5 6']);
function build(){
  let count=0;
  return nativeDraft(readNativeSet(doc(),doc(true)),()=>String(++count),null,()=>true);
}
test('native import reconstructs seven formats and binds a separately read, matching key',()=>{
  const {quiz,questions:q}=build();
  assert.equal(quiz.totalPoints,12);
  assert.equal(quiz.title,'Einkaufen');
  assert.equal(quiz.subject,'Mathematik');
  assert.equal(quiz.grade,'7');
  assert.deepEqual([quiz.published,quiz.shareEnabled,quiz.showSolutions,quiz.shuffleAnswers],[false,false,false,false]);
  assert.deepEqual(q.map(item=>item.type),['multi','number','gapfill','truefalse','single','dropdown','text']);
  assert.deepEqual(q[0].options.map(o=>o.correct),[true,false,true]);
  assert.equal(q[1].numericAnswer,3.4);assert.equal(q[1].unit,'€');
  assert.match(q[2].text,/\[1\] und \[2\] ergeben \[3\]/u);assert.equal(q[3].correctBoolean,false);
  assert.equal(q[4].options[1].correct,true);assert.equal(q[5].options[0].correct,true);
  assert.deepEqual(q[6].acceptedAnswers,['Verschiedene Wege möglich.\nGeheimer Maßstab.']);
  assert.equal(q[6].manualReview,true);
  assert.doesNotMatch(JSON.stringify(q.map(n=>n.text)),/Geheimer|Verschiedene|privates|Viel Erfolg/u);
  for(const a of q){
    assert.ok(nativeEditorReady(a));
    assert.deepEqual(compileNativeCard(nativeFromSaved(a),a.id,a.position),a);
    for(const k of ['page','printedKey','source','file','tsv','caution','imageDataUrl','top','origin'])assert.ok(!(k in a));
  }
});
test('wrong paper, mismatched key, lost page or ambiguous task order never auto-bind private entries',()=>{
  for(const modify of [
    d=>{d.rows[1].text='Thema: Andere Probe';},
    d=>{d.rows[6].text='2. Andere Anweisung 1 P.';},
    d=>{d.rows[4].text='1. '+headings[0]+' 3 P.';},
    d=>{d.rows[6].text='1. '+headings[1]+' 1 P.';},
    d=>{d.missing.push(2);},
    d=>{d.rows.splice(10,2);}
  ]){
    const key=doc(true);modify(key);
    const model=readNativeSet(doc(),key);
    assert.ok(model.warnings.length);
    assert.ok(model.tasks.every(t=>!t.printedKey&&!t.keys?.length));
    assert.equal(nativeStatus(model.tasks[0]).ok,false);
    assert.equal(model.tasks[3].correctBoolean,undefined);
    assert.doesNotMatch(JSON.stringify(model),/Geheimer Maßstab/u);
  }
  assert.throws(()=>readNativeSet(doc(true),doc()),/Lösungen/u);
  assert.throws(()=>readNativeSet({...doc(),missing:[1]},doc(true)),/nicht lesbar/u);
  assert.throws(()=>readNativeSet(printed(['Name: kein Text'])),/nummerierten/u);
  const a=readNativeSet(doc(),null);
  assert.equal(a.tasks[3].correctBoolean,undefined);
  assert.equal(a.tasks[2].gaps.length,3);assert.ok(a.tasks[2].gaps.every(v=>v===''));
});
test('zero, false and positive tolerances are preserved without fallbacks',()=>{
  const card={text:'Ergebnis?',type:'number',points:1,numericAnswer:'0,00',unit:'kg',tolerance:'0,05'};
  const a=compileNativeCard(card,'a',1);
  assert.equal(a.numericAnswer,0);assert.equal(a.tolerance,.05);
  for(const v of ['-1','','1,25','0',Infinity])assert.equal(nativeStatus({...card,points:v}).ok,false);
  assert.equal(nativeStatus({...card,tolerance:-1}).ok,false);
  assert.throws(()=>compileNativeCard({...card,type:'truefalse'},'a',1),/richtig oder falsch/u);
  const b=asNativeType(card,'text');
  assert.ok(!('numericAnswer' in b)&&!('unit' in b));
  assert.equal(nativeStatus(b).check,true);
});
test('authoring does not turn a private amount or gap solution into a public phrase',()=>{
  const a=nativeFromSaved({type:'gapfill',id:'s',position:1,text:'Tier [Katze|Kater]',points:2,gapColors:['blue']});
  assert.equal(a.text,'Tier ___');assert.deepEqual(a.gaps,['Katze|Kater']);
  const b=asNativeType(a,'single');
  assert.doesNotMatch(JSON.stringify(compileNativeCard({...b,options:[{text:'A',correct:true},{text:'B'}]},'s',1)),/Katze|Kater/u);
  for(const gaps of [[],['Katze] fehlt ['],['Kater||Katze'],[''],['a\nb'],[Array(21).fill('a').join('|')]]){
    assert.equal(nativeStatus({...a,gaps}).ok,false);
  }
  const m=asNativeType({type:'multi',text:'Farbe',options:[{text:'Rot',correct:true},{text:'Blau',correct:true}]},'single');
  assert.ok(m.options.every(o=>!o.correct));
});
test('native table separates inputs from solutions and keeps its local scratch pad',()=>{
  const table=blankNativeTable();table.solution.cells.forEach((s,i)=>s.accepted=[String(i+1)]);
  const q=compileNativeCard({table,text:'Ergänze.',type:'visual',points:4,note:true},'t',1);
  const data=JSON.parse(q.visualTask);assert.equal(data.prompt,q.text);assert.equal(data.maxPoints,4);
  assert.equal(answerPrompt(q),'Ergänze.');assert.equal(nativeFromSaved(q).note,true);
  assert.deepEqual(compileNativeCard(nativeFromSaved(q),'t',1),q);
  table.spec.rows[1][1].text='2';
  assert.throws(()=>compileNativeCard({table,text:'Test',type:'visual',points:4},'t',1),/Vorgabe/u);
  table.spec.rows[1][1].text='';table.solution.cells[0].accepted[0]='';
  assert.throws(()=>compileNativeCard({table,text:'Test',type:'visual',points:4},'t',1),/Lösungen/u);
});
test('multiple fields allow optional additions without accepting empty submissions',()=>{
  const card={type:'text',text:'Vergleiche.',fields:['Wert','Beispiel (freiwillig)'],points:.5,
    keys:['0,75','1,50 €']};
  const q=compileNativeCard(card,'t',1);
  assert.deepEqual(answerFieldLabels(q),card.fields);assert.deepEqual(q.acceptedAnswers,card.keys);
  assert.equal(answerFieldsComplete(q,'Wert: 0\nBeispiel (freiwillig): '),true);
  assert.equal(answerFieldsComplete(q,'Wert: \nBeispiel (freiwillig): x'),false);
  assert.equal(answerFieldsComplete(q,''),false);
  assert.equal(answerFieldsComplete(q,'Wert: \nBeispiel (freiwillig): '),false);
  for(const fields of [['A'],['B','B'],['A:','B'],['A · B','C'],['A',''],Array(29).fill('X')])
    assert.equal(nativeStatus({...card,fields}).ok,false);
  assert.throws(()=>nativeDraft({tasks:[card],title:'a',grade:'',subject:''},()=>1,null,()=>false));
});
test('independent verified scan route is unavailable for similar page counts, and uses three distinct intermediate rows',async()=>{
  assert.equal(await nativePriceSet('unknown',{pages:[]},doc(),doc(true)),null);
  assert.throws(()=>readPriceValues(doc()),/nicht eindeutig/u);
  const q=priceDreisatz([[50,166],[13,10],[125,50]]);
  assert.equal(q.fields.length,18);
  assert.match(q.keys[0],/0,8 % ↔ 1,/u);
  assert.match(q.keys[0],/40 % ↔ 50/u);
  assert.doesNotMatch(q.text,/40 %|0,8 %/u);
  assert.throws(()=>priceDreisatz([[0,40],[1,40],[23,22]]));
});
test('decorations are recognized from the prompt only and labels never contain numbers or answers',()=>{
  assert.deepEqual(['Radl','Fahrrad','Fahrradhelm','Fahrräder','Helm','Rucksack','Taschenrechner','Kopfhörer','Ordner','Ein Heft.','Dreieck'].map(guessNativeArt),
    ['bike','bike','helmet','bikes','helmet','pack','calculator','audio','file','book','']);
  assert.deepEqual(nativeIllustration(null,''),{});
  assert.throws(()=>nativeIllustration(null,'data:image/png;base64,test'),/Motiv/u);
  assert.throws(()=>nativeIllustration(null,'bike','url(https://example.invalid)'),/Farbe/u);
  assert.deepEqual(nativeDrawingSource({imageAlt:'Fahrrad · Remy-Zeichnung in Blau'}),{motif:'bike',colour:'blue'});
  assert.equal(nativeDrawingSource({imageAlt:'Foto'}),null);
  for(const extra of [{imageUrl:'legacy'},{imageDataUrl:'image',imageAlt:'Foto'},{scanMode:'view'},{aiOrigin:{}},{reviewCriteria:['Bewertung']},{richBlocks:[{}]}])
    assert.equal(nativeEditorReady({...build().questions[1],...extra}),false);
});
test('two bare circles or a blank image do not trigger the bicycle sketch',()=>{
  const a=new Uint8Array(180*100);a.fill(255);
  assert.equal(twoWheels(a,180,100),false);
  for(let i=0;i<2;i++)for(let y=0;y<100;y++)for(let x=0;x<180;x++){
    if(Math.abs(Math.hypot(x-40-90*i,y-61)-23)<2)a[x+y*180]=20;
  }
  assert.equal(twoWheels(a,180,100),false);
  assert.equal(twoWheels(a,480,100),false);
});
test('native text layout handles column marks, German fractions and successive pages',()=>{
  const p={page:1,width:1000,height:1500};
  const items=[['1,5 P.',925,121],['Aufgabe 1: Prüfe die Aussage.',30,122],['Deine Antwort',88,222]]
    .map(([text,x,y])=>({text,kind:'text',x,y,w:20,h:19}));
  const lines=nativeLines(p,{items});
  assert.equal(lines.length,2);
  assert.equal(printedTasks(printDocument([p],{pages:[{page:1,items}]})).tasks[0].points,1.5);
  assert.deepEqual(printDocument([p],{pages:[]}).missing,[1]);
});
test('printed grade table maps every possible half point and drops on a changed total',()=>{
  const grades=readPrintedGrades(printed(['1 2 3 4 5 6','12–11 10,5–9 8,5–7 6,5–5 4,5–2,5 2–0']));
  assert.deepEqual(grades.thresholds,[92,75,58,42,21,0]);
  for(let n=0;n<=12;n+=.5){
    const percent=Math.round(n*100/12);
    assert.equal(grades.thresholds.findIndex(t=>percent>=t),grades.bounds.findIndex(([a,b])=>n<=a&&n>=b));
  }
  assert.equal(readPrintedGrades(printed(['1 2 3 4 5 6','12–11 10–9 8,5–7 6,5–5 4,5–2,5 2–0'])),null);
  const a={...readNativeSet(doc(),doc(true)),grades,useGrades:true};
  const build=()=>nativeDraft(a,()=>1,null,()=>true).quiz;
  assert.deepEqual(build().gradeScaleSnapshot.thresholds,grades.thresholds);
  a.tasks[1].points=3;
  assert.equal(build().gradeScaleSnapshot,undefined);
});
test('subtask instructions move to their associated group only for the exact layout',()=>{
  const q=compileNativeCard({...priceDreisatz([[42,100],[80,20],[100,50]]),points:6},'test',1);
  assert.match(answerPrompt(q),/a\)/u);
  assert.doesNotMatch(learnerPrompt(q),/a\)/u);
  assert.match(learnerPrompt({...q,text:q.text.replace('a) Zeile','Erste Zeile')}),/a\)/u);
  assert.match(learnerPrompt({...q,text:'Zusatzaufgabe\n'+q.text}),/Zusatzaufgabe/u);
});
test('removing a gap in the middle preserves the answers to both adjacent gaps',()=>{
  const card={type:'gapfill',text:'Links ___ und Mitte ___ und rechts ___',gaps:['A','B','C'],gapColors:['blue','','red']};
  updateNativeGaps(card,'Links ___ und Mitte weg und rechts ___');
  assert.deepEqual(card.gaps,['A','C']);assert.deepEqual(card.gapColors,['blue','red']);
  card.text='Links ___ und Mitte weg und rechts ___';
  updateNativeGaps(card,'Vorab ___ Links ___ und Mitte weg und rechts ___');
  assert.deepEqual(card.gaps,['','A','C']);
});
test('a neutral generated drawing is still recognised as editable after rendering and serialisation',()=>{
  const canvasDoc={createElement:()=>({
    getContext:()=>new Proxy({},{get:(target,key)=>target[key]??(()=>{})}),
    toDataURL:()=>'data:image/png;base64,QQ=='
  })};
  const image=nativeIllustration(canvasDoc,'ruler','teal',true);
  assert.equal(image.imageAlt,'Zeichnung zur Aufgabe · Remy');
  assert.equal(nativeEditorReady(JSON.parse(JSON.stringify({id:'s',type:'text',text:'Was siehst du?',points:1,position:1,...image}))),true);
});
test('neutral alternative for an identification task cannot preserve a legacy PDF illustration',()=>{
  assert.equal(nativeEditorReady({id:'s',type:'text',text:'Was siehst du?',points:1,position:1,imageDataUrl:'data:image/png;base64,QQ==',imageAlt:'Abbildung zur Aufgabe'}),false);
  assert.equal(nativeEditorReady({id:'s',type:'text',text:'Was siehst du?',points:1,position:1,imageDataUrl:'data:image/png;base64,QQ==',imageAlt:'Zeichnung zur Aufgabe · Remy'}),true);
});

test('neutral saved drawing restores its choices on edit without storing the answer in image metadata',()=>{
  const q={id:'a',text:'Fahrzeug?',type:'text',position:1,points:1,manualReview:true,
    imageDataUrl:'data:image/png;base64,QQ==',imageAlt:'Zeichnung zur Aufgabe · Remy'};
  const before=JSON.stringify(q);
  const local=(doc,m,c)=>({imageDataUrl:m==='bike'&&c==='blue'?q.imageDataUrl:'data:image/png;base64,SA=='});
  const restored=nativeFromSaved(q,{},local);
  assert.deepEqual([restored.motif,restored.colour,restored.neutral,!!restored.keep],['bike','blue',true,false]);
  assert.equal(JSON.stringify(q),before);
  const changed=nativeFromSaved(q,{},()=>({imageDataUrl:'data:image/png;base64,SA=='}));
  assert.equal(changed.keep.imageDataUrl,q.imageDataUrl);
  const fallback=nativeFromSaved(q,{},()=>{throw Error('kein Canvas');});
  assert.equal(fallback.keep.imageDataUrl,q.imageDataUrl);
  assert.equal(nativeEditorReady({...q,imageAlt:'Foto'}),false);
  assert.throws(()=>nativeFromSaved({...q,scanMode:'paper'}, {},local));
});
test('neutral drawing remains neutral when the question type changes',()=>{
  const next=asNativeType({type:'text',text:'Welches Fahrzeug?',motif:'bike',colour:'plum',neutral:true},'multi');
  assert.equal(next.motif,'bike');assert.equal(next.colour,'plum');assert.equal(next.neutral,true);
});
