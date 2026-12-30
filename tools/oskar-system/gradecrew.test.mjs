import test from 'node:test'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {bruecke, entwurfsId, privateVorlage, mountLabor, remyStatus, zuRemy} from './gradecrew.mjs'

const actor = {uid:'synthetisch', role:'admin', status:'active'}
const sample = {title:'Prüfdaten',subject:'Prüffach',question:{type:'number',text:'Feld',numericAnswer:7,points:1}}
const key = 'oskar:editor-transfer'

async function setup(dto={n:7}, native=sample, convert=()=>structuredClone(native),now=()=>200000) {
  const current = {revision:'r1', owner:actor.uid, dto}
  const proof = {id:'create',source:'remy-import',receipt:'t1',passed:true,
    checks:{native:true,materials:true,values:true,text:true,language:true,points:true},
    example:'Prüfdaten aus dem Testdoppel',next:'Prüfung',status:'verlustfrei', owner:actor.uid, origin:'editor-roundtrip', independent:true,
    revision:current.revision, native, fingerprint:await entwurfsId({...current, native})}
  const saved = new Map()
  const storage = {getItem:k=>saved.get(k)??null,setItem:(k,v)=>saved.set(k,v),removeItem:k=>saved.delete(k)}
  const env = {actor:{...actor},current,proof,storage,urls:[],session:()=>env.actor.uid,
    read:()=>privateVorlage(env.actor,current,proof),convert,now,
    uuid:()=>crypto.randomUUID(),navigate:url=>env.urls.push(url)}
  return Object.assign(env,bruecke(env))
}
test('Admin-Einstieg wird bei Kontowechsel oder Sperre entfernt',()=>{
  let link
  const root = {createElement:()=>({remove:()=>{link=null}}),getElementById:()=>link,
    querySelector:()=>({before:l=>{link=l}})}
  const options={profile:actor, user:actor, currentUser:actor, root}
  assert.equal(mountLabor(options),true)
  assert.equal(link.href,'/oskar-system/')
  assert.equal(mountLabor({...options,currentUser:{uid:'anders'}}),false)
  assert.equal(link,null)
  for(const profile of [{...actor,role:'teacher'},{...actor,status:'suspended'},null])
    assert.equal(mountLabor({...options,profile}),false)
})
test('Separater Ursprung oder fehlende Anbindung sperrt die Übergabe',async()=>{
  assert.equal((await remyStatus()).bereit,false)
  await assert.rejects(zuRemy('r1'))
})
test('Vollständiger nativer Stand und unabhängiger Prüfbeleg sind Pflicht',async()=>{
  for(const change of [
    env=>env.actor.role='teacher', env=>env.actor.status='suspended',env=>env.proof.owner='anders',
    env=>env.proof.independent=false, env=>env.proof.revision='r0',env=>env.proof.origin='self',
    env=>env.proof.status='offen', env=>env.proof.checks.text=false,
    env=>env.current.evidence=[{revision:'r1',id:'create',passed:false}],env=>env.proof.native.question.points=2
  ]){
    const env=await setup(undefined,structuredClone(sample))
    change(env)
    assert.equal((await env.status()).bereit,false)
    await assert.rejects(env.open('r1'))
    assert.equal(env.storage.getItem(key),null)
  }
  for(const bad of [{...sample,editorGap:'fehlende Aktion'}, {...sample,question:{...sample.question,numericAnswer:8}},
    {...sample,question:{...sample.question,type:'text'}}]){
    const env=await setup(undefined,sample,()=>bad)
    assert.equal((await env.status()).bereit,false)
  }
})
test('Änderungen und laufende Übergaben bleiben geschützt',async()=>{
  for(const change of [env=>env.actor.uid='anders',env=>env.current.dto.n=3,
    env=>env.current.revision='r2',env=>env.storage.setItem(key,'{"at":199999}')]) {
    const env=await setup()
    assert.equal((await env.status()).bereit,true)
    change(env)
    const previous=env.storage.getItem(key)
    await assert.rejects(env.open('r1'))
    assert.equal(env.storage.getItem(key),previous)
    assert.deepEqual(env.urls,[])
  }
})
test('Doppelklick hinterlässt genau ein Ticket ohne Lösungsdaten im Link',async()=>{
  const env=await setup()
  const {revision}=await env.status()
  await assert.rejects(env.open('r0'))
  const results=await Promise.allSettled([env.open(revision),env.open(revision)])
  assert.equal(results.filter(r=>r.status==='fulfilled').length,1)
  await assert.rejects(env.open(revision))
  assert.equal(env.urls.length,1)
  assert.match(env.urls[0],/^\/workspace\.html\?family=oskar&ticket=[a-f0-9-]{36}$/)
  assert.equal(JSON.parse(env.storage.getItem(key)).ticket,env.urls[0].split('=').at(-1))
})

// Optional gegen die tatsächlich installierten, separat bezogenen GradeCrew-Module.
// Nur Authentifizierung und Speicher sind Testdoppel, die Ticket-Lesefunktion ist echt.
const studio=process.env.GRADECREW_STUDIO
test('Native Übergabe mit 20 Varianten und gesperrtem Vergleichssatz',{skip:!studio},async t=>{
  const {registerHooks}=await import('node:module')
  const url=name=>pathToFileURL(resolve(studio,name)).href
  const {toEditor}=await import(url('oskar-kern.mjs'))
  const hook=registerHooks({resolve(id,ctx,next){
    if(id==='/gc-client.mjs')return {shortCircuit:true,url:'data:text/javascript,export function getAuth(){return {currentUser:{uid:"synthetisch"}}}'}
    return next(id,ctx)
  }})
  t.after(()=>{hook.deregister();delete globalThis.location;delete globalThis.sessionStorage})
  globalThis.location={search:'?family=oskar&'}
  const {templateFor}=await import(url('werkeditor.mjs'))
  for(let n=1;n<=20;n++){
    const dto={family:'tiles',title:'Raster',subject:'Mathematik',prompt:'Prüffläche',labels:[],numbers:[n]}
    const env=await setup(dto,toEditor(dto),toEditor,Date.now)
    assert.equal((await env.status()).bereit,true)
    globalThis.sessionStorage=env.storage
    await env.open('r1')
    const search=env.urls[0].slice(env.urls[0].indexOf('?'))
    const result=templateFor(search)
    assert.deepEqual(result,env.proof.native)
    assert.equal(JSON.parse(result.question.visualTask).solution.count,n)
    assert.equal(env.storage.getItem(key),null)
    assert.throws(()=>templateFor(search))
  }
  const dto={family:'words',title:'Prüfung',subject:'Deutsch',prompt:'Prüfung',labels:['Er hat Zeit','Sie haben Zeit','hat'],numbers:[1]}
  const env=await setup(dto,toEditor(dto),toEditor,Date.now)
  assert.equal((await env.status()).bereit,false)
})
