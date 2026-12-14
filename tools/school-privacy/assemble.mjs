// Create three private deltas only. No Firebase, credentials, data or network.
// This profile is manual-only. Never install over an active or queued scan.
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {join,dirname,resolve} from 'node:path';
import {createHash} from 'node:crypto';

const profiles=[
 ['7b459ed917953bbb2679e302775666a517f6de8b71859600aaa7b416b80c673c',
  '17bf300d68cf2f19c9196516dc8344b33ba4802f9b61e03abd75676a5a9750d0',
  '00304c27766fbcc04879ffa5226c9a6941bd5466b2d8770b1e38405b14dce015'],
 ['035dd60822d8ace053852232fecc776f52043d6e4b18ca742edcd8462cbe1252',
  '40e6cbfd174c2ca664d1d98711c6adfea6e3b80c4821d2f0feb7ceadbe56afd4',
  '10b81ec5d52415756ccf701ea39ff30d837771d4d2b63deca4f00384479076be']
];
const sha=s=>createHash('sha256').update(s).digest('hex');
const paths=['scan/lib/scan-service.js','ocr/scan-recognition.js','wilma/lib/wilma/runtime.mjs'];
const args=process.argv.slice(2);
if(args.length!==4)throw Error('Usage: node assemble.mjs SCAN_ROOT OCR_ROOT WILMA_ROOT NEW_PRIVATE_OUTPUT');
const [scan,ocr,wilma]=await Promise.all(paths.map((p,i)=>readFile(join(args[i],p.slice(p.indexOf('/')+1)),'utf8')));
const hashes=[scan,ocr,wilma].map(sha);
const version=profiles.findIndex(row=>row.every((v,i)=>hashes[i]===v));
if(version<0)throw Error('Unknown or mixed sources. No files written.');
function replace(s,pattern,value){
 const out=s.replace(pattern,value);
 if(out===s)throw Error('Expected boundary missing');
 return out;
}
let manual=replace(scan,/  if \(!data.quizId\)/,`  if(action==='recognize')fail('failed-precondition','Schulmodus: Bitte die Seite selbst abschreiben.');
  if (!data.quizId)`);
manual=replace(manual,/tx\.update\(ref,\{state:(?:isPilotQuiz\(quizId,projectId\)\?'ready':'ocrNotEnabled'|'ready')\}\)/,
 "tx.update(ref,{state:'ocrNotEnabled'})");
// A view-only page cannot be confirmed without an OCR result.
manual=replace(manual,'await checked(()=>null);',`await checked((_tx,_state,mode)=>{
      if(mode==='view')fail('failed-precondition','Schulmodus: Diese Aufgabe braucht einen manuellen Bearbeitungsmodus.');
    });`);
manual=replace(manual,/  if\(action==='recognize'\)(?:return checked|\{const result=await checked)[\s\S]*?(?=  if\((?:action|operation)==='confirm'\))/,'');
if(manual.includes("state:'ocrRequested'"))throw Error('Unexpected OCR enqueue');
// Remove the provider and its secret binding completely. Preserve the existing
// delete handler verbatim. Existing in-flight work must be reconciled separately.
const tail=ocr.indexOf('exports.deleteScanEvidenceForQuiz=');
if(tail<0)throw Error('Deletion handler missing');
const worker=`'use strict';
const {onDocumentUpdated,onDocumentDeleted}=require('firebase-functions/v2/firestore');
const {getFirestore}=require('firebase-admin/firestore');
const {getStorage}=require('firebase-admin/storage');
const {STAGING:stage}=require('./lib/scan-scope');
`+replace(ocr.match(/^const opts=.*$/m)[0],'secrets:[secret],','')+
  '\nexports.recognizeScanPage=onDocumentUpdated(opts,async()=>{});\n'+ocr.slice(tail);
let runtime=replace(wilma,'  const privateDoc=',`  if(data.action==='learn')return {learned:0};
  if(!['context','decision'].includes(data.action)||data.decision?.teacherHint)
   fail(409,'Schulmodus: Bitte manuell und ohne Lernhinweis bewerten.');
  const privateDoc=`);
runtime=replace(runtime,/^    prepareTeacherHint:.*\n/m,'');
runtime=replace(runtime,/^    \.\.\.\(monthlyBudget\?\{prepareFundus:.*\n/m,'');
runtime=replace(runtime,/   const receipt=await decide\(\{uid,data\}\);[\s\S]*?\n  \}\n  await db.runTransaction/,`   return decide({uid,data});
  }
  await db.runTransaction`);
const output=resolve(args[3]);
await mkdir(output,{mode:0o700});
const manifest=[];
for(const [i,s] of [manual,worker,runtime].entries()){
 const file=join(output,paths[i]);
 await mkdir(dirname(file),{recursive:true,mode:0o700});
 await writeFile(file,s,{flag:'wx',mode:0o600});
 manifest.push({file:paths[i],source:hashes[i],result:sha(s)});
}
await writeFile(join(output,'manifest.json'),JSON.stringify({version,manifest},null,2),{flag:'wx',mode:0o600});
