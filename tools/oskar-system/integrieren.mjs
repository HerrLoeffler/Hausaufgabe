// GC-EXTENDED-QUESTION-TYPES-01 / OSKAR-0b9f576c. Offline builder. No account or deploy access.
import {readFileSync,writeFileSync,mkdirSync,existsSync,readdirSync,lstatSync} from 'node:fs'
import {resolve,dirname} from 'node:path'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import {strict as assert} from 'node:assert'
import {familien,werkbankHinweis} from './aufgaben.mjs'

const source=dirname(fileURLToPath(import.meta.url))
const sha=s=>createHash('sha256').update(s).digest('hex')
export const before={
  'app.js':'445ca48fcc37cff1370199af67140d442d884c942d3376e186c04608dfbe242e',
  'startup.js':'b8e659e2e92c28b0c0c7487225cef8de80526cc20944d85a6d4a7b455c896fb9',
  'workspace.html':'809a26fbeaf295c59f351d9d835c38530542d70d66a5b1d8095274a6a67cf6d3',
  'wilma-answer-review.mjs':'39e118ce3e8321a5c45082b7ae9fe946b108a726e7d88a4278d400d6185df02a'
}

// Serialized into the existing workspace module. All host symbols stay private.
// Host-authorized actions remain separate from the sandboxed document.
export function setupLabor() {
  let link, active, returnToLab, generation=0, stopWatch
  const allowed=(a,view)=>Boolean(a && lessonValid(a,view) && isAdmin() && state.profile?.status==='active')
  const validSnapshot=s=>s.exists() && s.metadata?.fromCache===false && s.metadata.hasPendingWrites===false &&
    s.data()?.role==='admin' && s.data().status==='active' && !s.data().accountDeletionId
  function stop(){
    ++generation
    link?.remove();link=null
    returnToLab?.remove();returnToLab=null
    stopWatch?.();stopWatch=null
    active?.();active=null
  }
  async function check(a,view,token){
    if(!allowed(a,view)||token!==generation)throw Error('Keine gültige Sitzung.')
    const snap=await getDoc(doc(db,'users',a.uid))
    if(!allowed(a,view)||token!==generation||!validSnapshot(snap))throw Error('Kein aktueller Admin-Beleg.')
  }
  function returnButton(a,view,id){
    if(!allowed(a,view))return
    const token=generation
    const b=document.createElement('button')
    b.type='button';b.className='button secondary';b.textContent='Zum Aufgabenlabor'
    b.addEventListener('click',async()=>{
      if(b.disabled)return
      b.disabled=true
      try{
        await check(a,view,token)
        if(state.emmiRevisionRunning||state.aiVariantsRunning||state.aiCreating)throw Error('Vorgang läuft.')
        if(!await canLeaveTeacherView())return
        await check(a,view,token)
        showView('adminView')
        switchAdminTab('overview',false)
        link?.click()
      }catch{toast('Rückkehr zurzeit nicht möglich. Bitte Anmeldung und laufende Änderungen prüfen.','error')}
      finally{b.disabled=false}
    })
    $(id)?.after(b)
    returnToLab=b
  }
  function sync(id){
    stop()
    if(id!=='adminView')return
    const a=lessonActor()
    const host=document.querySelector('#adminPanelOverview .adminOverviewToolbar')
    if(!host||!allowed(a,id))return
    const b=document.createElement('button')
    link=b
    b.id='oskarProzessLink'
    b.type='button';b.className='button primary';b.textContent='Aufgabenlabor öffnen'
    b.style.marginBottom='12px'
    const token=generation
    b.addEventListener('click',async()=>{
      if(b.disabled||active||token!==generation)return
      b.disabled=true
      const verify=()=>check(a,id,token)
      const close=()=>{
        if(token!==generation)return
        stopWatch?.();stopWatch=null
        active=null
        b.disabled=false
      }
      try {
        await verify()
        const tools=await import('./oskar-system/host.mjs?v=OSKAR_MODULE_HASH')
        await verify()
        if(!allowed(a,id)||token!==generation)throw Error('Sitzung geändert.')
        // A listener often starts with a cached event, including immediately
        // after a verified read. Such an event grants no access. Each action
        // requires a separate fresh server snapshot of the same session.
        let serverSeen=false
        let expire
        const unsubscribe=onSnapshot(doc(db,'users',a.uid),{includeMetadataChanges:true},snap=>{
          if(token!==generation)return
          if(!serverSeen && snap.metadata?.fromCache===true && snap.metadata.hasPendingWrites===false)return
          serverSeen=true
          clearTimeout(expire)
          if(!allowed(a,id)||!validSnapshot(snap))stop()
        },()=>{if(token===generation)stop()})
        expire=setTimeout(()=>{if(!serverSeen&&token===generation)stop()},15000)
        stopWatch=()=>{clearTimeout(expire);unsubscribe()}
        if(token!==generation){stopWatch();stopWatch=null;return}
        active=tools.show({
          verify,closed:close,reviewItem,
          open(kind,value){
            if(!allowed(a,id)||token!==generation||!active)throw Error('Konto gewechselt.')
            if(kind==='remy'){
              // Only fill the request. The normal host asks before any paid generation.
              void openAiView().catch(()=>toast('Remys Formular konnte nicht geladen werden.','error'))
              if(!allowed(a,'aiView'))throw Error('Auftrag nicht übernommen.')
              for(const [field,content] of Object.entries(value)){
                const control=$(field)
                if(!control)throw Error('Formularfeld fehlt.')
                control.value=content
                control.dispatchEvent(new Event('input',{bubbles:true}))
                control.dispatchEvent(new Event('change',{bubbles:true}))
              }
              returnButton(a,'aiView','backFromAi')
            }else if(kind==='emmi'||kind==='probe'){
              openCreateView()
              try{
                if(!allowed(a,'createView'))throw Error('Sitzung geändert.')
                lessonTransfer(a,value)
                returnButton(a,'editorView','backFromEditor')
              }catch{toast('Übernahme gestoppt. Bitte prüfe die Vorlage.','error')}
            }
          }
        })
      }catch{
        close()
        if(token===generation)toast('Das Labor braucht eine aktive Administration und eine bestätigte Verbindung.','error')
      }
    })
    host.before(b)
  }
  document.addEventListener('gradecrew:account-changed',stop)
  document.addEventListener('gradecrew:signed-out',stop)
  return {sync,stop}
}

