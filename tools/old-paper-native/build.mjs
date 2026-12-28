// Assemble scoped hosting files from a verified staging snapshot. Does not publish.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import {buildSecure} from './secure-build.mjs';
import {addTaskAssessment} from './build-assessment.mjs';
import {addEditorSave} from './build-editor-save.mjs';
const [appDir,uploadDir,out,secureDir=appDir]=process.argv.slice(2);
if(!out || [appDir,uploadDir,secureDir].some(dir=>resolve(dir)===resolve(out))) throw Error('node build.mjs <appDir> <uploadDir> <freshOutputDir> [secureDir]');
function pinned(dir,file,digest) {
  const b=readFileSync(join(dir,file));
  if(createHash('sha256').update(b).digest('hex')!==digest) throw Error(file+' hat sich geändert. Bitte neu abgleichen.');
  return b.toString('utf8');
}
let app=pinned(appDir,'app.js','198445c96bf044fd8219a800f51a35ac32a4bc6095752bdd3565313e53567b19');
let entry=pinned(uploadDir,'old-test-digitization.mjs','7b70cb31679fd788e63712c53ec2addbc84eadedf3ef7940bf034397dc57afda');
function once(src,a,b) {
  if(src.split(a).length!==2)throw Error('Anker nicht eindeutig: '+a);
  return src.replace(a,()=>b);
}
entry="import {createCheck} from './paper-check.mjs';\n"+entry;
entry=once(entry,'requestRebuild=null,openMyTests=', 'requestRebuild=null,openDraft=null,owned=null,openMyTests=');
entry=once(entry,' function issue(){',` const preflight=createCheck({dialog,active:live,openDraft,owned,refresh:render,done:()=>close({restoreFocus:false})});
 function issue(){`);
entry=once(entry,' status.textContent=busy?',` preflight.paint({busy,start,sourceFile,solutionFile});
 status.textContent=busy?`);
entry=once(entry,'function clearFiles(){sourceFile=', 'function clearFiles(){preflight.reset(true);sourceFile=');
entry=once(entry,"terminalNotice=false;sourceFile=inputs.paper", "terminalNotice=false;preflight.reset();consent.checked=false;sourceFile=inputs.paper");
entry=once(entry,'render();if(start.disabled)return;', 'render();if(start.disabled||!preflight.beforeSend(sourceFile,solutionFile))return;');
entry=once(entry,'input={sourceFile,solutionFile,sourceRights:', 'input={sourceFile,solutionFile,paperSummary:preflight.summary(),sourceRights:');

app="import {rememberPaperAdjustment,reconcilePaperAdjustment,readOriginalCrop,savedPaperLayout,restoreSavedPaperLayout,bindReviewedPaperCriteria,preserveReviewedPaperCriteria,savePaperLayers,loadPaperLayers,forgetPaperLayers,mountLayerEditor,attachOriginalPaper,mountOriginalView,originalAltText,isOriginalImage,mountImportRevision,eligiblePaperSource,prepareOwnedPaper,paperNoteText,answerFieldCount,bindPaperKey,answerPrompt,learnerPrompt,finishNativeStudentLayout,answerFieldsValue,answerFieldsComplete,mountAnswerFields,mountFieldEditor,mountWorkingNote,checkedPaperRevision,asManualDraft,checkCoverage,paintCoverage,numericCells,equalShare,planGroupAnswers} from './paper-check.mjs';\n"+app;
// Keep the legacy ownership, revision, consent and ordering checks for bulk
// repair, but make its proposed answer fields match the individual action.
app=once(app,' const list=candidates();if(!list.length)return;',` const list=candidates();if(!list.length)return;
 const plan=planGroupAnswers(list,state.questions.length);
 if(!plan)return;
 const toAdd=plan.flatMap(p=>p.answers);
 const numeric=toAdd.filter(a=>a.type==='number').length;`);
app=once(app,'binding.session.draftRevision,candidates(),counts()','binding.session.draftRevision,candidates(),state.questions.length,counts()');
app=once(app,"'Antwortaufgaben ergänzen ('+list.length+","'Antwortaufgaben ergänzen ('+toAdd.length+");
app=once(app," for(const g of list){\n   add('strong','Aufgabe '",` for(const [index,g] of list.entries()){
   const answers=plan[index].answers;
   add('strong','Aufgabe '`);
app=once(app,'   if(g.richBlocks?.length)box.append(renderDigitizedBlocks(document,g.richBlocks));',`   if(g.richBlocks?.length)box.append(renderDigitizedBlocks(document,g.richBlocks));
   add('p',answers[0].type==='number'
     ? answers.length+' einzelne Zahlenfelder mit je '+String(answers[0].points).replace('.',',')+' Punkten. Prüfe jede leere Zelle und die gleiche Gewichtung.'
     : 'Ein Textfeld für Lösung und Rechenweg.');`);
app=once(app," add('p','Jede Aufgabe erhält ein gemeinsames Textfeld für Lösung und Rechenweg. Die Einzelfelder des Originalblatts sind nur in der Vorschau ausfüllbar. Keine automatische Tabellenbewertung.');",
  " if(numeric)add('p','Die Zahlenfelder erscheinen als eigene Teilaufgaben unter der jeweiligen Tabelle. Die gedruckte Tabelle selbst bleibt unverändert.');");
