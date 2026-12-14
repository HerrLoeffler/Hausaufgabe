(()=>{
'use strict';
if(hosted&&['test','template','firstGuide','preview','intent','mode','oobCode','apiKey','continueUrl'].some(k=>new URLSearchParams(location.search).has(k))){const u=new URL(location.href);u.pathname='/workspace.html';location.replace(u.href);return}
// Start the German demonstration in German and respect any earlier language selection.
function entry(path){
 const u=new URL(path,originNew);
 let preferred='';
 try{preferred=localStorage.getItem('gradecrew.uiLocale')||''}catch{}
 if(!preferred)u.searchParams.set('lang','de');
 return u.href
}
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)], shell=$('#shell'), dialog=$('#modal');
const esc=s=>String(s??'').replace(/[<>"'&]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
const ic=(k,size=20)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[k]||''}</svg>`;
const btn=(a,txt,i='',cls='btn',attrs='')=>`<button type="button" class="${cls}" data-go="${esc(a)}" ${attrs}>${i?ic(i,19):''}${txt}</button>`;
const icon=(a,i,title,extra='')=>btn(a,'',i,'icon '+extra,`aria-label="${esc(title)}" title="${esc(title)}"`);
const link=(url,txt,i,desc='')=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer" class="linkrow">${ic(i)}<span>${txt}${desc?`<small>${desc}</small>`:''}</span>${ic('ExternalLink',17)}</a>`;
const face=(n,w=68)=>`<img class="face" alt="" width="${w}" src="assets/${n}.webp">`;
const logo=()=>`<button type="button" data-go="home" class="brand"><img width="40" height="40" alt="" src="assets/brand-icon-v1.svg">GradeCrew</button>`;
const opts=(items,val)=>items.map(a=>{let [v,n]=Array.isArray(a)?a:[a,a];return `<option value="${esc(v)}"${v===val?' selected':''}>${esc(n)}</option>`}).join('');
const sel=(a,items,v,atts='')=>`<select name="${a}" aria-label="${esc(({subject:'Fach',group:'Klasse',type:'Aufgabenformat',status:'Status',room:'Klasse'})[a]||a)}" ${atts}>${opts(items,v)}</select>`;
const rooms=()=>db.classes.map(c=>[c.id,'Klasse '+c.name]);
const hint=t=>`<p class="muted hint">${t}</p>`;
const tag=(s,v=steps[s])=>`<span class="tag ${s}">${s==='live'?ic('Radio',16):s==='review'?ic('ClipboardCheck',15):''}${v}</span>`;
const mark=t=>{let [i,c]=subjects[t.subject]||subjects.Sonstiges;return `<span class="mark ${c}">${ic(i,22)}</span>`};
const label=t=>`Klasse ${esc(group(t)?.name||'–')} <b class="sep">·</b> ${esc(t.subject)}`;
const meta=t=>`${label(t)} <b class="sep">·</b> ${t.q.length} ${t.q.length===1?'Aufgabe':'Aufgaben'}`;
let view='home',id='',sub='',status='all',room='',query='',qno=0,docno=0,returnTo='',toastTimer,selFocus,oldTop=0,files=[],printMode=false,loaded=false;
function toast(text){clearTimeout(toastTimer);$('#message').textContent=text;$('#message').classList.add('show');toastTimer=setTimeout(()=>$('#message').classList.remove('show'),3500)}
function storeDb(text=''){
 try{localStorage.setItem(key,JSON.stringify(db));offline=false;if(text)toast(text)}
 catch{offline=true;toast('Nur in diesem Tab verfügbar. Der Browserspeicher ist voll oder gesperrt.')}
 const el=$('#saveState');if(el)el.textContent=offline?'Nur in diesem Tab':'Lokal gespeichert';
 return !offline;
}
function close(){if(dialog.open)dialog.close();dialog.innerHTML='';if(selFocus?.isConnected)selFocus.focus({preventScroll:true});selFocus=null}
function modal(title,content,cls=''){
 if(!dialog.open)selFocus=document.activeElement;
 dialog.className=cls;
 dialog.innerHTML=`<div class="dlgtitle"><h2 id="modalTitle">${title}</h2>${icon('close','X','Schließen')}</div><div class="dlgbody">${content}</div>`;
 if(!dialog.open)dialog.showModal();
 dialog.scrollTop=0;dialog.querySelector('[autofocus]')?.focus();
}
function ask(title,body,act,txt,cls='primary'){modal(title,`<p>${body}</p><div class="actions end">${btn('close','Abbrechen')}${btn(act,txt,'','btn '+cls)}</div>`)}
function dest(t){return ['draft','ready'].includes(t.stage)?'edit':t.stage==='review'?'review':t.stage==='live'?'live':'results'}
function route(v,r='',part=''){
 const next=[v,r,part].filter(Boolean).join('/');
 if(location.hash==='#'+next)render();else location.hash=next;
}
function more(t){return icon('more:'+t.id,'Ellipsis','Optionen für '+t.title)}
function navigation(){
 let active=({edit:'tests',results:'review',live:'home',room:'classes',library:'tests'})[view]||view;
 const n=[['home','Übersicht','LayoutDashboard'],['tests','Meine Tests','Files'],['classes','Klassen','UsersRound'],['review','Korrekturen','ClipboardCheck']];
 const pending=db.tests.filter(t=>t.stage==='review').reduce((s,t)=>s+left(t),0);
 return `<header><div class="wrap bar">${logo()}<nav aria-label="Hauptmenü">${n.map(([a,t,i])=>btn(a,`<span>${t}</span>`+(a==='review'&&pending?`<b class="count">${pending}</b>`:''),i,'navitem',a===active?'aria-current="page"':'')).join('')}</nav><div class="tools">${icon('search','Search','Suchen (⌘ K)')}<a class="sign" href="${esc(entry('/workspace.html?intent=login'))}">Anmelden</a><i class="divider"></i><button type="button" data-go="profile" class="profile" aria-label="Demoprofil und Testumgebung"><span class="avatar">${hosted?'AM':'ML'}</span><span class="who">Demo</span>${ic('ChevronDown',16)}</button></div></div></header>`
}
function footer(){return `<footer class="wrap"><span>${ic('Laptop',16)} ${offline?'Nur in diesem Tab':'Lokale Demo'} · Beispieldaten</span><div>${hosted?'<a href="/impressum.html">Impressum</a><a href="/datenschutz.html">Datenschutz</a>':''}${btn('access','GradeCrew öffnen','ExternalLink','textlink')}${btn('help','Hilfe','CircleHelp','textlink')}</div></footer>`}
function render(top=true){
 close();
 const parts=location.hash.slice(1).split('/');view=parts[0]||'home';id=parts[1]||'';sub=parts[2]||'';
 let t=byId(id);if(!['home','tests','classes','room','review','edit','preview','live','results','library','access'].includes(view))view='home';
 if(view==='room'&&!db.classes.find(g=>g.id===id))view='classes';
 if((['edit','preview','live','results'].includes(view)||view==='review'&&id)&&!t)view='tests';
 if(t&&['edit','live','review','results'].includes(view)&&dest(t)!==view)view=dest(t);
 if(view==='edit'&&t)qno=Math.min(Math.max(0,+sub||0),t.q.length-1);
 if(view==='preview')qno=Math.min(Math.max(0,+sub||0),t.q.length-1);
 if(view==='review'&&t){docno=t.docs.findIndex(d=>d.id===sub);if(docno<0)docno=Math.max(0,t.docs.findIndex(d=>!d.reviewed))}
 const page={home:home,tests:testsPage,classes:classesPage,room:roomPage,review:()=>id&&t?correction(t):reviewList(),edit:()=>editor(t),preview:()=>preview(t),live:()=>live(t),results:()=>results(t),library:templatesPage,access:accessPage}[view];
 document.body.className='page-'+view;const exam=view==='preview';
 shell.innerHTML=`${exam?'':navigation()}<main tabindex="-1" id="content" class="wrap">${page()}</main>${exam?'':footer()}`;
 const activeQuestion=$('.edit .sidebtn[aria-current]');
 if(activeQuestion){const list=activeQuestion.parentElement;if(list.scrollWidth>list.clientWidth)list.scrollLeft=activeQuestion.offsetLeft-(list.clientWidth-activeQuestion.offsetWidth)/2;if(list.scrollHeight>list.clientHeight)list.scrollTop=activeQuestion.offsetTop-(list.clientHeight-activeQuestion.offsetHeight)/2}
 document.title=($('#content h1')?.textContent||'Übersicht')+' · GradeCrew';
 updateClock();if(top){if(loaded)$('#content').focus({preventScroll:true});window.scrollTo(0,0)}loaded=true;
}
function home(){
 const live=sorted().find(t=>t.stage==='live'),todo=sorted().filter(t=>t.stage==='review'&&left(t)).sort((a,b)=>left(b)-left(a))[0];
 const recent=sorted().filter(t=>t.stage!=='archive'&&t!==live&&t!==todo).slice(0,4);
 return `<section class="hero"><div><div class="date">${ic('CalendarDays',17)}${prettyDate(new Date(),{weekday:'long',year:'numeric'})}</div>
 <h1>Hallo, ${esc(db.display)}!<svg class="rays" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" aria-hidden="true"><path d="M7 15l4-11M17 21l13-10M21 31l12-1"/></svg></h1>
 <div class="actions">${btn('new','Neuer Test','Plus','btn primary')}${btn('scan','Arbeit scannen','ScanLine','btn white')}</div></div><a class="studententry" href="${esc(entry('/secure-student.html'))}">${ic('GraduationCap',19)} Zum Test</a></section>
 ${live||todo?`<section class="focus"><div class="heading focustitle"><h2>Heute im Blick</h2>${btn('profile','Demo · Beispieldaten','Info','textlink demo')}</div><div class="pair">${live?focusCard(live,true):''}${todo?focusCard(todo,false):''}</div></section>`:''}
 <section><div class="heading"><h2>Zuletzt bearbeitet</h2>${btn('tests','Alle Tests '+ic('ChevronRight',16),'','textlink')}</div><div class="panel rows">${rows(recent)}</div></section>`
}
function focusCard(t,running){
 const n=running?t.received:done(t),max=running?t.size:t.docs.length;
 return `<article class="focuscard ${running?'monitor':'grading'}"><div class="rowline">${tag(running?'live':'review',running?'Live':'Korrektur')}${running?`<span class="clock">${ic('Clock',17)}<strong data-timer="${t.id}">${timeText(remain(t))}</strong><span data-time-label>${t.pause!=null?'Pause':'übrig'}</span></span>`:`<span class="openleft">${left(t)} offen</span>`}</div>
 <h3>${esc(t.title)}</h3><div class="muted">${label(t)}</div>
 <div class="rowline bottom"><div class="progress"><div><strong>${n}</strong> von ${max} ${running?'abgegeben':'korrigiert'}</div><div class="meter" role="progressbar" aria-label="${running?'Abgegeben':'Korrigiert'}" aria-valuenow="${n}" aria-valuemax="${max}"><i style="width:${100*n/Math.max(1,max)}%"></i></div></div>
 ${btn('open:'+t.id,running?'Live-Ansicht':'Weiter korrigieren',running?'Radio':'PenLine','btn compact')}</div></article>`
}
function rows(items){
 return items.length?items.map(t=>`<article class="testrow"><button class="titlecell" data-go="open:${t.id}">${mark(t)}<span><strong>${esc(t.title||'Ohne Titel')}</strong><small>${label(t)}</small></span></button><span class="qty">${t.q.length} ${t.q.length===1?'Aufgabe':'Aufgaben'}</span><span>${tag(t.stage)}</span><time>${dateAgo(t.updated)}</time>${icon('star:'+t.id,'Star',t.star?'Favorit entfernen':'Als Favorit markieren',t.star?'fav':'')}${more(t)}</article>`).join(''):`<div class="empty">${ic('Files',32)}<h3>Keine Tests gefunden</h3>${btn('resetfilters','Alle Tests zeigen','','textlink')}</div>`
}
function head(title,txt,actions='',back=''){return `${back?btn(back[0],back[1],'ChevronLeft','back'):''}<div class="pagehead"><div><h1>${esc(title)}</h1>${txt?`<p class="muted">${txt}</p>`:''}</div><div class="actions">${actions}</div></div>`}
const newBtn=()=>btn('new','Neuer Test','Plus','btn primary');
function testsPage(){
 const counts=filterTests(query,status,room);
 return `${head('Meine Tests','',btn('library','Vorlagen','LibraryBig')+newBtn())}
 <section class="panel"><div class="filterrow"><label class="search">${ic('Search')}<input id="find" placeholder="Tests durchsuchen" type="search" aria-label="Tests durchsuchen" value="${esc(query)}"></label>${sel('room',[['','Alle Klassen'],...rooms()],room,'id="room" aria-label="Nach Klasse filtern"')}${sel('status',[['all','Alle Tests'],['star','Favoriten'],...Object.entries(steps).map(([v,s])=>[v,({draft:'Entwürfe',archive:'Archiv'})[v]||s])],status,'id="status" aria-label="Nach Status filtern"')}</div>
 <div class="tabs">${[['all','Alle'],['draft','Entwürfe'],['ready','Bereit'],['live','Live'],['review','Korrektur'],['done','Beendet'],['star','Favoriten'],['archive','Archiv']].map(([k,v])=>btn('filter:'+k,v,'','tab',`aria-pressed="${status===k}"`)).join('')}</div>
 <div class="rows" id="tests">${rows(counts)}</div></section>`
}
function classesPage(){
 return head('Klassen','',btn('classnew','Klasse anlegen','Plus','btn primary'))+`<div class="tiles">${db.classes.map((c,i)=>{const a=db.tests.filter(t=>t.group===c.id&&t.stage!=='archive');return `<button class="panel tile" data-go="room:${c.id}"><span class="bigmark ${['iris','peach','sky','mint'][i%4]}">${esc(c.name)}</span><strong>Klasse ${esc(c.name)} ${ic('ChevronRight')}</strong><small>${c.size} Lernende · ${a.length} ${a.length===1?'Test':'Tests'}</small><div class="badges">${a.some(t=>t.stage==='live')?tag('live'):''}${a.find(t=>t.stage==='review')?tag('review',a.reduce((s,t)=>s+left(t),0)+' offen'):''}</div></button>`}).join('')}</div>`
}
function roomPage(){
 const g=db.classes.find(c=>c.id===id),arr=filterTests('','all',id);
 return head('Klasse '+g.name,g.size+' Lernende',btn('classnew:'+id,'Klasse bearbeiten','PenLine')+newBtn(),['classes','Klassen'])+`<div class="heading"><h2>Tests der Klasse</h2>${btn('archives:'+id,'Archiv','Archive','textlink')}</div><div class="panel rows">${arr.length?rows(arr):'<div class="empty">Noch keine Tests für diese Klasse.</div>'}</div><section><h2>Lernende</h2><div class="roster">${Array.from({length:g.size},(_,i)=>btn('person:'+i,'Person '+(i+1),'UserRound','btn')).join('')}</div></section>`
}
function reviewList(){
 const waiting=sorted().filter(t=>t.stage==='review'),finished=sorted().filter(t=>t.stage==='done');
 return head('Korrekturen',waiting.reduce((n,t)=>n+left(t),0)+' offene Arbeiten',btn('scan','Arbeit scannen','ScanLine','btn primary'))+(waiting.length?`<div class="pair">${waiting.map(t=>focusCard(t,false)).join('')}</div>`:`<div class="empty panel">${face('wilma',84)}<h3>Alles korrigiert</h3></div>`)+`<section><h2>Ergebnisse</h2><div class="panel rows">${finished.length?rows(finished):'<div class="empty">Hier erscheinen abgeschlossene Korrekturen.</div>'}</div></section>`
}
function templatesPage(){
 return head('Vorlagen','Wähle einen Ausgangspunkt für deinen Test.',newBtn(),['tests','Meine Tests'])+`<div class="tiles">${themes.map(([k,title,subject])=>`<button class="panel tile" data-go="template:${k}">${mark({subject})}<strong>${title}</strong><small>${subject} · ${templates()[k].length} ${templates()[k].length===1?'Aufgabe':'Aufgaben'} · ${total({q:templates()[k]})} Punkte</small><span class="textlink">${ic('Copy',18)} Als Entwurf verwenden</span></button>`).join('')}</div>`
}
function accessPage(){
 return head('GradeCrew öffnen','Die Beispieldaten bleiben auf diesem Gerät. Externe Bereiche öffnen sich in einem eigenen Tab.','',['home','Übersicht'])+
 `<div class="pair"><section class="panel pad"><h2>Testumgebung</h2>${link(entry('/workspace.html?intent=login'),'Lehrkraft anmelden','KeyRound','Deine Tests, Klassen und Live-Ansicht')}${link(entry('/secure-student.html'),'Mit Testcode teilnehmen','GraduationCap')}${link(entry('/workspace.html?intent=register'),'Testkonto erstellen','UserRoundPlus')}${link(Stage+'/homepage/','Interaktive Aufgaben ansehen','MousePointerClick')}</section>
 <section class="panel pad"><h2>Werkzeuge auf Staging</h2>${link(Stage+'/workspace.html','Staging öffnen','Laptop','Klassen, Live-Ansicht und Digitalisierung')}${link(Stage+'/wilma/workspace.html?scanPilot=1','Wilma & Handschrift','ScanLine','Aufsätze und Korrekturlabor')}${link(Stage+'/remy-labor/','Remy-Labor','Sparkles','Aufgabenentwicklung')}${link(Stage+'/lerngehirn/','Lerngehirn','Lightbulb')}${link(Stage+'/support.html','Hilfe & Kontakt','CircleHelp')}</section></div>
 <section class="panel pad"><h2>Schulversion</h2>${hint('Hier verlässt du die Demo. Änderungen unter gradecrew.de wirken sich auf echte Daten aus.')}${link(school+'/','GradeCrew.de','School','Öffentliche Startseite')}</section>`
}
const choice=(act,art,title,desc)=>btn(act,art+`<span><strong>${title}</strong><small>${desc}</small></span>`+ic('ChevronRight'),'','choice');
function newTest(){
 modal('Neuer Test',choice('manual',`<span class="mark iris">${ic('PenLine')}</span>`,'Selbst erstellen','Mit einer leeren Aufgabe beginnen')+choice('library',`<span class="mark sky">${ic('LibraryBig')}</span>`,'Vorlage verwenden','Fertige Aufgaben auswählen und anpassen')+choice('remy',face('remy',48),'Mit Remy erstellen','KI-Erstellung auf Staging öffnen')+choice('import',`<span class="mark mint">${ic('ClipboardPaste')}</span>`,'Aufgaben einfügen','Aus Word oder einer Textdatei übernehmen'))
}
function create(k='',paste=false){
 const tpl=themes.find(a=>a[0]===k);
 modal('Test vorbereiten',`<form id="create" class="stack"><label>Titel<input name="title" maxlength="120" placeholder="z. B. Dreisatz im Alltag" required autofocus value="${esc(tpl?.[1])}"></label>
 <div class="formrow"><label>Fach${sel('subject',Object.keys(subjects),tpl?.[2])}</label><label>Klasse${sel('group',rooms(),view==='room'?id:room)}</label></div>
 <label>Dauer in Minuten<input type="number" value="${k==='story'?45:30}" required name="time" min="1" max="240"></label>
 ${paste?'<label>Aufgaben<textarea required name="paste" maxlength="50000" rows="6" placeholder="Eine Aufgabe pro Absatz. Trenne Aufgaben mit einer Leerzeile."></textarea></label>':''}
 <input type="hidden" name="key" value="${esc(k)}"><p class="formerror" role="alert"></p><button class="btn primary">Im Editor öffnen</button></form>`)
}
function editor(t){
 const x=t.q[qno],format=x.type;
 const optLabel=({multi:'Antwortmöglichkeiten',single:'Antwortmöglichkeiten',drop:'Antwortmöglichkeiten',match:'Paare als Begriff | Auswahl',mark:'Text zum Markieren',order:'Gemischte Elemente',groups:'Begriffe zum Sortieren',images:'Bildfolge als Symbole',gap:'Text mit ___ für jede Lücke'})[format];
 return `<div class="rowline editorbar">${btn('tests','Meine Tests','ChevronLeft','back')}<small id="saveState">${offline?'Nur in diesem Tab':'Lokal gespeichert'}</small></div>
 ${head(t.title||'Ohne Titel',meta(t)+' · '+money(total(t))+' Punkte',icon('meta','Settings','Testdetails')+icon('print:'+id,'Printer','Drucken')+btn('preview:'+id,'Vorschau','Eye')+btn('ready','Bereitstellen','Check','btn primary'))}
 <div class="split edit"><aside class="panel pad"><h2>Aufgaben</h2><div class="sidelist">${t.q.map((a,i)=>btn('pick:'+i,`<b>${i+1}</b><span>${kind[a.type]}</span><small>${money(a.pts)} P.</small>`,'','sidebtn',`aria-label="Aufgabe ${i+1}, ${kind[a.type]}, ${money(a.pts)} P." ${i===qno?'aria-current="true"':''}`)).join('')}</div>${btn('addq','<span>Aufgabe</span>','Plus','btn tint block','aria-label="Aufgabe hinzufügen"')}</aside>
 <article class="panel pad stack"><div class="rowline"><h2>Aufgabe ${qno+1}</h2><div class="actions">${icon('up','ArrowUp','Nach oben')}${icon('down','ArrowDown','Nach unten')}${icon('dupq','Copy','Aufgabe duplizieren')}${t.q.length>1?icon('delq','Trash2','Aufgabe entfernen'):''}</div></div>
 <div class="formrow"><label>Aufgabenformat${sel('type',Object.entries(kind),format,'id="format"')}</label>
 <label>Punkte<input name="pts" id="pts" type="number" min=".5" step=".5" max="100" required value="${x.pts}"></label></div>
 <label>Aufgabenstellung<textarea data-edit="text" rows="3" maxlength="20000" placeholder="Was sollen die Lernenden tun?">${esc(x.text)}</textarea></label>
 ${optLabel?`<label>${optLabel}<textarea data-edit="options" maxlength="16000" rows="4" placeholder="Ein Eintrag pro Zeile">${esc(x.options)}</textarea></label>`:''}
 ${format==='number'?`<label>Einheit (optional)<input data-edit="unit" maxlength="30" value="${esc(x.unit)}" placeholder="z. B. cm"></label>`:''}
 ${format==='groups'?`<label>Kategorien, getrennt durch Kommas<input data-edit="labels" value="${esc(x.labels||'Gruppe A, Gruppe B')}"></label>`:''}
 ${format==='hotspot'?`<label>Aufgabenbild<input id="picture" type="file" accept="image/png,image/jpeg,image/webp"></label>${x.image?`<img class="thumb" src="${x.image}" alt="Aufgabenbild">`:''}`:''}
 <details ${x.material?'open':''}><summary>Begleittext zu dieser Aufgabe</summary><label>Material<textarea data-edit="material" rows="6" maxlength="50000">${esc(x.material)}</textarea></label></details>
 <div class="rowline"><small>Manuelle Bewertung · ${money(x.pts)} P.</small>${btn('assist','Mit Emmi prüfen','Sparkles','textlink')}</div></article></div>`
}
const examples={single:'Antwort A\nAntwort B\nAntwort C',multi:'Antwort A\nAntwort B\nAntwort C',drop:'Antwort A\nAntwort B',order:'Schritt C\nSchritt A\nSchritt B',gap:'Heute ___ die Sonne.',match:'Land A | Stadt B\nLand B | Stadt A',groups:'Apfel\nKartoffel\nBirne',mark:'Hier steht ein Beispielsatz.',images:'🌳\n🌱\n🌰'};
function questionUI(x,a,locked=false){
 const v=esc(a),ch=options(x);
 switch(x.type){
 case 'number':return `<label>Dein Ergebnis<div class="inline"><input name="response" type="text" inputmode="decimal" autocomplete="off" value="${v}" placeholder="Zahl eingeben">${esc(x.unit)}</div></label>`;
 case 'text':return `<label>Deine Antwort<textarea name="response" rows="8" maxlength="50000" placeholder="Schreibe hier …">${v}</textarea></label>`;
 case 'bool':case 'single':case 'multi':return `<div class="stack">${(x.type==='bool'?['Richtig','Falsch']:ch).map((ans,i)=>`<label class="option"><input type="${x.type==='multi'?'checkbox':'radio'}" name="select" value="${esc(ans)}" ${(x.type==='multi'?a?.includes(ans):a===ans)?'checked':''}>${esc(ans)}</label>`).join('')}</div>`;
 case 'drop':return sel('response',[['','Bitte auswählen'],...ch],a);
 case 'gap':return `<div class="inline blanks">${x.options.split('___').map((w,i)=>`${i?`<input data-many="${i-1}" aria-label="Lücke ${i}" value="${esc(a?.[i-1])}">`:''}${esc(w)}`).join('')}</div>`;
 case 'match':case 'groups':{const names=x.type==='match'?ch.map(s=>s.split('|')[1].trim()).sort():(x.labels||'Gruppe A, Gruppe B').split(',').map(s=>s.trim()).filter(Boolean);return `<div class="stack">${ch.map((w,i)=>`<label class="formrow">${esc(w.split('|')[0])}${sel(w.split('|')[0],[['','Auswählen'],...names],a?.[i],`data-many="${i}"`)}</label>`).join('')}</div>`}
 case 'order':case 'images':return `<div class="sequence">${(a||ch).map((s,i)=>`<div class="rowline option"><span><small>${i+1}.</small> ${esc(s)}</span><div class="inline">${icon('higher:'+i,'ArrowUp','Eintrag nach oben')}${icon('lower:'+i,'ArrowDown','Eintrag nach unten')}</div></div>`).join('')}${!a?btn('ordered','Reihenfolge übernehmen','Check','textlink'):''}</div>`;
 case 'mark':return `<div class="words">${x.options.trim().split(/\s+/).map((s,i)=>btn('tile:'+i,esc(s),'','word',`aria-pressed="${!!a?.includes(i)}"`)).join(' ')}</div>`;
 case 'grid':return `<div class="squares" aria-label="10 mal 10 Felder">${Array.from({length:100},(_,i)=>btn('tile:'+i,'','','square',`aria-label="Zeile ${1+Math.floor(i/10)}, Spalte ${i%10+1}" aria-pressed="${!!a?.includes(i)}"`)).join('')}</div>`;
 case 'plot':return `<div class="plot" aria-label="Koordinatensystem">${Array.from({length:81},(_,i)=>{let x=i%9-4,y=4-Math.floor(i/9);return btn('plot:'+i,`${!x||!y?`<small>${x||y}</small>`:''}`,'','point',`aria-pressed="${a?.[0]===x&&a?.[1]===y}" aria-label="${x} und ${y}"`)}).join('')}</div>`;
 case 'hotspot':return `<button type="button" class="spot" data-go="spot" aria-label="Punkt im Bild setzen"><img alt="Aufgabenbild" src="${x.image}">${a?`<i style="left:${a[0]}%;top:${a[1]}%"></i>`:''}</button><small>Tippen oder mit den Pfeiltasten markieren.</small>`;
 case 'scan':return `<label>Seiten hinzufügen<input id="responseFiles" type="file" accept="image/*" multiple></label>${(a||[]).map((url,i)=>`<img class="thumb" alt="Seite ${i+1}" src="${url}">`).join('')}`;
 }
}
const answers=t=>db.previews[t.id]??={};
function preview(t){
 if(!valid(t))return `<div class="empty panel"><h1>Aufgaben prüfen</h1>${hint('Bitte vervollständige Titel, Aufgaben, Zeit und Punkte.')}${btn('open:'+id,'Zurück zum Test','ChevronLeft','btn')}</div>`;
 const x=t.q[qno],data=answers(t),a=data[x.id];
 return `<div class="rowline examhead">${logo()}<span class="tag iris">Schülervorschau</span>${btn('open:'+id,'Vorschau beenden','X','textlink')}</div><div class="exam">
 ${head(t.title,`Übungsdurchlauf · ${money(total(t))} Punkte`)}
 <div class="qnav">${t.q.map((y,i)=>btn('goto:'+i,String(i+1),'','num '+(answered(y,data[y.id])?'marked':''),`aria-label="Aufgabe ${i+1}" ${i===qno?'aria-current="step"':''}`)).join('')}</div>
 <section class="panel pad stack"><div class="rowline"><strong>Aufgabe ${qno+1} von ${t.q.length}</strong><span class="tag">${money(x.pts)} P.</span></div>
 ${x.material?`<details class="material" open><summary>Begleittext</summary><p class="prose">${esc(x.material)}</p></details>`:''}<h2 class="quest">${esc(x.text)}</h2>
 <div id="answer">${questionUI(x,a)}</div><div class="between"><span id="saved"></span>${btn('clear','Antwort löschen','RotateCcw','textlink')}</div></section>
 <div class="rowline end"><div>${qno?btn('goto:'+(qno-1),'Zurück','ChevronLeft'):''}</div>${qno+1<t.q.length?btn('goto:'+(qno+1),'Weiter '+ic('ChevronRight',18),'','btn primary'):btn('handin','Vorschau abgeben','Send','btn primary')}</div></div>`
}
function addAnswer(a,repaint=false){
 const t=byId(id),x=t.q[qno];answers(t)[x.id]=a;
 const stored=storeDb();if(repaint){let k=document.activeElement?.dataset.go;$('#answer').innerHTML=questionUI(x,a);if(k)$$('#answer [data-go]').find(e=>e.dataset.go===k)?.focus({preventScroll:true})}
 $('.num[aria-current]')?.classList.toggle('marked',answered(x,a));$('#saved').innerHTML=`<small>${stored?'Lokal gespeichert':'Nur in diesem Tab'}</small>`;
}
function live(t){
 const n=t.received;
 return `${head(t.title,`${label(t)} · Testlauf auf diesem Gerät`,btn('extend','+5 Minuten','Clock')+btn('pause',t.pause!=null?'Fortsetzen':'Pausieren',t.pause!=null?'Play':'Pause')+btn('stop','Beenden','CircleStop','btn danger'),['home','Übersicht'])}
 <div class="panel pad liveboard"><div>${tag('live',t.pause!=null?'Pausiert':'Live')}<div class="bignum" data-timer="${t.id}">${timeText(remain(t))}</div><span class="muted">Restzeit</span></div>
 <div><small>Abgegeben</small><div class="bignum">${n} / ${t.size}</div><div class="meter"><i style="width:${100*n/t.size}%"></i></div></div><div>${btn('preview:'+t.id,'Als Schüler testen','GraduationCap','btn primary')}${hint('Abgabe in der lokalen Demo')}</div></div>
 <section><div class="heading"><h2>Klasse ${esc(group(t).name)}</h2>${btn('access','Echte Live-Ansicht','ExternalLink','textlink')}</div><div class="roster">${Array.from({length:t.size},(_,i)=>`<div class="person panel">${ic(i<n?'CircleCheck':i<t.started?'PenLine':'Clock')}<strong>Person ${i+1}</strong><small>${i<n?'Abgegeben':i<t.started?'In Arbeit':'Wartet'}</small></div>`).join('')}</div></section>`
}
function updateClock(){for(let el of $$('[data-timer]')){const t=byId(el.dataset.timer);if(!t)continue;const label=el.parentElement.querySelector('[data-time-label]');const value=remain(t);if(label)label.hidden=value===0;el.textContent=value?timeText(value):'Zeit abgelaufen'}}
function correction(t){
 let d=t.docs[docno];if(!d)return results(t);
 return `${head(t.title,`${label(t)} · ${done(t)} von ${t.docs.length} korrigiert`,btn('resultsview','Stand ansehen','ChartColumnIncreasing'),['review','Korrekturen'])}
 <div class="qnav">${t.docs.map((w,i)=>btn('doc:'+i,String(w.num),'','num '+(w.reviewed?'marked':''),`aria-label="Arbeit ${w.num}${w.reviewed?', korrigiert':''}" ${i===docno?'aria-current="true"':''}`)).join('')}</div>
 <div class="split marking"><article class="sheet pad stack"><div class="rowline"><h2>Arbeit ${d.num}</h2>${tag(d.reviewed?'done':'review',d.reviewed?'Korrigiert':'Offen')}</div>
 ${d.photos?d.photos.map((s,i)=>`<a href="${s}" download="Seite-${i+1}.jpg"><img class="scanphoto" alt="Seite ${i+1}" src="${s}"></a>`).join(''):t.q.map((x,i)=>`<div class="response"><details><summary>${t.q.length===1?'Aufgabenstellung':'Aufgabe '+(i+1)+' · '+kind[x.type]}</summary><p class="prose">${esc(x.text)}\n${esc(x.material)}</p></details>
 <p class="prose">${esc(resultText(x,d.answers[i]))}</p>${x.type==='scan'?(d.answers[i]||[]).map(src=>`<img class="scanphoto" alt="Schülerarbeit" src="${src}">`).join(''):''}${x.type==='hotspot'?questionUI(x,d.answers[i],true).replace('data-go="spot"','disabled'):''}</div>`).join('')}</article>
 <form id="score" class="panel pad stack"><div class="rowline"><h2>Bewertung</h2>${face('wilma',58)}</div>
 ${t.q.flatMap((x,i)=>rubric(t,i).map(([text,max],k)=>`<label class="scoreline">${esc(text)}<span class="inline"><input type="number" inputmode="decimal" data-score="${i}:${k}" step="0.5" required min="0" max="${max}" value="${esc(d.scores[i]?.[k])}" placeholder="–"> / ${money(max)}</span></label>`)).join('')}
 <div class="rowline"><strong>Gesamt</strong><strong id="points">${money(gradeSum(d))} / ${money(total(t))} P.</strong></div>
 <label>Rückmeldung<textarea id="feedback" rows="4" placeholder="Was ist gelungen? Was hilft als Nächstes?">${esc(d.note)}</textarea></label>
 <button class="btn primary">${ic('Check',18)} Speichern & weiter</button>${btn('wilma','Wilma auf Staging öffnen','ExternalLink','textlink')}</form></div>`
}
function resultPanel(t){
 const data=t.docs.filter(d=>d.reviewed),mean=data.length?money(data.reduce((s,d)=>s+gradeSum(d),0)/data.length):'–';
 return `<div class="panel pad"><div class="rowline"><div><small>Ø Punkte</small><h2 class="bignum">${mean} / ${money(total(t))}</h2></div><div><small>Bewertet</small><h2 class="bignum">${data.length} / ${t.docs.length}</h2></div></div>
 ${t.docs.map((d,i)=>`<div class="graderow"><span>Arbeit ${d.num}</span><div class="meter"><i style="width:${d.reviewed?100*gradeSum(d)/total(t):0}%"></i></div><strong>${d.reviewed?money(gradeSum(d))+' P.':'Offen'}</strong>${icon('read:'+i,'Eye','Arbeit '+d.num+' ansehen')}</div>`).join('')||hint('Zu diesem Test gibt es noch keine Abgaben.')}</div>`
}
function results(t){return head(t.title,meta(t),btn('clone:'+t.id,'Wiederverwenden','Copy','btn primary')+(t.docs.length?btn('export:'+t.id,'CSV','FileDown'):'')+more(t),t.stage==='archive'?['filter:archive','Archiv']:['tests','Meine Tests'])+resultPanel(t)}
function openMore(t){
 const a=t.stage==='archive';
 modal(esc(t.title||'Ohne Titel'),`<div class="stack">${hint(meta(t))}</div>`+
 btn('open:'+t.id,'Öffnen','Files','linkrow')+
 (t.stage==='ready'?btn('run:'+t.id,'Lokalen Testlauf starten','Play','linkrow'):'')+
 btn('preview:'+t.id,'Schülervorschau','Eye','linkrow')+
 btn('clone:'+t.id,'Als neuen Test verwenden','CopyPlus','linkrow')+
 btn('star:'+t.id,t.star?'Aus Favoriten entfernen':'Als Favorit markieren','Star','linkrow')+
 (hosted?btn('brief:'+t.id,'Mit Remy weiterarbeiten','Sparkles','linkrow'):'')+
 btn('print:'+t.id,'Drucken / PDF','Printer','linkrow')+
 (t.docs.length?btn('export:'+t.id,'Ergebnisse als CSV','FileDown','linkrow'):'')+
 (t.stage!=='live'?btn('archive:'+t.id,a?'Wiederherstellen':'Archivieren',a?'ArchiveRestore':'Archive','linkrow'):''))
}
function runTest(t){
 if(t.stage!=='ready'||!valid(t))return toast('Bitte den Test zuerst fertigstellen.');
 const size=group(t).size;
 Object.assign(t,{stage:'live',received:0,started:0,size,end:Date.now()+t.time*60000,pause:null});
 delete db.previews[t.id];stamp(t);storeDb('Lokaler Testlauf gestartet.');route('live',t.id)
}
function endTest(t){
 if(t.stage!=='live')return;
 // Only the seeded live test has simulated submissions. Keep every manually submitted number.
 if(t.code==='GC7A24')for(let num=1;num<=Math.min(16,t.received);num++)if(!t.docs.some(d=>d.num===num))t.docs.push({id:uid(),num,answers:['72',Array.from({length:35},(_,i)=>i),'60 €',num%2?'Der Preis ist gleich, weil beide Änderungen 20 % betragen.':'Aus 100 € werden 120 €. Davon ziehe ich 24 € ab. Das Ergebnis ist 96 €.','48'],scores:[],note:'',reviewed:false});
 t.docs.sort((a,b)=>a.num-b.num);
 t.stage=t.docs.length?'review':'done';stamp(t);storeDb('Testlauf beendet');route(dest(t),t.id)
}
function showSummary(t){
 const values=answers(t),open=t.q.filter(x=>!answered(x,values[x.id])).length;
 if(t.stage==='live'&&(t.pause!=null||remain(t)===0))return modal('Abgabe pausiert',`<p>Setze den Testlauf fort oder verlängere die Zeit. Deine Eingaben bleiben hier gespeichert.</p><div class="end">${btn('open:'+id,'Zur Live-Ansicht','','btn primary')}</div>`);
 ask('Vorschau abgeben?',`${open?`${open===1?(t.q.length===1?'Die Aufgabe ist noch offen.':`Eine von ${t.q.length} Aufgaben ist noch offen.`):`${open} von ${t.q.length} Aufgaben sind noch offen.`}`:'Du hast alle Aufgaben bearbeitet.'} ${t.stage==='live'?'Die Abgabe zählt im lokalen Testlauf.':'Du erhältst eine eigene Übungskopie zur Korrektur. Das Original bleibt erhalten.'} Es wird nichts an die Schule gesendet.`,'submitPreview','Jetzt abgeben')
}
function submitPreview(t){
 if(!db.previews[t.id])return;
 if(t.stage==='live'&&(t.pause!=null||!remain(t)||t.received>=t.size))return modal('Abgabe nicht möglich','<p>Prüfe Zeit, Pause und Anzahl der Plätze in der Live-Ansicht.</p>');
 const data=answers(t),d={id:uid(),num:1,scores:[],note:'',reviewed:false,answers:t.q.map(x=>data[x.id]??null)};
 if(t.stage==='live'){d.num=++t.received;t.started=Math.max(t.started,t.received);t.docs.push(d);stamp(t);delete db.previews[t.id];storeDb('Lokal abgegeben');return route('live',t.id)}
 const copy=stamp({...clone(t),id:uid(),title:t.title+' · Probelauf',stage:'review',star:false,size:1,received:1,docs:[d]});db.tests.unshift(copy);delete db.previews[t.id];storeDb('Eine Übungsabgabe ist angekommen');route('review',copy.id)
}
function scan(){
 files=[];modal('Arbeit scannen',`<form id="scan" class="stack">${hint('Fotografiere eine fiktive Arbeit oder wähle Bilder aus. Die Demo speichert sie im Browser. Verwende keine echten Schülerdaten.')}
 <label class="dropzone">${ic('ScanLine',26)}Fotos aufnehmen oder auswählen<input id="scanFiles" type="file" accept="image/*" multiple></label><div class="scanlist" id="scans"></div>
 <label>Titel<input name="title" value="Meine Papierarbeit" maxlength="100" required></label><div class="formrow"><label>Klasse${sel('group',rooms(),room)}</label><label>Fach${sel('subject',Object.keys(subjects),'Deutsch')}</label></div>
 <label>Maximale Punktzahl<input name="points" type="number" step=".5" min=".5" max="100" value="20" required></label>
 <div class="formerror" role="alert"></div><button id="submitScan" class="btn primary" disabled>Manuell korrigieren</button></form>
 ${link(Stage+'/wilma/workspace.html?scanPilot=1','Zur KI-Abschrift auf Staging','ScanText','Eigenes Testkonto erforderlich')}`)
}
function scans(){if(!$('#scans'))return;$('#scans').innerHTML=files.map((s,i)=>`<figure><img class="thumb" src="${s}" alt="Seite ${i+1}"><figcaption>Seite ${i+1}</figcaption>${icon('removephoto:'+i,'Trash2','Seite entfernen')}</figure>`).join('');$('#submitScan').disabled=!files.length}
async function encode(f){
 if(!/^image\/(jpeg|png|webp|heic|heif|avif)$/i.test(f.type)||f.size>18e6)throw Error('Bitte verwende ein Foto bis 18 MB.');
 const url=URL.createObjectURL(f);try{const image=new Image();image.src=url;await image.decode();
 const canvas=document.createElement('canvas'),s=Math.min(1,1500/Math.max(image.width,image.height));canvas.width=image.width*s;canvas.height=image.height*s;
 const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);return canvas.toDataURL('image/jpeg',.78)}finally{URL.revokeObjectURL(url)}
}
document.addEventListener('submit',ev=>{
 ev.preventDefault();const f=ev.target,field=Object.fromEntries(new FormData(f)),t=byId(id);
 if(f.querySelector('.formerror'))f.querySelector('.formerror').textContent='';
 if(field.title!==undefined&&!field.title.trim()){f.elements.namedItem('title').focus();return}
 if(f.id==='create'){
 const d=makeTest(field.title,field.subject,field.group,field.key,field.time);
 if(field.paste!=null){d.q=field.paste.trim().split(/\n\s*\n/).map(x=>q('text',x.trim()));if(d.q.length>60||d.q.some(x=>!x.text||x.text.length>20000))return f.querySelector('.formerror').textContent='Bitte 1 bis 60 Aufgaben mit je bis zu 20.000 Zeichen einfügen.'}
 db.tests.unshift(d);storeDb('Entwurf angelegt');route('edit',d.id);return}
 if(f.id==='scan'&&files.length){const d=makeTest(field.title,field.subject,field.group,'',45);d.q=[q('text','Papierarbeit',+field.points)];d.stage='review';d.docs=[{id:uid(),num:1,scores:[],answers:[],note:'',reviewed:false,photos:files.slice()}];d.received=1;db.tests.unshift(d);files=[];storeDb('Arbeit hinzugefügt');route('review',d.id);return}
 if(f.id==='class'){
 const name=field.name.trim();if(!name||db.classes.some(c=>c.id!==field.id&&c.name.toLowerCase()===name.toLowerCase()))return f.querySelector('.formerror').textContent='Bitte einen eindeutigen Klassennamen wählen.';
 let c=db.classes.find(r=>r.id===field.id);if(!c){c={id:uid()};db.classes.push(c)}Object.assign(c,{name,size:+field.size});storeDb('Klasse gespeichert');close();if(id===c.id)render();else route('room',c.id);return}
 if(f.id==='meta'){
 if(t.stage!=='draft'&&t.stage!=='ready')return;Object.assign(t,field,{time:+field.time,stage:'draft'});stamp(t);storeDb('Details gespeichert');render(false);return}
 if(f.id==='score'){
 const d=t.docs[docno];if(!d)return;
 d.note=field.note||$('#feedback').value;d.scores=[];$$('[data-score]').forEach(e=>{const [i,k]=e.dataset.score.split(':');(d.scores[i]??=[])[k]=Number(e.value)});d.reviewed=true;stamp(t);
 const next=t.docs.find(w=>!w.reviewed);if(!next)t.stage='done';storeDb('Bewertung lokal gespeichert');route(next?'review':'results',id,next?.id);return}
});
document.addEventListener('input',ev=>{
 const el=ev.target,t=byId(id);
 if(el.id==='find'){query=el.value;$('#tests').innerHTML=rows(filterTests(query,status,room));return}
 if(el.id==='quick'){$('.searchres').innerHTML=searchItems(el.value);return}
 if(view==='edit'&&el.hasAttribute('data-edit')){let x=t.q[qno];x[el.dataset.edit]=el.value;t.stage='draft';delete db.previews[id];stamp(t);storeDb();return}
 if(view==='preview'&&el.closest('#answer')){
 const x=t.q[qno];
 if(el.name==='response')addAnswer(el.value);
 if(el.name==='select')addAnswer(x.type==='multi'?$$('[name=select]:checked').map(i=>i.value):el.value);
 if(el.hasAttribute('data-many'))addAnswer($$('[data-many]').map(i=>i.value))
 }
 if(el.hasAttribute('data-score'))$('#points').textContent=money($$('[data-score]').reduce((s,e)=>s+Number(e.value),0))+' / '+money(total(t))+' P.';
});
document.addEventListener('change',async ev=>{
 const e=ev.target,t=byId(id);
 if(e.id==='room'||e.id==='status'){if(e.id==='room')room=e.value;else status=e.value;render(false);$('#'+e.id)?.focus();return}
 if(['scanFiles','responseFiles','picture'].includes(e.id)){
 const pics=Array.from(e.files);if(!pics.length)return;
 const error=$('#scan .formerror');if(error)error.textContent='';
 if(e.id==='scanFiles')$('#submitScan').disabled=true;
 e.disabled=true;
 try{if((e.id==='scanFiles'?files.length:0)+pics.length>8)throw Error('Pro Arbeit sind bis zu acht Seiten möglich.');
 const fresh=[];for(let p of pics)fresh.push(await encode(p));
 if(!e.isConnected)return;
 if(e.id==='scanFiles'){files.push(...fresh);scans()}else if(e.id==='picture'){t.q[qno].image=fresh[0];t.stage='draft';storeDb();render(false)}else addAnswer(fresh,true)
 }catch(err){const msg=err.message.startsWith('Bitte')||err.message.startsWith('Pro ')?err.message:'Bild nicht lesbar. Bitte ein JPG oder PNG auswählen.';if(error)error.textContent=msg;else toast(msg)}finally{e.value='';e.disabled=false;if(e.id==='scanFiles')scans()}return}
 if(view==='edit'&&(e.id==='format'||e.id==='pts')){const x=t.q[qno];if(e.id==='format'){x.type=e.value;x.options=examples[x.type]||'';delete x.unit;delete db.previews[id]}else{if(!e.checkValidity()){e.value=x.pts;return toast('Bitte 0,5 bis 100 Punkte in halben Schritten eingeben.')}x.pts=+e.value}
 t.stage='draft';stamp(t);storeDb();render(false)}
});
function searchItems(w){
 const list=filterTests(w,'search');return list.map(t=>btn('open:'+t.id,mark(t)+`<span>${esc(t.title)}<small>${label(t)} · ${steps[t.stage]}</small></span>${ic('ChevronRight',16)}`,'','linkrow')).join('')||'<p class="hint">Kein passender Test. Prüfe Titel, Fach oder Klasse.</p>'
}
function csv(t){
 const rows=[['Arbeit','Punkte','Maximum','Status','Feedback'],...t.docs.map(d=>[d.num,d.reviewed?money(gradeSum(d)):'',money(total(t)),d.reviewed?'Korrigiert':'Offen',d.note])];
 const out=rows.map(row=>row.map(field=>'"'+String(field).replace(/^[\s]*[=+@-]/,v=>"'"+v).replaceAll('"','""')+'"').join(';')).join('\r\n');
 const url=URL.createObjectURL(new Blob(['\uFEFF',out],{type:'text/csv;charset=utf-8'}));let a=document.createElement('a');a.href=url;a.download='GradeCrew-Ergebnisse.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)
}
function print(t){
 $('#paper').innerHTML=`<h1>${esc(t.title)}</h1><p>${label(t)} · ${money(total(t))} Punkte · ${t.time} Minuten</p><p>Name ______________________ &nbsp; Datum ___________</p>${t.q.map((x,i)=>`<section><h2>${i+1}. ${esc(x.text)} (${money(x.pts)} P.)</h2>${x.material?`<p>${esc(x.material)}</p>`:''}${['grid','plot','hotspot'].includes(x.type)?questionUI(x):`<p>${esc(x.type==='bool'?'□ Richtig     □ Falsch':(x.options||'').replaceAll('___','____________'))}</p><div class="lines"></div>`}</section>`).join('')}`;
 window.print()
}
window.addEventListener('afterprint',()=>$('#paper').innerHTML='');
function remyBrief(t){
 const grade=(group(t)?.name||'').match(/(?:^|\D)(1[0-3]|[1-9])(?=\D|$)/)?.[1]||'';
 const notes=t.q.map((x,i)=>[String(i+1)+'. '+kind[x.type]+' ('+money(x.pts)+' P.)',x.text,x.material?'Begleittext: '+x.material:'',x.options].filter(Boolean).join('\n')).join('\n\n');
 const brief={subject:t.subject,grade,topic:t.title,count:t.q.length,points:total(t),notes};
 const fits=notes.length<=6000&&brief.count<=100;
 modal('Mit Remy weiterarbeiten',face('remy',62)+'<strong>'+esc(t.title)+'</strong>'+hint('Aus deinem Entwurf wird ein Auftrag für das Testkonto. Prüfe ihn vor der Übernahme. Antworten, Namen aus der Klassenliste, Fotos und Bewertungen bleiben hier.')+
 '<label>Aufgaben und Begleittexte<textarea id="briefNotes" rows="6" maxlength="6000"></textarea></label><small id="briefCount"></small>'+
 hint('Bitte entferne persönliche Angaben. Erst wenn du später in Remy „Test erstellen“ wählst, startet die kostenpflichtige KI. Das Ergebnis kann vom Entwurf abweichen.')+
 btn('takebrief:'+t.id,'Zum Testkonto','ArrowRight','btn primary block',fits?'':'disabled')+'<p class="formerror" role="alert"></p>');
 const area=$('#briefNotes'),button=dialog.querySelector('[data-go^="takebrief:"]');
 area.value=notes;
 const check=()=>{const n=area.value.length;button.disabled=!area.value.trim()||n>6000||brief.count>100;$('#briefCount').textContent=brief.count>100?'Höchstens 100 Aufgaben möglich.':n+' / 6.000 Zeichen'+(n>6000?' · Bitte kürzen':'')};
 area.oninput=check;check();button.onclick=event=>{
  event.stopPropagation();check();if(button.disabled)return;
  try{sessionStorage.setItem('gc.new.remy.v1',JSON.stringify({...brief,notes:area.value,expires:Date.now()+900000}));location.assign(entry('/workspace.html?intent=login'))}
  catch{dialog.querySelector('.formerror').textContent='Übergabe nicht möglich. Kopiere den Text und öffne Remy über dein Testkonto.'}
 };
}
function act(code,el,e){
 let [a,b]=code.split(':'),t=byId(id),z=byId(b),x=t?.q[qno],i=Number(b);
 switch(a){
 case 'close':return close();
 case 'home':case 'tests':case 'classes':case 'library':case 'review':case 'access':case 'room':query='';status='all';room='';close();return route(a,b);
 case 'new':return newTest();
 case 'manual':return create();
 case 'template':return create(b);
 case 'import':return create('',true);
 case 'remy':return modal('Mit Remy erstellen',`${face('remy',85)}${hint('Die KI-Erstellung nutzt dein Testkonto auf Staging. Melde dich dort an und wähle „Neuer Test“. Ein KI-Aufruf kann Guthaben verbrauchen. Die Demo startet keinen Auftrag.')}${link(Stage+'/workspace.html?intent=login','Remy auf Staging öffnen','Sparkles')}`);
 case 'wilma':return modal('Wilma',hint('Öffne das Korrekturlabor mit deinem Staging-Konto. Die Übungsarbeit wird nicht übertragen.')+link(Stage+'/wilma/workspace.html?scanPilot=1','Korrekturlabor öffnen','ExternalLink'));
 case 'scan':return scan();
 case 'removephoto':files.splice(i,1);return scans();
 case 'brief':if(hosted&&z)return remyBrief(z);return;
 case 'more':return openMore(z);
 case 'open':close();return route(dest(z),z.id);
 case 'filter':case 'archives':case 'resetfilters':status=a==='filter'?b:a==='archives'?'archive':'all';if(a==='archives')room=b;if(a==='resetfilters')room='';query='';if(view!=='tests')return route('tests');render(false);return;
 case 'search':return modal('Tests suchen',`<label class="search">${ic('Search')}<input id="quick" type="search" autofocus placeholder="Titel, Klasse oder Fach" aria-label="Alle Tests durchsuchen"></label>${hint('Auch archivierte Tests werden durchsucht.')}<div class="searchres">${searchItems('')}</div>`);
 case 'inbox':return modal('Aktivitäten',sorted().filter(w=>['live','review'].includes(w.stage)).map(w=>btn('open:'+w.id,`${mark(w)}<span>${esc(w.title)}<small>${w.stage==='live'?w.received+' von '+w.size+' abgegeben':left(w)+' offene Korrekturen'}</small></span>`,'','linkrow')).join('')||hint('Keine offenen Aufgaben.'));
 case 'profile':return modal('Demoprofil',`<p>${esc(db.display)} · Lehrkraft</p>${hint('Du arbeitest mit fiktiven Daten. Deine Änderungen bleiben in diesem Browser.')}${btn('inbox','Aktivitäten','Bell','linkrow')}${btn('access','Anmelden & weitere Bereiche','ExternalLink','linkrow')}${btn('filter:archive','Archiv','Archive','linkrow')}${btn('help','Hilfe','CircleHelp','linkrow')}${btn('reset','Demo zurücksetzen','RotateCcw','linkrow dangerlink')}`);
 case 'help':return modal('GradeCrew ausprobieren',`${face('coco',72)}<p>Wähle „Neuer Test“ und eine Vorlage. In der Vorschau kannst du den Test selbst bearbeiten und abgeben. Die Probekopie findest du unter „Korrekturen“.</p><p>Mit ⌘ K oder Strg K findest du auch archivierte Tests. Im Profil kannst du alle lokalen Demodaten löschen.</p>${btn('access','Weitere Bereiche öffnen','ExternalLink','linkrow')}`);
 case 'reset':return ask('Demo zurücksetzen?','Alle lokalen Änderungen, Fotos, Abgaben und Entwürfe dieser Demo werden gelöscht und durch die Beispiele ersetzt.','resetgo','Zurücksetzen','danger');
 case 'resetgo':Object.assign(db,seed());files=[];try{localStorage.removeItem(key)}catch{}storeDb('Beispiele wiederhergestellt');close();return route('home');
 case 'star':z.star=!z.star;storeDb(z.star?'Favorit hinzugefügt':'Favorit entfernt');render(false);return;
 case 'archive':if(z.stage==='live')return;if(z.stage==='archive'){z.stage=z.was||'draft';stamp(z);storeDb('Wiederhergestellt');close();route('tests')}else{z.was=z.stage;z.stage='archive';storeDb('Ins Archiv verschoben');if(['results','review'].includes(view)){close();route('tests')}else render(false)}return;
 case 'clone':{let copy=makeTest(z.title+' – Kopie',z.subject,z.group,'',z.time);copy.q=clone(z.q);copy.rubric=z.rubric;db.tests.unshift(copy);storeDb('Kopie ohne Abgaben erstellt');close();return route('edit',copy.id)}
 case 'export':close();return csv(z);
 case 'print':close();return print(z);
 case 'classnew':{let c=db.classes.find(g=>g.id===b);return modal(c?'Klasse bearbeiten':'Klasse anlegen',`<form class="stack" id="class"><input type="hidden" name="id" value="${esc(c?.id)}"><label>Klassenname<input name="name" maxlength="30" value="${esc(c?.name)}" autofocus required placeholder="z. B. 7c"></label><label>Anzahl der Lernenden<input name="size" type="number" min="1" max="99" required value="${c?.size||24}"></label><div class="formerror" role="alert"></div><button class="btn primary">Speichern</button></form>`)}
 case 'person':{const list=db.tests.filter(t=>t.group===id&&t.docs.some(d=>d.num===i+1));return modal('Person '+(i+1),list.map(t=>{const d=t.docs.find(d=>d.num===i+1);return btn('open:'+t.id,`<span>${esc(t.title)}<small>${d.reviewed?money(gradeSum(d))+' von '+money(total(t))+' Punkten':'Korrektur offen'}</small></span>`,'FileText','linkrow')}).join('')||hint('Noch keine Abgabe in der Demo.'))}
 case 'meta':return modal('Testdetails',`<form id="meta" class="stack"><label>Titel<input name="title" maxlength="120" required autofocus value="${esc(t.title)}"></label><label>Fach${sel('subject',Object.keys(subjects),t.subject)}</label><label>Klasse${sel('group',rooms(),t.group)}</label><label>Zeit in Minuten<input type="number" required min="1" max="240" name="time" value="${t.time}"></label><button class="btn primary">Speichern</button></form>`);
 case 'addq':case 'up':case 'down':case 'dupq':case 'delq':{
 if(a==='delq'&&t.q.length>1)return ask('Aufgabe entfernen?','Die Aufgabe wird aus dem Entwurf entfernt.','delgo','Entfernen','danger');
 let k=qno;if(a==='addq'){t.q.push(q('text',''));k=t.q.length-1}
 if(a==='dupq')t.q.splice(++k,0,{...clone(x),id:uid()});
 if(a==='up'||a==='down'){k=qno+(a==='up'?-1:1);if(k<0||k>=t.q.length)return toast('Reihenfolge unverändert');[t.q[k],t.q[qno]]=[x,t.q[k]]}
 stamp(t);t.stage='draft';storeDb();return route('edit',id,k.toString())}
 case 'delgo':if(t.q.length>1)t.q.splice(qno,1);stamp(t);t.stage='draft';storeDb();close();return route('edit',id,String(Math.min(t.q.length-1,qno)));
 case 'pick':return route('edit',id,b);
 case 'assist':return modal('Entwurf prüfen',face('emmi',75)+hint('Lokale Prüfung von Pflichtfeldern, Aufgaben und Punkten. Für eine inhaltliche KI-Prüfung verwendest du den Staging-Editor.')+`<strong>${valid(t)?'Alle Pflichtfelder ausgefüllt.':'Noch unvollständig. Prüfe leere Texte, Bilder und Optionen.'}</strong>`+hint(meta(t)+' · '+money(total(t))+' Punkte')+link(Stage+'/workspace.html?intent=login','Emmi auf Staging öffnen','ExternalLink'));
 case 'ready':if(!valid(t))return modal('Test noch unvollständig',hint('Prüfe Aufgabenstellungen, Bilder und Punkte. Auswahlen brauchen mindestens zwei verschiedene Einträge, Lücken den Platzhalter ___ und Paare ein |.'));t.stage='ready';stamp(t);storeDb();return modal('Test ist bereit',hint('In der Demo kannst du einen lokalen Testlauf starten oder den Entwurf für später behalten. Der Test wird nicht veröffentlicht.')+btn('run:'+id,'Testlauf starten','Play','btn primary block')+(hosted?btn('brief:'+id,'Mit Remy weiterarbeiten','Sparkles','linkrow'):'')+btn('tests','Zur Testliste','Files','linkrow'));
 case 'run':close();return runTest(z);
 case 'pause':if(t.pause==null)t.pause=remain(t);else{t.end=Date.now()+t.pause*1000;t.pause=null}storeDb(t.pause==null?'Uhr läuft':'Uhr pausiert');return render(false);
 case 'extend':if(t.pause!=null)t.pause+=300;else t.end=Math.max(Date.now(),t.end)+300000;storeDb('Um 5 Minuten verlängert');return render(false);
 case 'stop':return ask('Testlauf beenden?',`${t.received} von ${t.size} Arbeiten sind eingegangen. Du kannst sie danach korrigieren.`,'endnow','Testlauf beenden','danger');
 case 'endnow':close();return endTest(t);
 case 'preview':if(!valid(z))return modal('Aufgabe vervollständigen',hint('Für die Vorschau braucht jede Aufgabe einen Text und die passenden Auswahlmöglichkeiten oder Bilder.'));close();return route('preview',b,'0');
 case 'goto':return route('preview',id,b);
 case 'clear':return addAnswer(null,true);
 case 'tile':{let arr=answers(t)[x.id]||[];return addAnswer(arr.includes(i)?arr.filter(n=>n!==i):[...arr,i],true)}
 case 'ordered':case 'higher':case 'lower':{const arr=answers(t)[x.id]||options(x);if(a!=='ordered'){const j=i+(a==='higher'?-1:1);if(j<0||j>=arr.length)return;[arr[i],arr[j]]=[arr[j],arr[i]]}return addAnswer(arr,true)}
 case 'plot':return addAnswer([i%9-4,4-Math.floor(i/9)],true);
 case 'spot':{const r=el.getBoundingClientRect();return addAnswer(e.detail===0?[50,50]:[Math.round((e.clientX-r.left)*100/r.width),Math.round((e.clientY-r.top)*100/r.height)],true)}
 case 'handin':return showSummary(t);
 case 'submitPreview':close();return submitPreview(t);
 case 'doc':return route('review',id,t.docs[i].id);
 case 'resultsview':return modal('Korrekturstand',resultPanel(t),'wide');
 case 'read':{let d=t.docs[i];return modal('Arbeit '+d.num,`<p>${d.reviewed?money(gradeSum(d))+' / '+money(total(t))+' Punkte':'Noch nicht bewertet'}</p>${d.photos?d.photos.map((v,j)=>`<img class="scanphoto" alt="Seite ${j+1}" src="${v}">`).join(''):t.q.map((x,k)=>`<p class="prose"><strong>${esc(x.text)}</strong>\n${esc(resultText(x,d.answers[k]))}</p>`).join('')}<p class="prose">${esc(d.note)}</p>${t.stage==='review'?btn('doc:'+i,'Zur Arbeit','PenLine','btn primary'):''}`,'wide')}
 }
}
document.addEventListener('click',e=>{const el=e.target.closest('[data-go]');if(!el||el.disabled)return;e.preventDefault();act(el.dataset.go,el,e)});
dialog.addEventListener('cancel',e=>{e.preventDefault();close()});
dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}});
document.addEventListener('keydown',e=>{
 if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'&&view!=='preview'&&!dialog.open){e.preventDefault();act('search')}
 if(e.target.matches('#answer .spot')&&e.key.startsWith('Arrow')){e.preventDefault();let t=byId(id),a=answers(t)[t.q[qno].id]||[50,50],i=['ArrowLeft','ArrowRight'].includes(e.key)?0:1;a[i]=Math.max(0,Math.min(100,a[i]+(['ArrowLeft','ArrowUp'].includes(e.key)?-1:1)));addAnswer(a,true)}
});
window.addEventListener('hashchange',()=>render());
storeDb();render();setInterval(updateClock,1000);
})();
