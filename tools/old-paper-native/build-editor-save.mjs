// Bind the ordinary workspace save to the original draft and account. Keep
// the special digitization workflow and local guest store on their own path.
export function addEditorSave(app,once){
  app="import {shareEditorSave} from './paper-check.mjs';\n"+app;
  const start='async function saveCurrentQuiz(showMessage = true) {';
  app=once(app,start,`const saveEditorOnce=shareEditorSave(()=>({
  active:emmiTeacherHere(),actor:state.user?.uid,epoch:authStateGeneration,
  quiz:state.currentQuiz,dirty:state.isDirty
}));
async function saveCurrentQuiz(showMessage = true) {
  if(guestTourRepo||extendedPreview||state.currentQuiz?.digitization?.version===1||
    firebaseConfig.projectId!=='gradecrew-staging-2026'||location.origin!=='https://gradecrew-staging-2026.web.app')
    return writeCurrentQuiz(showMessage);
  return saveEditorOnce(scope=>writeCurrentQuiz(showMessage,scope));
}
async function writeCurrentQuiz(showMessage = true,saveScope=null) {`);
  // Check again after asynchronous calls, including the first server id, so
  // a stale completion cannot attach a quiz to a different teacher or draft.
  app=once(app,'const sameFreeDraft=()=>!freeScope||','const sameFreeDraft=()=>(!saveScope||saveScope.current())&&(!freeScope||');
  app=once(app,'saveAccount===auth.currentUser?.uid&&freeScope.epoch===authStateGeneration);',
    'saveAccount===auth.currentUser?.uid&&freeScope.epoch===authStateGeneration));');
  app=once(app,'      const created = await createQuizDocument(patch);\n      manualDraftId = oldDraftId;',
    '      const created = await createQuizDocument(patch);\n      if(!sameFreeDraft())return false;\n      manualDraftId = oldDraftId;');
  for(const assign of ['      state.currentQuiz = { ...created.quiz, ...patch, id: code };',
    '    state.currentQuiz = { ...state.currentQuiz, ...patch };\n    $("editorHeading").textContent = patch.title;']){
    const [line,...rest]=assign.split('\n');
    app=once(app,assign,[line,line.match(/^ +/)[0]+'saveScope?.adopt(state.currentQuiz);',...rest].join('\n'));
  }
  app=once(app,'    if (manualDraftId && state.currentQuiz?.id !== manualDraftId) {',
    '    if(saveScope&&!saveScope.current())return false;\n    if (manualDraftId && state.currentQuiz?.id !== manualDraftId) {');
  app=once(app,"    if(paperSaved?.status==='unavailable')toast(",
    "    if(saveScope&&!saveScope.current())return false;\n    if(state.isDirty){if(showMessage)toast('Die letzte Änderung ist noch offen. Bitte erneut speichern.');return false;}\n    if(paperSaved?.status==='unavailable')toast(");
  return app;
}
