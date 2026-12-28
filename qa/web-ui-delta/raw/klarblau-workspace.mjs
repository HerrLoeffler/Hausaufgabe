// GC-DESIGN-05. Moves existing nodes only. No handlers, requests or app state.
export function applyKlarblauWorkspace(root = document) {
  const view = root.querySelector('#createView');
  const grid = view?.querySelector('.createChoiceGrid');
  const remy = view?.querySelector('#createAiBtn');
  const manual = view?.querySelector('#createManualBtn');
  if (!grid || remy?.parentElement !== grid || manual?.parentElement !== grid) return false;
  if (grid.firstElementChild !== remy) grid.prepend(remy);
  if (grid.lastElementChild !== manual) grid.append(manual);
  if (!remy.querySelector('.gradecrewAiBadge')) {
    const badge = root.createElement('span');
    badge.className = 'gradecrewAiBadge';
    badge.textContent = /^en\b/i.test(root.documentElement?.lang || '') ? 'Recommended' : 'Empfohlen';
    remy.append(badge);
  }
  view.dataset.gcKlarblau = 'v1';
  return true;
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => applyKlarblauWorkspace(), { once:true });
  else applyKlarblauWorkspace();
}

// Presentation adapter. Existing controls retain their original handlers and guards.
export function installKlarblauDesk(doc = document) {
 if(doc.getElementById('kbDeskRail'))return;
 const main=doc.getElementById('mainContent'),brand=doc.getElementById('brandBtn');
 if(!main||!brand)return;
 const remy=doc.querySelector('#createAiBtn .choiceIcon img');if(remy){remy.src='assets/gradecrew/remy-test-creation-typewriter.png';remy.alt='';}
 const marker=doc.createComment('Original GradeCrew brand position');brand.before(marker);
 const rail=doc.createElement('aside');rail.id='kbDeskRail';rail.hidden=true;rail.setAttribute('aria-label','Arbeitsbereich');
 const logo=doc.createElement('div');logo.className='kbDeskLogo';
 const nav=doc.createElement('nav');nav.setAttribute('aria-label','Arbeitsnavigation');
 const settings=doc.getElementById('settingsTopBtn'),settingsMarker=doc.createComment('Original settings action');
 if(settings)settings.before(settingsMarker);
 const settingsHost=doc.createElement('div');settingsHost.className='kbSettingsHost';rail.append(logo,nav,settingsHost);main.before(rail);
 const originalMark=brand.querySelector('.brandMark');
 if(originalMark&&!originalMark.querySelector('img')){const im=doc.createElement('img');im.src='assets/gradecrew/brand-primary-v1.svg';im.alt='';im.dataset.gradecrewBrandMark='1';im.width=40;im.height=40;originalMark.replaceChildren(im)}
 const visible=e=>isKlarblauActionAvailable(e,doc);
 const known=['dashboardView','createView','aiView','editorView','settingsView','trashView','adminView','publishView','resultsView','gcOnlineTeacher'];
 const backs={createView:'backFromCreate',aiView:'backFromAi',editorView:'backFromEditor',settingsView:'backFromSettings',trashView:'backFromTrash',adminView:'backFromAdmin'};
 let signature='',targetSequence=0;const targetKeys=new WeakMap();
 const targetKey=e=>{if(!e)return '';if(!targetKeys.has(e))targetKeys.set(e,++targetSequence);return targetKeys.get(e)};
 rail.addEventListener('click',event=>{if(settings&&settings.contains(event.target)&&(!visible(settings)||!visible(settingsMarker.parentElement))){event.preventDefault();event.stopImmediatePropagation()}},true);
 const refresh=()=>{
  const active=known.find(id=>visible(doc.getElementById(id))),publicMode=visible(doc.getElementById('authView'))||visible(doc.getElementById('studentView'));
  const on=!!active&&!publicMode;
  if(rail.hidden===on)rail.hidden=!on;
  if(doc.body.classList.contains('kbDesk')!==on)doc.body.classList.toggle('kbDesk',on);
  const wide=doc.defaultView.matchMedia('(min-width:1000px)').matches;
  if(on&&wide&&brand.parentNode!==logo)logo.append(brand);
  if((!on||!wide)&&marker.nextSibling!==brand)marker.after(brand);
  const bar=doc.getElementById('userBar');
  if(settings){
   if(on&&wide&&visible(bar)&&visible(settingsMarker.parentElement)&&visible(settings)){if(settings.parentNode!==settingsHost)settingsHost.append(settings)}
   else if(settings.parentNode===settingsHost)settingsMarker.after(settings);
  }
  if(!on)return;
  const items=[];const en=/^en/i.test(doc.documentElement.lang),t=(de,enText)=>en?enText:de;
  rail.setAttribute('aria-label',en?'Workspace':'Arbeitsbereich');nav.setAttribute('aria-label',en?'Workspace navigation':'Arbeitsnavigation');
  const badge=doc.querySelector('#createAiBtn .gradecrewAiBadge');if(badge&&badge.textContent!==(en?'Recommended':'Empfohlen'))badge.textContent=en?'Recommended':'Empfohlen';
  installKlarblauFieldHints(doc);
  if(active==='dashboardView')items.push({label:t('Meine Tests','My tests'),current:true});
  else if(backs[active])items.push({label:t('Meine Tests','My tests'),target:doc.getElementById(backs[active])});
  else {const b=doc.getElementById(active==='publishView'?'backFromPublish':'backFromResults');items.push({label:t('Zurück','Back'),target:b})}
  if(active==='createView')items.push({label:t('Neuer Test','New test'),current:true});
  if(active==='aiView')items.push({label:t('Test mit Remy','Test with Remy'),current:true});
  if(active==='editorView')items.push({label:t('Test bearbeiten','Edit test'),current:true});
  for(const[id,de,eng]of[['newQuizBtn','Neuer Test','New test'],['settingsTopBtn','Einstellungen','Settings'],['publishedResultsBtn','Ergebnisse dieses Tests','Results for this test']]){const e=doc.getElementById(id);if(id==='settingsTopBtn')continue;if(visible(e)&&!e.disabled)items.push({label:t(de,eng),target:e})}
  const existing=doc.querySelector('[data-workspace-main-nav]');
  for(const target of existing?.querySelectorAll('[data-workspace-route]')||[]){if(visible(target)&&!target.disabled)items.push({label:target.textContent.trim(),target})}
  const offered=items.filter(x=>x.current||visible(x.target));
  const key=active+'|'+en+'|'+wide+'|'+offered.map(x=>x.label+':'+targetKey(x.target)).join('|');
  if(key!==signature){signature=key;nav.replaceChildren();for(const item of offered){if(!item.current&&!visible(item.target))continue;const b=doc.createElement('button');b.type='button';b.textContent=item.label;if(item.current){b.setAttribute('aria-current','page');b.disabled=true;}else b.addEventListener('click',()=>{if(visible(item.target)&&!item.target.disabled)item.target.click()});nav.append(b)}}
  // Original 41 controls keep their parent and delegated handlers.

 };
 let queued=false;const obs=new doc.defaultView.MutationObserver(()=>{if(!queued){queued=true;queueMicrotask(()=>{queued=false;refresh()})}});
 obs.observe(doc.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['class','style','hidden','disabled','inert','aria-hidden','aria-disabled','lang']});
 doc.defaultView.matchMedia('(min-width:1000px)').addEventListener('change',refresh);doc.defaultView.addEventListener('resize',refresh);refresh();
}
if(typeof document!=='undefined'){
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>installKlarblauDesk(),{once:true});else installKlarblauDesk();
}

