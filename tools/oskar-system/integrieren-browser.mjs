// Run on a clean hosted browser runner. The browser has no account and no API/network.
import {spawnSync} from 'node:child_process'
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {tmpdir} from 'node:os'
import {harness} from './pruefhost.mjs'

const [root,portable]=process.argv.slice(2)
const lab=readFileSync(portable,'utf8').replace('</head>',`<script>
 window.fetch=async()=>{throw Error('offline')}
 window.addEventListener('load',()=>{
   document.querySelector('[data-page=tasks]')?.click()
   const b=[...document.querySelectorAll('.osk-task button')].find(x=>x.textContent.includes('Werkbankformate'))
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
 const ready=async()=>{
   for(let i=0;i<80;i++){
     if(btn('Auftrag an Remy')?.disabled===false)return
     await pause(40)
   }
   throw Error('frame')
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
   document.body.dataset.checked='yes'
 }catch(e){document.body.dataset.checked=String(e.message).replace(/[^a-zA-Z0-9 -]/g,'').slice(0,55)}
`
const controls=['aiSubject','aiGrade','aiCount','aiTopic','aiMaterialConfirmed','aiCustomNotes','aiMaterialMode','aiPoints','aiSchoolType','aiRegion','aiPersonalPreferences','quizTitle','quizGrade','quizSubject','quizDescription','templateImportInput']
const page=`<!doctype html><meta charset="utf-8"><body>
  <div id="adminPanelOverview"><div class="adminOverviewToolbar"></div></div>
  <button id="backFromEditor"></button><button id="backFromAi"></button>
  <div id="aiBetaNotice"></div><div id="aiTypeChecks"></div>
  ${controls.map(id=>'<input id="'+id+'">').join('')}
  <script type="module">${js.replace(/<\/script/gi,'<\\/script')}</script></body>`
const dir=mkdtempSync(resolve(tmpdir(),'oskar-ui-'))
try{
  const path=resolve(dir,'admin.html')
  writeFileSync(path,page)
  for(const size of [390,1280]){
    const res=spawnSync(process.env.CHROME||'google-chrome',['--headless=new','--disable-background-networking',
      '--disable-sync','--no-first-run','--disable-extensions','--user-data-dir='+dir+'/'+size,
      '--window-size='+size+',850','--virtual-time-budget=7000','--dump-dom',pathToFileURL(path).href],
      {encoding:'utf8',timeout:45000,maxBuffer:16000000})
    const status=res.stdout?.match(/<body data-checked="([^"]+)"/)?.[1]
    if(res.status!==0||status!=='yes')throw Error('Labor-Browser '+size+' · '+(status||'Kein bestätigter Durchlauf'))
    console.log(size,'synthetische Admin-Sitzung, Cache, Rollensperre, Rückkehr, Remy, Emmi, Wilma und Zahlenprobe bestätigt')
  }
}finally{rmSync(dir,{recursive:true,force:true})}
