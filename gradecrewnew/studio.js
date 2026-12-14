'use strict';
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
 return `<header><div class="wrap bar">${logo()}<nav aria-label="Hauptmenü">${n.map(([a,t,i])=>btn(a,`<span>${t}</span>`+(a==='review'&&pending?`<b class="count">${pending}</b>`:''),i,'navitem',a===active?'aria-current="page"':'')).join('')}</nav><div class="tools">${icon('search','Search','Suchen (⌘ K)')}${icon('inbox','Bell','Aktivitäten',pending?'alert':'')}<i class="divider"></i><button type="button" data-go="profile" class="profile" aria-label="Demoprofil und Testumgebung"><span class="avatar">ML</span><span class="who">Demo</span>${ic('ChevronDown',16)}</button></div></div></header>`
}
function footer(){return `<footer class="wrap"><span>${ic('Laptop',16)} ${offline?'Nur in diesem Tab':'Lokale Demo'} · Beispieldaten</span><div>${btn('access','GradeCrew öffnen','ExternalLink','textlink')}${btn('help','Hilfe','CircleHelp','textlink')}</div></footer>`}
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
 document.title=($('#content h1')?.textContent||'Übersicht')+' · GradeCrew';
 updateClock();if(top){if(loaded)$('#content').focus({preventScroll:true});window.scrollTo(0,0)}loaded=true;
}
function home(){
 const live=sorted().find(t=>t.stage==='live'),todo=sorted().filter(t=>t.stage==='review'&&left(t)).sort((a,b)=>left(b)-left(a))[0];
 const recent=sorted().filter(t=>t.stage!=='archive'&&t!==live&&t!==todo).slice(0,4);
 return `<section class="hero"><div><div class="date">${ic('CalendarDays',17)}${prettyDate(new Date(),{weekday:'long',year:'numeric'})}</div>
 <h1>Hallo, ${esc(db.display)}!<svg class="rays" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" aria-hidden="true"><path d="M7 15l4-11M17 21l13-10M21 31l12-1"/></svg></h1>
 <div class="actions">${btn('new','Neuer Test','Plus','btn primary')}${btn('scan','Arbeit scannen','ScanLine','btn white')}</div></div></section>
 ${live||todo?`<section class="focus"><h2>Heute im Blick</h2><div class="pair">${live?focusCard(live,true):''}${todo?focusCard(todo,false):''}</div></section>`:''}
 <section><div class="heading"><h2>Zuletzt bearbeitet</h2>${btn('tests','Alle Tests '+ic('ChevronRight',16),'','textlink')}</div><div class="panel rows">${rows(recent)}</div></section>`
}
function focusCard(t,running){
 const n=running?t.received:done(t),max=running?t.size:t.docs.length;
 return `<article class="focuscard ${running?'monitor':'grading'}"><div class="rowline">${tag(running?'live':'review',running?'Live':'Korrektur')}${running?`<span class="clock">${ic('Clock',17)}<strong data-timer="${t.id}">${timeText(remain(t))}</strong> ${t.pause!=null?'Pause':'übrig'}</span>`:`<span class="openleft">${left(t)} offen</span>`}</div>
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
 <section class="panel"><div class="filterrow"><label class="search">${ic('Search')}<input id="find" placeholder="Tests durchsuchen" type="search" aria-label="Tests durchsuchen" value="${esc(query)}"></label>${sel('room',[['','Alle Klassen'],...rooms()],room,'id="room"')}${sel('status',[['all','Alle Status'],['star','Favoriten'],...Object.entries(steps)],status,'id="status"')}</div>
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
 return head('Vorlagen','Wähle einen Ausgangspunkt für deinen Test.',newBtn(),['tests','Meine Tests'])+`<div class="tiles">${themes.map(([k,title,subject])=>`<button class="panel tile" data-go="template:${k}">${mark({subject})}<strong>${title}</strong><small>${subject} · ${templates()[k].length} Aufgaben · ${total({q:templates()[k]})} Punkte</small><span class="textlink">${ic('Copy',18)} Als Entwurf verwenden</span></button>`).join('')}</div>`
}
function accessPage(){
 return head('GradeCrew öffnen','Die Beispieldaten bleiben auf diesem Gerät. Externe Bereiche öffnen sich in einem eigenen Tab.','',['home','Übersicht'])+
 `<div class="pair"><section class="panel pad"><h2>Testumgebung</h2>${link(Stage+'/workspace.html?intent=login','Lehrkraft anmelden','KeyRound','Deine Tests, Klassen und Live-Ansicht')}${link(Stage+'/secure-student.html','Mit Testcode teilnehmen','GraduationCap')}${link(Stage+'/workspace.html?intent=register','Testkonto erstellen','UserRoundPlus')}${link(Stage+'/homepage/','Interaktive Aufgaben ansehen','MousePointerClick')}</section>
 <section class="panel pad"><h2>Werkzeuge auf Staging</h2>${link(Stage+'/wilma/workspace.html?scanPilot=1','Wilma & Handschrift','ScanLine','Aufsätze und Korrekturlabor')}${link(Stage+'/remy-labor/','Remy-Labor','Sparkles','Aufgabenentwicklung')}${link(Stage+'/lerngehirn/','Lerngehirn','Lightbulb')}${link(Stage+'/support.html','Hilfe & Kontakt','CircleHelp')}</section></div>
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
 <div class="split edit"><aside class="panel pad"><h2>Aufgaben</h2><div class="sidelist">${t.q.map((a,i)=>btn('pick:'+i,`<b>${i+1}</b><span>${kind[a.type]}</span><small>${money(a.pts)} P.</small>`,'','sidebtn',i===qno?'aria-current="true"':'')).join('')}</div>${btn('addq','Aufgabe','Plus','btn tint block')}</aside>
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
function updateClock(){for(let el of $$('[data-timer]')){const t=byId(el.dataset.timer);if(!t)continue;el.textContent=t.pause!=null?timeText(t.pause):remain(t)?timeText(remain(t)):'Zeit abgelaufen'}}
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
