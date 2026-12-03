'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {spawn}=require('node:child_process');
const {once}=require('node:events');

(async()=>{
 const [dir,out]=process.argv.slice(2);
 if(!dir)throw Error('Build-Pfad angeben.');
 const port=17891;
 const server=spawn('python3',['-m','http.server',String(port),'--bind','127.0.0.1','--directory',dir],{stdio:'ignore'});
 let browser;
 try{
  const url='http://127.0.0.1:'+port+'/remy-labor/';
  for(let i=0;i<50;i++){if(await fetch(url).then(r=>r.ok,()=>false))break;await new Promise(r=>setTimeout(r,40));}
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
  for(const width of [360,820,1280]){
   const page=await browser.newPage({viewport:{width,height:960}});
   const scripts={
    app:"export const initializeApp=()=>({});",
    auth:"let cb; export const getAuth=()=>({}); export const onAuthStateChanged=(a,fn)=>{cb=fn;fn(null)};export const signInWithEmailAndPassword=async()=>cb({uid:'fixture-reviewer'});export const signOut=async()=>cb(null);",
    firestore:"export const getFirestore=()=>({}); export const doc=()=>({}); export const getDoc=async()=>({data:()=>({})});",
    functions:"export const getFunctions=()=>({}); export const httpsCallable=()=>async d=>{window.labCalls=(window.labCalls||[]).concat(d);if(d.action==='trainingAutoSummary')throw Error('Mock: no live service');return {data:{tasks:[],expected:0}}};",
   };
   await page.route(/https:\/\/www\.gstatic\.com\/firebasejs\/.+\/firebase-(app|auth|firestore|functions)\.js$/,r=>{
    const mod=r.request().url().match(/firebase-(app|auth|firestore|functions)\.js$/)[1];
    return r.fulfill({contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},body:scripts[mod]});
   });
   const errors=[];page.on('pageerror',err=>errors.push(err.message));
   await page.goto(url);
   await page.locator('#login').waitFor({state:'visible'});
   assert.equal(await page.locator('#liveReview').isVisible(),false);
   await page.locator('#login [name=email]').fill('fixture@example.test');
   await page.locator('#login [name=password]').fill('fixture-passphrase');
   await page.getByRole('button',{name:'Anmelden',exact:true}).click();
   await page.locator('[data-live=timeline] li').nth(3).waitFor();
   assert.match(await page.locator('[data-live=status]').innerText(),/nicht abrufbar/);
   assert.equal(await page.locator('[data-live=historical-unique]').innerText(),'Nicht erfasst');
   assert.equal(await page.locator('[data-live=calls]').innerText(),'344');
   assert.match(await page.locator('[data-live=timeline]').innerText(),/13\/20 direkt bestanden/);
   assert.equal(await page.locator('#liveReview').evaluate(node=>node.scrollWidth<=node.clientWidth),true);
   if(out&&width===1280)await page.locator('#liveReview').screenshot({path:out,animations:'disabled'});
   await page.getByRole('button',{name:'Geprüfte Beispiele des Piloten öffnen'}).click();
   await page.waitForFunction(()=>window.labCalls?.some(c=>c.action==='list'&&c.quizId==='training:auto-recipes-20261118-v1-final'));
   await page.getByRole('button',{name:'Abmelden',exact:true}).click();
   await page.locator('#liveReview').waitFor({state:'hidden'});
   assert.deepEqual(errors,[]);
   console.log(width+'px: Login-Fixture, Archiv, Lesegrenze, Deck-Link und Abmeldung geprüft');
   await page.close();
  }
 }finally{if(browser)await browser.close();server.kill();await once(server,'exit').catch(()=>{});}
})().catch(err=>{console.error(err);process.exitCode=1;});