app=once(app," const label=add('label',' Ich habe die Aufgaben und Punkte am Original geprüft.');",
  " const label=add('label',numeric?' Ich habe die Tabellenfelder und die gleiche Punkteverteilung je Tabelle am Original geprüft.':' Ich habe die Aufgaben und Punkte am Original geprüft.');");
app=once(app,`   let pos=list[0].position;
   const pending=list.map(g=>{
     const position=Math.max(pos,g.position);pos=position+2;
     return {id:'local-'+crypto.randomUUID(),_digitizedNew:true,revision:0,type:'text',
       text:'Trage deine Lösung und deinen Rechenweg zur Aufgabe oben ein.',
       points:g.displayedPoints,position:position+1,parentId:g.id,options:[],richBlocks:[],digitizationVersion:1};
   });
   list.forEach((g,i)=>{g.position=pending[i].position-1});`,`   const pending=toAdd.map(fields=>({...fields,id:'local-'+crypto.randomUUID(),_digitizedNew:true,
     revision:0,options:[],richBlocks:[],digitizationVersion:1}));
   list.forEach((g,i)=>{g.position=plan[i].position});`);
app=once(app,'  const rebuild=(input,context)=>{',`  const ownedPaper={
    list(pair){
      const actor=digitizationScope();
      return state.quizzes.filter(q=>eligiblePaperSource(pair,q,actor?.uid)).map(q=>({id:q.id,title:q.title}));
    },
    async oskar(payload){
      if(!emmiTeacherHere()||currentViewId()!=='createView')throw Error('Zugang prüfen');
      const service=httpsCallable(getFunctions(app,'europe-west1'),'remyMehrfeld30Review',{timeout:240000});
      return (await service(payload)).data;
    },
    async convert(dto){
      const {toEditor}=await import('./remy-labor/studio/oskar-kern.mjs');
      return toEditor(dto);
    },
    async layered(make,current){
      const actor=digitizationScope();
      const valid=()=>current()&&!!actor?.uid&&emmiTeacherHere()&&actor.uid===state.user.uid&&
        digitizationScope()?.epoch===actor.epoch&&currentViewId()==='createView';
      if(!valid())throw Error('Zugang prüfen');
      await stageBillingAuthoring.route('test.create');
      if(!valid())throw Error('Zugang prüfen');
      const draft=await make(()=>randomId('q'),valid);
      if(!valid()||validateQuizQuestions(draft.questions,'de-DE'))throw Error('Aufgaben prüfen');
      disposeDigitizedPrivate(digitizedEditorSession);digitizedEditorSession=null;
      resumeManualDraft({...draft,quizId:randomCode(),ownerId:actor.uid});
      toast('Private Kopie geöffnet. Bitte die Punkte und Musterlösungen prüfen.');
    },
    async open(pair,id,current,paperFile,sourceHash,signal,elements){
      const actor=digitizationScope();
      const source=state.quizzes.find(q=>q.id===id);
      const check=()=>{
        if(!actor?.uid||!current()||!eligiblePaperSource(pair,source,actor.uid)||auth.currentUser?.uid!==actor.uid||
          digitizationScope()?.epoch!==actor.epoch||firebaseConfig.projectId!=='gradecrew-staging-2026'||
          isSuspended()||currentViewId()!=='createView')throw Error('Kontext geändert');
      };
      check();
      await stageBillingAuthoring.route('test.create');
      check();
      const fresh=async()=>{
        const snap=await getDoc(doc(db,'quizzes',id));
        check();
        const value=snap.exists()?{...snap.data(),id}:null;
        if(!eligiblePaperSource(pair,value,actor.uid)||snap.metadata?.fromCache||
          snap.metadata?.hasPendingWrites||toMillis(value.updatedAt)!==toMillis(source.updatedAt))throw Error('Vorlage geändert');
        return value;
      };
      const quiz=await fresh();
      const qs=await getDocs(query(collection(db,'quizzes',id,'questions'),orderBy('position')));
      check();
      if(qs.metadata?.fromCache||qs.metadata?.hasPendingWrites)throw Error('Bitte die Verbindung prüfen');
      const draft=await prepareOwnedPaper({pair,quiz,uid:actor.uid,questions:qs.docs.map(d=>d.data()),
        clean:q=>sanitizeQuestionForSave(q),scale:getQuizScale(quiz),makeId:()=>randomId('q'),
        validate:validateQuizQuestions,fieldCount:answerFieldCount,noteText:paperNoteText});
      await attachOriginalPaper(draft,paperFile,sourceHash,current,signal,answerFieldCount,undefined,undefined,elements);
      await bindReviewedPaperCriteria(draft.questions);
      check();
      await fresh();
      check();
      disposeDigitizedPrivate(digitizedEditorSession);digitizedEditorSession=null;
      resumeManualDraft({...draft,quizId:randomCode(),ownerId:actor.uid});
      toast('Neue Kopie geöffnet. Bitte vor dem Speichern die Antwortfelder und Musterlösungen prüfen.');
    }
  };
  async function openReviewedPaper(data,current){
    const actor=digitizationScope();
    const available=()=>current() && actor?.uid && auth.currentUser?.uid===actor.uid &&
      digitizationScope()?.epoch===actor.epoch && firebaseConfig.projectId==='gradecrew-staging-2026' &&
      !isSuspended() && currentViewId()==='createView';
    if(!available())throw Error('Kontext geändert');
    await stageBillingAuthoring.route('test.create');
    if(!available())throw Error('Kontext geändert');
    const draft=asManualDraft(data,normalizeImportedPayload,validateQuizQuestions);
    await bindReviewedPaperCriteria(draft.questions);
    if(!available())throw Error('Kontext geändert');
    const quizId=randomCode();
    disposeDigitizedPrivate(digitizedEditorSession);
    digitizedEditorSession=null;
    resumeManualDraft({...draft,quizId,ownerId:actor.uid});
    toast('Im Editor geöffnet. Prüfe deinen Entwurf und wähle dann „Speichern“.');
  }
  const rebuild=(input,context)=>{`);
