import {areaNames,keys,states,orderText,esc as e,when,full,clock,labels,daily,orderAttachment,active,pending,started,isoDay,recent,link,filtered,renderReport} from './office-model.mjs'
import {icon as i} from './office-icons.mjs'
export const join = rows=>rows.filter(Boolean).join('')
export const attr=(name,value)=>value==null?'':` data-${name}="${e(value)}"`
export const button=(action,label,icon='',tone='plain',extra='')=>`<button type="button" class="btn ${tone}" data-action="${action}"${extra}>${icon?i(icon,17):''}${e(label)}</button>`
export const tool=(action,label,icon,extra='')=>`<button type="button" data-action="${action}" class="tool" aria-label="${e(label)}" title="${e(label)}"${extra}>${i(icon)}</button>`
export const tag=(label,tone='')=>`<span class="tag ${tone}">${e(label)}</span>`
export const empty=(text,action='')=>`<div class="empty">${e(text)}${action}</div>`
export const options=(values,current)=>Object.entries(values).map(([v,label])=>`<option value="${e(v)}"${current===v?' selected':''}>${e(label)}</option>`).join('')
export const go=(key,title)=>`<a class="more" href="#/${key}">${e(title)}${i('right',14)}</a>`
const idAttr=x=>attr('id',x.id)
const today=()=>isoDay(new Date())
const dueTag=x=>x.due?tag(when(x.due),active(x)&&x.due<=today()?'gold':''):''
const stateTag=x=>tag(states[x.state],({waiting:'gold',focus:'blue',done:'green'})[x.state])
const orderTag=x=>tag(orderText(x),pending(x)?'gold':started(x)?'blue':x.state==='answered'?'green':'')
const meta=pieces=>`<small class="meta">${pieces.filter(Boolean).map(e).join(' <b>·</b> ')}</small>`
const logo=(icon,domain='')=>`<span class="glyph ${areaNames[domain]?domain:''}">${i(icon,20)}</span>`
const kindIcon=x=>({goal:'goal',decision:'decision',task:'aufgaben',note:'report',cost:'strategy',contact:'customers'})[x.kind]
export const noteTitle=(kind)=>({goal:'Ziel festhalten',decision:'Entscheidung festhalten',task:'Aufgabe hinzufügen',note:'Notiz schreiben',cost:'Kosten erfassen',contact:'Kontakt anlegen'})[kind]||'Eintrag anlegen'
const card=(title,body,more='',cls='')=>`<section class="block ${cls}"><div class="section-title"><h2>${e(title)}</h2>${more}</div>${body}</section>`
const head=(title,desc,action='')=>`<div class="page-head"><div><h1>${e(title)}</h1>${desc?`<p>${e(desc)}</p>`:''}</div>${action}</div>`
export function nav(data,route,day){
 return [['heute','aufgaben','auftraege','vorgaenge','gedaechtnis'],['bereiche','quellen']].map((set,n)=>`<div class="nav-group">${n?'<p class="eyebrow">Unternehmen</p>':''}${join(set.map(k=>{
  const count=k==='aufgaben'?day.personal.length:k==='auftraege'?day.results.length+day.remaining.length:0
  return `<a class="nav-link" href="#/${k}"${k===route?' aria-current="page"':''}>${i(k)}<span>${labels[k]}</span>${count?`<strong>${count}</strong>`:''}</a>`
 }))}</div>`).join('')
}
export function pins(data){
 const rows=[...data.records,...data.cases].filter(x=>x.pinned&&active(x))
 return rows.length?`<div class="nav-group"><p class="eyebrow">Angeheftet</p>${join(rows.map(x=>`<button type="button" class="nav-link" data-action="detail"${idAttr(x)}>${i('pin',16)}<span>${e(x.title)}</span></button>`))}</div>`:''
}
export function topbar(data,route){
 const g=data.sources.github,c=data.sources.codex
 const warning=Boolean(data.error||g.error||c.error||!data.connected||g.runError||g.issueError||c.errors||
      (!data.refreshing&&(!g.lastSuccess||!c.lastSuccess||[g,c].some(x=>Date.now()-Date.parse(x.lastSuccess)>data.interval*2000))))
 const status=data.refreshing?'Aktualisiere …':g.retryAt>Date.now()/1000?'GitHub pausiert bis '+clock(g.retryAt*1000):warning?'Quellen prüfen':'Abgeglichen um '+clock([g.lastSuccess,c.lastSuccess].filter(Boolean).sort()[0])
 return `<div class="bar-brand">${tool('menu','Menü','menu')}<span>${route==='heute'?'Guten Tag, Martin':e(labels[route])}</span></div>
 <div class="bar-search">${button('find','Suchen','search','plain')}</div>
 <div class="bar-right"><a href="#/quellen" class="sync ${warning?'warn':''}"><span class="light"></span>${e(status)}</a>
 ${tool('refresh','Jetzt aktualisieren','refresh',data.refreshing?' disabled':'')}
 ${route!=='heute'?button('order','Auftrag erteilen','plus','primary top-new'):''}</div>`
}
const sourceNumber=x=>x.numbers?.length?x.numbers.slice(0,3).map(n=>'#'+n).join(', ')+(x.numbers.length>3?' +'+(x.numbers.length-3):''):''
export function item(x,mode='list'){
 const order=x.resultPreview!==undefined||x.type==='order'
 const note=!order&&keys[x.kind]
 const domain=x.domain||x.domainId
 const display=x.type==='order'?'talk':note?kindIcon(x):order?'auftraege':domain||'vorgaenge'
 const tiny=mode==='tiny',personal=mode==='personal',change=mode==='change'
 const sub=personal?(x.reason||x.subject):order?(x.question?.text||x.error||x.progress||x.resultPreview):note?x.text:x.summary
 const caption=order?[x.specialistLabel||areaNames[domain],when(x.at)]:note?[note,areaNames[domain],x.responsible,when(x.at)]:[areaNames[domain],sourceNumber(x)||x.responsible,when(x.at)]
 const badges=order?orderTag(x):note&&['decision','note','cost','contact'].includes(x.kind)&&x.state==='open'?'':x.unlisted?tag('Nicht mehr gelistet'):change&&x.state!=='waiting'?x.draft?tag('Entwurf'):'':stateTag(x)
 return `<button type="button" class="item ${mode}" data-action="detail"${idAttr(x)}>
 ${tiny?'':logo(display,domain)}
 <span class="row-copy">${change?meta(caption):''}<span class="row-title">${x.pinned?i('pin',14):''}${e(x.title)}</span>
 ${sub&&!tiny?`<span class="row-desc">${e(sub)}</span>`:''}
 ${!change?meta(caption):''}</span>
 <span class="row-end">${badges}${dueTag(x)}${!tiny?i('right',15):''}</span></button>`
}
export function attachment(row,excluded=''){
 if(!row)return ''
 return `<label class="tick bound"><input type="checkbox" data-attachment="${e(row.id)}"${excluded===row.id?'':' checked'}><span>${row.id==='today'?'Einbeziehen':'Mit Vorgang verknüpfen'} · <strong>${e(row.title)}</strong></span></label>`
}
export function composer(data,context={},quick=false,draft={}){
 const area=draft.domain??context.domain??''
 const linked=context.title?`<div class="bound">${i('vorgaenge',15)}${e(context.title)}</div>`:''
 return `<form id="${quick?'order-form':'modal-order'}" class="composer ${quick?'quick':'large'}" data-form="order" autocomplete="off">
 ${linked}
 <label for="${quick?'order-text':'modal-text'}" class="${quick?'sr':''}">Dein Auftrag</label>
 <textarea rows="${quick?2:5}" required id="${quick?'order-text':'modal-text'}" name="text" maxlength="8000" placeholder="${quick?'Was soll ich für dich erledigen?':'Was brauchst du?'}">${e(draft.text||'')}</textarea>
 ${!linked?`<div class="attach-slot" aria-live="polite">${attachment(orderAttachment(draft.text,data.cases),draft.excluded)}</div>`:''}
 <div class="order-tools">
 <label class="picker">${i('bereiche',16)}<select name="domain" aria-label="Zuständiger Bereich">${options({'':'Automatisch zuordnen',...areaNames},area)}</select></label>
 ${button('extras','Details','plus','plain',' aria-expanded="'+Boolean(draft.expected||draft.due)+'" aria-controls="'+(quick?'extras':'modal-extras')+'"')}
 <button type="submit" class="btn primary submit">${data.connected?'Auftrag erteilen':'Auftrag vormerken'}${i('arrow',17)}</button>
 </div>
 <div id="${quick?'extras':'modal-extras'}" class="pair extras" ${draft.expected||draft.due?'':'hidden'}>
 <label>Gewünschtes Ergebnis<input name="expected" maxlength="800" value="${e(draft.expected||'')}" placeholder="z. B. drei Optionen mit Empfehlung"></label>
 <label>Wiedervorlage<input name="due" type="date" value="${e(draft.due||'')}"></label></div>
 <div class="compose-info">${data.connected?'Über Codex · Analysen, Texte und Berichte. Kein Versand an Dritte.':'Gespeicherte Aufträge starten, sobald Codex wieder verbunden ist.'}</div>
 </form>`
}
const rows=(list,type='list',none='Keine Einträge in dieser Ansicht.')=>list.length?`<div class="rows">${join(list.map(x=>item(x,type)))}</div>`:empty(none)
export function chatRow(x){
 return `<button class="item tiny chat" data-action="detail"${idAttr(x)}>${i('talk',17)}<span class="row-copy"><span class="row-title">${e(x.title)}</span>${meta([when(x.at),x.error?'Abruf offen':x.messages+' Nachrichten',x.archived?'Archiv':''])}</span>${i('right',14)}</button>`
}
function todayPage(data,d,draft){
 const date=new Intl.DateTimeFormat('de-DE',{weekday:'long',day:'numeric',month:'long'}).format(new Date())
 const needs=d.personal.length
 const tips=(data.backlog||[]).filter(x=>x.personal).length
 const summary=needs?needs===1?'Eine Sache braucht deine Aufmerksamkeit.':needs+' Dinge brauchen deine Aufmerksamkeit.':''
 const highlights=d.changed.length?d.changed.slice(0,5):data.cases.filter(x=>active(x)&&!x.unlisted).slice(0,4)
 const actions=d.personal.length?rows(d.personal.slice(0,4),'personal'):`<div class="clear"><span>${i('check',16)}</span><div><strong>Heute nichts fällig</strong><p>Keine offenen Rückfragen mit aktuellem Stand.</p></div></div>`
 const recentOrders=[...d.remaining,...d.results,...data.orders.filter(x=>x.state==='answered'&&!d.results.includes(x)&&recent(x.at))].slice(0,3)
 const heading=`<div class="day-head"><div><div class="kicker">${e(date)}</div><h1>Heute</h1>${summary?`<p class="hint">${e(summary)}</p>`:''}</div>
 ${button('briefing','Tagesbericht','report','outline')}</div>`
 return heading+`<div class="day-grid"><div class="column wide">
 ${composer(data,{},true,draft)}
 ${needs?card('Für dich · '+needs,actions,go('aufgaben','Alle Aufgaben')):''}
 ${card(d.changed.length?'Neue Änderungen':'Zuletzt geändert',rows(highlights,'change','Sobald Quellen vorliegen, stehen die Änderungen hier.'),go('vorgaenge','Alle Vorgänge'),'changes')}
 </div><div class="column narrow">
 ${!needs?card('Für dich',actions+button('new-task','Aufgabe hinzufügen','plus','plain add'),go('aufgaben','Aufgaben'),'focus-box'):''}
 ${tips?`<a href="#/aufgaben/hinweise" class="earlier">${i('time',19)}<span><strong>${tips} ${tips===1?'Prüfhinweis':'Prüfhinweise'} für dich</strong><small>Ältere Projektliste · Gültigkeit prüfen</small></span>${i('right',14)}</a>`:''}
 ${card('Aufträge',recentOrders.length?rows(recentOrders,'tiny'):`<p class="muted hint">Kein laufender Auftrag. Ältere Ergebnisse bleiben im Verlauf.</p>`,go('auftraege','Verlauf'),'side')}
 ${d.waiting.length?card('Warten auf Antwort',rows(d.waiting.slice(0,3),'tiny'),go('vorgaenge/waiting','Alle'),'side'):''}
 ${card('Aus den Projektchats',join(data.chats.filter(x=>!x.archived&&x.at&&recent(x.at)).slice(0,3).map(chatRow))||empty('Keine aktuelle Chatmeldung.'),go('gedaechtnis/chats','Alle'),'side')}
 </div></div>`
}

