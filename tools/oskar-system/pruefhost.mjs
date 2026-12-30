// Offline test harness for the exact four pinned production inputs.
// Synthetic data and provider doubles only. Nothing here enters the output delta.
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {generate,before} from './integrieren.mjs'

export function harness(root,html){
  const web=Object.fromEntries(Object.keys(before).map(name=>[name,readFileSync(resolve(root,name),'utf8')]))
  const delta=generate(web,html)
  const app=delta['app.js']
  function original(name){
    const src=app.match(new RegExp('^(?:async )?function '+name+'\\([^]*?\\n\\}','m'))
    if(!src)throw Error('Missing host function '+name)
    return src[0]
  }
  const names=['lessonActor','lessonValid','lessonTransfer','isAdmin','isSuspended','resumeManualDraft','newQuestion',
    'initializeTypeData','round1','validateQuizQuestions','normalizeImportedQuestion','normalizeQuestionTypeLoose',
    'canonicalImportToken','looseField','numberLoose','pushUnique','booleanLoose','wholeTestRevisionFingerprint',
    'wholeTestRevisionLocked','wholeTestRevisionSource','restoreWholeRevisionMedia','handleEmmiWholeTestRequest',
    'handleEmmiWholeTestUndo','questionForAi','sanitizeQuestionForSave','openAiView','resetAiFormForNewTest']
  const packageSource=app.slice(app.indexOf('var adminOskar=(function setupLabor()')).replace(
    /await import\('\.\/oskar-system\/host\.mjs\?v=[0-9a-f]+'\)/,'await getLaborModule()')
  if(!packageSource.includes('await getLaborModule()'))throw Error('Incorrect bootstrap')
  const originalFns=names.map(original).join('\n')
  const mocks=`
    const state={user:{uid:'A'},profile:{role:'admin',status:'active'},questions:[],aiJobs:[],aiMaterials:[]}
    const auth={currentUser:state.user}
    let authStateGeneration=1,guestTourRepo=null,view='adminView',grade=0,source='server',seen=0
    const db={},currentViewId=()=>view, quizDefaults=()=>({contentLocale:'de-DE'})
    const toast=()=>{}, markDirty=()=>{state.isDirty=true},renderQuestions=()=>{},deepClone=structuredClone
    const randomCode=()=>'LOCAL',randomId=()=>'synthetic',questionReviewKey=JSON.stringify
    const getQuestionAudioSrc=()=>'',getQuestionImageSrc=()=>'',aiFriendlyError=e=>e.message
    const QUESTION_TYPES=[['text','Freitext'],['number','Zahl']]
    const updateAiTypeCount=()=>{},updateAiCreationSummary=()=>{},updateAiImageControls=()=>{},updateAiAudioControls=()=>{}
    const updateAiPointsControls=()=>{},renderAiMaterials=()=>{},setAiProgress=()=>{},renderAiJobs=()=>{},escapeHtml=x=>x
    const crewTour=null,firstAiGuideStep='',getSettings=()=>({}),handleAiMaterialFiles={}
    const aiApi={status:async()=>({}),reviseWholeTest:async({test})=>{
      seen++
      if(test.questions.length!==1||test.questions[0].numericAnswer!==9)throw Error('Invalid editor source')
      return {test:{questions:[{...test.questions[0],text:'4 + 6 = ?',numericAnswer:10}]}}
    }}
    const canLeaveTeacherView=async()=>true,switchAdminTab=()=>{}
    const showView=id=>{view=id;adminOskar?.sync(id)}
    const openCreateView=()=>showView('createView'),renderEditorState=()=>showView('editorView')
    const doc=(db,c,id)=>{if(c!=='users'||id!=='A')throw Error('Unexpected access');return id}
    const profile=(fromCache=false,role='admin')=>({exists:()=>true,data:()=>({status:'active',role}),metadata:{fromCache,hasPendingWrites:false}})
    const getDoc=async()=>profile(source==='cache',source==='teacher'?'teacher':'admin')
    let listener=null
    const onSnapshot=(ref,options,fn)=>{listener=fn;fn(profile(true));queueMicrotask(()=>{if(listener===fn)fn(profile())});return()=>{listener=null}}
  `
  return {web,delta,originalFns,packageSource,mocks}
}