app=once(app,'accepted:jobId=>{if(sheet)',`accepted:jobId=>{
      if(input.paperSummary && actor?.uid===state.user?.uid && actor.epoch===authStateGeneration){
        if(paperChecks.size>=20)paperChecks.delete(paperChecks.keys().next().value);
        paperChecks.set(jobId,{...actor,...input.paperSummary});
      }
      if(sheet)`);
app=once(app,'    requestRebuild:rebuild,openMyTests:', '    owned:ownedPaper,openDraft:openReviewedPaper,requestRebuild:rebuild,openMyTests:');
app=once(app,'const digitizationSheets=new Map();','const digitizationSheets=new Map(),paperChecks=new Map();');
app=once(app,'digitizationSheets.clear();','digitizationSheets.clear();paperChecks.clear();');
app=once(app,'  if (wantsPublished && !await checkQuizAudioPublication(q)) {',`  if(wantsPublished && q.digitization?.version===1 && !q.published){
    if(toggle)toggle.checked=false;
    await openEditor(q.id);
    toast('Prüfe zuerst die Antworten und Punkte im Editor.');
    return false;
  }
  if (wantsPublished && !await checkQuizAudioPublication(q)) {`);
app=once(app,'    if(current.freeDreisatzV1){await openEditor(code);',`    if(current.digitization?.version===1 && !current.published && !current.ended){
      await openEditor(code);toast('Prüfe zuerst die Antworten und Punkte im Editor.');return;
    }
    if(current.freeDreisatzV1){await openEditor(code);`);
app=once(app,'function renderDigitizedEditorQuestions(root){',`function paperCoverage(binding){
  const quiz=state.currentQuiz,row=paperChecks.get(quiz.generationJobId);
  const layout=row && row.uid===state.user?.uid && row.epoch===authStateGeneration &&
    row.source===quiz.digitization.sourceRevision ? row.layout : null;
  const groups=binding?.quizId===quiz.id ? binding.groups : quiz.digitization.groups||[];
  return {layout,report:checkCoverage(groups,state.questions,layout)};
}
function refreshPaperCoverage(){
  const root=$('questionList'),node=root?.querySelector('[data-paper-coverage]');
  if(!node || state.currentQuiz?.digitization?.version!==1)return;
  const binding=digitizedEditorSession,quiz=state.currentQuiz;
  const {layout,report}=paperCoverage(binding);
  const editable=()=>binding && binding===digitizedEditorSession && binding.quizId===quiz.id && state.currentQuiz===quiz &&
    binding.session.isCurrent() && !digitizedLocked() && quiz.ownerId===state.user?.uid;
  function jump(id){
    const card=[...root.querySelectorAll('.digitizedQuestion[data-id]')].find(item=>item.dataset.id===id);
    card?.scrollIntoView({block:'center'});
    card?.querySelector('[data-digitized-field="text"]')?.focus({preventScroll:true});
  }
  function split(id){
    if(!editable() || digitizedPrivateDirty() || digitizedPrivateBusy())return toast('Bitte zuerst die laufende Bearbeitung abschließen.','error');
    const group=binding.groups.find(g=>g.id===id);
    const rows=state.questions.filter(q=>q.parentId===id);
    const share=group&&equalShare(group,rows);
    if(!share || !confirm('Laut Original alle '+rows.length+' Antworten dieser Aufgabe mit jeweils '+String(share).replace('.',',')+' Punkten bewerten? Die zugehörigen Lösungen musst du anschließend erneut prüfen.'))return;
    if(!editable())return;
    for(const row of rows)row.points=share;
    renderQuestions();markDirty();
    toast('Punkte verteilt. Bitte speichere und prüfe die privaten Lösungen erneut.');
  }
  function add(id,table){
    if(!editable() || digitizedPrivateDirty() || digitizedPrivateBusy())return toast('Bitte zuerst die laufende Bearbeitung abschließen.','error');
    const group=binding.groups.find(g=>g.id===id);
    if(!group || state.questions.some(q=>q.parentId===id))return;
    if(state.questions.length>=100)return toast('Der Entwurf hat die Höchstzahl von Aufgaben erreicht.','error');
    const positions=[...binding.groups,...state.questions].map(row=>row.position);
    if(positions.some(n=>!Number.isSafeInteger(n)||n<1||n>=Number.MAX_SAFE_INTEGER))return toast('Die Reihenfolge ist unklar.','error');
    // Keep existing versions and their private reviews. Never reorder other rows.
    const position=Math.max(...positions)+1;
    const points=Number.isFinite(group.displayedPoints)&&group.displayedPoints>0&&group.displayedPoints<=100&&
      Number.isInteger(group.displayedPoints*2)?group.displayedPoints:null;
    const rows=table?numericCells(group):[{text:'',points}];
    if(!rows.length || rows.length+state.questions.length>100)return toast('Bitte die Tabelle und Anzahl der Aufgaben prüfen.','error');
    if(table && !confirm('Alle '+rows.length+' leeren Zellen als einzelne Zahlenfragen mit je '+String(rows[0].points).replace('.',',')+' Punkten am Ende ergänzen? Die Tabelle bleibt erhalten. Du musst anschließend jede Lösung prüfen.'))return;
    if(!editable())return;
    const additions=rows.map((row,i)=>({id:'local-'+crypto.randomUUID(),_digitizedNew:true,revision:0,type:table?'number':'text',
      text:row.text,points:row.points,position:position+i,parentId:id,options:[],richBlocks:[],digitizationVersion:1}));
    state.questions.push(...additions);renderQuestions();markDirty();jump(additions[0].id);
    toast(table?'Zahlenfragen ergänzt. Prüfe die Reihenfolge und speichere vor der Lösungsprüfung.':'Antwort am Ende ergänzt. Formuliere die Frage, prüfe die Punkte und speichere vor der Lösungsprüfung.');
  }
  paintCoverage(node,report,{jump,add:editable()?add:null,split:editable()?split:null,layout});
}
function renderDigitizedEditorQuestions(root){`);
app=once(app,'  if(binding&&!locked)offerGroupQuestions(root,binding);',`  const audit=document.createElement('section');audit.dataset.paperCoverage='';root.append(audit);
  if(binding&&!locked)offerGroupQuestions(root,binding);`);
