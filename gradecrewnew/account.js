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
 const sync=()=>{ for(const chip of controls.children)chip.setAttribute('aria-pressed',String(chip.value===filters.value)) };
 for(let [value,label] of list){
  if(![...filters.options].some(o=>o.value===value))continue;
  const chip=document.createElement('button');chip.type='button';chip.value=value;chip.textContent=label;
  chip.addEventListener('click',()=>{if(filters.disabled||host.classList.contains('hidden')||host.closest('[inert]'))return;filters.value=value;filters.dispatchEvent(new Event('change',{bubbles:true}));sync()});controls.append(chip)
 }
 filters.addEventListener('change',sync);new MutationObserver(sync).observe(document.getElementById('quizList'),{childList:true});
 host.prepend(panel);sync();
})();
