const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {pathToFileURL}=require('node:url');
const {JSDOM}=require(process.env.GC_QA_JSDOM||path.resolve(__dirname,'../../tools/ui/node_modules/jsdom'));
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');

const names=['/generated/public-entry-shell.js','/homepage/app.js','/index.html','/klarblau-workspace.css','/klarblau-workspace.mjs','/shared/public-entry-shell.css','/workspace.html'];
const file=(dir,n)=>fs.readFileSync(path.join(__dirname,dir,n.replace(/^\//,'')));

test('exactly twelve public UI snapshots match fixed checksums',()=>{
 const bytes=fs.readFileSync(path.join(__dirname,'FILES.json'));assert.equal(hash(bytes),'b3766daa19f9bc3a3cb12e071be503c38edcd29f1e619e1f498c63ba1ccd5c87');const f=JSON.parse(bytes).files;assert.equal(Object.keys(f).length,12);for(const[n,want]of Object.entries(f))assert.equal(hash(fs.readFileSync(path.join(__dirname,n))),want);
});
test('only approved labels and content-hashed workspace asset links',()=>{
 for(const n of ['/index.html','/homepage/app.js','/generated/public-entry-shell.js'])assert.equal(file('raw',n).toString(),file('before',n).toString().replaceAll('GradeCrew Testübersicht','Beispieltest').replaceAll('GradeCrew Test Overview','Sample test').replaceAll('GradeCrew test overview','Sample test'));
 const addition='<link rel="stylesheet" href="./klarblau-workspace.css?v=cdd510b3bc91">\n<script type="module" src="./klarblau-workspace.mjs?v=ef56c2f1fbb0"></script>\n';
 assert.equal(file('raw','/workspace.html').toString().replace(addition,''),file('before','/workspace.html').toString());
 assert(file('raw','/shared/public-entry-shell.css').toString().startsWith(file('before','/shared/public-entry-shell.css').toString()));
});
const fixture=()=>{const d=new JSDOM(file('before','/workspace.html').toString());d.window.matchMedia=()=>({matches:true,addEventListener(){}});const doc=d.window.document;for(const e of doc.querySelectorAll('.view'))e.classList.add('hidden');doc.getElementById('createView').classList.remove('hidden');return{d,doc};};
const modulePromise=import(pathToFileURL(path.join(__dirname,'raw/klarblau-workspace.mjs')));
test('old negative: display:none ancestor does not create or activate an offered target',async()=>{
 const {installKlarblauDesk}=await modulePromise;const{d,doc}=fixture();const bar=doc.getElementById('userBar');bar.classList.remove('hidden');bar.style.display='none';let calls=0;doc.getElementById('settingsTopBtn').addEventListener('click',()=>calls++);installKlarblauDesk(doc);
 const offered=[...doc.querySelectorAll('#kbDeskRail nav button')].find(e=>e.textContent==='Einstellungen');if(offered)offered.click();assert.equal(offered,undefined);assert.equal(calls,0);d.window.close();
});
test('original moved settings action rechecks original parent before immediate click',async()=>{
 const {installKlarblauDesk}=await modulePromise;const{d,doc}=fixture();const bar=doc.getElementById('userBar');bar.classList.remove('hidden');const settings=doc.getElementById('settingsTopBtn');let calls=0;settings.addEventListener('click',()=>calls++);installKlarblauDesk(doc);assert.equal(doc.querySelectorAll('#settingsTopBtn').length,1);assert(settings.closest('#kbDeskRail'));bar.style.display='none';settings.click();assert.equal(calls,0);d.window.close();
});
test('original editor back retains own cancellation and disabled guards',async()=>{
 const{installKlarblauDesk}=await modulePromise;const{d,doc}=fixture();doc.getElementById('createView').classList.add('hidden');doc.getElementById('editorView').classList.remove('hidden');const original=doc.getElementById('backFromEditor');let calls=0;original.addEventListener('click',()=>calls++);installKlarblauDesk(doc);const proxy=[...doc.querySelectorAll('#kbDeskRail nav button')].find(e=>e.textContent==='Meine Tests');proxy.click();assert.equal(calls,1);assert(!doc.getElementById('editorView').classList.contains('hidden'));original.disabled=true;proxy.click();assert.equal(calls,1);d.window.close();
});