app=once(app,'function updateSummary() {','function updateSummary() {\n  if(state.currentQuiz?.digitization?.version===1)refreshPaperCoverage();');
app=once(app,'  if(quiz.published){showPublish(quiz.id);return true;}',`  if(quiz.published){showPublish(quiz.id);return true;}
  if(paperCoverage(binding).report.issues.length){
    const audit=$('questionList').querySelector('[data-paper-coverage]');
    audit?.focus();audit?.scrollIntoView({block:'center'});
    throw Error('Bitte kläre die offenen Antworten und Punkte vor der Freigabe.');
  }
  const advisories=paperCoverage(binding).report.hints;
  if(advisories.length && !confirm('Es gibt '+advisories.length+' Hinweise zu den Aufgaben. Sind Beschriftungen und Angaben für die Klasse vorgesehen und alle Antworten möglich? Abbrechen, um die Hinweise zu prüfen.'))return false;`);
app=once(app,'  const expected=binding.session.draftRevision,snapshot=body(),sourceSha256=quiz.digitization.sourceRevision;',`  if(paperCoverage(binding).report.issues.length || state.isDirty)throw Error('Der Entwurf wurde geändert. Prüfe die Antworten und Punkte erneut.');
  const expected=binding.session.draftRevision,snapshot=body(),sourceSha256=quiz.digitization.sourceRevision;`);
// Same wire format for previews, reopened tests and teacher-edited questions.
app=once(app,'formatMathText(q.text)}</h3>', 'formatMathText(learnerPrompt(q))}</h3>');
app=once(app,'      mountVisualQuestion(section, q);','      mountVisualQuestion(section, q);mountWorkingNote(section,q);');
app=once(app,'    } else if (q.type === "text") {\n      const inp = document.createElement("input");',
  '    } else if (q.type === "text" && !mountAnswerFields(section,q)) {\n      const inp = document.createElement("input");');
app=once(app,'function studentAnswerIsComplete(q, given) {', `function studentAnswerIsComplete(q, given) {
  const complete=answerFieldsComplete(q,given);
  if(complete!==undefined)return complete;`);
app=once(app,'  if (q.type === "visual") return collectVisualAnswer(section);', `  if (q.type === "visual") return collectVisualAnswer(section);
  if (q.type === "text") {
    const value=answerFieldsValue(section);
    if(value!==undefined)return value;
  }`);
app=once(app,'    container.appendChild(manual);',`    container.appendChild(manual);
    if(firebaseConfig.projectId==='gradecrew-staging-2026' && !guestTourRepo && !extendedPreview){
      bindPaperKey(container,q,label,manual,markDirty);
      if(!state.currentQuiz?.published || state.currentQuiz?.ended){
        mountFieldEditor(container,q,()=>{markDirty();renderQuestions();},rememberPaperAdjustment);
      }
    }`);
app=once(app,'const next = hasFrames(q) && !targetType ? pictureRevision(q,response.question,plan) : normalizeImportedQuestion(response.question, index, report);',
  'const next = checkedPaperRevision(q,hasFrames(q) && !targetType ? pictureRevision(q,response.question,plan) : normalizeImportedQuestion(response.question, index, report),targetType);');
