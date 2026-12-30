import {test} from 'node:test';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {evaluate, inspectVariant, perspectives, replayAttempt, studentView} from './pruefkette.mjs';

// Gleicher festgeschriebener Werkbankstand wie tools/oskar-ci/fixtures.mjs.
// Fehlt die Referenz, bricht der Test ab. Kein Überspringen und kein Ersatzkatalog.
const base = process.env.OSKAR_WERKBANK || 'results/tools/oskar-werkbank';
const load = name => import(pathToFileURL(resolve(base,name+'.mjs')));
const [{execute},language,space] = await Promise.all(['kern','probe','raum'].map(load));
const models = [...language.models,...space.models];
const expected = {solution:2,alternative:2,partial:1,blank:0,wrong:0};
const previous = {attempt:'A', student:'S', revision:'v1', rubric:'B1'};
const save = {...previous, op:'save', base:0, answer:[0]};
const submit = {...previous, op:'submit', base:1, answer:[1]};
const proof = revision => perspectives.map(({id,source,checks}) => ({
  id,source,revision,checks:Object.fromEntries(checks.map(k=>[k,true])),
  passed:true,receipt:'synthetic-'+id,example:'Prüfbeleg '+id,next:'Nochmals abgleichen'
}));

test('Alle vorhandenen 10 Familien × 20 Startwerte, zwei Durchläufe und negative Kontrollen', t => {
  assert.equal(models.length,10);
  assert.equal(new Set(models.map(m=>m.id)).size,10);
  const known = execute({op:'check'});
  assert.equal(known.reports.length,10);
  for (const row of known.reports) {
    assert.equal(row.passed,20);
    assert.equal(row.solved,20);
    assert.deepEqual(row.issues,[]);
  }
  let manual = 0, tested = 0;
  for (const model of models.reverse()) for (let seed=19;seed>=0;seed--) {
    const {id,action}=model;
    const opened = execute({op:'open',id,seed});
    const {revision}=opened;
    const source = {...opened,action,rubric:expected,assets:[]};
    const variant = model.make(seed);
    const score = () => Object.fromEntries(Object.keys(expected).map(k=>
      [k,execute({op:'score',id,seed,revision,answer:variant[k]??null})]));
    const scores=score();
    const restored=JSON.parse(JSON.stringify(source));
    const input={source,restored,scoredDraft:structuredClone(source),scores,expected};
    const result=inspectVariant(input);
    assert.deepEqual(inspectVariant({...input,scores:score()}),result);
    assert.notEqual(result.status,'fail',id+' '+seed);
    if(result.status==='manual') manual++;
    tested++;
    const view=studentView({...source,answer:variant.solution, data:{...opened.data,
      private:[{SoLuTion:variant.solution,teacher:expected,checks:scores}]}});
    assert.deepEqual(view.data.private,[{}]);
    assert.deepEqual(Object.keys(view),['prompt','data']);
    assert.ok(!('exampleId' in view.data || 'sceneId' in view.data));
    const scope={...previous,revision:JSON.stringify([id,seed,revision])};
    const event={...save,...scope,answer:variant.solution};
    const committed={...event,op:'submit',base:1};
    const resumed=JSON.parse(JSON.stringify(event));
    const duplicate={...committed,base:2,answer:null};
    const attempt=replayAttempt(scope,[event,resumed,committed,duplicate]);
    assert.equal(attempt.seq,2);
    assert.equal(attempt.submitted,true);
    assert.deepEqual(attempt.answer,variant.solution);
    assert.equal(inspectVariant({...input,restored:{...restored,action:action+'!'}}).field,'action');
    const changed={...source,prompt:source.prompt+' Nicht.'};
    assert.equal(inspectVariant({...input,source:changed,restored:changed}).field,'scoredDraft');
    assert.equal(inspectVariant({...input,scores:{...scores,wrong:{...scores.wrong,points:2}}}).field,'wrong');
    assert.equal(inspectVariant({...input,scores:{...scores,solution:{...scores.solution,seed:seed+1}}}).field,'solution');
    assert.equal(inspectVariant({...input,scores:{...scores,alternative:{...scores.alternative,points:0}}}).field,'alternative');
    assert.equal(evaluate({revision:scope.revision,evidence:proof(revision)}).passed,0);
  }
  assert.equal(tested,200);
  t.diagnostic(tested+' Varianten, davon '+manual+' mit mindestens einer offenen Wertung. Keine Freigabe.');
});

