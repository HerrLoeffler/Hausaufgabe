import {mountAufgaben} from './aufgaben.mjs'
import {firstLoss,evaluate,inspectVariant,replayAttempt,perspectives} from './pruefkette.mjs'
import {remyStatus,zuRemy} from './gradecrew.mjs'
import {reference,initial} from './stand.mjs'

const $=id=>document.getElementById(id)
const baseURL='https://github.com/HerrLoeffler/Hausaufgabe'
const results=baseURL+'/tree/automation/oskar-results-0b9f576c/laborbericht/system/'
const format=n=>Number(n).toLocaleString('de-DE')
const eur=m=>(m/1e6).toLocaleString('de-DE',{style:'currency',currency:'EUR'})
const date=s=>new Date(s).toLocaleString('de-DE',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit',timeZone:'Europe/Berlin'})
const el=(tag,txt,cls='')=>{const e=document.createElement(tag);e.className=cls;if(txt!=null)e.textContent=txt;return e}
function detail(root,label,tag,lines){
  const block=el('details'),head=el('summary',label)
  if(tag)head.append(el('span',tag,'tag'))
  block.append(head)
  for(const l of lines)block.append(typeof l==='string'?el('p',l,'break'):l)
  root.append(block)
  return block
}
function page(key){
  for(const btn of document.querySelectorAll('[data-page]')){
    const yes=btn.dataset.page===key
    $(btn.dataset.page).hidden=!yes
    if(yes)btn.setAttribute('aria-current','page')
    else btn.removeAttribute('aria-current')
  }
}
document.querySelectorAll('[data-page],[data-go]').forEach(b=>b.onclick=()=>{
  page(b.dataset.page||b.dataset.go)
  if(b.dataset.go)$('nav').scrollIntoView({block:'start'})
})
mountAufgaben($('tasks'))
$('showTasks').onclick=()=>{page('tasks');$('nav').scrollIntoView({block:'start'})}
if(window.parent!==window){
  $('transfer').hidden=true
}
const examples=reference.checks
const evaluations=evaluate({revision:'workbench'})
const group=el('article',null,'panel')
group.append(el('h2','Was muss für eine Freigabe belegt sein?'),el('p','Die technischen Gegenproben helfen bei der Entwicklung. Die Freigabe verlangt eigenständige Belege für dieselbe Fassung.','sub'))
for(const row of evaluations.rows){
  const check=examples.find(r=>r.id===row.id)
  const lines=[row.question]
  if(check)lines.push(el('p',check.observed,'box small'))
  lines.push(el('p','Nächste Prüfung · '+row.next,'muted'))
  detail(group,row.label,'Offen',lines)
}
const fundus=el('article',null,'panel')
fundus.append(el('h2','Methodischer Fundus'),el('p','Für den Vergleich zählen die Denkhandlung und der sichtbare Antwortweg. Ein Motivwechsel allein gilt als Wiederholung.','sub'))
detail(fundus,'Bekannte Methoden',reference.fundus.length+' Einträge',reference.fundus)
$('process').append(group,fundus)
const ref=$('reference')
ref.append(el('h2','Was die Werkbank wirklich gezeigt hat'),el('p',format(reference.variants)+' Varianten, je fünf Antwortformen, '+format(reference.repeats)+' identische Wiederholungen.','sub'))
for(const c of examples)detail(ref,c.title,format(c.total)+' Vergleiche',[c.observed,'Technische Abweichungen · '+c.failures,el('p',c.next,'muted')])
const outcome=$('trialResult')
const caseScope={student:'A',attempt:'1',rubric:'r1',revision:'a'}
const submit={...caseScope,op:'submit',base:0,answer:['erste Antwort']}
const trials=[
  ['Antwort offen',()=>{
    const draft={id:'synthetisch',seed:1,revision:'a',prompt:'Text',data:{},action:'Vergleichen',rubric:{max:2},assets:[]}
    const expected={solution:2,alternative:2,partial:1,wrong:0,blank:0}
    const scores=Object.fromEntries(Object.entries(expected).map(([k,points])=>[k,{id:draft.id,seed:draft.seed,revision:draft.revision,points:k==='wrong'?null:points,max:2}]))
    const r=inspectVariant({source:draft,restored:draft,scoredDraft:draft,scores,expected})
    return [r.status==='manual','Eine mehrdeutige Antwort bekommt keine automatische Null.','Eine vermeintlich falsche Antwort wird mit offener Wertung eingespielt.','Die unabhängige Korrektur muss klären, ob eine andere Deutung vertretbar ist.']
  }],
  ['Punkt fehlt',()=>{
    const source={rubric:{points:{A:1,B:2}}},copy={rubric:{points:{A:1}}}
    const result=firstLoss(source,copy)
    return [result.status==='changed'&&result.fields.join('.')==='rubric.points.B','Der Verlust wurde bis zum Kriterium B eingegrenzt.','Nach der Übernahme fehlt der zweite Eintrag im Bewertungsbogen. Der erste enthält weiterhin einen Punkt.','Die zwei Punkte für B müssen wiederhergestellt werden. Danach den vollständigen Entwurf erneut vergleichen.']
  }],
  ['Text geändert',()=>{
    const a={id:'synthetisch',seed:1,revision:'a',prompt:'Welche treffen zu?',data:{},action:'Vergleichen',rubric:{max:2},assets:[]}
    const b={...a,prompt:'Welche treffen nicht zu?'}
    const r=inspectVariant({source:b,restored:b,scoredDraft:a})
    return [r.field==='scoredDraft','Die alte Bewertung wurde gesperrt.','Aus „Welche treffen zu?“ wird „Welche treffen nicht zu?“. Der alte Schlüssel bleibt im Versuch absichtlich stehen.','Lösung und Punkte für die geänderte Fassung neu prüfen.']
  }],
  ['Doppelt abgegeben',()=>{
    const r=replayAttempt(caseScope,[submit,{...submit,base:1,answer:['zweite Antwort']}])
    return [r.submitted && r.seq===1 && r.answer[0]==='erste Antwort','Nur die erste Abgabe zählt.','Die zweite Übermittlung enthält sogar eine veränderte Antwort.','Die gespeicherte Erstabgabe bleibt unverändert. Der Test eines echten Abbruchs im Netzwerk ist noch offen.']
  }],
  ['Gerät gewechselt',()=>{
    const first={...submit,op:'save'}
    const r=replayAttempt(caseScope,[JSON.parse(JSON.stringify(first)),{...submit,student:'B',base:1},{...submit,rubric:'alt',base:1}])
    return [r.seq===1 && !r.submitted && r.answer[0]==='erste Antwort','Der gültige Entwurf bleibt erhalten.','Nach dem Speichern versucht eine andere Sitzung zu antworten. Danach kommt eine veraltete Bewertungsfassung.','Beide Eingaben werden verworfen. Der Versuch lässt sich mit der passenden Fassung fortsetzen.']
  }],
  ['Alle stimmen zu',()=>{
    const evidence=perspectives.map(p=>({id:p.id,revision:'A',source:p.source,receipt:'gleich',passed:true,example:'Ja',next:'Prüfen',checks:Object.fromEntries(p.checks.map(k=>[k,true]))}))
    const r=evaluate({evidence,revision:'A'})
    return [!r.readyForReview&&r.passed===0&&!r.release,'Die Freigabe bleibt gesperrt.','Alle Perspektiven melden Erfolg. Sie beziehen sich aber auf denselben kopierten Beleg.','Für jede Perspektive einen eigenständigen Nachweis liefern. Eine Lehrkraft entscheidet zuletzt.']
  }],
  ['Zwei Reparaturen',()=>{
    const r=evaluate({revision:'c',evidence:[{id:'revise',revision:'c',passed:false}],history:['b','c'].map(revision=>({id:'revise',revision,passed:false}))})
    return [r.status==='park','Oskar stellt den Fehler zurück.','Zwei unterschiedliche Reparaturen haben denselben Fehler nicht behoben.',r.finding.next]
  }]
]
function experiment(i){
  const [ok,title,detailText,next]=trials[i][1]()
  for(const [j,btn] of [...$('trials').children].entries())btn.setAttribute('aria-pressed',String(i===j))
  outcome.replaceChildren(el('h3',ok?title:'Gegenprobe fehlgeschlagen'),el('p',detailText),el('p',ok?next:'Keine Übernahme. Prüfweg untersuchen.','space strong'))
}
trials.forEach(([label],i)=>{const b=el('button',label);b.onclick=()=>experiment(i);$('trials').append(b)})
experiment(0)
$('tryNow').onclick=()=>{page('try');experiment(0);$('trials').firstChild.focus()}
$('review').append(el('div','13 Nachweise offen','pill warm'))
remyStatus().then(s=>{
  $('why').textContent=window.parent!==window?'Öffne „Aufgaben ausprobieren“ und dort „10 Werkbankformate“. Die Werkzeuge stehen oberhalb des Labors.':s.bereit?s.titel+' · '+s.revision:s.grund
  if(s.bereit){$('transfer').disabled=false
    $('transfer').onclick=async()=>{try{await zuRemy(s.revision)}catch(e){$('why').textContent=e.message;$('transfer').disabled=true}}
  }
})
// Pinned independent evidence, matched by revision and version only.
let extra=[{"version":"uebernahme-1","revision":"d208369a587c3678affa498297e00f03f2a82f0665d6d93098140cfc494b68f4","objections":1,"previous":0,"ok":true,"total":1626,"passed":1626,"examples":[],"repeat":1626},{"version":"uebernahme-2","revision":"01da48ef08484228443c243db55e1615a373c99f9fad382261f6f05f0cb15540","objections":2,"previous":0,"ok":true,"total":1626,"passed":1626,"examples":[],"repeat":1626},{"version":"uebernahme-3","revision":"ef8b5a40fba7a625fe933f5541f5c1ac5165bee496e35211e4dee3e52188e4b7","objections":2,"previous":0,"ok":true,"total":1626,"passed":1626,"examples":[],"repeat":1626},{"version":"revision-1","revision":"043948592a8f74c973edc942490d7cbac7d0575c722d89326d179571b4de8d52","objections":0,"previous":0,"ok":true,"total":1424,"passed":1424,"examples":[],"repeat":1424},{"version":"revision-2","revision":"47702f289c90869b0ffa514a235ef1a4604e205fac1901c6fdc282fd1a3230c3","objections":3,"previous":0,"ok":true,"total":1424,"passed":1424,"examples":[],"repeat":1424},{"version":"revision-3","revision":"9edf80edcb5c9dc4e068e39f02ce7be97778bd507856a61ccb3e80968189e223","objections":2,"previous":0,"ok":true,"total":1424,"passed":1424,"examples":[],"repeat":1424},{"version":"nachweise-1","revision":"b4e721125790c1cbb7640f0d433e01db6fd93cf6c138b3f124f280b40c528b26","objections":2,"previous":0,"ok":true,"total":1222,"passed":1222,"examples":[],"repeat":1222},{"version":"nachweise-2","revision":"e5aed5dea3993319760f5089385a42ec9dc8302f9ec39d355baa50419c6474b1","objections":3,"previous":0,"ok":true,"total":1222,"passed":1222,"examples":[],"repeat":1222},{"version":"nachweise-3","revision":"39a9b1d94d007fcece0b44356755b520173b41b2a0da5aa1462651489d515a60","objections":3,"previous":0,"ok":true,"total":1222,"passed":1222,"examples":[],"repeat":1222},{"version":"denkhandlung-1","revision":"d808938d93079682a45c2db5666c19a9a3f612ee534c0e717ab1aa65fdf87108","objections":3,"previous":0,"ok":true,"total":1222,"passed":1222,"examples":[],"repeat":1222},{"version":"denkhandlung-2","revision":"3b147aac40855ddba72b3829c5fdceef1c765d58a8c125801f26e387cf26f9d8","objections":3,"previous":0,"ok":true,"total":1222,"passed":1222,"examples":[],"repeat":1222},{"version":"denkhandlung-3","revision":"09c4fa7b82512f6a1ec34357ffd767a498f7664a2f26b0fa8d35ab1414b27d40","objections":3,"previous":0,"ok":true,"total":1222,"passed":1222,"examples":[],"repeat":1222},{"version":"fundus-1","revision":"7e774a98fe6ffea4e08d014e4f12b3b9bf3c4831b127e608e80566c0e0c29476","objections":1,"previous":0,"ok":true,"total":1424,"passed":1424,"examples":[],"repeat":1424}]
const proofFor=r=>extra.find(x=>x.revision===r.revision && x.version===r.version && x.total===r.total)
let state=initial, live=false, last='', syncing=false
function render(s){
  const rounds=s.rounds
  const byId=new Map(rounds.map(r=>[r.id,r]))
  const active=s.phase.split('/')[1]?.split('-')[0]
  const mod=s.modules.find(x=>x.id===active)
  const role=s.phase.split('/')[2]?.split(' ')[0]?.replace('Testschueler','Testschüler')
  $('status').textContent=live?s.status:'Gesicherter Stand'
  $('current').textContent=!live?'Zuletzt gesicherte Fassung · '+date(s.updated)+' Uhr':mod?mod.title+' · '+role+(s.phase.endsWith('verbucht')?' abgeschlossen':' angefragt'):s.phase
  $('segments').replaceChildren(...s.modules.map(m=>{const r=byId.get(m.id);return el('i',null,r?.technical?'done':r?.decision==='Zurückgestellt'?'park':m.id===active||r?'active':'')}))
  const done=[...byId.values()].filter(r=>r.technical).length
  const tested=rounds.filter(r=>proofFor(r)?.ok||r.passed===r.total&&r.total>0&&r.repeat===r.total).length
  $('count').textContent=byId.size+' von '+s.modules.length+' Prozessschritten untersucht · '+done+' ohne offenen Rolleneinwand bestätigt · '+tested+' von '+rounds.length+' Fassungen im technischen Vergleich bestanden'
  $('lead').textContent=examples[0].observed+' Eine unklare Antwort bleibt offen.'
  const lastRound=rounds.at(-1)
  if(lastRound){
    $('finding').textContent='Wo gehen Punkte verloren?'
    $('lead').textContent='Die Übernahmeprüfung erkannte einen Unterschied im Bewertungsbogen. Jetzt zeigt das Labor auch, welches Kriterium fehlt.'
    $('tryNow').onclick=()=>{page('try');experiment(1);$('trials').children[1].focus()}
  }
  $('next').textContent=live?(s.status==='In Arbeit'?'Die acht Rollen prüfen die aktuelle Änderung an Varianten der Werkbank. Unter „Verlauf“ findest du die abgeschlossenen Durchläufe.':lastRound?.next||examples[0].next):'Öffne die Aufgaben und probiere einen Lösungsweg aus. Für den aktuellen Stand des Auftrags ist eine Verbindung zu GitHub erforderlich.'
  if(live&&lastRound?.reason==='Unzulässige Abhängigkeit'&&!proofFor(lastRound))$('next').textContent='Die ursprüngliche Vorprüfung hat Code vor der Ausführung gestoppt. Eine zweite, unabhängige Messung steht aus.'
  $('actionLink').href=baseURL+'/actions/runs/'+Number(s.run)
  $('bound').textContent=eur(s.boundEUR)
  $('meter').style.width=Math.min(100,s.boundEUR/300000)+'%'
  $('costs').textContent='Mit Reservierungen und Sicherheitspuffer. Rechnerisch noch bis zu '+eur(Math.floor((30000000-s.boundEUR)/10000)*10000)+' verfügbar.'
  $('receipts').textContent=s.count+' API-Belege, '+(s.calculatedUSD/1e6).toLocaleString('de-DE',{maximumFractionDigits:6})+' USD kalkuliert inklusive Vorverbrauch. Ein Cent Puffer je Beleg und 1,50 € je USD. Die volle Reservierung für den früheren Timeout bleibt gebunden. Dies ist keine Rechnung.'
  if(last!==JSON.stringify(rounds)){
    last=JSON.stringify(rounds)
    $('rounds').replaceChildren()
    if(!rounds.length)$('rounds').append(el('p','Die erste Fassung wird noch geprüft.'))
    for(const r of rounds.slice().reverse()){
      const extraCheck=proofFor(r)
      const retest=extraCheck ? 'Nachmessung · '+format(extraCheck.passed)+' von '+format(extraCheck.total)+' bestanden, davon '+format(extraCheck.repeat)+' in umgekehrter Reihenfolge. Die Einwände bleiben separat offen.' : ''
      const originalLabel=r.passed===0&&r.repeat===0?'Die alte Vorprüfung hat die Ausführung gestoppt. ':format(r.passed)+' von '+format(r.total)+' Vergleichen bestanden. '
      const a=el('a','Messung und Rollenbeiträge öffnen')
      a.href=results+encodeURIComponent(r.version);a.target='_blank';a.rel='noopener noreferrer'
      const d=detail($('rounds'),r.title+' · Fassung '+r.version.split('-').at(-1),r.decision,[
        ...(retest?[el('p',retest,'box strong')]:[]), el('p',originalLabel+r.reason+'.','strong'),
        ...((r.objections||[]).map(([name,reason])=>name+' · '+reason)),
        'Einschätzung der Rollen · '+r.observation,'Nächster Schritt · '+r.next,'Offen · '+r.risks,a])
      if(r===rounds.at(-1))d.open=true
    }
  }
  $('sync').textContent=(live?'GitHub-Stand':'Gesicherter Stand')+' · '+date(s.updated)+' Uhr (Berlin)'
}
function allowed(){
  return live && !state.open && ['Bearbeitet','Zeitfenster beendet'].includes(state.status) && state.boundEUR<29900000
}
function prepareOrder(){
  const target=$('processId').value
  const available=state.modules.some(m=>(target==='labor'||m.id===target)&&!state.rounds.some(r=>r.id===m.id&&r.technical)&&state.rounds.filter(r=>r.id===m.id).length<3)
  const can=available && allowed()
  $('submitOrder').hidden=!can
  $('orderNote').textContent=!live?'Ohne aktuellen GitHub-Stand ist ein neuer Auftrag gesperrt.':state.status==='In Arbeit'?'Die Serie läuft bereits. Du brauchst nichts weiter zu starten.':!available?'Der gewählte Bereich wurde bereits geprüft oder nach zwei Reparaturen zurückgestellt.':!can?'Der Controller hat weitere Aufrufe gesperrt. Öffne den letzten Lauf für den Grund.':'GitHub öffnet einen vorbereiteten Auftrag. Bestätige die neue Datei im angegebenen Arbeitszweig. Die Prüfung startet danach automatisch.'
  if(can){
    const nonce=Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>n.toString(16).padStart(2,'0')).join('')
    const query=new URLSearchParams({filename:'tools/oskar-system/auftraege/'+nonce+'.json',value:JSON.stringify({auftrag:'OSKAR-0b9f576c',prozess:target})})
    $('submitOrder').href=baseURL+'/new/feature/oskar-actions-0b9f576c?'+query
  }else $('submitOrder').removeAttribute('href')
}
$('order').onclick=()=>{prepareOrder();$('start').showModal();refresh()}
$('processId').onchange=prepareOrder
$('processId').add(new Option('Alle offenen Schritte','labor'))
initial.modules.forEach(m=>$('processId').add(new Option(m.title,m.id)))
async function updateEvidence(){
  try{
    const response=await fetch('https://raw.githubusercontent.com/HerrLoeffler/Hausaufgabe/automation/oskar-results-0b9f576c/laborbericht/system/nachprobe.json',{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(6000)})
    if(!response.ok)return
    const result=await response.json()
    if(result.release!==false||!Array.isArray(result.evidence)||result.evidence.length===0)return
    extra=result.evidence
    last=''
    render(state)
  }catch{}
}
async function refresh(){
  if(syncing)return
  syncing=true
  try{
    const response=await fetch('https://api.github.com/repos/HerrLoeffler/Hausaufgabe/contents/laborbericht/system/stand.json?ref=automation%2Foskar-results-0b9f576c',{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(9000)})
    if(!response.ok)throw Error()
    const file=await response.json()
    const next=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(file.content),c=>c.charCodeAt(0))))
    if(next.task!=='OSKAR-0b9f576c'||next.limit!==30000000||!Number.isSafeInteger(next.boundEUR)||next.boundEUR>next.limit||next.boundEUR<0||next.count<state.count||!(Date.parse(next.updated)>=Date.parse(state.updated))||JSON.stringify(next.modules)!==JSON.stringify(initial.modules)||!Array.isArray(next.rounds))throw Error()
    if(next.status==='In Arbeit' && Date.now()-Date.parse(next.updated)>600000){
      next.status='Status unbestätigt';next.phase='Keine aktuelle Rückmeldung. Letzten Lauf prüfen.'
    }
    state=next;live=true;render(state);if(state.status!=='In Arbeit')updateEvidence()
  }catch{live=false;render(state);$('sync').textContent+=' · Aktualisierung ausstehend'}
  finally{syncing=false;if($('start').open)prepareOrder()}
}
$('reload').onclick=refresh
render(state);refresh()
setInterval(()=>{if(!document.hidden && (state.status==='In Arbeit'||!live||state.status==='Status unbestätigt'))refresh()},100000)
