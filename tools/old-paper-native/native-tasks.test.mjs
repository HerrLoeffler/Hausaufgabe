import test from 'node:test';
import assert from 'node:assert/strict';
import {readNativeSet,printedTasks,nativeLines,printDocument,readPrintedGrades,suggestScanGrades,scanKeyOffer,acceptScanKey} from './native-reading.mjs';
import {answerFieldsComplete,answerPrompt,answerFieldLabels,learnerPrompt} from './answer-fields.mjs';
import {nativePriceSet,readPriceValues,priceDreisatz,blankPriceLayout} from './native-price.mjs';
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

const compactHeader=['Leistungsnachweis im Fach Deutsch','Thema: Zeichensetzung','Jahrgangsstufe 7'];
const compactPaper=()=>printed([...compactHeader,
 'Aufgabe 1 – Welche Aussage stimmt? (1 BE)','„Lina packt.“','Kreuze eine Antwort an.',
 '[ ] Lina schläft. [ ] Lina packt. [ ] Lina tanzt.',
 'Aufgabe 2 – Markiere die beiden Nomen. (2 BE)','A) Blatt B) rot C) Stein D) tragen',
 'Aufgabe 3 – Setze die Wörter ein. (2 BE)','Sie ___ laut und er ___ leise.',
 'Aufgabe 4 – Verbessere und begründe. (2 BE)','„Er läuft weil er kann.“','Korrektur: ____','Begründung: ____',
 'Aufgabe 5 – Stimmt die Aussage? (1 BE)','„Baum“ ist ein Nomen.','[ ] Richtig [ ] Falsch',
 'Aufgabe 6 – Ergänze die Tabelle. (2 BE)','Trage die fehlenden Formen ein.',
 'Infinitiv | ich | wir','rufen | ___ | rufen','gehen | gehe | ___']);
const compactKey=()=>printed([...compactHeader,
 'Aufgabe 1 (1 BE)','Lösung: Lina packt.',
 'Aufgabe 2 (2 BE)','Lösung: A und C',
 'Aufgabe 3 (2 BE)','Lösung: lacht | spricht',
 'Aufgabe 4 (2 BE)','Lösung: Er läuft, weil er kann.','Komma vor dem Nebensatz.',
 'Aufgabe 5 (1 BE)','Lösung: wahr',
 'Aufgabe 6 (2 BE)','Lösung: rufe | gehen']);
