import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {asPaper,asRequest,numberProbe,selectedSample,wilmaProbe} from './admin-gast.mjs'
import {familien,werkbankHinweis} from './aufgaben.mjs'
import {generate} from './integrieren.mjs'
import {harness} from './pruefhost.mjs'

const root=process.env.OSKAR_WEB
const samples=familien.flatMap(f=>Array.from({length:20},(_,i)=>werkbankHinweis(f,i)))
const mockPage='<head></head><body><script>/*mountAufgaben oskar:modell*/</script></body>'
test('Formular und Arbeitskopie verwenden nur feste synthetische Quellen der 200 Varianten',()=>{
  assert.equal(samples.length,200)
  for(const sample of samples){
    const selected=selectedSample(samples,{...sample,answer:'fremd',title:'fremd',sourceText:'fremd'})
    assert.equal(selected,sample)
    const req=asRequest(selected),copy=asPaper(selected)
    assert.equal(req.aiGrade,String(sample.grade))
    assert.equal(req.aiSubject,sample.subject)
    assert.equal(req.aiTopic,sample.goal)
    assert.ok(req.aiCustomNotes.includes(sample.prompt)&&req.aiCustomNotes.includes(sample.sourceText))
    assert.equal(copy.questions[0].manualReview,true)
    assert.ok(copy.questions[0].text.includes(sample.prompt)&&copy.questions[0].text.includes(sample.sourceText))
    assert.doesNotMatch(JSON.stringify({req,copy}),/fremd/)
  }
  for(const intent of [null,{kind:'archiv'},...[-1,20,'0',null].map(seed=>({...samples[0],seed}))])assert.equal(selectedSample(samples,intent),null)
  assert.throws(()=>wilmaProbe(()=>({status:'confirmed',confirmed:true}),samples[0]))
})
test('Geänderte Quellen und falsche Grundversionen werden nicht überschrieben',()=>{
  assert.throws(()=>generate({'app.js':'unbekannt'},mockPage),/Version abweichend/)
})
test('Originalhost mit vorgegebenen Hashes und drei aktualisierten Cachepfaden',{skip:!root},()=>{
  const {web,delta}=harness(root,mockPage)
  const stamp=path=>createHash('sha256').update(delta[path]).digest('hex').slice(0,12)
  assert.equal(Object.keys(delta).length,4)
  for(const [target,dependency] of [['app.js','oskar-system/host.mjs'],['startup.js','app.js'],['workspace.html','app.js'],['workspace.html','startup.js']])
    assert.ok(delta[target].includes(dependency+'?v='+stamp(dependency)))
  assert.throws(()=>generate({...web,'workspace.html':web['workspace.html']+' '},mockPage))
  assert.ok(delta['app.js'].includes('adminOskar?.sync(id)'))
})
test('Livecode für lessonTransfer, Emmi-Überarbeitung mit simulierter Antwort, Undo und Wilmas echte lokale Prüfung',{skip:!root},async()=>{
  const {mocks,originalFns}=harness(root,mockPage)
  const {reviewItem}=await import(pathToFileURL(resolve(root,'wilma-answer-review.mjs')))
  // Only pinned source functions. No supplied or generated candidate is evaluated here.
  const setup=new Function('structuredClone',mocks+'\n'+originalFns+`
    const $=()=>({value:''}),document={dispatchEvent(){}},CustomEvent=class{}
    const adminOskar={sync(){}}
    return {get seen(){return seen},state,save:sanitizeQuestionForSave,
      edit:handleEmmiWholeTestRequest,undo:handleEmmiWholeTestUndo,
      transfer(paper){view='createView';lessonTransfer(lessonActor(),paper)}
    }
  `)(structuredClone)
  for(const sample of samples){
    const copy=asPaper(sample)
    setup.transfer(copy)
    assert.equal(setup.state.currentQuiz.published,false)
    assert.equal(setup.state.questions[0].text,copy.questions[0].text)
    assert.equal(setup.state.questions[0].manualReview,true)
    assert.match(wilmaProbe(reviewItem,sample),/offen/)
  }
  setup.transfer(numberProbe())
  const original=structuredClone(setup.state.questions)
  assert.deepEqual(setup.save(original[0]),{...numberProbe().questions[0],position:1})
  const request={detail:{instruction:'Tausche den zweiten Summanden'}}
  await setup.edit(request)
  assert.equal(request.detail.accepted,true)
  assert.equal(setup.seen,1)
  assert.equal(setup.state.questions[0].numericAnswer,10)
  assert.equal(setup.state.questions[0].text,'4 + 6 = ?')
  assert.equal(setup.state.questions[0].id,original[0].id)
  setup.undo()
  assert.deepEqual(setup.state.questions,original)
  const q=original[0]
  const result=reviewItem(q,{answers:{[q.id]:9},grading:{[q.id]:{needsReview:false,autoPoints:2,maxPoints:2,correct:true}}})
  assert.equal(result.status,'rule')
  assert.equal(result.confirmed,false)
})
