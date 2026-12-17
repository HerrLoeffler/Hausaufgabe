"""Add an opt-in, single-use Wilma watch to the staging teacher live panel."""
from pathlib import Path
import hashlib,sys,re
src,backend,out=map(Path,sys.argv[1:4])
code=sys.argv[4]
def sha(b):return hashlib.sha256(b).hexdigest()
def swap(t,old,new):
    if t.count(old)!=1:raise RuntimeError('Unexpected integration point')
    return t.replace(old,new)
assert re.fullmatch('[A-Z0-9]{8}',code)
pin=sha(code.encode())
ui=src.read_text()
runtime=backend.read_text()
assert sha(ui.encode())=='1a5db2a0f761189c2b6af637343e5d7ec2d7bf6c97fe38a7993233611d8ad60d'
assert sha(runtime.encode())=='10b81ec5d52415756ccf701ea39ff30d837771d4d2b63deca4f00384479076be'
ui=swap(ui,'  const render = () => renderTeacherLivePanel(liveQuiz, attempts, submissions);',"""
  let trialWatch,trialClosed=false,trialHasServer=false;
  const epoch=authStateGeneration,teacher=state.user?.uid;
  const render = (fromServer=false) => {
    renderTeacherLivePanel(liveQuiz,attempts,submissions);
    trialWatch?.render(submissions,fromServer);
  };
  if(!guestTourRepo&&teacher&&firebaseConfig.projectId==='gradecrew-staging-2026'&&location.hostname==='gradecrew-staging-2026.web.app'){
    const owner=()=>authStateGeneration===epoch&&state.user?.uid===teacher&&liveQuiz?.ownerId===teacher&&liveQuiz.id===code;
    state.publishUnsubs.push(()=>{trialClosed=true;trialWatch?.stop()});
    void import('./trial-wilma.mjs').then(async ({watchTrial,isTrialCode})=>{
      if(!await isTrialCode(code,'PIN')||trialClosed)return;
      trialWatch=watchTrial({panel,authorized:()=>owner()&&liveQuiz.published&&!liveQuiz.ended&&panel.isConnected&&!panel.closest('[hidden],.hidden'),
        feedback:message=>toast(message),
        review:async (sid,qid,revision)=>{
          if(!owner())return;
          await openResults(code,{allowAutomaticPaid:false});
          const current=state.submissions.find(s=>s.id===sid);
          if(state.currentResultsQuiz?.id!==code||epoch!==authStateGeneration||state.user?.uid!==teacher||wilmaResultsLoad!=='ready'||
             current?.scanBindings?.[qid]?.revision!==revision||!revision||$('resultsView').classList.contains('hidden'))throw Error('Veraltete Abgabe');
          await analyzeWilmaQuestion(qid,'',sid,true,false);
        }});
      trialWatch.render(submissions,trialHasServer);
    }).catch(()=>{});
  }""".replace('PIN',pin))
ui=swap(ui,'    render();\n  }, (err) => console.warn("Live-Abgaben:", err)));',"""    const confirmed=!snap.metadata.fromCache&&!snap.metadata.hasPendingWrites;
    if(confirmed)trialHasServer=true;
    render(confirmed);
  }, (err) => console.warn("Live-Abgaben:", err)));""")
