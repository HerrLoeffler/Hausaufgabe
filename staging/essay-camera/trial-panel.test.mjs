import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
const {JSDOM}=createRequire(import.meta.url)(process.env.JSDOM_PATH||'jsdom');
const compiled=path.resolve(process.env.TRIAL_UI||'build-review2/hosting/wilma');
const src=readFileSync(path.join(compiled,'app.js'),'utf8');
const body=src.slice(src.indexOf('function setupTeacherLivePanel(code)'),src.indexOf('function renderTeacherLivePanel(quiz, attempts')).replace("'./trial-wilma.mjs'",JSON.stringify(pathToFileURL(path.join(compiled,'trial-wilma.mjs')).href));
const dom=new JSDOM('<body><div id="teacherLivePanel"></div><div id="resultsView" class="hidden"></div></body>');
globalThis.document=dom.window.document;
const code=process.env.TRIAL_CODE;
function setup({drift=false}={}){
 const state={user:{uid:'owner'},currentQuiz:{id:code,published:true,ownerId:'owner'},publishUnsubs:[]},listeners={},calls=[],messages=[];
 const $=id=>document.getElementById(id),panel=$('teacherLivePanel');
 $('resultsView').classList.add('hidden');
 const ctx={state,$,db:null,authStateGeneration:4,guestTourRepo:null,firebaseConfig:{projectId:'gradecrew-staging-2026'},location:{hostname:'gradecrew-staging-2026.web.app'},
 clearPublishSubscriptions:()=>{for(const end of state.publishUnsubs.splice(0))end();},
 doc:()=> 'quiz',collection:(_a,_b,_c,k)=>k,
 onSnapshot:(key,...args)=>{listeners[key]=args.at(-2);return ()=>delete listeners[key];},
 renderTeacherLivePanel:()=>panel.replaceChildren(),
 toast:m=>messages.push(m),wilmaResultsLoad:'ready',
 openResults:async(id,options)=>{calls.push([id,options]);ctx.clearPublishSubscriptions();state.currentResultsQuiz=state.currentQuiz;state.submissions=[row(drift?'other':'r')];$('resultsView').classList.remove('hidden')},
 analyzeWilmaQuestion:async(...a)=>calls.push(a)};
 const row=revision=>({id:'s',attemptId:'s',status:'review',answers:{q:'Der Igel'},scanBindings:{q:{version:1,revision,pages:['p'],pageSources:['ocr']}}});
 new Function(...Object.keys(ctx),body+';setupTeacherLivePanel('+JSON.stringify(code)+')')(...Object.values(ctx));
 const submit=(data=[],fromCache=false)=>listeners.submissions({metadata:{fromCache,hasPendingWrites:false},docs:data.map(a=>({id:a.id,data:()=>a}))});
 return {calls,submit,ctx,panel,row,listeners,messages};
}
for(const variant of ['success','drift','leave','cache'])test('integrated live panel '+variant,async()=>{
 const {calls,submit,ctx,panel,row,listeners}=setup({drift:variant==='drift'});
 submit([],true);assert.equal(panel.querySelector('button'),null);
 submit([]);
 for(let i=0;i<80&&!panel.querySelector('button');i++)await new Promise(r=>setTimeout(r,5));
 panel.querySelector('button').click();
 listeners.attempts({docs:[]});
 assert.match(panel.textContent,/wartet/);
 submit([row('r')],true);assert.equal(calls.length,0);
 if(variant==='leave'){ctx.clearPublishSubscriptions();assert(!listeners.submissions);return;}
 if(variant==='cache'){ctx.clearPublishSubscriptions();return;}
 submit([row('r')]);await new Promise(r=>setImmediate(r));
 assert.deepEqual(calls[0],[code,{allowAutomaticPaid:false}]);
 if(variant==='drift')assert.equal(calls.length,1);
 else assert.deepEqual(calls[1],['q','','s',true,false]);
});
