import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createRequire} from 'node:module'
import {buildTasks} from './aufgaben-bauen.mjs'
import {familien,werkbankHinweis,werkbankVersuch,mountAufgaben} from './aufgaben.mjs'

const dir=process.env.OSKAR_WERKBANK||'results/tools/oskar-werkbank'
const original=async filename=>import(pathToFileURL(resolve(dir,filename+'.mjs')))
const text=readFileSync(new URL('./aufgaben.mjs',import.meta.url),'utf8')
const stored=JSON.parse(text.match(/^const archive=(.*)$/m)[1])
test('Das private Modul ist aus den überprüften Werkbankdateien reproduzierbar',async()=>{
  const rebuilt=await buildTasks(dir)
  assert.equal(rebuilt,text)
  assert.doesNotMatch(text,/\bfetch\(|\.innerHTML|eval\(|<\/script|localStorage|sessionStorage|document\.cookie/)
})

test('10 × 20 Ausgaben und Originalbewertungen aller 1.000 Vergleichsantworten stimmen überein',async()=>{
  const {execute}=await original('kern')
  const models=[...(await original('probe')).models,...(await original('raum')).models]
  assert.deepEqual(werkbankVersuch({op:'list'}),execute({op:'list'}))
  assert.equal(new Set(familien).size,10)
  let manual=0,total=0
  for(const id of familien)for(let seed=0;seed<20;seed++){
    const req={op:'open',id,seed}
    const open=execute(req)
    assert.deepEqual(werkbankVersuch(req),open)
    const info=werkbankHinweis(id,seed)
    assert.equal(info.family,id)
    assert.equal(info.seed,seed)
    assert.equal(info.prompt,open.prompt)
    assert.equal(info.revision,open.revision)
    assert.ok(info.sourceText.length>10)
    assert.doesNotMatch(info.sourceText,/undefined|null|\[object Object\]/)
    assert.deepEqual(Object.keys(info).sort(),['kind','family','seed','revision','prompt','sourceText','subject','grade','goal','title'].sort())
    const variant=models.find(x=>x.id===id).make(seed)
    for(const k of ['solution','alternative','partial','wrong','blank']){
      const request={op:'score',id,seed,revision:open.revision,answer:variant[k]??null}
      const check=werkbankVersuch(request)
      assert.deepEqual(check,execute(request))
      if(check.points===null)manual++
      total++
    }
    assert.throws(()=>werkbankVersuch({op:'score',id,seed,revision:'alt',answer:null}))
  }
  assert.equal(manual,60)
  assert.equal(total,1000)
  assert.throws(()=>werkbankHinweis('x',0))
  assert.throws(()=>werkbankHinweis(familien[0],20))
})

const archivePath=process.env.OSKAR_ARCHIVE||'results/laborbericht/fokus'
test('7 archivierte Entwürfe. Alle Wege, Entscheidungen und Endwerte bleiben erhalten',()=>{
  let total=0
  assert.equal(stored.length,7)
  for(const task of stored){
    const reached=new Set()
    function visit(i){
      assert(!reached.has(i))
      reached.add(i)
      const [p,m,k,...rest]=task.rows[i]
      const obj={prompt:task.words[p],material:task.words[m],choices:rest.map(x=>task.words[x])}
      if(rest.length){obj.first=k;rest.forEach((v,n)=>visit(k+n))}
      else {assert([0,1,2].includes(k));obj.score=k}
      return obj
    }
    visit(0)
    assert.equal(reached.size,task.rows.length)
    total+=reached.size
    if(existsSync(archivePath)){
      const raw=readFileSync(resolve(archivePath,task.id,'Ausprobieren.html'),'utf8').match(/<div id="data" hidden>(.+?)<\/div>/s)[1]
      const states=JSON.parse(raw.replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&quot;','"').replaceAll('&#x27;',"'").replaceAll('&amp;','&'))
      assert.deepEqual(task.rows.map(([p,m,k,...rest])=>({prompt:task.words[p],material:task.words[m],choices:rest.map(x=>task.words[x]),[rest.length?'first':'score']:k})),states)
    }
  }
  assert.equal(total,150)
})

const jsdom=process.env.OSKAR_JSDOM
test('UI mit 150 API-Zuständen und allen 200 Werkbankansichten, Wechsel, Gegenproben und Rücknahme',{skip:!jsdom},t=>{
  const {JSDOM}=createRequire(import.meta.url)(resolve(jsdom))
  const {window}=new JSDOM('<main></main>')
  const saved=globalThis.CustomEvent
  globalThis.document=window.document
  globalThis.CustomEvent=window.CustomEvent
  t.after(()=>{delete globalThis.document;globalThis.CustomEvent=saved;window.close()})
  const root=document.querySelector('main')
  const select=(index,value)=>{
    const e=root.querySelectorAll('select')[index]
    e.value=value
    e.dispatchEvent(new window.Event('change'))
  }
  const byLabel=label=>[...root.querySelectorAll('button')].find(x=>x.textContent===label)
  let meta
  document.addEventListener('oskar:modell',e=>meta=e.detail)
  mountAufgaben(root)
  for(const [index,task] of stored.entries()){
    select(0,index)
    assert.deepEqual(meta,{kind:'archiv',family:task.id})
    function visit(i){
      const [p,m,k,...rest]=task.rows[i]
      assert.equal(root.querySelector('.ot-paper h3').textContent,task.words[p])
      assert.equal(root.querySelector('.ot-material').textContent,task.words[m])
      assert.equal(root.querySelectorAll('.ot-choices button').length,rest.length)
      if(!rest.length)assert(root.querySelector('.ot-sum').textContent.includes(k+' von 2'))
      for(let j=0;j<rest.length;j++){
        root.querySelectorAll('.ot-choices button')[j].click()
        visit(k+j)
        byLabel('Schritt zurück').click()
      }
    }
    visit(0)
  }
  byLabel('10 Werkbankformate').click()
  for(const id of familien){
    select(0,id)
    for(let i=0;i<20;i++){
      select(1,i)
      assert.deepEqual(meta,werkbankHinweis(id,i))
      assert.equal(root.querySelector('.ot-paper h3').textContent,meta.prompt)
      assert.equal(root.querySelector('[role=status]').hidden,true)
      assert.equal(byLabel('Antwort prüfen').disabled,true)
      assert(!root.querySelector('.ot-paper details'))
    }
  }
  select(0,'weg')
  select(1,0)
  const move=direction=>root.querySelector('[aria-label="Ein Feld nach '+direction+'"]').click()
  for(let n=0;n<5;n++)move('rechts')
  for(let n=0;n<4;n++)move('oben')
  byLabel('Antwort prüfen').click()
  assert.match(root.querySelector('[role=status]').textContent,/2 von 2/)
  for(const b of root.querySelectorAll('.ot-paper details button'))b.click()
  assert.equal(root.querySelectorAll('.ot-paper details .tools button').length,5)
  byLabel('Zurücksetzen').click()
  assert.equal(byLabel('Antwort prüfen').disabled,true)
  select(0,'reise')
  const unsaved=root.querySelector('.gc-raum input')
  unsaved.value='Uferlandschaft'
  unsaved.dispatchEvent(new window.Event('input'))
  byLabel('Antwort prüfen').click()
  assert.match(root.querySelector('[role=status]').textContent,/Wertung offen/)
  assert(!JSON.stringify(meta).includes(unsaved.value))
  select(0,'uhr')
  unsaved.dispatchEvent(new window.Event('input'))
  assert(byLabel('Antwort prüfen').disabled)
})