app=once(app,'const next = hasFrames(sourceQuestion) ? pictureRevision(sourceQuestion,raw,plans[index]) : normalizeImportedQuestion(raw, index, report);',
  'const next = checkedPaperRevision(sourceQuestion,hasFrames(sourceQuestion) ? pictureRevision(sourceQuestion,raw,plans[index]) : normalizeImportedQuestion(raw, index, report));');
app=once(app," const cards=[...$('questionList').querySelectorAll('.digitizedQuestion[data-id]')];",` const cards=[...$('questionList').querySelectorAll('.digitizedQuestion[data-id]')];
 if(binding.privateStatus==='ready' && !digitizedLocked() && !guestTourRepo && !extendedPreview &&
    location.hostname==='gradecrew-staging-2026.web.app' && firebaseConfig.projectId==='gradecrew-staging-2026'){
   for(const card of cards){
     const source=[...binding.groups,...state.questions].find(row=>row.id===card.dataset.id);
     if(!source || source._digitizedNew)continue;
     mountImportRevision(card,{
       source,
       current:()=>Boolean(binding===digitizedEditorSession && binding.privateScope?.() && binding.session.isCurrent() &&
        state.currentQuiz?.ownerId===state.user?.uid && state.user?.uid===auth.currentUser?.uid &&
        !$('editorView').classList.contains('hidden') && !isSuspended() &&
        (state.questions.includes(source)||binding.groups.includes(source))),
       locked:()=>digitizedLocked()||digitizedPrivateBusy()||digitizedPrivateDirty()||
         binding.privateStatus!=='ready'||state.emmiRevisionRunning||state.aiVariantsRunning,
       revision:()=>[binding.session.draftRevision,draftRevision],
       regenerate:payload=>aiApi.regenerateQuestion(payload)
     });
   }
 }`);
// A change of type on an imported card used to start a paid rewrite and
// discard its media. Intercept only these cards in an editable staging draft.
app="import {mountPaperChoice,openPaperChoice,remySourceReady,remyPaperTypes,paperStyles,nativeTypes,attachNativeControl,editNativeQuestion} from './paper-check.mjs';\n"+app;
app=once(app,'    bindQuestionTextEditor(node, q);\n    type.value = q.type;',`    bindQuestionTextEditor(node, q);
    type.value = q.type;
    const paperEpoch=authStateGeneration,sourceRows=state.questions;
    const ownsPaper=()=>emmiCanEdit(state.currentQuiz)&&authStateGeneration===paperEpoch&&
      state.questions===sourceRows&&state.questions[index]===q&&!q._typeChanging&&!hasFrames(q)&&
      !state.emmiRevisionRunning&&!state.aiVariantsRunning&&!state.variantTask?.questions?.length&&
      !state.currentQuiz?.digitization?.version;
    const currentPaper=()=>ownsPaper()&&node.isConnected&&currentViewId()==='editorView'&&
      !node.closest('[hidden],.hidden')&&!node.classList.contains('questionAiBusy');
    const paperOptions={card:node,q,current:currentPaper,commit(next){
      if(!currentPaper())return false;
      next.position=index+1;
      const problem=validateQuizQuestions([next],state.currentQuiz.contentLocale);
      if(problem){toast(problem,'error');return false;}
      state.questions[index]=next;
      renderQuestions();markDirty();
      focusEditorQuestion(index,'.qType');
      toast('Aufgabe '+(index+1)+' angepasst. Prüfe die Schüleransicht und speichere den Entwurf.');
      return true;
    }};
    const hasPaperSwitch=ownsPaper()&&mountPaperChoice(paperOptions);
    const nativeControl=ownsPaper()&&!state.currentQuiz?.ended&&!state.currentQuiz?.published&&
      !(typeof crewTour!=='undefined'&&crewTour?.ownsQuiz(state.currentQuiz?.id))&&attachNativeControl(paperOptions);
    if(hasPaperSwitch||nativeControl)paperStyles(document);`);
app=once(app,'      void changeQuestionType(q, index, targetType);',`      if(nativeControl&&!remySourceReady(q)&&nativeTypes.some(([name])=>name===targetType)){
        if(targetType!==q.type&&currentPaper())editNativeQuestion(paperOptions,targetType);
        return;
      }
      if(remySourceReady(q)){
        if(!hasPaperSwitch||!currentPaper()||targetType===q.type)return;
        if(remyPaperTypes.some(([name])=>name===targetType)){
          openPaperChoice(paperOptions,targetType);
          return;
        }
        if(!confirm('Dieser Aufgabentyp benötigt die KI-Überarbeitung. Sie kann Punkte, Bilder und Antworten ändern und Kosten verursachen. Möchtest du fortfahren?')||!currentPaper())return;
      }
      void changeQuestionType(q, index, targetType);`);
app=once(app,'    points.addEventListener("input", (e) => {',`    if(hasPaperSwitch&&remySourceReady(q))type.title='Wähle ein Antwortformat für das Original. Du kannst die neue Aufgabe vor der Übernahme bearbeiten.';
    points.addEventListener("input", (e) => {`);
