// Functions for app.js. No teacher action is invoked merely by viewing a preview.
function emmiTeacherHere() {
  const uid=state.user?.uid;
  return !!uid && auth.currentUser?.uid===uid && !guestTourRepo && !extendedPreview &&
    location.origin==='https://gradecrew-staging-2026.web.app' && firebaseConfig.projectId==='gradecrew-staging-2026' &&
    !document.body.classList.contains('gcOnlinePupilMode') && !isSuspended() &&
    state.profile?.status==='active' && ['admin','teacher'].includes(state.profile?.role);
}
function emmiCanEdit(quiz) {
  return emmiTeacherHere() && quiz?.ownerId===state.user.uid && /^[A-Z0-9]{4,16}$/.test(quiz?.id||'') &&
    !quiz.published && !quiz.rightsHold && !quiz.deletedAt && !['running','failed','queued'].includes(quiz.generationStatus);
}
function appendEmmiPreviewLink(root,quiz,ownerPreview) {
  if(!ownerPreview || !emmiCanEdit(quiz))return;
  const header=root.querySelector('.studentHead');
  if(!header || header.querySelector('[data-emmi-edit]'))return;
  const epoch=authStateGeneration;
  const anchor=document.createElement('a');
  anchor.dataset.emmiEdit='';
  anchor.href='/workspace.html?emmiEdit='+encodeURIComponent(quiz.id);
  anchor.target='_blank';anchor.rel='noopener noreferrer';
  anchor.className='button primary';
  anchor.textContent='Im Editor mit Emmi bearbeiten';
  anchor.addEventListener('click',event=>{
    if(epoch!==authStateGeneration || !emmiCanEdit(quiz))event.preventDefault();
  });
  header.append(anchor);
}
async function openEmmiPreviewEditor(generation) {
  const code=new URLSearchParams(location.search).get('emmiEdit');
  if(!emmiTeacherHere() || !/^[A-Z0-9]{4,16}$/.test(code||'') || location.pathname!=='/workspace.html' ||
      location.search!=='?emmiEdit='+code || location.hash || state.isDirty || state.currentQuiz) return false;
  const actor=state.user.uid;
  const current=()=>generation===authStateGeneration&&state.user?.uid===actor&&emmiTeacherHere();
  if(!current())return false;
  await openEditor(code);
  if(!current())return true;
  if(state.currentQuiz?.id!==code || !emmiCanEdit(state.currentQuiz) || $('editorView').classList.contains('hidden')) {
    await loadDashboard();
    return true;
  }
  history.replaceState(history.state,'',location.pathname);
  const target=()=>state.currentQuiz?.digitization?.version===1
    ? document.querySelector('#gcOriginalSheet select[aria-label="Aufgabe für Emmi"]')
    : $('emmiWholeTestInstruction');
  const focus=()=>{
    if(!current()||state.currentQuiz?.id!==code||$('editorView').classList.contains('hidden'))return true;
    const field=target();if(!field)return false;
    const details=field.closest('details');if(details)details.open=true;
    field.focus();field.scrollIntoView({block:'center'});
    return true;
  };
  requestAnimationFrame(()=>{
    if(focus())return;
    const observer=new MutationObserver(()=>{if(focus())observer.disconnect()});
    observer.observe($('editorView'),{subtree:true,childList:true});
    setTimeout(()=>observer.disconnect(),8000);
  });
  return true;
}
