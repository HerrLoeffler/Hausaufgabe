const {JSDOM,VirtualConsole}=require('jsdom'),assert=require('node:assert/strict'),fs=require('fs');
const w=new JSDOM(fs.readFileSync(process.argv[3],'utf8'),{url:'https://gradecrewnew.web.app/',virtualConsole:new VirtualConsole(),runScripts:'dangerously',beforeParse(w){w.scrollTo=()=>{};w.HTMLDialogElement.prototype.showModal=function(){this.open=true};w.HTMLDialogElement.prototype.close=function(){this.open=false}}}).window;
let get=s=>w.document.querySelector(s);get('[data-go^="more:"]').click();get('[data-go^="brief:"]').click();assert.ok(get('#briefNotes').value.includes('Markiere'));get('[data-go^="takebrief:"]').click();
const key='gc.new.remy.v1',trans=w.sessionStorage.getItem(key);assert.ok(trans);w.close();
for(let mode of ['confirm','discard','expired']){
let doc=new JSDOM(fs.readFileSync(process.argv[2],'utf8'),{url:'https://gradecrewnew.web.app/workspace.html',runScripts:'outside-only'}).window;
let id=n=>doc.document.getElementById(n),data=JSON.parse(trans);assert.deepEqual(Object.keys(data).sort(),['count','expires','grade','notes','points','subject','topic']);if(mode==='expired')data.expires=1;
doc.sessionStorage.setItem(key,JSON.stringify(data));id('dashboardView').classList.remove('hidden');
let generated=0;id('generateAiTestBtn').onclick=()=>generated++;
id('newQuizBtn').onclick=()=>id('createView').classList.remove('hidden');id('createAiBtn').onclick=()=>id('aiView').classList.remove('hidden');doc.eval(fs.readFileSync(__dirname+'/account.js','utf8'));
if(mode==='expired')assert.ok(!id('gcRemyBrief'));else{let buttons=id('gcRemyBrief').querySelectorAll('button');buttons[mode==='confirm'?0:1].click();assert.equal(doc.sessionStorage.getItem(key),null);assert.equal(id('aiCustomNotes').value,mode==='confirm'?data.notes:'');if(mode==='confirm'){assert.equal(id('aiGrade').value,'7');assert.equal(id('aiTopic').value,'Wortarten bestimmen');assert.equal(id('aiCount').value,'3');assert.equal(id('aiPoints').value,'6')}}
assert.equal(generated,0);doc.close()}
console.log('PASS Remy one-shot bridge, discard, timeout, no generation');
