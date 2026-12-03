import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {webcrypto} from 'node:crypto';
import {contextFixture} from './school-export-context-fixture.mjs';
import {installSchoolExports} from '../school-export-ui.mjs';
import {verifySchoolClassPackage} from '../school-class-export.mjs';
const require=createRequire(import.meta.url),{JSDOM}=require('./ui/node_modules/jsdom');
const PDFLib=require('../assets/vendor/pdf-lib-1.17.1.min.js'),JSZip=require('../assets/vendor/jszip-3.10.1.min.js'),fontkit=require('../assets/vendor/fontkit-1.1.1.min.js');
test('normal toolbar consumes protected original context and checks downloads before release',async t=>{
 const dom=new JSDOM('<div id="exports"></div>',{url:'https://fictional.example/'}),keys=['document','PDFLib','JSZip','fontkit','fetch','setTimeout'],saved=Object.fromEntries(keys.map(k=>[k,globalThis[k]])),create=URL.createObjectURL,revoke=URL.revokeObjectURL,downloads=[],blobs=new Map();
 const font=await readFile(new URL('../assets/fonts/NotoSans-Regular.ttf',import.meta.url));
 Object.assign(globalThis,{document:dom.window.document,PDFLib,JSZip,fontkit,fetch:async()=>({ok:true,arrayBuffer:async()=>font.buffer.slice(font.byteOffset,font.byteOffset+font.byteLength)}),setTimeout:()=>0});
 URL.createObjectURL=b=>{const key='blob:fixture-'+blobs.size;blobs.set(key,b);return key;};URL.revokeObjectURL=()=>{};dom.window.HTMLAnchorElement.prototype.click=function(){downloads.push({name:this.download,blob:blobs.get(this.href)});};
 const container=document.getElementById('exports');
 const click=async(f,kind)=>{container.replaceChildren();downloads.length=0;installSchoolExports({container,getContext:()=>f.ctx,request:f.run});const buttons=container.querySelectorAll('button');assert.equal(buttons.length,3);await buttons[kind==='class'?0:kind==='pdf'?1:2].onclick();return container.querySelector('[role="status"]').textContent;};
 try{
  await t.test('confirmed zero produces readable PDF and verified class ZIP from the original',async()=>{
   const f=contextFixture();assert.match(await click(f,'pdf'),/erstellt/);assert.equal(downloads.length,1);const pdf=new Uint8Array(await downloads[0].blob.arrayBuffer());assert.ok((await PDFLib.PDFDocument.load(pdf)).getPageCount()>0);
   assert.match(await click(f,'class'),/erstellt/);assert.equal(downloads.length,2);const zipBytes=new Uint8Array(await downloads.find(d=>d.name.endsWith('.zip')).blob.arrayBuffer());assert.equal((await verifySchoolClassPackage(zipBytes,{JSZip,cryptoApi:webcrypto})).checkedWorks,1);
   const outer=await JSZip.loadAsync(zipBytes),summary=JSON.parse(await outer.file('class-results.json').async('string')),inner=await JSZip.loadAsync(await outer.file('works/s.zip').async('uint8array')),record=JSON.parse(await inner.file('work.json').async('string'));
   assert.equal(summary.works[0].totalPoints,0);assert.equal(summary.works[0].grade,6);assert.equal(record.questions[0].data.text,'Ursprüngliche Frage');assert.equal(record.submission.answers.q,'');assert.equal(record.provenance.historyIncluded,false);
   if(process.env.GC_EXPORT_ARTIFACT_DIR){await mkdir(process.env.GC_EXPORT_ARTIFACT_DIR,{recursive:true});await writeFile(process.env.GC_EXPORT_ARTIFACT_DIR+'/Original-Nullpunkte.pdf',pdf);await writeFile(process.env.GC_EXPORT_ARTIFACT_DIR+'/Original-Klassenmappe.zip',zipBytes);await writeFile(process.env.GC_EXPORT_ARTIFACT_DIR+'/Original-work.json',JSON.stringify(record,null,2));}
  });
  await t.test('canonical e82 decision finalizes rule choice plus free text and downloads both exports',{skip:!process.env.GC_WILMA_DECISION_REFERENCE},async()=>{
   const {createDecisionService,decisionState}=await import(process.env.GC_WILMA_DECISION_REFERENCE);
   const {decisionQuestionSnapshot}=await import('../wilma-decision-state.mjs');
   const f=contextFixture();f.questions.push({id:'choice',position:1,type:'single',text:'Welche Stadt liegt an der Isar?',points:2,options:[{text:'München',correct:true},{text:'Hamburg',correct:false}]});f.sub.answers.choice='0';f.sub.answers.q='Eine nachvollziehbare Begründung.';f.sub.grading.choice={autoPoints:2,maxPoints:2,needsReview:false,correct:true};f.sub.grading.q={awardedPoints:0,maxPoints:2,needsReview:true,reviewState:'open'};Object.assign(f.sub,{status:'review',totalPoints:2,maxPoints:4,percent:50,grade:null});
   const operations=new Map(),store={getQuiz:async()=>f.ctx.quiz,getProfile:async()=>({role:'teacher'}),getSubmission:async()=>f.sub,getQuestions:async()=>f.questions,getOperation:async id=>operations.get(id),writeSubmission:(_,id,patch)=>Object.assign(f.sub,patch),createOperation:(id,op)=>operations.set(id,op)};
   const decide=createDecisionService({projectId:'gradecrew-staging-2026',transact:fn=>fn(store),now:()=>Date.UTC(2026,11,3,9,3)});
   const {createWilmaDecisionClient}=await import('../wilma-decision-client.mjs');
   const decideFromWeb=createWilmaDecisionClient({getUid:()=>f.ctx.actor,request:data=>decide({uid:'owner',data})});
   await decideFromWeb({quizId:'Q',submissionId:'s',questionId:'q',operationId:'fixture_mixed_decision_01',questions:f.questions,expected:f.sub,decision:{status:'confirmed',points:1}});
   assert.equal(f.sub.status,'graded');assert.equal(f.sub.totalPoints,3);assert.equal(f.sub.grading.choice.reviewState,undefined);assert.equal(operations.size,1);
   assert.match(await click(f,'pdf'),/erstellt/);assert.equal(downloads.length,1);const pdf=new Uint8Array(await downloads[0].blob.arrayBuffer());assert.ok((await PDFLib.PDFDocument.load(pdf)).getPageCount()>0);
   assert.match(await click(f,'class'),/erstellt/);const bytes=new Uint8Array(await downloads.find(d=>d.name.endsWith('.zip')).blob.arrayBuffer());assert.equal((await verifySchoolClassPackage(bytes,{JSZip,cryptoApi:webcrypto})).checkedWorks,1);
   if(process.env.GC_EXPORT_ARTIFACT_DIR){await writeFile(process.env.GC_EXPORT_ARTIFACT_DIR+'/Gemischte-bestaetigte-Arbeit.pdf',pdf);await writeFile(process.env.GC_EXPORT_ARTIFACT_DIR+'/Gemischte-Klassenmappe.zip',bytes);}
  });
  await t.test('ordering and matching preserve raw indices and produce a word-based PDF',async()=>{
   const f=contextFixture();f.questions.push({id:'order',position:1,type:'ordering',text:'Ordne die Satzglieder.',items:['Wir','üben','Satzglieder.'],points:2},{id:'match',position:2,type:'matching',text:'Ordne die Fragen den Satzgliedern zu.',pairs:[{left:'Subjekt',right:'Wer oder was?'},{left:'Prädikat',right:'Was tut jemand?'}],points:2});
   Object.assign(f.sub.answers,{order:['2','0','1'],match:{'0':'1','1':'0'}});for(const id of ['order','match'])f.sub.grading[id]={awardedPoints:0,maxPoints:2,needsReview:false,reviewState:'confirmed'};f.sub.maxPoints=6;
   assert.match(await click(f,'work'),/erstellt/);const bytes=new Uint8Array(await downloads.find(d=>d.name.endsWith('.zip')).blob.arrayBuffer()),zip=await JSZip.loadAsync(bytes),record=JSON.parse(await zip.file('work.json').async('string'));assert.deepEqual(record.submission.answers.order,['2','0','1']);assert.deepEqual(record.submission.answers.match,{'0':'1','1':'0'});
   if(process.env.GC_EXPORT_ARTIFACT_DIR){await writeFile(process.env.GC_EXPORT_ARTIFACT_DIR+'/Satzglieder-Zuordnung.pdf',await zip.file('work.pdf').async('uint8array'));await writeFile(process.env.GC_EXPORT_ARTIFACT_DIR+'/Satzglieder-Zuordnung.zip',bytes);}
  });
  await t.test('two-work class package includes both owners originals and blocks a later open member',async()=>{
   const f=contextFixture();f.ctx.submissions.push({...structuredClone(f.sub),id:'s2',attemptId:'s2',studentName:'Fiktiv Zweite Arbeit'});
   assert.match(await click(f,'class'),/erstellt/);let bytes=new Uint8Array(await downloads.find(d=>d.name.endsWith('.zip')).blob.arrayBuffer());assert.equal((await verifySchoolClassPackage(bytes,{JSZip,cryptoApi:webcrypto})).checkedWorks,2);
   f.ctx.submissions[1].grading.q.reviewState='open';assert.doesNotMatch(await click(f,'class'),/Export erstellt/);assert.equal(downloads.length,0);
  });
  for(const [name,mutate] of [
   ['unconfirmed KI proposal',f=>{delete f.sub.grading.q.reviewState;f.sub.grading.q.reviewSuggestion={points:2,status:'clear',source:'wilma-ai'};}],
   ['missing original',f=>{f.mutateReceipt=r=>{r.contexts[0].revision=null;return r;};}],
   ['unavailable original medium',f=>{f.questions[0].reviewMediaUnavailable=true;}],
   ['external original asset not embedded',f=>{f.questions[0].imageUrl='https://invalid.example/original.png';}],
   ['original source remains strict for a synthetic-marked quiz',f=>{f.ctx.quiz.schoolExportSynthetic=true;f.questions[0].imageUrl='https://invalid.example/original.png';}]
  ])await t.test(name+' prevents individual and complete class downloads',async()=>{const f=contextFixture();mutate(f);for(const kind of ['pdf','class']){assert.doesNotMatch(await click(f,kind),/Export erstellt/);assert.equal(downloads.length,0);}});
  await t.test('changed source between preparation and release prevents every download',async()=>{const f=contextFixture(),request=f.request;f.request=async d=>{if(f.calls===1)f.questions[0].text='Andere Originalrevision';return request(d);};assert.match(await click(f,'class'),/geändert/);assert.equal(downloads.length,0);});
  await t.test('account switch while second server lookup resolves prevents download',async()=>{const f=contextFixture(),request=f.request;f.request=async d=>{const r=await request(d);if(f.calls===2)f.ctx.epoch++;return r;};assert.match(await click(f,'pdf'),/Konto/);assert.equal(downloads.length,0);});
 }finally{for(const k of keys)if(saved[k]===undefined)delete globalThis[k];else globalThis[k]=saved[k];URL.createObjectURL=create;URL.revokeObjectURL=revoke;dom.window.close();}
});
