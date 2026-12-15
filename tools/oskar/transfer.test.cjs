'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const O=require('./evidence.cjs'),R=require('./remy.cjs');
const math={subject:'Mathematik',grade:'7. Klasse',topic:'Prozentrechnung',points:20,count:6,allowedTypes:['visual','text','single'],imageMode:'none',audioMode:'none'};
const name='Fehler aufspüren';
function qualified(tactic=name){
 const l=O.empty();
 for(const [i,kind] of ['mix','data','witness'].entries()){
  const field=['Planung','Statistik','Deutsch'][i];
  O.write(l,{id:'run'+i,kind,field,label:kind,view:'Test',tools:['choice'],steps:['A','B'],lens:O.lenses[i],n:10,tactic,blind:true,teacher:true,trial:true,
    lesson:{use:['Rabatt auf den falschen Grundwert beziehen.','Eine Prozentangabe mit dem falschen Bezugswert erklären.','Den Irrtum im Bericht auflösen.'][i],limit:'Nur mit klarer Bezugsgröße.',transfer:'Einen Denkfehler auf eine zweite Situation übertragen.'}})
 }
 const card=O.all(l).find(c=>c.type==='Methode');
 O.decide(l,{op:'release',key:card.key,confirm:true});
 return l
}
const fixed=q=>({slots:Array.from({length:q.count},(_,index)=>({index,points:3,recipeId:'dreisatz-direct',format:'table'}))});
test('Offene Prozentprobe erreicht den freigegebenen Denkweg, ein unbekanntes Fach nicht',()=>{
 const l=qualified(),selected=R.select(l,math);
 assert.equal(selected?.name,name);
 assert(!selected.guide.includes('Bericht'));
 assert.match(selected.reason,/Prozent/);
 assert.equal(R.select(l,{...math,subject:'Physik'}),null);
 assert.equal(R.select(l,{...math,topic:'Winkel messen'}),null);
 assert.equal(R.select(l,{...math,grade:'4. Klasse'}),null);
});
test('Hinweise werden als Ziel berücksichtigt, Ausschlüsse in jedem Eingabefeld haben Vorrang',()=>{
 const l=qualified(),other={...math,topic:'Geldbeträge'};
 assert.equal(R.select(l,{...other,notes:'Rechenfehler erkennen und korrigieren.'})?.name,name);
 for(const q of [{topic:'Prozentrechnung ohne Fehleranalyse'},{learningGoals:['Keine Fehlersuche']},{notes:'Nur Rechnen'}, {notes:'[[GRADECREW_CONTENT_LOCALE=en-GB]]'}])assert.equal(R.select(l,{...math,...q}),null);
 assert.equal(R.select(l,{...math,topic:'Klassenprüfung zum Winkel'}),null);
});
test('Echter Rezeptplan · ein Rechenweg bleibt, fünf Plätze öffnen sich bei gleichen Punkten',t=>{
 const archive=process.env.OSKAR_RECIPES||process.env.ROOT&&process.env.ROOT+'/artifacts/oskar-20261214/atlas/studio/admin/build/original';
 if(!archive)return t.skip('Originalarchiv erforderlich');
 const recipe=require(archive+'/lib/recipe-plan');
 const {validateTaskPlan}=require(archive+'/lib/task-recipes');
 for(const topic of ['Prozentrechnung','Prozentrechnung mit Rabatt','Prozentrechnung – Fehler finden und Angebote vergleichen']){
  const q={...math,topic},plan=recipe.prepare(q);
  assert.equal(plan.slots.filter(s=>s.recipeId==='dreisatz-direct').length,6);
  const next=R.openSlots(q,plan);
  assert.equal(next.slots.filter(s=>s.recipeId).length,1);
  assert.equal(plan.slots.filter(s=>s.recipeId).length,6);
  assert.deepEqual(next.slots.map(s=>s.points),plan.slots.map(s=>s.points));
  assert.deepEqual(validateTaskPlan(q,next.slots,next.profiles),[]);
  assert(recipe.planPrompt(next).includes('dreisatz-direct'))
 }
});
test('Feste Formate, eindeutige Rechenaufträge, Material und Varianten bleiben unverändert',()=>{
 for(const delta of [{allowedTypes:['visual']},{topic:'Dreisatz'},{topic:'Prozentrechnung mit Dreisatz'},{notes:'Ausschließlich proportionale Aufgaben'},{notes:'Nur Dreisätze'},{notes:'6 Tabellen ausfüllen'},{topic:'Prozentwert berechnen'},{learningGoals:['Grundwert berechnen']},{freeDreisatzRelation:'direct'},{sourceTest:{}},{count:1},{materialMode:'only'},{generationMode:'variant'},{materials:[{}]},{grade:'5'}]){
  const q={...math,...delta},plan=fixed(q);
  assert.equal(R.openSlots(q,plan),plan,JSON.stringify(delta))
 }
 const mixed=fixed(math);mixed.slots[2].recipeId='other';
 assert.equal(R.openSlots(math,mixed),mixed)
});
test('Ein Modell darf sich den Transfer nicht durch eine Positionszahl selbst bestätigen',()=>{
 const l=qualified(),sel=R.select(l,{...math,topic:'Prozentrechnung – Fehler finden'});
 const q={type:'text',text:'15 % von 90 €? Berechne den Prozentwert.'};
 R.capture(sel,{oskarPosition:1,questions:[q]});
 assert.deepEqual(R.receipt(sel,[q]).positions,[]);
 const real={type:'text',text:'Ein Kind rechnet 80 € − 20 % = 60 €. Erkläre den Fehler und korrigiere die Rechnung.'};
 R.capture(sel,{oskarPosition:1,questions:[real]});
 assert.deepEqual(R.receipt(sel,[real]).positions,[1]);
 R.capture(sel,{oskarPosition:0,questions:[real]});
 assert.deepEqual(R.receipt(sel,[real]).positions,[]);
});
test('Eine ausgetauschte Antwortauswahl darf nicht auf die frühere Methode zurückfallen',()=>{
 const sel=R.select(qualified(),{...math,topic:'Fehler finden'});
 const q={type:'single',text:'Wo liegt der Fehler? Wähle die richtige Korrektur.',options:[{text:'Fehler im Ansatz',correct:true},{text:'Fehler beim Runden',correct:false}]};
 R.capture(sel,{oskarPosition:1,questions:[q]});
 assert.deepEqual(R.receipt(sel,[q]).positions,[1]);
 assert.deepEqual(R.receipt(sel,[{...q,options:q.options.slice().reverse()}]).positions,[])
});
test('Nur der berechtigte Staging-Autor darf den gemischten Plan sehen. Rücknahme bleibt wirksam.',async t=>{
 const old=process.env.GCLOUD_PROJECT;t.after(()=>{if(old===undefined)delete process.env.GCLOUD_PROJECT;else process.env.GCLOUD_PROJECT=old});
 process.env.GCLOUD_PROJECT='gradecrew-staging-2026';
 const l=qualified(),base='taskLearningAdminCycles/a/studio/board',data=new Map();
 data.set('users/a',{status:'active',role:'admin'});
 data.set('users/t',{status:'active',role:'teacher'});
 data.set(base+'/oskar/progress',{binding:'new',ownerId:'a',body:JSON.stringify(l)});
 const db={doc:path=>({path}),runTransaction:fn=>fn({get:async r=>({data:()=>structuredClone(data.get(r.path))}),set:(r,v)=>data.set(r.path,structuredClone(v)),create:(r,v)=>data.set(r.path,structuredClone(v))})};
 const ctx={plan:fixed(math)};
 assert.equal(await R.load(db,'t',math,'new',{},ctx),null);
 assert.equal(ctx.plan.slots.filter(s=>s.recipeId).length,6);
 const sel=await R.load(db,'a',math,'new',{},ctx);
 assert.equal(ctx.plan.slots.filter(s=>s.recipeId).length,1);
 assert.deepEqual(sel.free,[2,3,4,5,6]);
 const q={type:'text',text:'Finde den Fehler im Rabatt und korrigiere die Rechnung.'};
 R.capture(sel,{oskarPosition:1,questions:[q]});
 assert.deepEqual(R.receipt(sel,[q]).positions,[]);
 R.capture(sel,{oskarPosition:2,questions:[{},q]});
 R.attachProvider(sel,{input_tokens:221,output_tokens:74,providerRequests:[{model:'fiction',responseId:'resp_localTest',requestId:'req_PRIVATE',phase:'testify_test_v2'}]});
 await R.record(db,sel,'job',[{},q],'a','ABC');
 const report=data.get(base+'/oskar/usage').report;
 assert.equal(report.retained,1);
 assert.equal(report.provider.model,'fiction');
 assert.equal(report.provider.output,74);
 assert(!JSON.stringify(report).includes('resp_localTest'));assert(!JSON.stringify(report).includes('req_PRIVATE'));
 assert(!JSON.stringify(report).includes('Rabatt'));
 const memory={learning:{sources:[{id:'one',scope:'personal'}]}};
 const f={category:'ai_question',userId:'a',testCode:'ABC',questionId:'q002',verdict:'bad'};
 data.set('feedback/one',{...f,questionSnapshot:{...q,text:'Ganz andere Aufgabe.'}});
 assert(await R.load(db,'a',math,'new',memory));
 data.set('feedback/one',{...f,questionSnapshot:q});
 assert.equal(await R.load(db,'a',math,'new',memory),null);
 assert.equal(data.get(base+'/oskar/usage').report.bad,1)
});
test('Ein fachlicher Einwand stoppt nur den betroffenen Nutzungsbeleg',()=>{
 const sel=R.select(qualified(),math),q={type:'text',text:'Finde den Fehler und korrigiere die Rechnung.'};
 R.capture(sel,{oskarPosition:2,questions:[{},q]});
 const result=R.receipt(sel,[{},q],[{questionPosition:2}]);
 assert.equal(result.status,'review');
 assert.deepEqual(result.positions,[]);
 assert.deepEqual(R.receipt(sel,[{},q],[{questionPosition:1}]).positions,[2]);
});
test('Unvollständige Modellantworten gehen ohne Oskar-Beleg an Remys Validierung weiter',()=>{
 const sel=R.select(qualified(),math),q={type:'text',text:'Finde den Fehler und korrigiere die Rechnung.',acceptedAnswers:'nicht geparst'};
 R.capture(sel,{oskarPosition:1,questions:[q]});
 assert.deepEqual(R.receipt(sel,[q]).positions,[]);
});
test('Gleiche Denkhandlung auch fachübergreifend erkennbar. Format allein bleibt ohne Befund.',()=>{
 const qs=Array.from({length:6},(_,i)=>({type:'text',text:'Finde den Beleg für die Aussage '+i+' im Bericht.'}));
 const probe={planned:0,excluded:[]};
 assert.deepEqual(R.repetition(qs,probe),{name:'Belege abgleichen',total:6,planned:0,detected:6});
 assert.equal(R.repetition(qs,{...probe,excluded:['Belege abgleichen']}),null);
 assert.equal(R.repetition(qs.map(x=>({...x,text:'Nur eine Geschichte.'})),probe),null);
 assert.equal(R.repetition(qs.slice(0,2),probe),null);
 assert.equal(R.repetition([...qs.slice(0,3),{},{},{}],probe),null)
});
