// Run on a clean hosted browser runner. The browser has no account and no API/network.
import {spawn} from 'node:child_process'
import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {resolve} from 'node:path'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {tmpdir} from 'node:os'
import {harness} from './pruefhost.mjs'

const [root,portable]=process.argv.slice(2)
const lab=readFileSync(portable,'utf8').replace('</head>',`<script>
 window.fetch=async()=>{throw Error('offline')}
 window.addEventListener('error',e=>parent.postMessage({step:'child-error-'+e.lineno},'*'))
 parent.postMessage({step:'child-start'},'*')
 window.addEventListener('load',()=>{
   document.querySelector('[data-page=tasks]')?.click()
   const b=[...document.querySelectorAll('.osk-task button')].find(x=>x.textContent.includes('Werkbankformate'))
   parent.postMessage({step:b?'bench-button':'missing-bench'},'*')
   b?.click()
 })
 </script></head>`)
const {web,delta,originalFns,packageSource,mocks}=harness(root,lab)
const js=`
 window.fetch=async()=>{throw Error('offline')}
 const $=id=>document.getElementById(id)
 const getModule=src=>import(URL.createObjectURL(new Blob([src],{type:'text/javascript'})))
 const {reviewItem}=await getModule(${JSON.stringify(web['wilma-answer-review.mjs'])})
 const hostModule=await getModule(${JSON.stringify(delta['oskar-system/host.mjs'])})
 const getLaborModule=async()=>hostModule
 ${mocks}
 ${originalFns}
 ${packageSource}
 const pause=(n=50)=>new Promise(resolve=>setTimeout(resolve,n))
 const btn=label=>[...document.querySelectorAll('button')].find(x=>x.textContent===label)
 let trace=[],count=0
 window.addEventListener('message',e=>{
   if(e.source!==document.querySelector('iframe')?.contentWindow)return
   trace.push(e.data?.step||e.data?.kind||'other')
 })
 const ready=async()=>{
   count++
   for(let i=0;i<80;i++){
     if(btn('Auftrag an Remy')?.disabled===false)return
     await pause(40)
   }
   throw Error('frame '+count+' '+(document.querySelector('dialog')?'open':'closed')+' '+trace.join(' '))
 }
 const check=(v,name)=>{if(!v)throw Error(name)}
 try{
   state.profile.role='teacher';showView('adminView')
   check(!$('oskarProzessLink'),'teacher')
   state.profile.role='admin';showView('adminView')
   source='cache';$('oskarProzessLink').click();await pause()
   check(!document.querySelector('dialog'),'cache')
   source='teacher';$('oskarProzessLink').click();await pause()
   check(!document.querySelector('dialog'),'server-role')
   source='server';$('oskarProzessLink').click();await ready()
   check(document.querySelector('iframe').contentDocument===null,'isolation')
   btn('Wilma prüfen').click();await pause()
   check(document.querySelector('[role=status]').textContent.includes('offen'),'wilma')
   btn('Auftrag an Remy').click();await pause()
   check(view==='aiView'&&$('aiCount').value==='1'&&$('aiGrade').value==='5'&&$('aiTopic').value&&$('aiCustomNotes').value.includes('A (2 | 1)'),'remy')
   btn('Zum Aufgabenlabor').click();await ready()
   btn('Textkopie für Emmi').click();await pause()
   check(view==='editorView'&&state.questions[0].manualReview&&state.currentQuiz.published===false,'emmi-copy')
   btn('Zum Aufgabenlabor').click();await ready()
   btn('Eigene Zahlenprobe im Editor').click();await pause()
   check(state.questions[0].numericAnswer===9&&state.currentQuiz.published===false,'native')
   const initial=JSON.stringify(state.questions)
   await handleEmmiWholeTestRequest({detail:{instruction:'Tausche den zweiten Summanden'}})
   check(state.questions[0].numericAnswer===10&&seen===1,'emmi')
   handleEmmiWholeTestUndo()
   check(JSON.stringify(state.questions)===initial,'undo')
   btn('Zum Aufgabenlabor').click();await ready()
   listener(profile(false,'teacher'))
   check(!$('oskarProzessLink')&&!document.querySelector('dialog'),'role-change')
   showView('adminView');$('oskarProzessLink').click()
   authStateGeneration++;document.dispatchEvent(new Event('gradecrew:account-changed'))
   await pause()
   check(!$('oskarProzessLink')&&!document.querySelector('dialog'),'logout')
   done('yes')
 }catch(e){done(String(e.message))}
`
const controls=['aiSubject','aiGrade','aiCount','aiTopic','aiMaterialConfirmed','aiCustomNotes','aiMaterialMode','aiPoints','aiSchoolType','aiRegion','aiPersonalPreferences','quizTitle','quizGrade','quizSubject','quizDescription','templateImportInput']
const page=`<!doctype html><meta charset="utf-8"><body>
  <div id="adminPanelOverview"><div class="adminOverviewToolbar"></div></div>
  <button id="backFromEditor"></button><button id="backFromAi"></button>
  <div id="aiBetaNotice"></div><div id="aiTypeChecks"></div>
  ${controls.map(id=>'<input id="'+id+'">').join('')}
  <script>
    function done(status){
      const path=String(status).replace(/[^a-zA-Z0-9 -]/g,'').slice(0,100)
      new Image().src='/result/'+encodeURIComponent(path)
    }
    window.addEventListener('error',e=>done('parent-error-'+e.lineno+'-'+e.message))
    window.addEventListener('unhandledrejection',()=>done('rejection'))
  </script>
  <script type="module">${js.replace(/<\/script/gi,'<\\/script')}</script></body>`
const dir=mkdtempSync(resolve(tmpdir(),'oskar-ui-'))
try{
  // A separately scheduled opaque frame must finish loading in real time.
  // Serve only the fixture from memory, never any file from the workspace.
  for(const size of [390,1280]){
    const {promise,resolve:finish}=Promise.withResolvers()
    const server=createServer((req,res)=>{
      if(req.url==='/'){
        res.setHeader('content-type','text/html; charset=utf-8')
        res.end(page)
      }else{
        if(req.url.startsWith('/result/'))finish(decodeURIComponent(req.url.slice(8)))
        res.writeHead(204).end()
      }
    })
    server.listen(0,'127.0.0.1')
    await once(server,'listening')
    const child=spawn(process.env.CHROME||'google-chrome',['--headless=new','--disable-background-networking',
      '--disable-sync','--no-first-run','--disable-extensions','--user-data-dir='+dir+'/'+size,
      '--window-size='+size+',850','http://127.0.0.1:'+server.address().port+'/'],{stdio:'ignore'})
    child.on('error',()=>finish('browser-start'))
    child.on('exit',()=>finish('browser-exit'))
    const timer=setTimeout(()=>finish('timeout'),24000)
    const status=await promise
    clearTimeout(timer)
    server.closeAllConnections()
    server.close()
    if(child.exitCode===null && child.pid){const exited=once(child,'exit');child.kill();await exited}
    if(status!=='yes')throw Error('Labor-Browser '+size+' · '+status)
    console.log(size,'synthetische Admin-Sitzung, Cache, Rollensperre, Rückkehr, Remy, Emmi, Wilma und Zahlenprobe bestätigt')
  }
}finally{rmSync(dir,{recursive:true,force:true,maxRetries:5})}
