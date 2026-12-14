const {JSDOM}=require('jsdom'),assert=require('node:assert/strict'),fs=require('fs');
const doc=fs.readFileSync(process.argv[2],'utf8'),code=fs.readFileSync(__dirname+'/account.js','utf8');
for(let host of ['gradecrew-staging-2026.web.app','gradecrewnew.web.app','gradecrewnew.firebaseapp.com']){
 const w=new JSDOM(doc,{url:`https://${host}/workspace.html`,runScripts:'outside-only'}).window;
 const d=w.document,el=s=>d.querySelector(s),f=el('#quizFilter'),dash=el('#dashboardView');
 let called=0;f.addEventListener('change',()=>called++);for (const [k,v] of [['published',8],['draft',4],['ended',13]])d.getElementById(k+'QuizCount').textContent=String(v);
 w.eval(code);
 if(host.startsWith('gradecrew-staging')){assert.equal(el('#gcNewDay'),null);w.close();continue}
 const chips=d.querySelectorAll('#gcNewDay button');assert.equal(chips.length,6);assert.deepEqual([...d.querySelectorAll('#gcNewDay .gcCount')].map(e=>e.textContent),['4','8','13']);dash.classList.remove('hidden');f.disabled=false;
 for(let chip of chips){chip.click();assert.equal(f.value,chip.value);assert.equal(chip.getAttribute('aria-pressed'),'true');assert.equal(d.querySelectorAll('#gcNewDay button[aria-pressed=true]').length,1)}
 assert.equal(called,6);f.disabled=true;chips[0].click();assert.equal(called,6);w.close()
}
console.log('Account navigation verified: six switches on both new hosts, disabled state, old host unchanged.');