test('compact teacher keys and inline answer rows become separate editable native controls',()=>{
  const model=readNativeSet(compactPaper(),compactKey());
  assert.deepEqual(model.tasks.map(c=>c.type),['single','multi','gapfill','text','truefalse','visual']);
  assert.ok(model.warnings.some(w=>w.includes('Kurzlösung')));
  assert.deepEqual(model.tasks[0].options.map(o=>o.correct),[false,true,false]);
  assert.deepEqual(model.tasks[1].options.map(o=>o.text),['Blatt','rot','Stein','tragen']);
  assert.deepEqual(model.tasks[1].options.map(o=>o.correct),[true,false,true,false]);
  assert.deepEqual(model.tasks[2].gaps,['lacht','spricht']);
  assert.deepEqual(model.tasks[3].fields,['Korrektur','Begründung']);
  assert.equal(model.tasks[3].keys[0],'Er läuft, weil er kann.\nKomma vor dem Nebensatz.');
  assert.equal(model.tasks[4].correctBoolean,true);
  assert.doesNotMatch(model.tasks[4].text,/\[ \]|Falsch/u);
  const a=model.tasks[5];
  assert.equal(a.table.spec.answerMode,'text');
  assert.equal(a.table.subject,'Deutsch');
  assert.deepEqual(a.table.solution.cells.map(c=>c.accepted),[['rufe'],['gehen']]);
  assert.deepEqual(a.table.spec.rows.map(r=>r.map(c=>c.input)),[[false,true,false],[false,false,true]]);
  assert.ok(model.tasks.every(c=>nativeStatus(c).ok));
  let i=0;
  const {questions}=nativeDraft(model,()=>String(++i),null,()=>true);
  assert.doesNotMatch(questions.map(q=>q.type==='gapfill'?'':q.text).join(' '),/Komma vor|rufe \||___|Aufgabe 6|A\) Blatt|\[ \]/u);
  for(const a of questions)assert.deepEqual(compileNativeCard(nativeFromSaved(a),a.id,a.position),a);
});
test('short answer keys require explicit topic, matching subject, grade, points, IDs and a unique response per task',()=>{
  for(const edit of [
    d=>d.rows.splice(0,1),d=>d.rows.splice(1,1),d=>d.rows.splice(2,1),
    d=>d.rows[2].text='Jahrgangsstufe 6',d=>d.rows[1].text='Thema: Zusammensetzung',
    d=>d.rows[3].text='Aufgabe 1',d=>d.rows[3].text='Aufgabe 1 (2 BE)',
    d=>d.rows[3].text='Aufgabe 1 – Eine andere Frage (1 BE)',
    d=>d.rows[5].text='Aufgabe 1 (2 BE)',d=>d.rows[4].text='Keine sichere Zuordnung',
    d=>d.rows.splice(4,0,{...d.rows[4]}),d=>d.rows[3].uncertain=true,d=>d.scanned=true
  ]){
    const key=compactKey();edit(key);
    const model=readNativeSet(compactPaper(),key);
    assert.ok(model.tasks.every(c=>!c.printedKey&&!c.keys?.length));
    assert.deepEqual(model.tasks.at(-1).table.solution.cells.map(c=>c.accepted),[[''],['']]);
  }
});
test('without a solution, choices and table rectangle remain editable but no correct response is guessed',()=>{
  const model=readNativeSet(compactPaper(),null);
  assert.deepEqual(model.tasks.map(c=>c.type),['single','multi','gapfill','text','truefalse','visual']);
  for(const i of [0,1,2,4,5])assert.equal(nativeStatus(model.tasks[i]).ok,false);
  assert.deepEqual(model.tasks[2].gaps,['','']);
  assert.equal(model.tasks[0].options.filter(q=>q.correct).length,0);
  assert.equal(model.tasks[4].correctBoolean,undefined);
  assert.equal(model.tasks[3].fields.length,2);
});
test('table suggestions require aligned printed columns with explicit blanks',()=>{
  const source=compactPaper();
  const lines=source.rows.slice(-3);
  lines.forEach(l=>{
    l.items=l.text.split(' | ').map((text,i)=>({text,x:60+220*i,w:75,h:24}));
    l.text=l.items.map(c=>c.text).join(' ');
  });
  const result=readNativeSet(source,compactKey());
  assert.equal(result.tasks.at(-1).type,'visual');
  lines.at(-1).items[1].x+=120;
  const ambiguous=readNativeSet(source,compactKey()).tasks.at(-1);
  assert.equal(ambiguous.type,'text');assert.match(ambiguous.caution,/Tabelle/);
  const other=compactPaper();
  other.rows.at(-1).text='nur zwei | ___';
  assert.equal(readNativeSet(other,compactKey()).tasks.at(-1).type,'text');
});
test('one-line and multi-line options require consecutive labels or distinct blank markers',()=>{
  const read=(...body)=>readNativeSet(printed(['1. Kreuze alle passenden Wörter an. 2 P.',...body]),null).tasks[0];
  assert.deepEqual(read('☐ rot','☐ gelb','☐ blau').options.map(o=>o.text),['rot','gelb','blau']);
  assert.equal(read('a) rot b) grün','c) blau d) grau').options.length,4);
  assert.equal(read('a) rot c) grün').type,'text');
  assert.equal(read('a) rot','b) grün','weitere Anweisung').type,'text');
  assert.equal(read('Bringe ein Beispiel, z. B. das Wort und.').type,'text');
  const solved=compactKey();solved.rows[4].text='Lösung: X';
  assert.ok(readNativeSet(compactPaper(),solved).tasks[0].options.every(o=>!o.correct));
});
test('the native table editor follows the same row, column and answer limits as the assessment',()=>{
  const table=blankNativeTable();table.solution.cells.forEach((s,i)=>s.accepted=[String(i+1)]);
  const many=structuredClone(table);
  many.spec.columns=Array.from({length:7},(_,i)=>'K'+i);
  many.spec.rows.forEach((line,i)=>{for(let n=2;n<7;n++)line.push({id:'i'+i+'c'+n,input:false,text:'Fest'});});
  const tall=structuredClone(table);
  for(let i=2;i<13;i++)tall.spec.rows.push([0,1].map(j=>({id:'i'+i+'c'+j,input:false,text:'Fest'})));
  const answers=structuredClone(table);
  answers.solution.cells[0].accepted=Array.from({length:9},(_,i)=>String(i));
  for(const t of [many,tall,answers])assert.equal(nativeStatus({table:t,text:'Ergänze.',type:'visual',points:2}).ok,false);
});

