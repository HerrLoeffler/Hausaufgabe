// Pin integration points to the exact workspace that was checked by build.mjs.
export function addTaskAssessment(app,once){
  app="import {mountTeacherAssessment,showClassEntry} from './paper-check.mjs';\n"+app;
  app=once(app,'openWithoutCache:true,open:async (id,focus)=>{if(state.isDirty',
    "openWithoutCache:true,open:async (id,focus)=>{if(focus==='qr'&&emmiTeacherHere()){paperStyles(document);showClassEntry(document,location.origin,window.QRCode);return;}if(state.isDirty");
  // Tear down the previous teacher-only DOM even on an auth or school change
  // without a page navigation. A stale response never updates the next view.
  app=once(app,'function showView(id) {',`let leaveTaskReview=null;
function closeTaskReview(){leaveTaskReview?.();leaveTaskReview=null;document.querySelector('dialog.gcClassEntry[open]')?.close();}
function showView(id) {
  if(id!=='resultsView')closeTaskReview();`);
  app=once(app,'onAuthStateChanged(auth, async (user) => {','onAuthStateChanged(auth, async (user) => {\n  closeTaskReview();');
  app=once(app,"document.addEventListener('gradecrew:invalidate-class-results',()=>{",
    "document.addEventListener('gradecrew:invalidate-class-results',()=>{\n  closeTaskReview();");
  app=once(app,"async function openResults(code,scope='') {",
    "async function openResults(code,scope='') {\n  closeTaskReview();");
  app=once(app,'    $("reviewPanel").classList.add("hidden");',`    $("reviewPanel").classList.add("hidden");
    if(emmiTeacherHere()&&quiz.ownerId===uid&&state.submissions.some(s=>s.teacherReviewSnapshotVersion===1)){
      const epoch=authStateGeneration,visible=state.submissions,reviewQuiz=state.currentResultsQuiz;
      const isCurrent=()=>emmiTeacherHere()&&uid===state.user?.uid&&epoch===authStateGeneration&&
        state.currentResultsQuiz===reviewQuiz&&reviewQuiz.id===code&&reviewQuiz.ownerId===uid&&
        state.submissions===visible&&state.currentResultScope===scope&&(!scope||context===classResultContext)&&
        currentViewId()==='resultsView'&&!$('resultsView').classList.contains('hidden');
      paperStyles(document);
      leaveTaskReview=mountTeacherAssessment({doc:document,host:$('resultsTableWrap'),quiz:reviewQuiz,
        submissions:visible,questions:state.resultQuestions,isCurrent,parseGaps,correctDisplay,answerDisplay,
        send:async payload=>{
          if(!isCurrent())throw Error('Ergebnisse bitte erneut öffnen.');
          return (await httpsCallable(getFunctions(app,'europe-west1'),'reviewWilmaAnswers',{timeout:180000})(payload)).data;
        },
        save:(sid,patch)=>{
          if(!isCurrent())return;
          const original=visible.find(s=>s.id===sid);
          if(!original)return;
          Object.assign(original,patch);
          $('reviewPanel').classList.add('hidden');$('reviewPanel').replaceChildren();renderResultsTable();
        }
      });
    }`);
  return app;
}