// The last-line answer schema remains an internal part of the existing
// text serialization. Ordinary prompt edits must not expose or erase it.
app=once(app,'  if (q.type === "gapfill") node.querySelector(".questionTextLabel").classList.add("hidden");',`  const promptOnly=!picture&&!listening&&q.type==='text'&&answerPrompt(q)!==q.text&&typeof q.text==='string';
  const suffix=promptOnly?'\\n'+q.text.trimEnd().split('\\n').at(-1):'';
  if(promptOnly){
    text.value=answerPrompt(q);
    text.maxLength=Math.max(1,2000-suffix.length);
  }
  if (q.type === "gapfill") node.querySelector(".questionTextLabel").classList.add("hidden");`);
app=once(app,'else if(picture)writePictureText(q,event.target.value);else q.text=event.target.value;',
  'else if(picture)writePictureText(q,event.target.value);else q.text=event.target.value+suffix;');
app=once(app,'    if (!publicQuestion.trim()) return ', '    if (!publicQuestion.trim()||q.type==="text"&&/^Antwortfelder:/.test(publicQuestion.trim())) return ');
const part=name=>readFileSync(new URL(name,import.meta.url),'utf8');
app+="\n"+part('preview-editor.js')+"\n"+part('oskar.mjs').replace(/^export /gm,'');
app=once(app,'    await loadStudentQuiz(studentCode);\n    return;\n  }',`    await loadStudentQuiz(studentCode);
    return;
  }
  if(user && params.has('emmiEdit') && await openEmmiPreviewEditor(generation))return;`);
app=once(app,'    if (q.ownerId !== state.user.uid) throw new Error("Kein Zugriff");',`    if (q.ownerId !== state.user.uid) throw new Error("Kein Zugriff");
    if(new URLSearchParams(location.search).get('emmiEdit')===code && !emmiCanEdit(q))throw Error('Dieser Test ist aktuell nicht bearbeitbar.');`);
for(const anchor of ['showOwnerWorksheet(root,quiz,questions);',"if(canSeeSheet)root.querySelector('.studentHead').append(originalPreviewLink(quiz.id,true));"]){
 app=once(app,anchor,anchor+'\n  appendEmmiPreviewLink(root,quiz,ownerPreview);');
}
app=once(app,'function renderEditorState(q) {',`function renderEditorState(q) {
  mountOskarLinks($('editorView').querySelector('.editorHeadCopy'),()=>emmiTeacherHere()&&q.ownerId===state.user.uid&&q.id===state.currentQuiz?.id&&!q.rightsHold);`);
app=once(app," const cards=[...$('questionList').querySelectorAll('.digitizedQuestion[data-id]')];",` const cards=[...$('questionList').querySelectorAll('.digitizedQuestion[data-id]')];
 const picker=document.querySelector('#gcOriginalSheet select[aria-label="Aufgabe für Emmi"]');
 const menu=picker?.closest('details');
 if(menu&&!menu.dataset.emmiShown){menu.dataset.emmiShown='1';menu.open=true;
   const title=menu.querySelector('summary');if(title)title.textContent='Emmi · Aufgabentext bearbeiten';
   const host=menu.parentElement;
   if(host?.id==='gcOriginalSheet')host.prepend(menu);
 }`);
// A teacher may adjust points repeatedly before saving. Keep the first
// verified score, then validate the exact old geometry before any write.
for(const event of ['input','change']){
  const anchor='    points.addEventListener("'+event+'", (e) => {';
  app=once(app,anchor,anchor+'\n      rememberPaperAdjustment(q);');
}
app=once(app,'  const error = validateQuiz() || (firebaseConfig.projectId',`  if(state.questions.some(isOriginalImage)){
    const rows=state.questions,quiz=state.currentQuiz,actor=state.user?.uid,epoch=authStateGeneration,rev=draftRevision;
    const current=()=>rows===state.questions&&quiz===state.currentQuiz&&actor===state.user?.uid&&
      epoch===authStateGeneration&&draftRevision===rev;
    const stale=[];
    for(const [i,row] of rows.entries()){
      if(!isOriginalImage(row))continue;
      if(!current())return false;
      if(!await reconcilePaperAdjustment(row,current)&&!await readOriginalCrop(row))stale.push(i);
    }
    if(!current())return false;
    if(stale.length){
      const ids=stale.map(i=>i+1).join(', ');
      if(!confirm('Geänderte Aufgaben ('+ids+'). Die bisherigen Antwortfelder passen möglicherweise nicht mehr zum Original. Soll das Bild als normale Abbildung mit separater Eingabe gespeichert werden? Mit Abbrechen kannst du die Änderungen zuvor prüfen.'))return false;
      if(!current())return false;
      for(const i of stale)rows[i].imageAlt='Abbildung zur Aufgabe';
      markDirty();
    }
  }
  const error = validateQuiz() || (firebaseConfig.projectId`);
