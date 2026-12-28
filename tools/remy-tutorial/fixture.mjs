// Synthetic teacher & prepared answer. Only served inside the recording context.
if (typeof window.__demoStore!=='function'||!['http://127.0.0.1:35901','https://gradecrew-staging-2026.web.app'].includes(location.origin)) throw Error('Nur im lokalen Bedienungstest.');
const teacher={uid:'demo-teacher',displayName:'Lehrkraft Demo',email:'demo@example.invalid',emailVerified:true,getIdToken:async()=>'demo'};
const created=Date.now()-35000;
const dbData={['users/'+teacher.uid]:{displayName:teacher.displayName,role:'teacher',crewTourCompletedAt:created,
  crewTourOfferHandledAt:created,teacherTourDone:true,settings:{},lastActiveAt:created}};
Object.assign(dbData,await window.__demoStore());
const app={options:{projectId:'gradecrew-staging-2026'}}, auth={currentUser:teacher};
const log=window.__demoCalls=[];
const refFor=(kind,parts)=>({kind,path:[parts[0]?.path,...parts.slice(1)].filter(Boolean).join('/')});
const metadata={fromCache:false,hasPendingWrites:false};
const snap=path=>({metadata,id:path.split('/').at(-1),ref:{path},exists:()=>Object.hasOwn(dbData,path),data:()=>dbData[path]});
const many=path=>{
  const docs=Object.keys(dbData).filter(p=>p.startsWith(path+'/')&&!p.slice(path.length+1).includes('/')).map(snap);
  return {metadata,docs,size:docs.length,empty:!docs.length,forEach:cb=>docs.forEach(cb)};
};
const listeners=new Map();
function notify(path){listeners.get(path)?.forEach(f=>f());}
export const getApp=()=>app,getApps=()=>[app],initializeApp=()=>app,getAuth=()=>auth,getFirestore=()=>({}),getFunctions=()=>({}),getStorage=()=>({});
export const onAuthStateChanged=(_,cb)=>{const timer=setTimeout(()=>cb(teacher),1);return ()=>clearTimeout(timer)};
export const collection=(...p)=>refFor('many',p),doc=(...p)=>refFor('one',p),query=r=>r,where=()=>null,orderBy=()=>null,
  limit=()=>null,startAfter=()=>null,collectionGroup=(db,p)=>collection(db,p),serverTimestamp=()=>Date.now(),Timestamp={now:()=>Date.now(),fromMillis:v=>v};
export const getDoc=async r=>snap(r.path),getDocs=async r=>many(r.path),onSnapshot=(r,...opts)=>{
  const cb=typeof opts[0]==='function'?opts[0]:opts[1];
  const emit=()=>cb(r.kind==='one'?snap(r.path):many(r.path));
  if(!listeners.has(r.path))listeners.set(r.path,new Set());
  listeners.get(r.path).add(emit);
  const timer=setTimeout(emit,1);
  return ()=>{clearTimeout(timer);listeners.get(r.path).delete(emit)};
};
const no=()=>{throw Error('Unerwartete Aktion im Bedienungstest');};
// A normal question save replaces the document. Merging unconditionally
// resurrects obsolete original-paper layout data after a format conversion.
export const setDoc=async(r,delta,options={})=>{
  if(delta.published===true||delta.shareEnabled===true||options.mergeFields)no();
  dbData[r.path]=options.merge?{...dbData[r.path],...delta}:{...delta};
  if(r.path.startsWith('quizzes/'))await window.__demoStore([[r.path,dbData[r.path]]]);
};
export const updateDoc=(r,delta)=>setDoc(r,delta,{merge:true});
export const runTransaction=async(_db,fn)=>fn({get:getDoc,set:setDoc,update:updateDoc});
export const addDoc=no,deleteDoc=no,createUserWithEmailAndPassword=no,signInWithEmailAndPassword=no,
  sendPasswordResetEmail=no,sendEmailVerification=no,signOut=no,updateProfile=no,connectAuthEmulator=no,
  connectFirestoreEmulator=no,connectFunctionsEmulator=no,ref=no,uploadBytesResumable=no,deleteObject=no;
const jobId='DEMOJOB', quizId='PROBE7';
const prepared=[
  {type:'single',text:'Ein Rucksack kostet 80 €. Du bekommst 25 % Rabatt. Welchen Anteil des Preises bezahlst du?',points:1,
    options:[{text:'25 %',correct:false},{text:'50 %',correct:false},{text:'75 %',correct:true},{text:'100 %',correct:false}]},
  {type:'number',text:'Der Rucksack kostet regulär 80 €. Wie viel Euro sparst du bei 25 % Rabatt?',numericAnswer:20,unit:'€',tolerance:0,points:2},
  {type:'text',text:'Im zweiten Laden kostet derselbe Rucksack 65 €. Wo ist er günstiger? Begründe mit einer Rechnung.',
    manualReview:true,acceptedAnswers:['80 € − 20 € = 60 €. Im ersten Laden ist er 5 € günstiger.'],points:3}
];
function prepare(request){
  const job={topic:request.topic,subject:request.subject,requestedCount:prepared.length,ownerId:teacher.uid,createdAt:Date.now()};
  const key='aiJobs/'+jobId;
  dbData[key]={...job,status:'running'};
  notify('aiJobs');
  setTimeout(async()=>{
    seed(request);
    await window.__demoStore(Object.entries(dbData).filter(([k])=>k.startsWith('quizzes/')));
    dbData[key]={...job,status:'ready',quizId,progress:100};
    notify('aiJobs');notify('quizzes');
  },1450);
  return {data:{jobId}};
}
export const httpsCallable=(_,name)=>async request=>{
  log.push({name,action:request?.action});
  if(typeof window.__paperApi==='function'&&['getAssessmentInfo','startAssessmentAttempt','resumeAssessmentAttempt','submitAssessmentAttempt'].includes(name))
    return {data:await window.__paperApi(name,request)};
  if(name==='billingPilot'&&request?.action==='access')return {data:{enforced:true,featureCodes:['test.edit','test.create','test.ai'],status:'active'}};
  if(name==='billingPilot'&&request?.action==='createQuiz'){
    if(request.kind!=='manual'||!request.quiz||request.quiz.published||request.questions)no();
    const code='TSTP2DE8';
    if(dbData['quizzes/'+code])no();
    await setDoc({path:'quizzes/'+code},{...request.quiz,ownerId:teacher.uid,accessCode:code,createdAt:Date.now(),updatedAt:Date.now()});
    return {data:{code}};
  }
  if(name==='startAiTestJob'){
    window.__demoRequest=request;
    return prepare(request);
  }
  return {data:{}};
};
export const writeBatch=()=>{
  const changes=[];
  return {set:(...args)=>changes.push(args),update:(r,delta)=>changes.push([r,delta,{merge:true}]),
    delete:no, commit:async()=>{for(const entry of changes)await setDoc(...entry);}};
};
export const getCountFromServer=async r=>({data:()=>({count:many(r.path).size})});

function seed(request){
    const base='quizzes/'+quizId;
    dbData[base]={title:request.topic,subject:request.subject,grade:request.grade,ownerId:teacher.uid,
      published:false,shareEnabled:false,questionCount:3,totalPoints:6,updatedAt:Date.now(),
      createdAt:Date.now(),generationStatus:'ready',generationJobId:jobId,contentLocale:'de-DE',gradingLocale:'de-DE'};
    prepared.forEach((q,i)=>{dbData[base+'/questions/q'+i]={...q,position:i+1};});
}
