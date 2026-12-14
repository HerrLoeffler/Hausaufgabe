// Supplemental navigation only. Existing owner-scoped data, original buttons and routes remain authoritative.
(()=>{
 const host=document.getElementById('dashboardView'),filters=document.getElementById('quizFilter');
 if(!host||!filters||!['gradecrewnew.web.app','gradecrewnew.firebaseapp.com'].includes(location.hostname))return;
 const panel=document.createElement('section');
 panel.id='gcNewDay';
 panel.setAttribute('aria-label','Überblick im Testkonto');
 panel.innerHTML=`<div class="gcDayTitle"><span>GradeCrew · Testkonto</span><strong>Dein Unterricht</strong></div><div class="gcShortcuts"></div><div class="gcDest"><a href="/">Zur Demo</a><a href="https://gradecrew-staging-2026.web.app/workspace.html" target="_blank" rel="noopener noreferrer">Klassen &amp; Live auf Staging</a><a href="https://gradecrew-staging-2026.web.app/wilma/workspace.html?scanPilot=1" target="_blank" rel="noopener noreferrer">Wilma &amp; Scan</a></div>`;
 let controls=panel.querySelector('.gcShortcuts');
 const list=[['all','Alle Tests'],['draft','Entwürfe'],['published','Veröffentlicht'],['ended','Beendet'],['favorites','Favoriten'],['archived','Archiv']];
 const counters=['draft','published','ended'].map(k=>document.getElementById(k+'QuizCount')).filter(Boolean);
 const sync=()=>{
  for(const chip of controls.children){
   chip.setAttribute('aria-pressed',String(chip.value===filters.value));
   const source=counters.find(c=>c.id===chip.value+'QuizCount');
   const n=source?.textContent?.trim()||'';
   let badge=chip.querySelector('.gcCount');
   if(!/^\d+$/.test(n)){badge?.remove();continue}
   if(!badge){badge=document.createElement('span');badge.className='gcCount';chip.append(badge)}
   if(badge.textContent!==n)badge.textContent=n;
  }
 };
 for(let [value,label] of list){
  if(![...filters.options].some(o=>o.value===value))continue;
  const chip=document.createElement('button');chip.type='button';chip.value=value;chip.textContent=label;
  chip.addEventListener('click',()=>{if(filters.disabled||host.classList.contains('hidden')||host.closest('[inert]'))return;filters.value=value;filters.dispatchEvent(new Event('change',{bubbles:true}));sync()});controls.append(chip)
 }
 filters.addEventListener('change',sync);
 const observer=new MutationObserver(sync);
 for(const el of [...counters,document.getElementById('quizList')])if(el)observer.observe(el,{childList:true,characterData:true,subtree:el.id!=='quizList'});
 host.prepend(panel);sync();
 const key='gc.new.remy.v1';
 let data;
 try{data=JSON.parse(sessionStorage.getItem(key))}catch{return}
 if(!data||!Number.isFinite(data.expires)||data.expires<=Date.now()||!['topic','subject','grade','notes'].every(k=>typeof data[k]==='string')||data.notes.length>6000||!data.notes.trim()||!Number.isInteger(data.count)||data.count<1||data.count>100||!Number.isFinite(data.points)||data.points<=0)return;
 const note=document.createElement('section');note.id='gcRemyBrief';
 note.innerHTML='<div><strong></strong><p>Auftrag aus der Demo · Keine KI gestartet</p></div><button type="button">In Remy prüfen</button><button type="button">Verwerfen</button>';
 note.querySelector('strong').textContent=data.topic+' · '+data.subject;
 const [apply,discard]=note.querySelectorAll('button');
 const clear=()=>{try{sessionStorage.removeItem(key)}catch{}note.remove();data=null};
 const get=id=>document.getElementById(id);
 discard.onclick=clear;host.prepend(note);
 document.addEventListener('gradecrew:signed-out',()=>{if(!host.classList.contains('hidden'))clear()});
 setTimeout(clear,Math.min(900000,data.expires-Date.now()));
 apply.onclick=()=>{
  if(!data||Date.now()>=data.expires)return clear();
  if(host.classList.contains('hidden')||host.closest('[inert]'))return;
  const fields={aiTopic:'topic',aiSubject:'subject',aiGrade:'grade',aiCount:'count',aiPoints:'points',aiCustomNotes:'notes'};
  if(!Object.keys(fields).every(id=>get(id))||!get('newQuizBtn')||!get('createAiBtn'))return;
  get('newQuizBtn').click();
  if(!get('createView')||get('createView').classList.contains('hidden'))return;
  get('createAiBtn').click();
  if(!get('aiView')||get('aiView').classList.contains('hidden'))return;
  for(const [id,k] of Object.entries(fields)){
   const field=get(id);field.value=String(data[k]);field.dispatchEvent(new Event('input',{bubbles:true}));field.dispatchEvent(new Event('change',{bubbles:true}));
  }
  clear();get('aiTopic').focus();
 };
})();
