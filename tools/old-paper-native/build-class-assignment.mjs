// Optional, separately pinned, isolated Staging classroom workspace only.
// Assemble beside the six editor outputs, without copying unrelated files.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {createHash} from 'node:crypto';
const [before,out]=process.argv.slice(2);
if(!out||resolve(before)===resolve(out))throw Error('node build-class-assignment.mjs <web> <fresh-output>');
const input=readFileSync(join(before,'classroom','online-workspace.mjs'));
if(createHash('sha256').update(input).digest('hex')!=='28e04464fa13e508c2bf991c89fff2d7e7b80476d2adc86df2cc2cfc907938c3')
  throw Error('Klassenbereich hat sich geändert. Bitte neu abgleichen.');
const online=input.toString('utf8');
const form=readFileSync(new URL('./class-assignment.mjs',import.meta.url),'utf8').replace('export function showAssignment','function showAssignment');
const snippet=/^ async function assignDialog\(quizId,classId\)\{.*$/gmu;
if(online.match(snippet)?.length!==1||!online.includes("function submit(form,label,action)")||
   !online.includes("location.hostname==='gradecrew-staging-2026.web.app'")||online.includes('function showAssignment('))throw Error('Montage nicht eindeutig.');
const next=online.replace(snippet,()=>form+`
 async function assignDialog(quizId,classId){
   const account=user?.uid,ticket=generation,schoolTicket=schoolChange,school=currentSchoolId;
   const valid=()=>!!account&&account===user?.uid&&account===auth.currentUser?.uid&&ticket===generation&&
     schoolTicket===schoolChange&&!pupilActive;
   if(!valid())return;
   try{
     await load();
     if(!valid())return;
     if(!workspace?.school||!workspace.classes?.length){await openTeacher('classes');return;}
     if(school&&currentSchoolId!==school)throw Error('Die Schule hat sich geändert. Bitte öffne die Zuweisung erneut.');
     showAssignment({
       make,formDialog,select,submit,
       context:()=>({uid:valid()?account:null,school:currentSchoolId,generation,schoolChange}),
       quizzes:()=>quizzes,classes:()=>workspace?.classes||[],
       assign:(quizId,classId)=>api.teacher('assign',{quizId,classId}),
       done:()=>openTeacher('monitor')
     },quizId,classId);
   }catch(e){if(valid())error(view.classList.contains('hidden')?doc.getElementById('dashboardView')||main:view,e);}
 }`);
mkdirSync(join(out,'classroom'));
writeFileSync(join(out,'classroom','online-workspace.mjs'),next,{flag:'wx'});
