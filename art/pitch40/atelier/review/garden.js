// Responses never leave this tab and are not part of a notes export.
function railMode(writing){
 by('live').hidden=writing;by('notes').hidden=!writing;
 by('tryMode').setAttribute('aria-pressed',String(!writing));
 by('noteMode').setAttribute('aria-pressed',String(writing))
}
by('noteMode').onclick=()=>railMode(true);
by('tryMode').onclick=()=>railMode(false);
if(notes.length||zooms.some(z=>z.z>1))railMode(true);
const taskNames=['Wortarten','Pflanzplan','Wasserbedarf'];
const taskTitles=['Markiere Verben und Adjektive.','Wo wachsen die Pflanzen?','Reicht das Wasser?'];
const taskScenes=[7,8,9];
const symbols=['bee','sunflower','can'];
const sentence=['Die','kleine','Biene','fliegt','und','sammelt','süßen','Nektar'];
const keyWords=[0,2,0,1,0,1,2,0],keyPlants=['2|3','5|1'];
const garden=by('exercise'),stages=['workbook','submitPage','assessment','finish'];
const pages=['words','plants','water'];
const half=n=>n.toLocaleString('de-DE',{maximumFractionDigits:1});
const totalPoints=nums=>half(nums.reduce((a,b)=>a+b,0));
const toWords=xs=>xs.length?xs.join(', '):'–';
const marked=(ans,c)=>toWords(sentence.filter((w,i)=>ans[i]===c));
function emptyWork(){return {words:sentence.map(()=>0),plants:[null,null],vote:null,text:''}}
let work=emptyWork(),paint=0,plant=-1,page=0,judged=null,teacher=null,approved=false,filmCase=false;
function picture(n){return '<svg class="picture" aria-hidden="true"><use href="#'+n+'"/></svg>'}
const tasks=taskNames.map((name,i)=>{
 const b=action('taskLink',name+' ab '+clock(cuts[taskScenes[i]],true)+' ausprobieren',()=>enter(i,true));
 b.innerHTML=picture(symbols[i]);
 const l=node('span','',name);l.append(node('small'));
 b.append(l,node('span','chevron','›'));by('links').append(b);return b
});
function selected(buttons,on){
 [...buttons].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===on)))
}
function touched(i){
 return [work.words.some(Boolean),work.plants.some(Boolean),work.vote!==null||work.text.trim()!==''][i]
}
function cueTask(s){
 const i=taskScenes.indexOf(s),f=s===11;
 by('now').hidden=i<0&&!f;
 by('now').textContent=judged?'Auswertung':f?'Selbst bewerten':'Selbst lösen';
 by('now').title=f?'Die Antwort im Film selbst bewerten':'An dieser Stelle mitmachen';
 tasks.forEach((b,j)=>b.classList.toggle('here',j===i))
}
function summary(){
 tasks.forEach((b,i)=>{
  b.querySelector('small').textContent=clock(cuts[taskScenes[i]],true)+(approved?' · Bestätigt':judged?' · Auswertung':touched(i)?' · Bearbeitet':' · Ausprobieren');
 });
 by('begin').textContent=approved?'Ergebnis ansehen':judged?'Bewertung fortsetzen':taskNames.some((_,i)=>touched(i))?'Lerncheck fortsetzen':'Alle drei Aufgaben starten';
 by('invitation').textContent=approved?'Deine Bewertung ist bestätigt. Im Ergebnis kannst du eine neue Runde beginnen.':judged?'Deine Antworten sind abgegeben. Prüfe Wilmas Vorschlag und entscheide als Lehrkraft.':'Wähle eine Szene zum Ausprobieren oder löse alle drei Aufgaben am Stück.';
 cueTask(active)
}
function showStage(i,title,line,note){
 stages.forEach((id,j)=>by(id).hidden=i!==j);
 by('taskHeader').textContent=title;by('stepName').textContent=line;by('state').textContent=note;
 if(!garden.open)garden.showModal();
 garden.scrollTop=0;by('taskHeader').focus({preventScroll:true})
}
function enter(i,fromLink=false){
 video.pause();
 if(fromLink&&active!==taskScenes[i])seek(cuts[taskScenes[i]],true);
 if(approved)return result();
 if(judged)return grading();
 task(i)
}
function task(i){
 page=i;pages.forEach((id,j)=>by(id).hidden=i!==j);
 selected(by('progress').children,i);
 by('nextTask').textContent=i===2?'Zur Abgabe':'Weiter';
 showStage(0,taskTitles[i],'Schulgarten · Aufgabe '+(i+1)+' / 3','Rückmeldung nach der Abgabe');
 renderTask();summary()
}
function replay(){
 work=emptyWork();paint=0;plant=-1;judged=teacher=null;approved=filmCase=false;page=0;by('reason').value='';
 task(0)
}
by('begin').onclick=()=>{const next=taskNames.findIndex((_,i)=>!touched(i));enter(next===-1?page:next)};
by('now').onclick=()=>{
 if(!judged&&active===11){
  video.pause();
  if(taskNames.some((_,i)=>touched(i))&&!confirm('Für die Filmszene werden deine bisherigen Eingaben durch die Antworten im Film ersetzt. Fortfahren?'))return;
  work={words:[...keyWords],plants:[...keyPlants],vote:'Nein',text:''};filmCase=true;
  submitAnswers();return
 }
 enter(Math.max(0,taskScenes.indexOf(active)))
};
by('leave').onclick=()=>garden.close();
by('resume').onclick=()=>{garden.close();loop=-1;by('loop').setAttribute('aria-pressed','false');play()};
by('newRound').onclick=replay;
[...by('progress').children].forEach((b,i)=>b.onclick=()=>task(i));
by('nextTask').onclick=()=>page===2?reviewAnswers():task(page+1);
by('resetPage').onclick=()=>{
 if(page===0){work.words.fill(0);paint=0}
 if(page===1){work.plants.fill(null);plant=-1}
 if(page===2){work.vote=null;work.text='';by('reason').value=''}
 renderTask();summary()
};
const wordBtns=sentence.map((word,i)=>{
 const b=action('word',word,()=>{
  if(paint===0){by('paintHint').textContent='Wähle erst eine Farbe, dann das Wort.';by('paints').firstElementChild.focus();return}
  work.words[i]=work.words[i]===paint?0:paint;renderTask();summary()
 });
 b.textContent=word+(i===sentence.length-1?'.':'');by('sentence').append(b);return b
});
[...by('paints').children].forEach((b,i)=>b.onclick=()=>{paint=i+1;renderTask()});
[...by('seeds').children].forEach((b,i)=>b.onclick=()=>{plant=i;renderTask()});
[...by('choice').children].forEach((b,i)=>b.onclick=()=>{work.vote=['Ja','Nein'][i];renderTask();summary()});
by('reason').oninput=e=>{work.text=e.target.value;summary()};
for(let i=0;i<6;i++)by('beds').append(node('span','','4 L'));
const cells=[];
for(let y=4;y>=0;y--){
 by('plot').append(node('span','axis',String(y)));
 for(let x=0;x<=6;x++){
  const position=x+'|'+y;
  const b=action('cell','('+position+')',()=>{
   if(plant<0){by('plantHint').textContent='Wähle erst die Sonnenblume oder Erdbeere.';by('seeds').firstElementChild.focus();return}
   work.plants[plant]=position;renderTask();summary()
  });
  b.dataset.position=position;
  b.classList.toggle('outsideX',x===0||x===6);b.classList.toggle('outsideY',y===0||y===4);
  b.style.setProperty('--x0',x===0?'50%':'0');b.style.setProperty('--x1',x===6?'50%':'0');
  b.style.setProperty('--y0',y===4?'50%':'0');b.style.setProperty('--y1',y===0?'50%':'0');
  by('plot').append(b);cells.push(b)
 }
}
by('plot').append(node('span','axis'));for(let x=0;x<=6;x++)by('plot').append(node('span','axis',String(x)));
function renderTask(){
 if(page===0){
  selected(by('paints').children,paint-1);
  by('paintHint').textContent=['Wähle zuerst Orange oder Blau.','Orange für Verben','Blau für Adjektive'][paint];
  wordBtns.forEach((b,i)=>{
   b.dataset.color=work.words[i];b.setAttribute('aria-pressed',String(!!work.words[i]));
   b.setAttribute('aria-label',sentence[i]+' · '+['unmarkiert','Verb','Adjektiv'][work.words[i]])
  })
 }else if(page===1){
  selected(by('seeds').children,plant);
  by('plantHint').textContent=plant<0?'Wähle zuerst A oder B.':'Dein Plan · A '+(work.plants[0]||'–')+'    B '+(work.plants[1]||'–');
  cells.forEach(b=>{
   const at=b.dataset.position,letters=['A','B'].filter((_,i)=>work.plants[i]===at),entry=letters.join('');
   if(entry===b.dataset.letters)return;
   b.dataset.letters=entry;
   b.innerHTML=letters.map(l=>'<span class="seed '+(l==='A'?'blue':'orange')+'">'+picture(l==='A'?'sunflower':'berry')+l+'</span>').join('');
   b.setAttribute('aria-label','('+at+')'+(entry?' · '+letters.join(' und '):''));b.setAttribute('aria-pressed',String(!!entry))
  })
 }else{
  selected(by('choice').children,['Ja','Nein'].indexOf(work.vote));
  by('reason').value=work.text
 }
}
function decision(){
 if(work.vote!==null)return work.vote;
 return /^nein\b/i.test(work.text.trim())?'Nein':/^ja\b/i.test(work.text.trim())?'Ja':null
}
function answers(){
 return ['Verben · '+marked(work.words,1)+'\nAdjektive · '+marked(work.words,2),
  'A · '+(work.plants[0]||'–')+'     B · '+(work.plants[1]||'–'),
  (work.vote?work.vote+'. ':decision()?'':'Keine Entscheidung. ')+work.text.trim()]
}
function reviewAnswers(){
 const overview=by('overview');overview.replaceChildren();
 answers().forEach((v,i)=>{
  const row=action('checkRow',taskNames[i]+' ändern',()=>task(i));
  row.append(node('b','',taskNames[i]),node('span','',v),node('small','','Ändern'));
  overview.append(row)
 });
 showStage(1,'Alles bereit?','Vor der Abgabe','Auch leere Antworten sind erlaubt.')
}
by('goBack').onclick=()=>task(page);
function assess(text){
 const w=text.toLowerCase().normalize('NFC').trim().replace(/^(?:ja|nein)\b[.,!?: –-]*/,'')
  .replace(/vierundzwanzig/g,'24').replace(/\bvier\b/g,'4').replace(/\bsechs\b/g,'6')
  .replace(/(\d)l(iter)?\b/g,'$1 liter').replace(/\bmal\b/g,'×').replace(/\s+/g,' ').trim();
 // A conservative hint, never a semantic judgment. The teacher decides.
 const objection=/\b(nicht|kein(?:e|en)?) (?:nur )?24\b|\b24\s*(?:l(?:iter)?)?\s*(?:sind|ist) (?:zu viel|falsch)|\b24\s*(?:l(?:iter)?)?\s*<\s*20|\b20\s*(?:l(?:iter)?)?\s*>\s*24/.test(w);
 const required=/\b(?:6\s*[x·*×⋅]\s*4|4\s*[x·*×⋅]\s*6)\s*(?:=|ergibt|sind|ist)\s*24\b/.test(w)
  ||/^(?:24\s*(?:l|liter)?)[.!]?$/.test(w)
  ||/\b(?:brauch\w*|benötig\w*|insgesamt|bedarfs?|nötig)\b[^0-9]{0,20}24(?:\s*(?:l|liter)\b|[.!,?]|$)/.test(w)
  ||/\b24\s*(?:l(?:iter)?)?\s*(?:werd\w*|brauch\w*|benötig\w*|>|sind (?:mehr|nötig))/.test(w)
  ||/\b20\s*(?:l(?:iter)?)?\s*<\s*24\b/.test(w);
 const missing=/\b4\s*(?:l(?:iter)?)?\s*(?:fehlen|zu wenig)\b|\bfehl\w*\s+(?:noch )?4(?:\s*(?:l|liter)\b|[.!,?]|$)|\b24\s*-\s*20\s*=\s*4\b/.test(w);
 if(objection)return {point:0,text:'Die Begründung ist nicht eindeutig. Bitte selbst prüfen.'};
 if(missing||required)return {point:1,text:(missing?'Die fehlenden 4 Liter':'Der Bedarf von 24 Litern')+' wurde'+(missing?'n':'')+' erkannt. Bitte den Zusammenhang prüfen.'};
 return {point:0,text:w?'Kein sicherer Treffer für die Begründung. Bitte selbst prüfen.':'Die Begründung fehlt.'}
}
function submitAnswers(defer=false){
 if(judged)return;
 const reason=assess(work.text);
 const marks=work.words.reduce((sum,c,i)=>sum+(c===0?0:c===keyWords[i] ? .5 : -.5),0);
 const points=work.plants.reduce((sum,p,i)=>sum+Number(p===keyPlants[i]),0);
 judged=[Math.max(marks,0),points,(decision()==='Nein'?1:0)+reason.point];teacher=[...judged];
 if(defer!==true)grading();summary()
}
by('submitWork').onclick=submitAnswers;
function grading(){
 const reason=assess(work.text);
 by('auto').textContent='Wilmas Vorschlag · '+totalPoints(judged)+' von 6 Punkten';
 const results=by('results');results.replaceChildren();
 const model=['Verben sind „fliegt“ und „sammelt“. Adjektive sind „kleine“ und „süßen“.','Die Sonnenblume gehört auf (2 | 3), die Erdbeere auf (5 | 1).',
  (decision()==='Nein'?'Die Entscheidung stimmt. ':decision()===null?'Keine Entscheidung. ':'Die Entscheidung stimmt nicht. ')+reason.text+' 6 × 4 = 24 Liter. Es fehlen 4 Liter.'];
 answers().forEach((text,i)=>{
  const row=node('section','assessmentRow'),title=node('h3','',taskNames[i]),lab=node('label','',approved?'Bestätigt':'Deine Punkte');
  row.append(title,node('p','given',text),node('p','feedback',model[i]));
  const score=node('div','score');
  const sel=node('select');sel.id='teacher'+i;lab.htmlFor=sel.id;sel.setAttribute('aria-label','Punkte für '+taskNames[i]);
  for(let n=0;n<=2;n+=.5){const o=node('option','',half(n)+' / 2');o.value=n;sel.append(o)}
  sel.value=String(teacher[i]);sel.disabled=approved;
  sel.onchange=()=>{teacher[i]=Number(sel.value);updateTotal()};
  score.append(node('span','','Vorschlag · '+half(judged[i])+' / 2'),lab,sel);row.append(score);results.append(row)
 });
 function updateTotal(){by('teacherTotal').textContent='Deine Wertung · '+totalPoints(teacher)+' / 6'}
 updateTotal();by('approve').textContent=approved?'Zum Ergebnis':'Bewertung bestätigen';
 showStage(2,approved?'Deine Wertung':'Du entscheidest.',(filmCase?'Filmszene':'Lerncheck')+' · Lehrkraft',approved?'Bestätigt':'Noch nicht bestätigt')
}
by('approve').onclick=()=>{if(!judged)return;approved=true;result();summary()};
by('seeResults').onclick=grading;
function result(){
 const totals=totalPoints(teacher),changed=teacher.filter((v,i)=>v!==judged[i]).length;
 by('finalScore').textContent=totals+' von 6 Punkten';
 by('finalLine').textContent=changed===0?'Du hast Wilmas Vorschlag bestätigt.':'Du hast '+(changed===1?'eine Wertung':changed+' Wertungen')+' angepasst und die Punkte bestätigt.';
 showStage(3,'Die Runde ist abgeschlossen.',filmCase?'Bewertung der Filmszene':'Dein Lerncheck','Nur in dieser Vorschau')
}
summary();