test('only an exact blank layout can trigger arithmetic without a key, a mismatched key never qualifies',async()=>{
  const counts=[18,6,4,7,4,4,4,4,3];
  const sheet={sourceSha256:'f637282cdbf3aa1e85306e536007a32ea5762191769c66bd90f9904b1c66b9c2',
    pages:[[1,2],[3,4,5],[6,7],[8,9]].map((ids,p)=>({page:p+1,tasks:ids.map(task=>({task})),
      fields:ids.flatMap(task=>Array.from({length:counts[task-1]},()=>({task}))) }))};
  assert.deepEqual(blankPriceLayout(sheet),[6,2,2,3,3,3,3,3,4]);
  assert.equal(blankPriceLayout({...sheet,sourceSha256:'b'.repeat(64)}),null);
  assert.equal(await nativePriceSet(null,sheet,doc(),doc(true),true),null);
  assert.equal(await nativePriceSet(null,sheet,doc(),null,false),null);
  assert.equal(await nativePriceSet('mismatch',sheet,doc(),null,true),null);
  await assert.rejects(nativePriceSet(null,sheet,doc(),null,true),/nicht eindeutig/u);
  sheet.pages[0].fields.pop();
  assert.equal(blankPriceLayout(sheet),null);
});

test('short scanned suggestions require an explicit action for each task, survive reordering and never travel with a copy',()=>{
  const paper=compactPaper(),key=compactKey();
  paper.scanned=true;key.scanned=true;
  const {tasks,warnings}=readNativeSet(paper,key);
  assert.match(warnings.join(' '),/einzeln/);
  assert.ok(tasks.every(t=>scanKeyOffer(t)?.ready));
  assert.doesNotMatch(JSON.stringify(tasks),/Komma vor|lacht|Nebensatz|rufe \| gehen|Er läuft,/u);
  const clone=structuredClone(tasks[3]);
  assert.equal(scanKeyOffer(clone),null);
  assert.equal(acceptScanKey(clone),false);
  tasks.reverse();
  const free=tasks[2];
  free.keys.push('');free.colour='blue';free.motif='book';
  assert.equal(acceptScanKey(free),true);
  assert.equal(free.motif,'book');assert.equal(free.colour,'blue');
  assert.match(free.keys[0],/Komma vor/);
  assert.equal(scanKeyOffer(free),null);assert.equal(acceptScanKey(free),false);
  assert.ok(tasks.filter(t=>scanKeyOffer(t)?.ready).length===5);
  for(const t of tasks)if(t!==free)assert.equal(acceptScanKey(t),true);
  assert.deepEqual(tasks[0].table.solution.cells.map(c=>c.accepted),[['rufe'],['gehen']]);
  assert.equal(tasks[1].correctBoolean,true);
  assert.deepEqual(tasks[3].gaps,['lacht','spricht']);
  assert.deepEqual(tasks[4].options.map(x=>x.correct),[true,false,true,false]);
  assert.deepEqual(tasks[5].options.map(x=>x.correct),[false,true,false]);
  assert.ok(tasks.every(t=>nativeStatus(t).ok));
});
test('teacher changes cannot be overwritten by a stale key offer',()=>{
  const key=compactKey();key.scanned=true;
  const {tasks}=readNativeSet(compactPaper(),key);
  tasks[0].options[0].correct=true;tasks[1].options.reverse();
  tasks[2].gaps[0]='eigene Lösung';tasks[3].keys=['Meine Bewertung'];
  tasks[4].correctBoolean=false;tasks[5].table.spec.rows[0][0].text='angepasst';
  const after=structuredClone(tasks);
  for(const t of tasks){
    const offer=scanKeyOffer(t);
    assert.equal(offer.changed,true);
    assert.equal(offer.ready,false);
    assert.equal(acceptScanKey(t),false);
  }
  assert.deepEqual(tasks,after);
});
test('no manual match for a wrong key, wrong total, missing page or duplicate numbering',()=>{
  for(const change of [d=>d.rows[1].text='Thema: Gedichte',d=>d.missing.push(1),d=>d.rows[5].text='Aufgabe 1 (2 BE)',
    d=>d.rows[0].text='Leistungsnachweis im Fach Biologie',d=>d.rows[2].text='Klasse 8',d=>d.rows.splice(1,1),
    d=>d.rows[3].text='Aufgabe 1 (5 BE)',d=>d.rows[4].text='Ohne Markierung',
    d=>d.rows.unshift({...d.rows[0],text:'Name ___ / 12 Punkte'})]){
    const key=compactKey();
    key.scanned=true;change(key);
    const model=readNativeSet(compactPaper(),key);
    assert.ok(model.tasks.every(t=>!scanKeyOffer(t)&&!t.printedKey&&!t.keys?.length));
  }
});
test('a missing sentence stop is resolved only by explicit review of a unique choice',()=>{
  const paper=compactPaper(),key=compactKey();
  key.scanned=true;
  paper.rows[6].text='[ ] Lina schläft. [ ] Lina packt [ ] Lina tanzt.';
  const card=readNativeSet(paper,key).tasks[0];
  assert.ok(card.options.every(o=>!o.correct));
  assert.equal(acceptScanKey(card),true);
  assert.deepEqual(card.options.map(o=>o.correct),[false,true,false]);
  paper.rows[6].text='[ ] Lina packt. [ ] Lina packt [ ] Lina tanzt.';
  const ambiguous=readNativeSet(paper,key).tasks[0];
  assert.equal(scanKeyOffer(ambiguous).ready,false);assert.equal(acceptScanKey(ambiguous),false);
  assert.ok(ambiguous.options.every(o=>!o.correct));
});
test('scanned full headings require equal words, metadata and scores to ignore a single final stop',()=>{
  const doc=printed([...compactHeader,'Aufgabe 1 – Kreuze beide an. (1 P.)','Aufgabe 2 – Frage. (2 P.)']);
  const key=printed([...compactHeader,'Aufgabe 1 – Kreuze beide an (1 P.)','Lösung: prüfen',
    'Aufgabe 2 – Frage. (2 P.)','Lösung: Ja']);
  assert.ok(readNativeSet(doc,key).tasks.every(t=>!t.printedKey));
  key.scanned=true;
  assert.ok(readNativeSet(doc,key).tasks.every(t=>t.printedKey));
  key.rows[2].text='Jahrgangsstufe 8';
  assert.ok(readNativeSet(doc,key).tasks.every(t=>!t.printedKey));
  key.rows[2].text='Angaben für Lehrkräfte';
  assert.ok(readNativeSet(doc,key).tasks.every(t=>t.printedKey));
  for(const v of ['Kreuze eine an (1 P.)','Kreuze beide an (2 P.)','Kreuze beide an']){
    key.rows[3].text='Aufgabe 1 – '+v;
    assert.ok(readNativeSet(doc,key).tasks.every(t=>!t.printedKey));
  }
});
test('grade bands without headers require a separate opt-in, a complete aligned footer and unambiguous half points',()=>{
  const bands='12–11 10,5–9 8,5–7 6,5–5 4,5–2,5 2–0';
  const doc=printed(['Viel Erfolg!',bands]);doc.scanned=true;
  Object.assign(doc.rows[1],{fromScan:true,top:.91,items:bands.split(' ').map((text,i)=>({x:100+182*i,w:70,text,confidence:91}))});
  assert.equal(readPrintedGrades(doc),null);
  assert.deepEqual(suggestScanGrades(doc).thresholds,[92,75,58,42,21,0]);
  for(const change of [d=>d.scanned=false,d=>d.rows[0].text='Tabelle',d=>d.rows[1].text=bands.replace('10,5','10'),
    d=>d.rows[1].items[4].x+=72,d=>d.rows[1].items[0].confidence=18,d=>d.rows[1].top=.45,d=>d.missing.push(1)]){
    const bad=structuredClone(doc);change(bad);
    assert.equal(suggestScanGrades(bad),null);
  }
});