// Raw coordinates are storage-only. Keep them out of labels and Emmi prompts.
app=once(app,'    qRoot.appendChild(section);','    qRoot.appendChild(section);\n    finishNativeStudentLayout(section,q);\n    void mountOriginalView(section,q);');
app=app.replace(/^  copy\.mediaIntent = .*$/m,line=>'  copy.mediaIntent = isOriginalImage(q) ? {kind:"none",prompt:"",altText:""} : '+line.split(' = ')[1]);
app=once(app,'fixedImageAlt: String(question.imageAlt || "")','fixedImageAlt: originalAltText(question)');
for(const anchor of ['escapeHtml(q.imageAlt || contentLabels.questionImage)','escapeHtml(q.imageAlt || "Abbildung zur Aufgabe")','escapeHtml(q.imageAlt || "")','img.alt = q.imageAlt ||']){
  app=once(app,anchor,anchor.replace('q.imageAlt','originalAltText(q)'));
}
app=once(app,'    alt.querySelector("input").addEventListener("input",','    if(isOriginalImage(q)) alt.querySelector("input").readOnly=true;\n    alt.querySelector("input").addEventListener("input",');
app=once(app,'    q.imageAlt = q.imageAlt || "";','    q.imageAlt = isOriginalImage(q) ? "" : q.imageAlt || "";');
app=once(app,'    container.appendChild(preview);\n\n    const alt = document.createElement("label");',`    container.appendChild(preview);
    if(q.type==='text'&&q.manualReview&&q.imageDataUrl&&emmiTeacherHere()){
      const actor=state.user.uid,epoch=authStateGeneration,quiz=state.currentQuiz;
      const valid=()=>emmiTeacherHere()&&authStateGeneration===epoch&&state.user.uid===actor&&
        state.currentQuiz===quiz&&quiz?.ownerId===actor&&!quiz.published&&!quiz.rightsHold&&state.questions.includes(q);
      if(valid())mountLayerEditor(container,q,valid,()=>{markDirty();renderQuestions();toast('Änderung übernommen. Bitte die Musterlösung prüfen.');});
    }

    const alt = document.createElement("label");`);
app=once(app,'      const inp = document.createElement("input");\n      inp.type = "text";\n      inp.name = q.id;',`      const inp = document.createElement(isOriginalImage(q)||q.manualReview?"textarea":"input");
      if(inp.tagName==="INPUT")inp.type="text";
      else {inp.setAttribute("aria-label","Antwort");inp.rows=4;}
      inp.name = q.id;`);
app=once(app,'    state.questions = qs.docs.map((d) => {\n      const solutionAsset = solutionAssetByQuestion.get(d.id) || {};',`    const paperLayouts=new Map();
    state.questions = qs.docs.map((d) => {
      const solutionAsset = solutionAssetByQuestion.get(d.id) || {};`);
app=once(app,'      if (q.digitization?.version !== 1) initializeTypeData(item, item.type || "single");',`      if(typeof item.paperPartsV1==='string' && item.id===d.id)paperLayouts.set(d.id,item.paperPartsV1);
      delete item.paperPartsV1;
      if (q.digitization?.version !== 1) initializeTypeData(item, item.type || "single");`);
// Only restore teacher-side layers after the live owner and server questions are known.
app=once(app,'    state.loadedQuestionIds = new Set(state.questions.map((x) => x.id));\n    renderEditorState(q);',`    if(q.digitization?.version!==1 && !q.rightsHold && emmiTeacherHere() &&
      state.questions.some(row=>row.type==='text'&&row.manualReview&&row.imageDataUrl&&(isOriginalImage(row)||/^Aufgabenblatt, Seite [0-9]+$/.test(row.imageAlt||'')))){
      const epoch=authStateGeneration,rows=state.questions;
      const active=()=>current()&&uid===state.user?.uid&&q.ownerId===uid&&authStateGeneration===epoch&&
        state.currentQuiz===q&&state.questions===rows&&emmiTeacherHere();
      const restored=await loadPaperLayers({uid,quizId:code,questions:rows,current:active});
      if(!active())return;
      for(const row of rows){
        if(!active())return;
        if(paperLayouts.has(row.id))await restoreSavedPaperLayout({uid,quizId:code,current:active},row,paperLayouts.get(row.id));
      }
      if(!active())return;
      if(restored.status==='unavailable'&&!paperLayouts.size)toast('Lokale Bearbeitungsebenen nicht verfügbar. Das gespeicherte Aufgabenbild bleibt erhalten.');
    }
    state.loadedQuestionIds = new Set(state.questions.map((x) => x.id));
    renderEditorState(q);`);
app=once(app,'  const saveAccount = state.user?.uid;',`  const saveAccount = state.user?.uid;
  const paperRows=state.questions;
  const paperEpoch=typeof emmiTeacherHere==='function'&&emmiTeacherHere()&&
    paperRows.some(row=>row.type==='text'&&row.manualReview&&row.imageDataUrl&&(isOriginalImage(row)||/^Aufgabenblatt, Seite [0-9]+$/.test(row.imageAlt||'')))?authStateGeneration:null;`);
app=once(app,'    const currentIds = new Set();\n    const audioDrafts = [];',`    const paperLayouts=new Map();
    const paperActive=()=>paperEpoch!==null&&saveAccount===state.user?.uid&&paperEpoch===authStateGeneration&&
      emmiTeacherHere()&&state.currentQuiz?.ownerId===saveAccount&&state.currentQuiz.id===code&&state.questions===paperRows&&
      draftRevision===revisionAtSave;
    if(paperEpoch!==null){
      for(const row of paperRows){
        if(!paperActive())return false;
        const raw=await savedPaperLayout({uid:saveAccount,quizId:code,current:paperActive},row);
        if(raw)paperLayouts.set(row,raw);
      }
      if(!paperActive())return false;
    }
    const currentIds = new Set();
    const audioDrafts = [];`);