test('Blinde Ausgabe und Wiederanlauf sind vom Eingabestand getrennt', () => {
  const input={prompt:'?',data:{target:0,x:[{a:false,teacher:1}]}};
  const pub=studentView(input);
  pub.data.x[0].a=true;
  assert.equal(input.data.x[0].a,false);
  const baseline=replayAttempt(previous,[save]);
  for (const k of Object.keys(previous)) {
    assert.deepEqual(replayAttempt(previous,[save,{...submit,[k]:'Fremd'}]),baseline);
  }
  assert.deepEqual(replayAttempt(previous,[save,{...submit,base:0}]),baseline);
  assert.deepEqual(replayAttempt(previous,[save,{...submit,answer:undefined}]),baseline);
  assert.deepEqual(replayAttempt(previous,[save,{...submit,answer:null}]).answer,null);
  assert.deepEqual(replayAttempt(previous,[save,{...submit,answer:false}]).answer,false);
  assert.equal(replayAttempt({},[]),null);
  const result=replayAttempt(previous,[save,submit,submit,{...save,base:2}]);
  result.answer.push(3);
  assert.deepEqual(submit.answer,[1]);
});

test('Keine Agentenfreigabe, keine Belege anderer Revisionen oder widersprechende Stimmen', () => {
  const revision='A', evidence=proof(revision);
  const report=evaluate({revision,evidence});
  assert.equal(report.status,'review');
  assert.equal(report.total,13);
  assert.equal(report.readyForReview,true);
  assert.equal(report.release,false);
  for (const patch of [{source:'Oskar'},{checks:{}},{revision:'B'},{example:''},{receipt:' '},{passed:'true'}]) {
    const changed=evidence.map(e=>({...e,...patch}));
    assert.equal(evaluate({revision,evidence:changed}).passed,0);
  }
  assert.equal(evaluate({revision,evidence:evidence.map(e=>({...e,receipt:'gleich'}))}).passed,0);
  for (const invalid of [null,false,{},[],{revision,evidence:[null,{}]}]) {
    assert.equal(evaluate(invalid).status,'open');
  }
  for(const p of perspectives) {
    const fail={id:p.id,revision,passed:false,example:'Gegenbeispiel',next:'Prüfen'};
    const attempt={id:p.id,revision:'B',passed:false};
    for(const variants of [[fail,...evidence],[...evidence,fail]]) {
      const current={revision,evidence:variants,history:[attempt,attempt,{...attempt,id:'andere',revision:'C'}]};
      const decision=evaluate(current);
      assert.equal(decision.status,'repair');
      assert.equal(decision.finding.id,p.id);
      assert.equal(decision.finding.example,'Gegenbeispiel');
      assert.equal(evaluate({...current,history:[attempt,{...attempt,revision:'C'}]}).status,'park');
    }
    const missing=evidence.map(e=>e.id===p.id?{...e,checks:{...e.checks,[p.checks[0]]:false}}:e);
    assert.equal(evaluate({revision,evidence:missing}).status,'repair');
  }
});

test('Neue Grenzfälle ohne Modellnamen. Freie Deutung bleibt manuell, veränderte Medien sperren', () => {
  const source={id:'fremd',seed:214,revision:'V',prompt:'?',data:{},action:'argumentieren',rubric:{max:7},assets:[{ref:1},{ref:2}]};
  const custom={...expected,solution:7,alternative:7,partial:3.5};
  const scores=Object.fromEntries(Object.entries(custom).map(([k,points])=>
    [k,{revision:'V',seed:214,id:'fremd',max:7,points}]));
  const input={source,restored:source,scoredDraft:source,expected:custom,scores};
  assert.equal(inspectVariant(input).status,'checked');
  assert.equal(inspectVariant({...input,restored:{...source,assets:[...source.assets].reverse()}}).field,'assets');
  assert.equal(inspectVariant({...input,restored:{...source,data:{changed:true}}}).field,'data');
  assert.deepEqual(inspectVariant({...input,scores:{...scores,alternative:{...scores.alternative,points:null}}}),
    {status:'manual',manual:['alternative']});
  assert.equal(inspectVariant({...input,scores:{...scores,wrong:{...scores.wrong,points:null},partial:null}}).status,'fail');
  assert.equal(inspectVariant({...input,scores:{...scores,blank:undefined}}).status,'fail');
  assert.equal(inspectVariant({...input,expected:{...custom,blank:7}}).status,'fail');
});

test('Einwände aus der echten Übernahmeprüfung. Verlust bis zum einzelnen Punkt',async()=>{
  const {firstLoss}=await import('./pruefkette.mjs')
  const a={rubric:{points:{A:1,B:2}}}
  const b={rubric:{points:{A:1}}}
  assert.deepEqual(firstLoss(a,b),{status:'changed',fields:['rubric','points','B']})
  assert.equal(firstLoss(a,{rubric:{points:{B:2,A:1}}}).status,'intact')
  for(const item of [{assets:[undefined]},{assets:[NaN]},{assets:new Array(1)},Object.create({})])
    assert.equal(firstLoss(item,item).status,'invalid')
  assert.equal(firstLoss([1,3],[3,1]).status,'changed')
})