function filters(route,groups,tab,filter,withArea=true){
 const choices=groups.map(([k,label,list])=>`<a href="#/${route}/${k}"${tab===k?' aria-current="page"':''}>${e(label)} ${k==='wissen'?'':`<span>${list.length}</span>`}</a>`)
 return `<nav class="tabs" aria-label="Ansicht filtern">${join(choices)}</nav>
 <div class="tools" ${tab==='wissen'?'hidden':''}><label class="inline-search">${i('search',17)}<input type="search" aria-label="Liste filtern" id="list-query" value="${e(filter.q)}" placeholder="Liste filtern …"></label>
 ${withArea?`<select aria-label="Bereich filtern" id="list-domain">${options({'':'Alle Bereiche',...areaNames},filter.domain)}</select>`:''}</div>`
}
const dated=rows=>[...rows].sort((a,b)=>(a.due||'9999').localeCompare(b.due||'9999'))
export function collection(data,d,route){
 const rec=data.records, cases=data.cases, jobs=data.orders
 if(route==='aufgaben'){
  const own=[...rec.filter(x=>['task','goal'].includes(x.kind)),...cases.filter(x=>x.revision||x.pinned)]
  return [['jetzt','Heute',d.personal],['alle','Alle offenen',dated(own.filter(active))],
    ['waiting','Warten',d.waiting],['hinweise','Zur Prüfung',(data.backlog||[]).filter(x=>x.personal)],['frueher','Frühere Rückfragen',d.oldQuestions],['done','Erledigt',own.filter(x=>x.state==='done'||x.state==='archive')]]
 }
 if(route==='auftraege')return [['alle','Alle',jobs],['aktiv','In Arbeit',d.remaining],['fragen','Rückfragen & Klärung',jobs.filter(pending)],['fertig','Fertig',jobs.filter(x=>x.state==='answered')]]
 if(route==='gedaechtnis'){
  const memory=rec.filter(x=>active(x)&&x.kind!=='task')
  return [['wissen','Überblick',[...memory,...cases.filter(active)]],['alle','Einträge',memory],['decision','Entscheidungen',memory.filter(x=>x.kind==='decision')],['goal','Ziele',memory.filter(x=>x.kind==='goal')],
    ['berichte','Berichte',jobs.filter(x=>x.state==='answered')],['chats','Projektchats',data.chats],['archiv','Archiv',rec.filter(x=>!active(x)&&x.kind!=='task')]]
 }
 return [['aktuell','Aktuell',cases.filter(x=>active(x)&&(recent(x.at,30)||x.pinned||x.revision))],['alle','Alle offenen',cases.filter(active)],['neu','Neu',d.changed],['liste','Projektliste',data.backlog||[]],['waiting','Warten',cases.filter(x=>x.state==='waiting')],
  ['alt','Ältere',cases.filter(x=>active(x)&&!recent(x.at,30))],['archiv','Erledigt & Archiv',cases.filter(x=>!active(x))]]
}
export function listBody(data,d,route,tab,filter){
 const groups=collection(data,d,route)
 const chosen=groups.find(g=>g[0]===tab)||groups[0]
 const list=filtered(chosen[2],filter.q,chosen[0]==='chats'?'':filter.domain)
 let html=''
 if(chosen[0]==='wissen'&&!filter.q&&!filter.domain){
  const personal=data.records.filter(r=>r.kind!=='task'&&active(r))
  const known=data.cases.filter(x=>active(x)&&x.numbers?.length)
  const count=data.sources.codex.count||0
  return `<div class="column">
   ${personal.length?card('Zuletzt festgehalten',rows(personal.slice(0,4),'tiny'),go('gedaechtnis/alle','Alle Einträge')):''}
   ${card('Wissen aus den Vorgängen',rows(known.slice(0,5),'change','Noch kein Projektstand abgerufen.'),go('vorgaenge/alle','Alle Vorgänge'))}
   ${card('Jüngste Projektchats',join(data.chats.slice(0,4).map(chatRow))||empty('Noch keine Projektchats abgerufen.'),go('gedaechtnis/chats',count+' Verläufe'))}
   ${card('Gespeicherte Ergebnisse',rows(data.orders.filter(x=>x.state==='answered').slice(0,4),'tiny','Der erste Bericht erscheint hier.'),go('gedaechtnis/berichte','Alle Berichte'))}
   </div>`
 }
 if(['hinweise','liste'].includes(chosen[0]))html='<p class="hint muted">Offene Punkte aus der gemeinsamen Projektliste. Die Belege können älter sein. „Für mich“ übernimmt einen Punkt für heute. „Erledigt“ gilt nur auf diesem Mac.</p>'
 if(chosen[0]==='frueher')html='<p class="hint muted">Diese Fragen stammen aus früheren Arbeitsständen. Prüfe vor dem Antworten, ob sie noch relevant sind.</p>'
 if(route==='vorgaenge'&&chosen[0]==='neu'&&list.length)
  html=`<div class="stack-end">${button('mark-all','Alle angezeigten als gelesen markieren','check','plain')}</div>`
 if(!list.length)return empty(filter.q||filter.domain?'Kein Treffer für diese Auswahl.':'Hier ist gerade nichts offen.')
 const count=filter.limit||20,visible=list.slice(0,count)
 const more=list.length>count?viewMore(list.length-count):''
 if(chosen[0]==='chats')return `<div class="rows">${join(visible.map(chatRow))}</div>`+more
 return html+rows(visible,route==='aufgaben'?'personal':'list')+more
}
const viewMore=n=>`<div class="load-more">${button('more','Weitere anzeigen · '+n+' verbleibend','plus','outline')}</div>`
function collectionPage(data,d,route,tab,filter){
 const groups=collection(data,d,route)
 const chosen=groups.find(g=>g[0]===tab)||groups[0]
 const props={
  aufgaben:['Fällige Aufgaben, persönliche Wiedervorlagen und Rückfragen.',button('new-task','Aufgabe hinzufügen','plus','primary')],
  auftraege:['Jeder Auftrag hat einen eigenen Verlauf mit Rückfragen und Ergebnis.',button('briefing','Tagesbericht erstellen','report','outline')],
  vorgaenge:['Zusammengehörige Änderungen, Aufgaben und Belege in einer Akte.',button('new-task','Aufgabe hinzufügen','plus','outline')],
  gedaechtnis:['Entscheidungen, Ziele, Notizen und Ergebnisse bleiben auf diesem Mac erhalten.',button('record','Eintrag anlegen','plus','primary')]
 }[route]
 let extra=''
 if(route==='gedaechtnis')extra=`<button type="button" class="big-search" data-action="find">${i('search')} <span>Firmengedächtnis und Quellen durchsuchen …</span><kbd>⌘ K</kbd></button>`
 return head(labels[route],...props)+extra+filters(route,groups,chosen[0],filter,chosen[0]!=='chats')+
  `<section class="block results" id="list-body">${listBody(data,d,route,tab,filter)}</section>`
}
function areaPage(data,key){
 const areas=Object.keys(data.domains)
 if(!areas.includes(key)){
  return head('Bereiche','Von der Lehrkräfte-App bis zur Finanzierung. Wähle einen Bereich für die zugehörigen Aufgaben und Quellen.')+
   `<div class="areas">${join(areas.map(k=>{
    const pool=data.cases.filter(x=>x.domain===k&&active(x))
    const tasks=data.records.filter(x=>x.domain===k&&x.kind==='task'&&active(x))
    const one=pool[0]||tasks[0]
    return `<a href="#/bereiche/${k}" class="area">${logo(k,k)}<h2>${e(areaNames[k])}</h2><p>${e(data.domains[k])}</p>
     <small>${pool.length} Vorgänge · ${tasks.length} Aufgaben</small><span>${one?e(one.title):'Bereich öffnen'}${i('right',14)}</span></a>`
   }))}</div>`
 }
 const attrDomain=attr('domain',key),records=data.records.filter(x=>x.domain===key&&active(x))
 const jobs=data.orders.filter(x=>x.domainId===key)
 return go('bereiche','Alle Bereiche')+head(areaNames[key],data.domains[key],
  `<div class="buttons">${button('order','Auftrag','plus','primary',attrDomain)}${button('new-task','Aufgabe','aufgaben','outline',attrDomain)}${button('record','Eintrag','report','outline',attrDomain)}</div>`)+
  `<div class="day-grid"><div class="column wide">${card('Vorgänge',rows(data.cases.filter(x=>x.domain===key&&active(x)),'change'))}</div>
  <div class="column narrow">${card('Eigene Aufgaben',rows(records.filter(x=>x.kind==='task'),'tiny'))}${card('Aufträge',rows(jobs,'tiny'))}
  ${card('Bereichswissen',rows(records.filter(x=>x.kind!=='task'),'tiny'))}</div></div>`
}
function sourcePage(data){
 const s=data.sources
 const detail=(title,desc,at,problem='',busy=false)=>`<div class="system-row"><span><strong>${e(title)}</strong><small>${e(desc)}</small>${problem?`<span class="problem">${e(problem)}</span>`:''}</span><small>${busy?'Wird abgerufen …':e(at)}</small></div>`
 const list=detail('Aufträge über Codex',data.connected?'Analysen, Konzepte und Berichte. Rückfragen kommen hier an.':'Aufträge können vorgemerkt werden.',data.connected?'Verbunden':'Nicht verbunden',data.connectionError)+
  detail('GitHub · HerrLoeffler/Hausaufgabe',`${s.github.count??0} offene Pull Requests · ${s.github.issues??0} Issues · ${s.github.runs??0} Prüfläufe`,full(s.github.lastSuccess),[s.github.error,s.github.runError,s.github.issueError].filter(Boolean).join(' · '),s.github.busy)+
  detail('Bestehende Fachchats','Neue Aufträge laufen im eigenen Fachverlauf. Vorhandene Projektchats dienen als Quellen.',data.desktopConnected?'Desktop verbunden':'Nur lesend')+
  detail('Codex-Projektchats',`${s.codex.count??0} Verläufe · ${s.codex.messages??0} Nachrichten in Gesprächszusammenfassungen`,full(s.codex.lastSuccess),s.codex.error||(s.codex.errors?`${s.codex.errors} Verläufe konnten nicht aktualisiert werden.`:''),s.codex.busy)+
  detail('Gespeicherter ChatGPT-Import','Datierter Bestand auf diesem Mac. Kein laufender Cloudabruf.',full(s.cloud.lastSuccess),s.cloud.error)+
  detail('Weitere Dienste','Postfach, Kalender und Zahlungskonten sind nicht verbunden.','Kein Zugriff')
 const runs=data.runs.slice(0,20).map(r=>detail(r.name+' · '+r.status,r.branch+' · '+r.head.slice(0,8),full(r.at)).replace('</strong>',` ${link('https://github.com/HerrLoeffler/Hausaufgabe/actions/runs/'+r.id,'Lauf')}</strong>`))
 const hosting=Object.entries(data.releases||{}).map(([k,r])=>detail(k,(r.lastGood?.version||r.lastGood?.commit?.slice(0,9)||'Kein bestätigter Stand')+' · '+(r.url||''),full(r.lastSuccess),r.error?'Zuletzt nicht abrufbar':''))
 return head('Quellen & Betrieb','Automatischer Abgleich alle '+Math.round(data.interval/60)+' Minuten, solange der lokale Dienst läuft.',
   button('refresh','Jetzt aktualisieren','refresh','outline',data.refreshing?' disabled':''))+
   `<div class="column">${card('Verbindungen',list)}${card('GitHub-Prüfläufe',join(runs)||empty('Noch keine Läufe abgerufen.'),link('https://github.com/HerrLoeffler/Hausaufgabe/commit/'+(s.github.commit||''),'Hauptzweig'))}
    ${card('Veröffentlichte Versionsangaben',join(hosting)||empty('Noch keine Angaben abrufbar.'))}
    <p class="muted hint">Die Zentrale liest Versionsangaben der bekannten Umgebungen. Eine sichtbare Version belegt weder eine erfolgreiche Funktionsprüfung noch eine Freigabe. Nachrichten von Dritten, Texte aus Projektchats und GitHub-Beschreibungen sind Hinweise. Sie starten keine Aufträge.</p>
   </div>`
}
export function page(data,d,route,tab,filter,draft){
 if(route==='heute')return todayPage(data,d,draft)
 if(route==='bereiche')return areaPage(data,tab)
 if(route==='quellen')return sourcePage(data)
 return collectionPage(data,d,route,tab,filter)
}

