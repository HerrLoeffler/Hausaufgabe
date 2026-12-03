import {mountLiveReview} from './live-review.mjs';
import {initializeApp} from 'https://www.gstatic.com/firebasejs/12.4.0/firebase-app.js';
import {getAuth,onAuthStateChanged,signInWithEmailAndPassword,signOut} from 'https://www.gstatic.com/firebasejs/12.4.0/firebase-auth.js';
import {getFirestore,doc,getDoc} from 'https://www.gstatic.com/firebasejs/12.4.0/firebase-firestore.js';
import {getFunctions,httpsCallable} from 'https://www.gstatic.com/firebasejs/12.4.0/firebase-functions.js';
import {firebaseConfig} from './firebase-config.js';
import {mountRecipe} from './recipe-view.mjs';
import {mountRhythm} from './rhythm-view.mjs';
import {mountPitch} from './pitch-view.mjs';
import {attachDictation} from './dictation.mjs';

if(firebaseConfig.projectId!=='gradecrew-staging-2026')throw Error('Dieses Labor läuft nur im Testprojekt.');
const app=initializeApp(firebaseConfig),auth=getAuth(app),db=getFirestore(app),fn=getFunctions(app,'europe-west1');
const api=async data=>(await httpsCallable(fn,'remyMehrfeld30Review',{timeout:85000})(data)).data;
const start=async data=>(await httpsCallable(fn,'sequence28StartAiTestJob',{timeout:70000})(data)).data;
const $=id=>document.getElementById(id);
const message=text=>{$('status').textContent=text;};
const ROUND_TWO='REMYRND2',ROUND_THREE='REMYRND3',ROUND_FOUR='REMYRND4',ROUND_FIVE='REMYRND5',MIXED='REMYMIX6';
const TRAINING='training:dreisatz60-20261118-v1',GRAPH='training:fields-arrows8-20261118-v1';
const groupNames={direkt:'Direkter Dreisatz',umgekehrt:'Umgekehrter Dreisatz',physik:'Physik · Übergänge',gegenprobe:'Gegenprobe · Formatwahl',eigener:'Dein KI-Stapel'};
let uid='',tasks=[],index=0,answer=null,renderer=null,stack='seed',expected=30,epoch=0,rating=false,watching=false;