app=once(app,'        ...sanitizeQuestionForSave(q,true),\n        position: q.position,',`        ...sanitizeQuestionForSave(q,true),
        ...(paperActive()&&paperLayouts.has(q)?{paperPartsV1:paperLayouts.get(q)}:{}),
        position: q.position,`);
app=once(app,'    if (draftRevision === revisionAtSave) markSaved();',`    let paperSaved=null;
    if(paperEpoch!==null && draftRevision===revisionAtSave){
      const samePaper=()=>saveAccount===state.user?.uid&&paperEpoch===authStateGeneration&&emmiTeacherHere()&&
        state.currentQuiz?.ownerId===saveAccount&&state.currentQuiz.id===code&&state.questions===paperRows;
      if(!samePaper())return false;
      paperSaved=await savePaperLayers({uid:saveAccount,quizId:code,questions:paperRows,
        current:()=>samePaper()&&draftRevision===revisionAtSave});
      if(!samePaper())return false;
    }
    if (draftRevision === revisionAtSave) markSaved();`);
app=once(app,'    if (showMessage) toast("Test gespeichert.");\n    return true;\n  } catch (err) {\n    console.error(err);\n    if (manualDraftId',`    if(paperSaved?.status==='unavailable')toast('Test gespeichert. Lokale Rückgängig-Funktion beim nächsten Öffnen nicht verfügbar.','error');
    else if(showMessage)toast(paperSaved?.status==='saved'?'Test und bearbeitbare Bereiche gespeichert.':'Test gespeichert.');
    return true;
  } catch (err) {
    console.error(err);
    if (manualDraftId`);
app=once(app,'    await deleteDoc(doc(db, "quizzes", code));\n    if (admin) await writeAdminAudit("quiz_deleted_permanently",',`    await deleteDoc(doc(db, "quizzes", code));
    if(q?.ownerId && q.ownerId===state.user?.uid && emmiTeacherHere()){
      const uid=q.ownerId,epoch=authStateGeneration;
      await forgetPaperLayers({uid,quizId:code,current:()=>uid===state.user?.uid&&epoch===authStateGeneration&&emmiTeacherHere()});
    }
    if (admin) await writeAdminAudit("quiz_deleted_permanently",`);
app=once(app,'  return keepLoadedCriteria?legacyCriteriaSaveGuard.preserve(authored,q):authored;',`  if(keepLoadedCriteria)preserveReviewedPaperCriteria(authored,q);
  return keepLoadedCriteria?legacyCriteriaSaveGuard.preserve(authored,q):authored;`);
app=addTaskAssessment(app,once);
app=addEditorSave(app,once);
mkdirSync(out);
buildSecure(secureDir,out);
writeFileSync(join(out,'app.js'),app);
writeFileSync(join(out,'old-test-digitization.mjs'),entry);

const localText=name=>readFileSync(new URL(name,import.meta.url),'utf8');
const parts=[
  localText('editor-save.mjs'),
  localText('wilma-tasks.mjs'),
  localText('wilma-tasks-ui.mjs').replace(/^import .*$/gm,''),
  localText('answer-fields.mjs'),
  localText('owned-template.mjs'),
  localText('original-crops.mjs'),
  ...['pdf-elements.mjs','photo-page.mjs','layout-repair.mjs','review-model.mjs','review-export.mjs','review-ui.mjs','native-scan.mjs','scan-elements.mjs','paper-parts.mjs','paper-flow.mjs','layer-store.mjs','table-recovery.mjs','parts-editor.mjs','oskar-auto.mjs','layer-ui.mjs']
    .map(name=>localText(name).replace(/^import .*$/gm,'')),
  localText('original-view.mjs').replace(/^import .*$/gm,''),
  localText('remy-format.mjs').replace(/^import .*$/gm,''),
  localText('remy-editor.mjs').replace(/^import .*$/gm,''),
  ...['native-art.mjs','native-vision.mjs','native-reading.mjs','native-price.mjs','native-tasks.mjs','native-fields.mjs','native-ui.mjs']
    .map(name=>localText(name).replace(/^import .*$/gm,'')),
  localText('import-revision.mjs'),
  localText('paper-check.mjs').replace(/^import .*(?:answer-fields|owned-template|original-crops|original-view|paper-flow|layer-ui|layout-repair|photo-page|native-ui)\.mjs.*$/gm,''),
  localText('fields.mjs').replace(/^export /gm,''),
  once(localText('score-loader.js'),'  return gcReadPoints;', '  return Object.assign(gcReadPoints,{load});'),
  'const roomStyle='+JSON.stringify(localText('sheet-room.css'))+';',
  localText('sheet-room.mjs').replace(/^import .*$/m,'').replace(/^export /gm,'')
];
writeFileSync(join(out,'paper-check.mjs'),parts.join('\n'));
writeFileSync(join(out,'paper-check.css'),localText('paper-check.css')+'\n'+localText('review-ui.css')+'\n'+localText('remy-editor.css')+'\n'+localText('wilma-tasks.css')+'\n'+localText('native-ui.css'));