function patchOnce(input,needle,value){
  assert.equal(input.split(needle).length,2,'Unerwarteter Webstand')
  return input.replace(needle,()=>value)
}
export function generate(web,portable){
  for(const [path,pin] of Object.entries(before)) assert.equal(sha(web[path]),pin,'Version abweichend: '+path)
  assert.ok(portable.includes('oskar:modell') && portable.includes('mountAufgaben') && portable.includes('</head>'))
  const catalog=familien.flatMap(family=>Array.from({length:20},(_,seed)=>werkbankHinweis(family,seed)))
  assert.equal(catalog.length,200)
  assert.ok(catalog.every(x=>x.kind==='werkbank'&&x.prompt&&x.goal&&x.subject&&x.grade&&x.sourceText&&!('answer'in x)))
  const bridge=`<script>document.addEventListener('oskar:modell', e=>{
    const {kind,family,seed}=e.detail||{}
    parent.postMessage({type:'oskar:modell',kind,family,seed},'*')
  })</script>`
  // Basic embedding policy. The frame gets an opaque origin, no storage or parent DOM.
  const sandbox=patchOnce(portable,'</head>',bridge+'</head>')
  const host=readFileSync(resolve(source,'admin-gast.mjs'),'utf8')+
    '\nexport function show(host){return launch(host,'+JSON.stringify(catalog)+','+JSON.stringify(sandbox)+')}\n'
  const stamp=body=>sha(body).slice(0,12)
  const src=patchOnce(setupLabor.toString(),'OSKAR_MODULE_HASH',stamp(host))
  const hook='  syncLessons(id);'
  let app=patchOnce(web['app.js'],hook,hook+'\n  adminOskar?.sync(id);')
  app+='\n// GC-EXTENDED-QUESTION-TYPES-01 / OSKAR-0b9f576c\nvar adminOskar=('+src+')();\n'
  const appRef='app.js?v='+stamp(app)
  const oldApp='app.js?v='+before['app.js'].slice(0,12)
  const start=patchOnce(web['startup.js'],oldApp,appRef)
  const workspace=patchOnce(patchOnce(web['workspace.html'],oldApp,appRef),
    'startup.js?v='+before['startup.js'].slice(0,12),'startup.js?v='+stamp(start))
  return {'app.js':app,'startup.js':start,'workspace.html':workspace,'oskar-system/host.mjs':host}
}

export function build(input,file,output){
  assert.ok(input&&file&&output,'Eingabe, HTML und Ausgabeverzeichnis angeben.')
  assert.ok(!existsSync(output)||lstatSync(output).isDirectory()&&!readdirSync(output).length,'Leeres Zielverzeichnis erforderlich.')
  const web=Object.fromEntries(Object.keys(before).map(p=>[p,readFileSync(resolve(input,p),'utf8')]))
  const delta=generate(web,readFileSync(file,'utf8'))
  mkdirSync(resolve(output,'oskar-system'),{recursive:true})
  for(const [p,body] of Object.entries(delta))writeFileSync(resolve(output,p),body,{flag:'wx'})
  return Object.fromEntries(Object.entries(delta).map(([p,body])=>[p,sha(body)]))
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  console.log(JSON.stringify(build(...process.argv.slice(2))))
}