export function modal(title,body,sub='',back=false){
 return `<header class="modal-head">${back?tool('back','Zurück','back'):''}<div>${sub?`<small>${e(sub)}</small>`:''}<h2 id="modal-title">${e(title)}</h2></div>${tool('close','Schließen','close')}</header><div class="modal-content">${body}</div>`
}
const input=(name,label,value='',placeholder='',max=180,required=false,type='text')=>`<label>${e(label)}<input type="${type}" name="${name}" maxlength="${max}" placeholder="${e(placeholder)}" value="${e(value)}"${required?' required':''}></label>`
const multiline=(name,label,value='',rows=4,required=false,max=16000)=>`<label>${e(label)}<textarea name="${name}" rows="${rows}" maxlength="${max}"${required?' required':''}>${e(value)}</textarea></label>`
const select=(name,label,opts,value)=>`<label>${e(label)}<select name="${name}">${options(opts,value)}</select></label>`
const save=label=>`<div class="buttons end">${button('back','Abbrechen','','plain')}<button type="submit" class="btn primary">${e(label)}</button></div>`
const dueInput=x=>input('due','Wiedervorlage',x.due,'',10,false,'date')
const pinned=x=>`<label class="tick"><input type="checkbox" name="pinned" ${x.pinned?'checked':''}> In der Seitenleiste anheften</label>`
export function recordForm(x={},linked=''){
 const kind=x.kind||'note',fixed=x.revision||x.kind==='task'
 const options=Object.fromEntries(Object.entries(keys).filter(([id])=>id!=='task'))
 return `<form class="stack" id="record-form" data-form="record" autocomplete="off">
 ${linked?`<div class="bound">${i('vorgaenge',15)}${e(linked)}</div>`:''}
 <div class="pair">${fixed?'':select('kind','Art',options,kind)}${select('domain','Bereich',areaNames,x.domain||'strategy')}
 ${fixed?select('state','Stand',Object.fromEntries(Object.entries(states).filter(([id])=>id!=='review')),x.state||'focus'):''}</div>
 ${input('title','Titel',x.title,'Kurz und eindeutig',180,true)}
 ${multiline('text',kind==='task'?'Nächster Schritt oder Notizen':'Inhalt',x.text,kind==='task'?3:6)}
 <div class="pair" id="cost-fields" ${kind==='cost'?'':'hidden'}>${input('amount','Betrag',x.amount,'0,00',16)}${select('currency','Währung',{EUR:'Euro',USD:'US-Dollar'},x.currency||'EUR')}</div>
 ${kind==='task'?'':input('source','Quelle oder Verweis',x.source,'Optional, z. B. Besprechung oder Belegnummer',600)}
 <div class="pair">${input('responsible','Verantwortlich',x.responsible??'Martin','Name oder Bereich',120)}${dueInput(x)}</div>
 ${pinned(x)}<p class="hint muted">${kind==='task'?'Persönliche Aufgabe auf diesem Mac. Über „Auftrag erteilen“ kannst du die Bearbeitung starten.':'Lokal gespeichert. Aktive Ziele und Entscheidungen des Bereichs und verknüpfte Notizen können in zugehörige Aufträge einfließen.'}</p>
 ${save('Speichern')}</form>`
}
export function planForm(x){
 return `<form class="stack" data-form="plan"><div class="pair">${select('state','Stand',Object.fromEntries(Object.entries(states).filter(([id])=>id!=='review')),x.state==='review'?'focus':x.state)}${select('domain','Bereich',areaNames,x.domain)}</div>
 ${multiline('next','Nächster Schritt',x.next,4,false,2000)}
 <div class="pair">${input('responsible','Verantwortlich',x.responsible,'Name oder Bereich',120)}${dueInput(x)}</div>
 ${pinned(x)}<p class="hint muted">Deine Planung bleibt bei neuen Meldungen erhalten. Eine Änderung hier wirkt nur auf diese Akte.</p>${save('Plan speichern')}</form>`
}
const historyList=rows=>!rows?.length?'':`<details><summary>Verlauf · ${rows.length}</summary>${join([...rows].reverse().map(x=>{
 const title=({record:'Eintrag gesichert',plan:'Plan geändert',source:'Quellenstand',unlisted:'Nicht mehr in offener Liste',accepted:'Auftrag eingegangen',state:'Bearbeitung',saved_report:'Bericht gespeichert'})[x.kind]||'Änderung'
 return `<div class="proof"><strong>${e(title)}</strong>${meta([full(x.at),states[x.data.state]||x.data.state&&orderText(x.data)])}<p>${e(x.data.text||x.data.summary||x.data.next||'')}</p></div>`
}))}</details>`
function quickStates(x){
 return `<div class="buttons">${x.state!=='focus'?button('set-state','Für mich','heute','soft',attr('value','focus')):''}
 ${x.state!=='waiting'?button('set-state','Warten','time','outline',attr('value','waiting')):''}
 ${active(x)?button('set-state','Erledigt','check','outline',attr('value','done')):button('set-state','Wieder öffnen','refresh','outline',attr('value','open'))}</div>`
}
function workPart(x){
 const answer=x.decision?.answer||x.review?.question?.answer
 const steps=x.desk?.steps||[]
 return `<details><summary>${e(x.title)}</summary><div class="proof">${meta([x.source?.label,when(x.source?.at)])}
 <p>${e(x.scope)}</p><p>${e(x.gap)}</p>${x.acceptance?`<h4>Erfolgskriterium</h4><p>${e(x.acceptance)}</p>`:''}
 ${answer?`<h4>Festgehaltene Antwort</h4><p>${e(answer)}</p>`:''}
 ${join(steps.map((s,n)=>`<div class="step"><span>${s.done?'✓':'○'} ${e(s.label)}</span>${s.source!=='project'?button('step',s.done?'Öffnen':'Erledigt','','plain',idAttr(x)+attr('index',n)):''}</div>`))}
 ${x.ownerConversationId?link('codex://threads/'+x.ownerConversationId,'Zugeordneten Chat öffnen'):''}</div></details>`
}
function evidence(x,kind){
 const checks=x.checks||[]
 return `<details class="evidence"><summary>${e(kind)} ${x.number?'#'+e(x.number):''} · ${e(x.title)}</summary>
 ${meta([x.draft?'Entwurf':'',full(x.updatedAt||x.at),x.head?.slice(0,8),x.stage,x.owner])}
 <div class="prose">${renderReport(x.body||x.next||'')}</div>
 ${join(checks.map(r=>`<p>${link('https://github.com/HerrLoeffler/Hausaufgabe/actions/runs/'+r.id,r.name+' · '+r.status)}</p>`))}
 ${link(x.url,'Quelle auf GitHub öffnen')}</details>`
}
function caseDetail(data,x,hist){
 const related=data.records.filter(r=>r.caseId===x.id)
 const jobs=data.orders.filter(r=>r.caseId===x.id)
 const sources=x.links
 return `<div class="stack">
 <div class="buttons">${stateTag(x)}${x.draft?tag('Entwurf'):''}${dueTag(x)}${x.pinned?tag('Angeheftet','blue'):''}</div>
 ${x.unlisted?'<p class="problem">Dieser Vorgang steht nicht mehr auf der offenen Liste. Der letzte Stand bleibt erhalten.</p>':''}
 <div><h3>${x.sourceKind==='todo'?'Projektliste · Registerstand':'Stand vom'} ${e(full(x.at))}</h3><p class="lead">${e(x.summary)}</p>${meta([sourceNumber(x),x.sourceKind==='todo'?x.subject:x.ref.startsWith('WORK-')?'':x.ref,x.responsible&&'Zuständig · '+x.responsible])}</div>
 <div class="callout"><h3>${x.revision?'Dein nächster Schritt':'Möglicher nächster Schritt'}</h3><p>${e(x.next||'Noch kein Schritt eingetragen.')}</p>
 ${button('plan','Plan bearbeiten','design','plain')}</div>
 ${join(x.questions.map((q,n)=>`<form class="callout warm" data-form="case-answer" data-index="${n}">
 <h3>${recent(q.at)?'Rückfrage':'Ältere Rückfrage'} · ${e(full(q.at))}</h3>${multiline('answer',q.text,'',2,true,2000)}
 <button class="btn outline" type="submit">Antwort lokal festhalten</button></form>`))}
 <div class="buttons">${button('order','Auftrag erteilen','plus','primary')}${button('record','Entscheidung','decision','outline',attr('kind','decision'))}${button('record','Notiz','report','outline')}</div>
 <div class="buttons">${button('prepare','Prüfauftrag vorbereiten','aufgaben','outline')}${button('new-task','Aufgabe daraus machen','plus','outline')}</div>
 ${quickStates(x)}
 ${jobs.length?card('Aufträge',rows(jobs,'tiny')):''}
 ${related.length?card('Aus dem Firmengedächtnis',rows(related,'tiny')):''}
 <div class="details-group"><h3>Quellen & Nachweise</h3>${join(sources.pulls.map(r=>evidence(r,'PR')))}${join(sources.issues.map(r=>evidence(r,'Aufgabe')))}${join(sources.registry.map(r=>evidence(r,'Register')))}${join((sources.notes||[]).map(r=>evidence(r,r.key?'Arbeitsstand':'Projektliste')))}${join(sources.work.map(workPart))}
 ${historyList(hist)}</div>
 ${button('briefing','Vorgangsbericht erstellen','report','outline')}</div>`
}
function orderDetail(data,x,proof,hist){
 const q=x.question,done=x.state==='answered'
 const linked=[...data.cases,...data.backlog].find(c=>c.id===x.caseId)
 const tasks=data.records.filter(r=>r.orderId===x.id)
 const related=data.orders.filter(r=>r.id===x.parentId||r.parentId===x.id)
 const content=x.report||x.result||''
 return `<div class="stack"><div class="buttons">${orderTag(x)}${dueTag(x)}${meta([x.specialistLabel||areaNames[x.domainId],full(x.createdAt)])}</div>
 ${linked?item(linked,'tiny'):''}
 ${x.includeToday?'<p class="muted hint">Der Tagesstand zum Auftragsstart wurde einbezogen.</p>':''}
 ${x.kind!=='briefing'?`<div><h3>Auftrag</h3><p class="preserve">${e(x.text)}</p>${x.expected?`<h4>Gewünschtes Ergebnis</h4><p>${e(x.expected)}</p>`:''}</div>`:''}
 ${join((x.clarifications||[]).map(r=>`<div class="proof"><strong>${e(r.question)}</strong><p>${e(r.answer)}</p></div>`))}
 ${x.state==='waiting_user'&&q?`<form data-form="answer" class="callout warm">${multiline('answer',q.text,'',4,true,4000)}<button class="btn primary" type="submit">Antwort senden</button></form>`:''}
 ${x.error?`<p class="problem">${e(x.error)}</p>`:''}
 ${x.due&&x.due<=today()&&!x.reviewedAt&&!pending(x)?button('ack','Wiedervorlage erledigt','check','outline'):''}
 ${['unknown','needs_attention'].includes(x.state)&&!x.dismissed&&!x.legacy?button('ack','Aus Heute ausblenden','check','outline'):''}
 ${x.state==='unknown'?button('reconcile','Bestehenden Lauf prüfen','refresh','outline'):''}
 ${started(x)||x.state==='waiting_user'?`<div class="proof"><p>${e(x.progress||'Der Status wird hier aktualisiert.')}</p>${button('cancel-job','Auftrag stoppen','','danger')}</div>`:''}
 ${done?`<div class="buttons">${button('order','Folgeauftrag','plus','primary')}${button('download','Bericht sichern','download','outline')}${button('record','Merken','gedaechtnis','outline')}</div>
 ${x.result&&x.report&&x.result!==x.report&&x.kind!=='briefing'?`<div><h3>Antwort</h3><div class="prose">${renderReport(x.result)}</div></div>`:''}
 <article class="prose"><h3>${x.report?'Bericht':'Ergebnis'}</h3>${renderReport(content)}</article>`:''}
 ${tasks.length?card('Gespeicherte Einträge',rows(tasks,'tiny')):''}
 ${related.length?card('Im selben Verlauf',rows(related,'tiny')):''}
 <div class="details-group"><details><summary>Auftragsbeleg</summary><div class="proof">
 <p>Auftrag · ${e(x.id)}</p>${proof?.turnId?`<p>Lauf · ${e(proof.turnId)}</p>`:''}
 ${meta([proof?.model,proof?.attempts?proof.attempts+' Startversuch(e)':'',proof?.sources?.sourceCommit?.slice(0,8)])}
 ${x.sha256||proof?.report?.sha256?`<p>SHA-256 · ${e(x.sha256||proof.report.sha256)}</p>`:''}
 ${join((proof?.memory||[]).map(m=>`<p>Verwendet · ${e(m.title)} · Stand ${e(m.revision)}</p>`))}
 ${join((proof?.queries||[]).map(q=>`<p>Suche „${e(q.query)}“ · ${e(q.matches)} Treffer</p>`))}</div></details>${historyList(hist)}</div></div>`
}
export function detail(data,result){
 const {case:x,record:r,order:o,chat:c,history:h}=result
 if(x)return [x.title,caseDetail(data,x,h),areaNames[x.domain]+' · Vorgang']
 if(o)return [o.title||o.text?.slice(0,100),orderDetail(data,o,result.evidence,h),'Aufträge']
 if(c)return [c.title,`<div class="stack">${meta([full(c.updatedAt?typeof c.updatedAt==='number'?new Date(c.updatedAt*1000).toISOString():c.updatedAt:c.checkedAt),c.messages+' Nachrichten'])}
  ${join((c.excerpts||[]).map(x=>`<article class="prose">${renderReport(x.text)}</article>`))||empty('Keine Schlussantwort gespeichert.')}
  ${link('codex://threads/'+c.id,'Originalchat öffnen')}${button('record','Als Notiz festhalten','report','outline')}</div>`,'Projektchat · letzte Auszüge']
 const related=[...data.cases,...data.backlog,...data.orders].filter(x=>x.id===r.caseId||x.id===r.orderId)
 return [r.title,`<div class="stack"><div class="buttons">${stateTag(r)}${dueTag(r)}${meta([r.responsible,full(r.at)])}</div>
 ${r.amount?`<div class="amount">${e(r.amount)} ${e(r.currency)}</div>`:''}
 <article class="prose">${renderReport(r.text)}</article>${r.source?`<p class="muted">Quelle · ${e(r.source)}</p>`:''}
 <div class="buttons">${button('edit','Bearbeiten','design','outline')}${button('order','Auftrag erteilen','plus','primary')}
 ${r.state!=='archive'?button('set-state','Archivieren','','plain',attr('value','archive')):''}</div>
 ${['goal','task'].includes(r.kind)||!active(r)?quickStates(r):''}
 ${related.length?card('Verknüpft',rows(related,'tiny')):''}<div class="details-group">${historyList(h)}</div></div>`,keys[r.kind]+' · '+areaNames[r.domain]]
}

export function searchBody(res,historical){
 const {sources,best}=res
 const parts=[]
 const [cases,orders,records,chats]=[res.cases,res.orders,res.records,res.chats].map(values=>values.filter(x=>x.id!==best?.id))
 if(best)parts.push(card('Bester Treffer',best.indexed!==undefined?chatRow(best):item(best,'tiny')))
 if(cases.length)parts.push(card('Vorgänge',rows(cases,'tiny')))
 if(records.length)parts.push(card('Einträge',rows(records,'tiny')))
 if(orders.length)parts.push(card('Aufträge',rows(orders,'tiny')))
 if(chats.length)parts.push(card('Projektchats',join(chats.map(chatRow))))
 if(sources.length)parts.push(card(historical?'Früherer Textbestand':'Quelltexte',join(sources.map(x=>{
  const target=x.url||'codex://threads/'+x.threadId
  return `<details><summary>${e(x.title)}</summary><div class="proof"><p class="preserve">${e(x.excerpt)}${x.truncated?' …':''}</p>${link(target,'Original öffnen')}</div></details>`
 })),'','details-group'))
 return parts.join('')||empty('Kein Treffer. Probiere einen kürzeren Begriff oder eine Vorgangsnummer.')
}
