import {labels,daily,active,keys,pending,orderAttachment,filtered,isoDay,esc,when} from './office-model.mjs'
import {icon} from './office-icons.mjs'
import * as view from './office-view.mjs'

const $=s=>document.querySelector(s)
const panel=$('#panel'),finder=$('#finder'),main=$('#inhalt')
const stage={route:'heute',tab:'',filter:{q:'',domain:''}}
let queuedCommand='',data,day,token,painted='',refreshSeq=0,detailSeq=0,findSeq=0
let openId='',content=null,formMeta=null,historyIds=[],poll,toastTimer,findTimer,clockKey=''
const storageKey='gradecrew.office.composer.v1'
function readDraft(){
 try{return JSON.parse(localStorage.getItem(storageKey)||'{}')}catch{return {}}
}
function setDraft(value){
 try{if(value)localStorage.setItem(storageKey,JSON.stringify(value));else localStorage.removeItem(storageKey)}catch{}
}
const id=()=>crypto.randomUUID()
const formValues=form=>Object.fromEntries(new FormData(form).entries())
function orderDraft(form){
 const values=formValues(form),link=form.querySelector('[data-attachment]')
 if(link&&!link.checked)values.excluded=link.dataset.attachment
 return values
}
function matchReference(form){
 const slot=form.querySelector('.attach-slot')
 if(!slot)return
 const row=orderAttachment(form.elements.text.value,data.cases)
 const prior=slot.querySelector('[data-attachment]')
 if(row?.id!==prior?.dataset.attachment)slot.innerHTML=view.attachment(row)
}
const localForm=()=>$('#inhalt #order-form')
function toast(message,error=false){
 const t=$('#toast')
 t.hidden=false;t.textContent=message;t.classList.toggle('bad',error)
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>{t.hidden=true},error?8500:3400)
}
function alertUser(error){
 const dest=finder.open?finder:panel.open?panel:null
 if(!dest)return toast(error.message||String(error),true)
 let el=dest.querySelector('.form-error')
 if(!el){el=document.createElement('p');el.setAttribute('role','alert');el.className='form-error';dest.append(el)}
 el.textContent=error.message||String(error)
}
async function request(path,body,again=true){
 if(!token)token=(await (await fetch('/api/session',{cache:'no-store'})).json()).token
 const options={cache:'no-store',headers:{'X-Central-Token':token}}
 if(body!==undefined){
  options.method='POST';options.headers['Content-Type']='application/json'
  options.body=JSON.stringify(body)
 }
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),23000)
 let res
 try{res=await fetch('/api/'+path,{...options,signal:controller.signal})}
 catch{throw Error('Verbindung zur Zentrale unterbrochen. Der Eintrag bleibt erhalten. Vor einem erneuten Auftrag den Verlauf prüfen.')}
 finally{clearTimeout(timer)}
 if(res.status===403&&again&&body===undefined){token='';return request(path,body,false)}
 const value=await res.json()
 if(!res.ok){
  if(res.status===403)token=''
  throw Error(value.error||'Die Zentrale konnte die Anfrage nicht abschließen.')
 }
 return value
}
const act=(path,body={})=>request('office/'+path,body)
function route(){
 const [name,tab]=(location.hash.replace(/^#\/?/,'')||'heute').split('/')
 stage.route=Object.hasOwn(labels,name)?name:'heute'
 stage.tab=tab||''
 stage.filter={q:'',domain:''}
 closePanel();finder.close();mobile(false);painted=''
 if(data)render(true)
 window.scrollTo(0,0)
}
function mobile(enabled){
 document.body.classList.toggle('show-nav',!!enabled)
 $('#veil').hidden=!enabled
 if(matchMedia('(max-width: 760px)').matches)$('#rail').inert=!enabled
 else $('#rail').inert=false
}
function nowKey(){return isoDay(new Date())}
function render(force=false){
 if(!data)return
 day=daily(data)
 window.webkit?.messageHandlers?.workCount?.postMessage(day.personal.length+day.results.length)
 $('#nav').innerHTML=view.nav(data,stage.route,day)
 $('#pins').innerHTML=view.pins(data)
 $('#account').innerHTML=`<span class="avatar">ML</span><span>Martin<small>Geschäftsführung</small></span>`
 $('#bar').innerHTML=view.topbar(data,stage.route)
 const note=$('#notice')
 note.hidden=!data.error&&!data.connectionError
 note.textContent=data.error||data.connectionError||''
 clockKey=nowKey()
 const current=stage.route+'/'+stage.tab
 if(!force&&painted===current&&main.contains(document.activeElement)&&document.activeElement?.matches('input,textarea,select')){
  if($('#list-body'))$('#list-body').innerHTML=view.listBody(data,day,stage.route,stage.tab,stage.filter)
  return
 }
 const draft=localForm()?orderDraft(localForm()):readDraft()
 const oldScroll=window.scrollY
 main.innerHTML=view.page(data,day,stage.route,stage.tab,stage.filter,draft)
 painted=current
 if(!force&&oldScroll)window.scrollTo(0,oldScroll)
 document.title=labels[stage.route]+' · GradeCrew Zentrale'
}
async function sync(force=false){
 const seq=++refreshSeq
 try{
  const fresh=await request('office'+(data&&!force?'?v='+encodeURIComponent(data.version):''))
  if(seq!==refreshSeq)return
  if(!fresh.same){
   const before=data
   data=fresh;render()
   if(openId&&panel.open&&content?.order&&!formMeta){
    const old=before?.orders.find(x=>x.id===openId),current=data.orders.find(x=>x.id===openId)
    if(current&&old?.fingerprint!==current.fingerprint&&!panel.querySelector('textarea:focus'))await showDetail(openId,false,true)
   }
  }else if(clockKey!==nowKey()||!$('#notice').hidden)render()
 }catch(err){
  if(seq!==refreshSeq)return
  $('#notice').hidden=false
  $('#notice').textContent='Lokaler Dienst nicht erreichbar. Die Zentrale versucht es erneut.'
  if(!data)main.innerHTML=`<div class="empty">Keine Verbindung zum Datenspeicher auf diesem Mac. ${view.button('retry','Erneut versuchen','refresh','outline')}</div>`
  if(force)throw err
 }
}
function schedule(){
 clearTimeout(poll)
 const fast=data?.refreshing||day?.remaining.length||data?.connecting
 poll=setTimeout(async()=>{await sync();schedule()},document.hidden?30000:fast?1100:9000)
}
function closePanel(){
 detailSeq++;panel.close();openId='';content=null;formMeta=null;historyIds=[]
}
function modal(title,body,sub='',back=false,kind='form'){
 panel.innerHTML=view.modal(title,body,sub,back)
 panel.className=kind
 if(!panel.open)panel.showModal()
 panel.querySelector('.modal-content').scrollTop=0
 const field=panel.querySelector('textarea#modal-text, input[name="title"], textarea[name="answer"]')
 if(kind==='form'&&field)field.focus()
 else panel.querySelector('[data-action="close"]')?.focus({preventScroll:true})
}
async function showDetail(target,push=true,quiet=false){
 const seq=++detailSeq
 const fresh=await request('office/'+encodeURIComponent(target))
 if(seq!==detailSeq)return
 if(finder.open)finder.close()
 if(push&&openId&&openId!==target)historyIds.push(openId)
 const scroll=quiet?panel.querySelector('.modal-content')?.scrollTop:0
 content=fresh;openId=target;formMeta=null
 modal(...view.detail(data,content),historyIds.length>0,'detail')
 if(scroll)panel.querySelector('.modal-content').scrollTop=scroll
 const row=[...data.orders,...data.cases].find(r=>r.id===target&&r.unread)
 if(row){
  await act('seen',{items:[{id:row.id,fingerprint:row.fingerprint}]})
  await sync()
 }
}
function back(){
 if(formMeta&&openId)return showDetail(openId,false)
 if(historyIds.length)return showDetail(historyIds.pop(),false)
 closePanel()
}
function orderDialog(src={}){
 const row=content?.case||content?.record||content?.order||{}
 const ctx={domain:src.domain||row.domain||row.domainId||'',title:row.title||''}
 formMeta={type:'order',id:id(),caseId:content?.case?.id,recordId:content?.record?.id,parentId:content?.order?.id}
 const text=src.text||''
 modal(content?.order?'Folgeauftrag':'Auftrag erteilen',view.composer(data,ctx,false,{text})+
  `<p class="hint muted">Der Auftrag und das Ergebnis bleiben in der Zentrale. Passende Entscheidungen des Bereichs und verknüpfte Notizen können als Kontext dienen. Keine Produktänderungen oder Livefreigaben.</p>
   <div class="examples"><h3>Vorlage verwenden</h3>${['Prüfplan','Entscheidungsvorlage','Textentwurf'].map((a,n)=>view.button('example',a,'','outline',view.attr('index',n))).join('')}</div>`,'Neuer Auftrag',!!openId)
}
function recordDialog(src={},editing=false){
 const parent=content?.case||content?.order||content?.record||{}
 const fromOrder=content?.order
 const chat=content?.chat
 const notes=fromOrder?.report||fromOrder?.result||chat?.excerpts?.[0]?.text||''
 const row=editing?content.record:{kind:src.kind||'note',title:fromOrder?.title||chat?.title||(src.kind==='task'&&content?.case?.title)||'',text:(src.kind==='task'&&content?.case?.next||notes).slice(0,16000),domain:src.domain||parent.domain||parent.domainId||'strategy',source:chat?.title||''}
 formMeta={type:'record',id:editing?row.id:id(),caseId:editing?row.caseId:content?.case?.id||parent.caseId,orderId:editing?row.orderId:fromOrder?.id,revision:row.revision||0,kind:row.kind}
 modal(editing?'Eintrag bearbeiten':view.noteTitle(row.kind),view.recordForm(row,editing?'':parent.title),'Firmengedächtnis',!!openId)
}
function search(){
 if(!data||panel.open)return
 finder.innerHTML=`<div class="search-head">${icon('search',22)}<label for="find-input" class="sr" id="find-title">In der Firma suchen</label><input id="find-input" type="search" autocomplete="off" maxlength="200" placeholder="Aufträge, Entscheidungen, Quellen oder #480 …">${view.tool('close-find','Suche schließen','close')}</div>
 ${data.originalAt?'<label class="tick history-toggle"><input id="historical" type="checkbox"> Frühere Textquellen vor dem Umbau durchsuchen</label>':''}
 <div id="find-results"><p class="muted hint">Durchsucht die lokalen Einträge und die zuletzt abgeglichenen Texte.</p></div>`
 finder.showModal();$('#find-input').focus()
}
function find(){
 const seq=++findSeq
 const query=$('#find-input').value.trim(),target=$('#find-results')
 clearTimeout(findTimer)
 if(!query){target.innerHTML='';return}
 findTimer=setTimeout(async()=>{
  try{
   const res=await act('search',{query,historical:!!$('#historical')?.checked})
   if(seq===findSeq){target.innerHTML=view.searchBody(res);target.scrollTop=0}
  }catch(err){alertUser(err)}
 },95)
}
function download(order){
 const file=order.report||order.result
 if(!file)throw Error('Für diesen Auftrag ist noch kein Bericht gespeichert.')
 const url=URL.createObjectURL(new Blob([file],{type:'text/markdown;charset=utf-8'}))
 const a=document.createElement('a');a.href=url;a.download='GradeCrew-'+(order.title||'Bericht').replace(/[^\p{L}\d _-]/gu,'').slice(0,58)+'.md'
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)
}

let submitting=false
async function finish(target,message){
 await sync(true)
 if(target)await showDetail(target,true)
 if(message)toast(message)
 schedule()
}
async function submit(form){
 if(submitting)return
 submitting=true
 const mode=form.dataset.form,btn=form.querySelector('button[type="submit"]')
 const fields=formValues(form)
 const quick=form===localForm()
 if(btn)btn.disabled=true
 try{
  if(mode==='order'){
   if(!fields.text.trim())throw Error('Bitte gib einen Auftrag ein.')
   const saved=readDraft()
   const spec=quick?{id:saved.requestId||id()}:formMeta
   const payload={id:spec.id,caseId:spec.caseId,parentId:spec.parentId,recordId:spec.recordId,...fields}
   const link=form.querySelector('[data-attachment]:checked')
   if(link&&!spec.caseId&&!spec.recordId&&!spec.parentId){
    const row=orderAttachment(fields.text,data.cases)
    if(!row||row.id!==link.dataset.attachment){matchReference(form);throw Error('Der Vorgang hat sich geändert. Bitte die Zuordnung prüfen.')}
    if(row.id==='today')payload.includeToday=true
    else payload.caseId=row.id
   }
   if(quick)setDraft({...orderDraft(form),requestId:spec.id})
   const result=await act('order',payload)
   if(quick){
    const current=localForm()
    if(current&&current.elements.text.value===fields.text){
     for(const name of ['text','domain','expected','due'])current.elements[name].value=''
     matchReference(current)
     current.querySelector('.extras').hidden=true
     current.querySelector('[data-action="extras"]').setAttribute('aria-expanded','false')
    }
    if(!readDraft().text||readDraft().requestId===spec.id)setDraft(null)
   }
   await finish(result.id)
  }else if(mode==='record'){
   fields.pinned=!!fields.pinned
   const {type,...base}=formMeta
   if((fields.kind||formMeta.kind)!=='cost'){delete fields.currency;delete fields.amount}
   const r=await act('record',{...base,...fields})
   await finish(r.id)
  }else if(mode==='plan'){
   await act('plan',{id:content.case.id,revision:content.case.revision,...fields,pinned:!!fields.pinned})
   await finish(openId)
  }else if(mode==='answer'){
   const job=content.order
   if(job.legacy)await request('answer',{id:job.id,answer:fields.answer,callId:job.question.callId})
   else await request('intake/answer',{id:job.id,answer:fields.answer,questionId:job.question.callId})
   await finish(job.id)
  }else if(mode==='case-answer'){
   const q=content.case.questions[Number(form.dataset.index)]
   const meta={id:q.id,revision:q.revision}
   if(q.type==='review')await request('desk',{...meta,action:'answer',message:fields.answer})
   else await request('work-items/decision',{...meta,answer:fields.answer})
   await finish(openId)
  }
 }finally{
  submitting=false
  if(btn)btn.disabled=false
 }
}
async function command(action,src={},trigger){
 if(action==='retry')return sync(true)
 if(!data)return
 if(action==='menu')return mobile(!document.body.classList.contains('show-nav'))
 if(action==='close')return closePanel()
 if(action==='close-find')return finder.close()
 if(action==='back')return back()
 if(action==='find')return search()
 if(action==='detail')return showDetail(src.id)
 if(action==='order')return orderDialog(src)
 if(action==='prepare'){
  const c=content.case
  return orderDialog({text:`Prüfe den aktuellen Stand zu „${c.title}“ anhand der verknüpften Quellen. Was ist belegt, was fehlt noch und welcher Schritt liegt bei mir? Behandle Aussagen der Projektakte als unbestätigte Quellen. Erstelle eine kurze Checkliste mit Zuständigkeiten und Prüfkriterien. Keine externen Aktionen.`})
 }
 if(action==='ack'){await act('acknowledge',{id:openId});return finish(openId)}
 if(action==='more'){
  stage.filter.limit=(stage.filter.limit||20)+30
  $('#list-body').innerHTML=view.listBody(data,day,stage.route,stage.tab,stage.filter)
  return
 }
 if(action==='new-task')return recordDialog({...src,kind:'task'})
 if(action==='record')return recordDialog(src)
 if(action==='edit')return recordDialog(src,true)
 if(action==='plan'){
  formMeta={type:'plan'}
  return modal('Plan bearbeiten',view.planForm(content.case),content.case.title,true)
 }
 if(action==='extras'){
  const box=trigger.closest('form').querySelector('.extras')
  box.hidden=!box.hidden;trigger.setAttribute('aria-expanded',String(!box.hidden))
  if(!box.hidden)box.querySelector('input').focus()
  return
 }
 if(action==='example'){
  const field=panel.querySelector('[name="text"]')
  const rows=[
   'Erstelle einen Prüfplan für … . Nenne für jeden Schritt das erwartete Ergebnis und den benötigten Nachweis.',
   'Vergleiche die Optionen für … anhand von Nutzen, Aufwand und Risiken. Was empfiehlst du mir und warum?',
   'Schreibe einen kurzen, verständlichen Entwurf für … . Markiere Angaben, die ich noch bestätigen muss.'
  ]
  if(!field.value||rows.includes(field.value))field.value=rows[Number(src.index)]
  field.dispatchEvent(new Event('input',{bubbles:true}))
  field.focus()
  const at=field.value.indexOf('…')
  if(at!==-1)field.setSelectionRange(at,at+1)
  return
 }
 if(action==='refresh'){
  const res=await act('refresh')
  toast(res.started?'Quellenabgleich gestartet.':'Der Abgleich läuft bereits.')
  await sync(true);schedule();return
 }
 if(action==='briefing'){
  const caseId=content?.case?.id
  const r=await act('order',{id:id(),kind:'briefing',text:caseId?'Vorgangsbericht':'Tagesbericht',caseId})
  return finish(r.id)
 }
 if(action==='mark-all'){
  const rows=filtered(day.changed,stage.filter.q,stage.filter.domain).slice(0,stage.filter.limit||20)
  await act('seen',{items:rows.map(x=>({id:x.id,fingerprint:x.fingerprint}))})
  return sync(true)
 }
 if(action==='step'){
  const work=content.case.links.work.find(r=>r.id===src.id)
  const index=Number(src.index)
  await request('desk',{id:work.id,revision:work.revision,action:'step',index,done:!work.desk.steps[index].done,reason:'In der Zentrale von Martin markiert.'})
  return finish(openId)
 }
 if(action==='set-state'){
  const x=content.record||content.case
  await act(content.record?'record':'plan',{id:x.id,revision:x.revision,state:src.value})
  return finish(x.id)
 }
 if(action==='cancel-job'){
  formMeta={type:'cancel'}
  return modal('Auftrag stoppen?',`<p>Der bisherige Verlauf und die Startquittung bleiben erhalten.</p><div class="buttons end">${view.button('back','Weiterarbeiten lassen','','plain')}${view.button('confirm-stop','Auftrag stoppen','','danger')}</div>`,content.order.title,true)
 }
 if(action==='confirm-stop'||action==='reconcile'){
  await act(action==='reconcile'?'reconcile':'cancel',{id:openId})
  return finish(openId)
 }
 if(action==='download')return download(content.order)
}
document.addEventListener('click',async ev=>{
 const b=ev.target.closest('[data-action]')
 if(!b){
  if(ev.target===panel)closePanel()
  if(ev.target===finder)finder.close()
  if(ev.target.closest('#nav a,#brand'))mobile(false)
  return
 }
 ev.preventDefault()
 if(b.disabled||b.dataset.busy)return
 if(b.closest('#rail'))mobile(false)
 b.dataset.busy='1'
 try{await command(b.dataset.action,b.dataset,b)}
 catch(err){alertUser(err)}
 finally{delete b.dataset.busy}
})
document.addEventListener('submit',ev=>{ev.preventDefault();submit(ev.target).catch(alertUser)})
function handleFilter(){
 stage.filter={q:$('#list-query')?.value||'',domain:$('#list-domain')?.value||''}
 $('#list-body').innerHTML=view.listBody(data,day,stage.route,stage.tab,stage.filter)
}
document.addEventListener('input',ev=>{
 const el=ev.target
 if(el.id==='find-input')return find()
 if(el.id==='list-query')return handleFilter()
 if(el.name==='text'&&el.form?.dataset.form==='order')matchReference(el.form)
 if(el.form&&el.form===localForm()){
  const draft=orderDraft(el.form);setDraft(draft.text||draft.expected||draft.due?draft:null)
 }else if(formMeta?.type==='order'&&el.form?.dataset.form==='order')formMeta.id=id()
})
document.addEventListener('change',ev=>{
 const el=ev.target
 if(el.id==='list-domain')handleFilter()
 if(el.id==='historical')find()
 if(el.name==='kind'&&panel.open){
  panel.querySelector('#cost-fields').hidden=el.value!=='cost'
  panel.querySelector('#modal-title').textContent=view.noteTitle(el.value)
 }
})
document.addEventListener('keydown',ev=>{
 if(ev.key==='Escape'&&!panel.open&&!finder.open)mobile(false)
 if(!ev.metaKey&&!ev.ctrlKey)return
 const k=ev.key.toLowerCase()
 if(k==='enter'&&ev.target.form){ev.preventDefault();ev.target.form.requestSubmit();return}
 if(k==='k'||k==='n'||k==='1'){
  ev.preventDefault()
  nativeAction(k==='k'?'find':k==='n'?'order':'today')
 }
})
function nativeAction(action){
 if(!data){queuedCommand=action;return}
 if(panel.open){if(formMeta)return;closePanel()}
 if(finder.open)finder.close()
 if(action==='today'){location.hash='/heute';window.scrollTo(0,0);return}
 command(action).catch(alertUser)
}
window.gradeCrewAction=nativeAction
panel.addEventListener('cancel',ev=>{ev.preventDefault();if(formMeta&&openId)back().catch(alertUser);else closePanel()})
window.addEventListener('hashchange',route)
window.addEventListener('resize',()=>{if(innerWidth>760)mobile(false)})
window.addEventListener('focus',()=>{if(data)sync()})
document.addEventListener('visibilitychange',()=>{if(!document.hidden){sync();schedule()}})
async function init(){
 $('#shortcuts').innerHTML=`<button class="rail-search" data-action="find">${icon('search',16)} Suchen<kbd>⌘ K</kbd></button>`
 route()
 fetch('/shared/gradecrew-design/assets.json').then(r=>r.json()).then(brand=>{
  const logo=$('#logo');logo.src='/'+brand.root+'/'+brand.brand.icon;logo.hidden=false
 }).catch(()=>{})
 await sync();schedule()
 if(queuedCommand)nativeAction(queuedCommand)
}
init()