ui=swap(ui,'state.publishUnsubs.push(onSnapshot(collection(db, "quizzes", code, "submissions"), (snap) => {','state.publishUnsubs.push(onSnapshot(collection(db, "quizzes", code, "submissions"), {includeMetadataChanges:true}, (snap) => {')
ui=swap(ui,'  container.append(field);\n}\n\nfunction renderAnswerEditor',"""  container.append(field);
  const code=state.currentQuiz?.id,uid=state.user?.uid,epoch=authStateGeneration;
  if(!guestTourRepo&&code&&uid&&location.hostname==='gradecrew-staging-2026.web.app'&&q.scanMode==='extend'){
    void import('./trial-wilma.mjs').then(async ({isTrialCode,allowScan})=>{
      if(!await isTrialCode(code,'PIN')||!field.isConnected)return;
      const button=doc.createElement('button'),status=doc.createElement('p');
      status.setAttribute('role','status');
      button.type='button';button.className='button secondary';
      button.textContent='Gespeicherte Aufgabe für Schüler-Scans freigeben';
      status.textContent='Nur für erfundene Testtexte ohne persönliche Daten. Die KI startet erst nach Zustimmung pro Seite.';
      button.onclick=async()=>{
        button.disabled=true;
        const rev=draftRevision;
        const current=()=>epoch===authStateGeneration&&state.user?.uid===uid&&state.currentQuiz?.ownerId===uid&&
          state.currentQuiz?.id===code&&!state.currentQuiz.published&&state.questions.length===1&&
          !state.isDirty&&rev===draftRevision&&button.isConnected;
        try{
          const {scanSourceHash}=await import('../scan/scan-source-identity.mjs');
          await allowScan({current,sourceHash:scanSourceHash,question:{...sanitizeQuestionForSave(q),id:q.id},
            call:async payload=>(await httpsCallable(getFunctions(app,'europe-west1'),'scanEvidenceAction')(
              {...payload,quizId:code,questionId:q.id})).data});
          status.textContent='Scannen ist für die gespeicherte Aufgabe freigegeben.';
        }catch{status.textContent='Freigabe unklar. Prüfe die gespeicherte Fassung und lade sie neu.';button.disabled=false;}
      };
      field.after(button,status);
    }).catch(()=>{});
  }
}

function renderAnswerEditor""".replace('PIN',pin))
runtime=swap(runtime,'     const previous=job.exists?job.data():null;',"""
     if(projectId==='gradecrew-staging-2026'&&createHash('sha256').update(data.quizId).digest('hex')==='PIN'){
       const scope=db.doc('_wilmaPilotPrivate/essay-trial-'+data.quizId),grant=(await tx.get(scope)).data();
       const debit=db.doc('_wilmaPilotPrivate/essay-review-'+data.quizId),prior=(await tx.get(debit)).data()??{started:0,maxMicros:0};
       const sub=data.answerIds?.length===1?(await tx.get(db.doc('quizzes/'+data.quizId+'/submissions/'+data.answerIds[0]))).data():null;
       if(!quote||!Number.isSafeInteger(quote.maxMicros)||quote.maxMicros<=0||!grant?.enabled||grant.syntheticOnly!==true||
          grant.ownerId!==uid||grant.quizId!==data.quizId||grant.questionId!==data.questionId||!(grant.expiresAt>now())||
          grant.expiresAt>Date.parse('2026-12-21T22:59:59Z')||task.essayCriterionContract?.sourceMode!=='scan-confirmed'||
          task.essayCriterionContract.criteria?.length!==19||task.maximum!==27||!sub?.scanBindings?.[data.questionId]?.pageSources?.length||
          !sub.scanBindings[data.questionId].pageSources.every(p=>p==='ocr')||!Number.isSafeInteger(prior.started)||prior.started<0||
          prior.started>=2||!Number.isSafeInteger(prior.maxMicros)||prior.maxMicros<0||prior.maxMicros+quote.maxMicros>600000)
          fail(429,'Der KI-Test ist nicht freigegeben oder sein Budget ist erreicht.');
       tx.set(debit,{started:prior.started+1,maxMicros:prior.maxMicros+quote.maxMicros});
     }
     const previous=job.exists?job.data():null;""".replace('PIN',pin))
out.mkdir(parents=True,exist_ok=False)
for file,data in [('hosting/wilma/app.js',ui),('hosting/wilma/trial-wilma.mjs',Path('trial-wilma.mjs').read_text()),('reviewWilmaAnswers/lib/wilma/runtime.mjs',runtime)]:
    path=out/file
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_text(data)
    print(file,sha(data.encode()))