// Presentation hints preserve native fields and their existing handlers.
export function installKlarblauFieldHints(doc=document){
 const en=/^en/i.test(doc.documentElement.lang);
 for(const[id,text,ph]of [['quizSearch',en?'Title, subject, class, code or note':'Titel, Fach, Klasse, Code oder Hinweis',en?'Search term':'Suchbegriff'],['templateImportInput',en?'Sharing link or template code, e.g. V-K7M4X2PA':'Freigabelink oder Vorlagencode, z. B. V-K7M4X2PA',en?'Link or code':'Link oder Code']]){
  const field=doc.getElementById(id);if(!field)continue;
  field.placeholder=ph;
  const hintId='kbHint-'+id;let hint=doc.getElementById(hintId);
  if(!hint){hint=doc.createElement('small');hint.id=hintId;hint.className='kbFieldHint';field.after(hint);field.setAttribute('aria-describedby',[field.getAttribute('aria-describedby'),hintId].filter(Boolean).join(' '))}if(hint.textContent!==text)hint.textContent=text;
 }
 const select=doc.getElementById('quizSort');if(select&&!doc.getElementById('kbSortValue')){
  const out=doc.createElement('span');out.id='kbSortValue';out.className='kbSortValue';select.after(out);
  const render=()=>{out.textContent=select.selectedOptions[0]?.textContent||''};select.addEventListener('change',render);render();
  new doc.defaultView.MutationObserver(render).observe(select,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['selected']});
 }
}
if(typeof document!=='undefined'){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>installKlarblauFieldHints(),{once:true});else installKlarblauFieldHints();}

export function isKlarblauActionAvailable(e,doc=e?.ownerDocument){
 if(!e||!doc||e.ownerDocument!==doc||!e.isConnected)return false;
 for(let node=e;node;node=node.parentElement){
  if(node.hidden||node.classList.contains('hidden')||node.hasAttribute('inert')||node.inert||node.getAttribute('aria-hidden')==='true'||node.getAttribute('aria-disabled')==='true'||node.matches(':disabled'))return false;
  const style=doc.defaultView.getComputedStyle(node);
  if(style.display==='none'||style.visibility==='hidden'||style.visibility==='collapse'||style.contentVisibility==='hidden'||style.opacity==='0')return false;
 }
 return true;
}