const key=name=>'remy-mehrfeld30:'+uid+':'+name;
function saved(name){
  try{return JSON.parse(localStorage.getItem(key(name))||'null');}catch{return null;}
}
function save(name,data){
  if(data===null)localStorage.removeItem(key(name));
  else localStorage.setItem(key(name),JSON.stringify(data));
}
const noteVoice=attachDictation({window,button:$('noteMic'),input:$('quickNote'),status:$('noteVoiceStatus'),instruction:'Grün oder Rot speichert deine Notiz.'});
const wishVoice=attachDictation({window,button:$('wishMic'),input:$('mainWish'),status:$('wishVoiceStatus'),instruction:'Danach auf Mit KI erstellen klicken.'});
$('quickNote').addEventListener('input',()=>{const task=tasks[index];if(task)save('note:'+task.version,$('quickNote').value);});
function fields(task){return {quizId:task.quizId,id:task.id,version:task.version};}
function mountDiagram(host,diagram){
  host.classList.add('flow-preview');
  const fields=new Map(diagram.fields.map(f=>[f.id,f]));
  const root=document.createElement('div'),branches=document.createElement('div');
  root.className='flow-branch';branches.className='flow-branches';
  if(diagram.branchRoot){
    const label=document.createElement('strong');
    label.className='flow-node';label.textContent=diagram.branchRoot;
    root.append(label,branches);host.append(root);
  }
  for(const [pathIndex,path] of diagram.paths.entries()){
    const heading=document.createElement('h4'),line=document.createElement('div');
    heading.textContent=path.title;
    line.className='flow-line';
    for(const step of path.steps){
      if(Object.hasOwn(step,'field')){
        const def=fields.get(step.field),label=document.createElement('label');
        const input=document.createElement(def.mode==='choice'?'select':'input');
        label.className='flow-field';
        label.textContent=def.label;
        if(def.mode==='choice'){
          for(const choice of ['',...def.options]){
            const option=document.createElement('option');
            option.value=choice;option.textContent=choice||'Bitte wählen';
            input.append(option);
          }
        }else{
          input.type='text';input.maxLength=120;input.autocomplete='off';
          if(def.mode==='number')input.inputMode='decimal';
        }
        input.dataset.diagramField=def.id;
        label.append(input);line.append(label);
      }else if(Object.hasOwn(step,'arrow')){
        const edge=document.createElement('span'),symbol=document.createElement('span');
        edge.className='flow-arrow';symbol.className='flow-symbol';symbol.textContent='→';
        if(step.arrow)edge.append(document.createTextNode(step.arrow));
        edge.append(symbol);line.append(edge);
      }else{
        const node=document.createElement('span');node.className='flow-node';node.textContent=step.label;
        line.append(node);
      }
    }
    (diagram.branchRoot?branches:host).append(heading,line);
  }
}
function render(moveFocus=false){
  noteVoice.cancel();
  renderer?.destroy?.();
  renderer=null;
  const old=$('answer'),host=old.cloneNode(false);
  old.replaceWith(host);
  host.classList.remove('flow-preview');
  $('score').textContent='';
  $('trainingExplain').hidden=!stack.startsWith('training:');
  $('trainingReport').hidden=true;
  $('trainingReport').replaceChildren();
  $('feedback').hidden=true;
  $('feedback').reset();
  const task=tasks[index];
  $('review').hidden=!task;
  if(!task)return;
  $('quickNote').value=saved('note:'+task.version)??task.review?.comment??'';
  $('noteVoiceStatus').textContent='';
  $('scoreButton').hidden=!!task.notice;
  answer=null;
  const rated=tasks.filter(t=>t.review).length;
  $('group').textContent=task.subject?[task.subject,task.shape].filter(Boolean).join(' · '):(groupNames[task.group]||task.group);
  $('taskTitle').hidden=!task.heading;
  $('taskTitle').textContent=task.heading||'';
  $('position').textContent='Aufgabe '+(index+1)+' von '+tasks.length;
  $('jump').value=String(index);
  $('progress').textContent=rated+' von '+tasks.length+' bewertet';
  $('meter').max=tasks.length;
  $('meter').value=rated;
  $('prompt').textContent=task.text;
  $('verdict').textContent=task.review?.verdict==='good'?'Als gut gespeichert':task.review?.verdict==='bad'?'Zur Überarbeitung markiert':'Noch offen';
  $('prev').disabled=index===0;
  $('next').disabled=index===tasks.length-1;
  if(task.pitch)mountPitch(host,task.pitch,value=>{answer=value;});
  else if(task.rhythm)renderer=mountRhythm(host,task.rhythm,()=>api({action:'listenRhythm',...fields(task)}),value=>{answer=value;});
  else if(task.recipe)mountRecipe(host,task.recipe,value=>{answer=value;});
  else if(task.diagram)mountDiagram(host,task.diagram);
  else if(task.visual)renderer=globalThis.GCRenderer.mount(host,task.visual,null,{inlineConnectionLabels:true,onAnswer:value=>{answer=value;}});
  else if(!task.notice)task.options.forEach((text,i)=>{
    const label=document.createElement('label'),radio=document.createElement('input');
    label.className='choice';
    radio.type='radio';radio.name='answer';
    radio.addEventListener('change',()=>{answer=i;});
    label.append(radio,document.createTextNode(text));
    host.append(label);
  });
  if(moveFocus)$('position').focus();
}
async function load(quizId=null){
  noteVoice.cancel();
  const requestEpoch=++epoch,owner=uid;
  renderer?.destroy?.();
  renderer=null;
  $('review').hidden=true;
  try{
    const result=await api({action:'list',...(quizId?{quizId}:{})});
    if(epoch!==requestEpoch||uid!==owner)return;
    tasks=result.tasks;expected=result.expected;
    stack=quizId||'seed';
    $('jumpLabel').hidden=stack!==MIXED&&!stack.startsWith('training:');
    if(stack===MIXED||stack.startsWith('training:'))$('jump').replaceChildren(...tasks.map((task,i)=>{
      const option=document.createElement('option');
      option.value=String(i);option.textContent=(i+1)+' · '+(task.heading||task.subject);
      return option;
    }));
    save('stack',stack);
    const savedVersion=saved('position:'+stack);
    const stored=tasks.findIndex(t=>t.version===savedVersion);
    const firstOpen=tasks.findIndex(t=>!t.review);
    index=stored>=0?stored:Math.max(0,firstOpen);
    render();
    message(stack.startsWith('training:')?tasks.length+' von '+expected+' Erprobungen sind geprüft und bereit.':quizId===MIXED?'Kreativmix · 30 redaktionell entworfene Aufgaben.':quizId===ROUND_FIVE?'Zwei Aufgaben zum Setzen von Tonhöhen.':quizId===ROUND_FOUR?'Drei Hörbeispiele mit verschiedenen Hilfen.':quizId===ROUND_THREE?'Runde 3 zeigt die überarbeiteten Beispiele.':quizId===ROUND_TWO?'Runde 2 zeigt redaktionell entworfene Aufgaben.':quizId?'Dein Stapel ist bereit.':tasks.length===expected?'Der erste Stapel ist bereit.':tasks.length+' von '+expected+' Aufgaben sind derzeit verfügbar.');
  }catch(e){
    if(epoch===requestEpoch&&uid===owner)message(e.message||'Der Stapel konnte nicht geladen werden.');
  }
}
function step(indexNext){
  if(rating||!tasks[indexNext])return;
  index=indexNext;
  save('position:'+stack,tasks[index].version);
  render(true);
}
async function rate(verdict,reason='',comment=''){
  const task=tasks[index],owner=uid,view=epoch;
  if(rating||!task)return;
  const pending=saved('pending-rating');
  const same=pending?.version===task.version&&pending.verdict===verdict&&pending.reason===reason&&pending.comment===comment;
  const payload=same?pending:{action:'rate',...fields(task),verdict,reason,comment,eventId:crypto.randomUUID()};
  if(pending&&!same){
    message('Eine Rückmeldung ist noch nicht bestätigt. Lade die Seite neu, um sie erneut zu prüfen.');
    return;
  }
  rating=true;
  for(const id of ['good','bad','seed','roundTwo','roundThree','roundFour','roundFive','mixed','trainingDeck','trainingLast','jump','last'])$(id).disabled=true;
  try{
    save('pending-rating',payload);
    const result=await api(payload);
    if(owner!==uid)return;
    save('pending-rating',null);
    if(epoch!==view)return;
    task.review=result.rating;
    save('note:'+task.version,null);
    rating=false;
    if(index+1<tasks.length)step(index+1);
    else render();
    message('Rückmeldung gespeichert.');
  }catch(e){
    if(uid===owner){
      if(['functions/invalid-argument','functions/failed-precondition','functions/permission-denied'].includes(e.code))save('pending-rating',null);
      message(e.message||'Rückmeldung noch nicht bestätigt.');
    }
  }finally{
    rating=false;for(const id of ['good','bad','seed','roundTwo','roundThree','roundFour','roundFive','mixed','trainingDeck','trainingLast','jump','last'])$(id).disabled=false;
  }
}
$('prev').onclick=()=>step(index-1);
$('next').onclick=()=>step(index+1);
async function quickRate(verdict){
  const task=tasks[index],owner=uid;
  await noteVoice.stop();
  if(uid!==owner||tasks[index]!==task)return;
  return rate(verdict,'',$('quickNote').value.trim());
}
$('good').onclick=()=>quickRate('good');
$('bad').onclick=()=>quickRate('bad');
$('cancel').onclick=()=>{$('feedback').hidden=true;$('bad').focus();};
$('feedback').onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);void rate('bad',f.get('reason'),f.get('comment'));};
$('scoreButton').onclick=async()=>{
  const task=tasks[index],owner=uid;
  if(!task)return;
  const submission=task.diagram
    ?Object.fromEntries([...$('answer').querySelectorAll('[data-diagram-field]')].map(input=>[input.dataset.diagramField,input.value]))
    :answer;
  const current=()=>uid===owner&&tasks[index]===task;
  const output=$('score');
  output.textContent='Wird ausgewertet …';
  $('scoreButton').disabled=true;
  try{
    const result=await api({action:'score',...fields(task),answer:submission});
    if(current()){
      const number=new Intl.NumberFormat('de-DE');
      output.textContent=number.format(result.points)+' von '+number.format(result.maxPoints)+' Punkten';
    }
  }catch{
    if(current())output.textContent='Die Auswertung war nicht möglich. Bitte erneut versuchen.';
  }finally{$('scoreButton').disabled=false;}
};
$('seed').onclick=()=>load();
$('roundTwo').onclick=()=>load(ROUND_TWO);
$('roundThree').onclick=()=>load(ROUND_THREE);
$('roundFour').onclick=()=>load(ROUND_FOUR);
$('roundFive').onclick=()=>load(ROUND_FIVE);
$('mixed').onclick=()=>load(MIXED);
$('jump').onchange=()=>step(Number($('jump').value));
$('last').onclick=()=>load(saved('last'));
$('logout').onclick=()=>signOut(auth);
$('login').onsubmit=async e=>{
  e.preventDefault();const f=new FormData(e.target);
  try{await signInWithEmailAndPassword(auth,f.get('email'),f.get('password'));e.target.reset();}
  catch{message('Anmeldung nicht möglich. Bitte prüfe dein Testkonto.');}
};
async function watch(dispatch=false){
  const owner=uid;
  let job=saved('job');
  if(watching||!job)return;
  watching=true;$('resume').hidden=true;$('generate').disabled=true;
  try{
    if(dispatch){
      const result=await start(job.input);
      if(owner!==uid)return;
      job={...job,id:result.jobId};save('job',job);
    }
    if(!job.id)throw Error('Der Start ist noch nicht bestätigt. Prüfe dieselbe Anfrage erneut.');
    for(let i=0;i<90&&owner===uid;i++){
      const snap=await getDoc(doc(db,'aiJobs',job.id));
      if(owner!==uid)return;
      if(!snap.exists()||snap.data().ownerId!==owner)throw Error('Auftrag ist noch nicht bestätigt.');
      const state=snap.data();
      message(state.progressMessage||'Remy erstellt die Aufgaben …');
      if(state.status==='ready'){
        save('last',state.quizId);save('job',null);$('last').hidden=false;
        await load(state.quizId);return;
      }
      if(['failed','error','cancelled','expired'].includes(state.status)){
        save('job',null);throw Error(state.progressMessage||'Der Auftrag konnte nicht abgeschlossen werden.');
      }
      if(state.status==='queued'&&state.dispatchState==='pending'&&i>=1)throw Error('Der Auftrag ist gespeichert und wartet. Prüfe dieselbe Anfrage erneut.');
      await new Promise(resolve=>setTimeout(resolve,4000));
    }
    if(owner===uid)message('Remy arbeitet weiter. Du kannst den gespeicherten Auftrag erneut prüfen.');
  }catch(e){
    if(owner!==uid)return;
    if(!job.id&&['functions/permission-denied','functions/invalid-argument','functions/resource-exhausted','functions/failed-precondition'].includes(e.code))save('job',null);
    message(e.message||'Auftrag noch nicht bestätigt.');
  }finally{
    watching=false;
    if(uid===owner){$('resume').hidden=!saved('job');$('generate').disabled=!!saved('job');}
  }
}
$('resume').onclick=()=>watch(true);
$('wish').onsubmit=e=>{
  e.preventDefault();
  if(!uid||saved('job'))return;
  const f=new FormData(e.target),count=Number(f.get('count')),topic=String(f.get('wish')).trim(),subject=String(f.get('subject')).trim();
  if(!topic||!subject)return;
  const input={clientRequestId:'mehrfeld30-wish-'+crypto.randomUUID().slice(0,24),topic,subject,grade:f.get('grade'),count,points:2.5*count,
    allowedTypes:['visual','single'],allowedVisualFormats:['table','connections'],imageMode:'none',audioMode:'none',materials:[],materialMode:'inspiration',
    notes:'Verwende Mehrfeldtabellen oder Pfeile, wenn sie zum Lernziel passen. Bei ungeeignetem Lernziel wähle eine andere zulässige Darstellung. Keine Bilder oder Audios.'};
  save('job',{input});message('Remy startet den Auftrag …');void watch(true);
};
let recipeBusy=false;
async function runRecipe(){
  const pending=saved('recipe-job'),owner=uid;
  if(!pending||recipeBusy||!owner)return;
  recipeBusy=true;$('generateRecipe').disabled=true;$('resumeRecipe').disabled=true;
  const status=$('recipeStatus');
  status.textContent='Remy erstellt eine Aufgabe …';
  try{
    const result=(await httpsCallable(fn,'remyMehrfeld30Review',{timeout:85000})({action:'generateRecipe',...pending})).data;
    if(uid!==owner)return;
    if(result.status==='ready'){
      save('recipe-job',null);save('last-recipe',result.quizId);$('lastRecipe').hidden=false;
      status.textContent='Deine Aufgabe ist bereit.';await load(result.quizId);
    }else if(result.status==='failed'){
      save('recipe-job',null);status.textContent=result.message;
    }else status.textContent='Der Auftrag läuft. Prüfe später denselben Auftrag.';
  }catch(error){
    if(uid===owner){
      if(['functions/resource-exhausted','functions/invalid-argument','functions/permission-denied'].includes(error.code))save('recipe-job',null);
      status.textContent=error.message||'Der Auftrag ist noch nicht bestätigt.';
    }
  }finally{
    recipeBusy=false;
    if(uid===owner){
      const pending=!!saved('recipe-job');
      $('generateRecipe').disabled=pending;$('resumeRecipe').hidden=!pending;$('resumeRecipe').disabled=false;
    }
  }
}
$('recipeWish').onsubmit=e=>{
  e.preventDefault();
  if(!uid||saved('recipe-job'))return;
  const wish=String(new FormData(e.target).get('wish')||'').trim();
  if(wish.length<8)return;
  save('recipe-job',{requestId:crypto.randomUUID(),wish});void runRecipe();
};
$('resumeRecipe').onclick=()=>runRecipe();
$('lastRecipe').onclick=()=>load(saved('last-recipe'));
let trainingBusy=false;
async function runTraining(){
  let job=saved('training-job');
  const owner=uid,output=$('trainingStatus');
  if(!job||trainingBusy||!owner)return;
  trainingBusy=true;$('trainingGenerate').disabled=true;$('trainingResume').disabled=true;
  output.textContent='Remy erstellt den Entwurf …';
  try{
    if(!job.runId){
      const result=await api({action:'trainingCreate',requestId:job.requestId,wish:job.wish,...(job.family?{family:job.family}:{})});
      if(uid!==owner)return;
      job={...job,runId:result.runId};save('training-job',job);
    }
    for(let stage=0;stage<9&&uid===owner;stage++){
      const state=await api({action:'trainingStatus',runId:job.runId});
      if(uid!==owner)return;
      const c=state.cases[0];
      if(c.status==='ready'){
        save('training-job',null);save('last-training',state.quizId);$('trainingLast').hidden=false;
        output.textContent='Entwurf und unabhängige Prüfung sind gespeichert. Jetzt kannst du ausprobieren und Rückmeldung geben.';
        await load(state.quizId);return;
      }
      if(c.status==='rejected'&&c.attempt<3&&!c.errors.some(text=>/Budget|quota|API key|resource.exhausted|Modell.*(fehlt|verfügbar)/i.test(text))){
        const repair=job.repair?.attempt===c.attempt?job.repair:{attempt:c.attempt,requestId:crypto.randomUUID()};
        job={...job,repair};save('training-job',job);
        output.textContent='Der Entwurf wird anhand der konkreten Prüfbefunde nachgebessert …';
        await api({action:'trainingRepair',runId:job.runId,caseId:c.id,requestId:repair.requestId});
        continue;
      }
      if(['rejected','uncertain'].includes(c.status)){
        if(c.status==='rejected')save('training-job',null);
        output.textContent=c.status==='uncertain'?'Der KI-Aufruf ist noch unbestätigt. Die gespeicherte Anfrage wird nicht doppelt ausgelöst.':
          'Der Entwurf ist gesperrt. '+c.errors.join(' ');
        return;
      }
      output.textContent=c.status==='generated'?'Ein zweites Modell prüft den Auftrag und löst unabhängig …':'Remy wählt eine passende Darstellung und erstellt die Aufgabe …';
      await api({action:'trainingStep',runId:job.runId,caseId:c.id});
    }
    output.textContent='Der Auftrag ist gespeichert. Du kannst seinen Stand erneut prüfen.';
  }catch(error){
    if(uid===owner)output.textContent=error.message||'Der gespeicherte Auftrag ist noch nicht bestätigt.';
  }finally{
    trainingBusy=false;
    if(uid===owner){
      const pending=!!saved('training-job');
      $('trainingGenerate').disabled=pending;$('trainingResume').hidden=!pending;$('trainingResume').disabled=false;
    }
  }
}
$('trainingWish').onsubmit=async e=>{
  e.preventDefault();
  const owner=uid;await wishVoice.stop();if(uid!==owner)return;
  if(!uid||saved('training-job'))return;
  const wish=String(new FormData(e.target).get('wish')||'').trim();
  if(wish.length<8)return;
  save('training-job',{requestId:crypto.randomUUID(),wish,family:'fields-arrows'});void runTraining();
};
$('trainingResume').onclick=()=>runTraining();
$('trainingDeck').onclick=()=>load(TRAINING);
$('graphDeck').onclick=()=>load(GRAPH);
$('trainingLast').onclick=()=>load(saved('last-training'));
$('trainingDetails').onclick=async()=>{
  const task=tasks[index],owner=uid;
  if(!task||!stack.startsWith('training:'))return;
  const report=$('trainingReport');
  report.hidden=false;report.textContent='Prüfbericht wird geladen …';
  try{
    const result=await api({action:'trainingDetails',runId:stack.slice('training:'.length),caseId:task.id});
    if(uid!==owner||tasks[index]!==task)return;
    report.replaceChildren();
    const labels={direct:'Direkter Dreisatz',inverse:'Umgekehrter Dreisatz',other:'Andere Darstellung',clarify:'Rückfrage erforderlich',chain:'Ablauf oder Umformung',branch:'Verzweigung',mapping:'Gerichtete Zuordnung',decline:'Andere Lernhandlung empfohlen'};
    for(const text of [labels[result.decision],result.reason,result.independentCheck,result.solutionNote||'']){
      const p=document.createElement('p');p.textContent=text;report.append(p);
    }
    const list=document.createElement('ul');
    for(const item of result.solution){
      const li=document.createElement('li');li.textContent=item.label+' – '+item.value;list.append(li);
    }
    report.append(list);
  }catch{if(uid===owner&&tasks[index]===task)report.textContent='Prüfbericht konnte gerade nicht geladen werden.';}
};
const liveReview=mountLiveReview($('liveReview'),{readStatus:()=>api({action:'trainingAutoSummary'}),readQuick:()=>api({action:'trainingQuickStatus'}),openDeck:load,getOwner:()=>uid});
onAuthStateChanged(auth,async user=>{
  wishVoice.cancel();epoch++;uid=user?.uid||'';tasks=[];render();message('');
  $('login').hidden=!!uid;$('workspace').hidden=!uid;
  if(!uid){liveReview.stop();return;}
  liveReview.start();
  const owner=uid;
  $('last').hidden=!saved('last');
  $('lastRecipe').hidden=!saved('last-recipe');
  $('trainingLast').hidden=!saved('last-training');
  $('trainingResume').hidden=!saved('training-job');
  $('trainingGenerate').disabled=!!saved('training-job');
  $('resumeRecipe').hidden=!saved('recipe-job');
  $('generateRecipe').disabled=!!saved('recipe-job');
  $('recipeStatus').textContent='';
  $('resume').hidden=!saved('job');
  $('generate').disabled=!!saved('job');
  const pending=saved('pending-rating');
  if(pending){
    try{await api(pending);if(uid===owner)save('pending-rating',null);}
    catch(e){if(uid===owner&&['functions/invalid-argument','functions/failed-precondition','functions/permission-denied'].includes(e.code))save('pending-rating',null);}
  }
  if(uid!==owner)return;
  const previous=saved('stack');
  const showGraph=!saved('seen-fields-arrows');
  if(showGraph)save('seen-fields-arrows',true);
  const requested=new URL(window.location.href).searchParams.get('deck');
  const finalDeck=requested==='training:auto-recipes-20261118-v1-final'?requested:null;
  await load(finalDeck||(showGraph?GRAPH:previous&&previous!=='seed'?previous:null));
  if(uid!==owner)return;
  if(saved('job')?.id)void watch();
});
