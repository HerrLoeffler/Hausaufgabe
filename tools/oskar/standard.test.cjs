'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {execFileSync}=require('node:child_process');
const {createHash}=require('node:crypto');
const {JSDOM}=require('jsdom');
const {attachToStaging}=require('./workspace-build.cjs');

function build(t,target) {
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'oskar-build-'));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  execFileSync(process.execPath,[path.join(__dirname,'../build-staging.mjs'),root,target]);
  const dir=path.join(root,'public'),read=name=>fs.readFileSync(path.join(dir,name),'utf8');
  const release=JSON.parse(read('release.json'));
  return {dir,read,release};
}
test('Only the staging workspace receives the lazy admin entry. No extra HTML or private archives.',t=>{
  const st=build(t,'staging'),prod=build(t,'production');
  const files=r=>Object.keys(r.release.files);
  assert.deepEqual(files(st).filter(p=>!files(prod).includes(p)),['oskar-admin.mjs']);
  assert.doesNotMatch(prod.read('app.js'),/oskar-admin|syncOskarAdmin/);
  assert.equal(st.read('workspace.html'),prod.read('workspace.html'));
  assert.doesNotMatch(st.read('index.html'),/oskar-admin|syncOskarAdmin/);
  assert.equal(st.release.project,'gradecrew-staging-2026');
  const mod=st.read('oskar-admin.mjs');
  assert.doesNotMatch(mod,/__OSKAR_|apiKey|initializeApp|simulation-only/);
  assert.equal(createHash('sha256').update(mod).digest('hex'),st.release.files['oskar-admin.mjs']);
  assert.equal((st.read('app.js').match(/import\('\.\/oskar-admin\.mjs'\)/g)||[]).length,1);
  assert.throws(()=>attachToStaging(st.dir,[]),/existing lab entry/);
  execFileSync(process.execPath,['--input-type=module','--check'],{input:st.read('app.js')});
});
test('Built admin entry follows real tab and session changes and never starts a job on open',async t=>{
  const st=build(t,'staging'),app=st.read('app.js');
  const page=new JSDOM(st.read('workspace.html'),{url:'https://gradecrew-staging-2026.web.app/workspace.html'});
  t.after(()=>page.window.close());
  const w=page.window,doc=w.document,el=id=>doc.getElementById(id);
  const state={profile:{role:'teacher'},user:{uid:'example'}};
  const bar=app.slice(app.indexOf('let oskarAdminEntry,'),app.indexOf('\n}',app.indexOf('function setTeacherBar() {'))+2);
  const calls=[];
  // Replace only the network import in the test. Exercise the emitted module and the normal setTeacherBar.
  const source=st.read('oskar-admin.mjs');
  const mod=source.slice(0,source.indexOf('async function oskarConnect'))+
    "async function oskarConnect(uid){return async m=>{document.calls.push([uid,m.op]);return {role:'admin',binding:'wrong'}}}"+
    source.slice(source.indexOf('function oskarProof'));
  const load=()=>import('data:text/javascript;base64,'+Buffer.from('const document=globalThis.oskarDoc;\n'+mod).toString('base64'));
  doc.calls=calls;
  globalThis.oskarDoc=doc;
  t.after(()=>{delete globalThis.oskarDoc;});
  const run=Function('state','document','location','$','isAdmin','syncDashboardTutorialEntry','load',
    "let guestTourRepo=null,extendedPreview=false,authStateGeneration=1;const appEnvironment='staging';\n"+
    bar.replace("import('./oskar-admin.mjs')","load()")+
    "return async (guest,preview)=>{guestTourRepo=guest;extendedPreview=preview;setTeacherBar();await oskarAdminLoading;await new Promise(r=>setImmediate(r));};"
  )(state,doc,w.location,el,()=>state.profile.role==='admin',()=>{},load);
  el('adminView').classList.remove('hidden');
  await run();
  assert.equal(el('oskarWorkspace'),null);
  state.profile.role='admin';
  await run(true);await run(false,true);
  w.history.replaceState({},'','?test=EXAMPLE');
  await run();
  assert.equal(calls.length,0);
  w.history.replaceState({},'','/workspace.html');
  await run();await run();
  assert.equal(doc.querySelectorAll('#oskarWorkspace').length,1);
  assert.ok(el('adminPanelOverview').contains(el('oskarWorkspace')));
  assert.match(el('oskarWorkspace').textContent,/Start gesperrt/);
  assert.deepEqual(calls,[['example','access']]);
  el('studentView').classList.remove('hidden');
  await new Promise(r=>setImmediate(r));
  assert.equal(el('oskarWorkspace'),null);
  state.user=null;
  el('studentView').classList.add('hidden');
  await run();
  assert.equal(el('oskarWorkspace'),null);
  assert.equal(calls.length,1);
});
