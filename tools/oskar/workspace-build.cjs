'use strict';
// Select only two assets from an observed site. Does not publish or edit a service archive.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {gzipSync}=require('node:zlib'),{createHash}=require('node:crypto');
const hash=b=>createHash('sha256').update(b).digest('hex');
const hosted=b=>hash(gzipSync(b,{level:9}));
const read=fs.readFileSync;
function replace(text,old,value){
  assert.equal(text.split(old).length,2,'Unexpected source for '+old);
  return text.replace(old,()=>value);
}
function build({STAGE,APP,BEFORE,WORKSPACE_HTML,RELEASE,RECEIPT},out){
  const receipt=JSON.parse(read(RECEIPT || STAGE+'/receipt/after.json'));
  const manifest=read(RELEASE+'/manifest.json'), m=JSON.parse(manifest);
  const versions={
    c5ee999d8701a0b8d1c6fcbf792dcedd4e7ae0b54ef8793a17f0c2944515c8c3:'gpt-6.3-astra',
    '79635c160af86d80e7a77ca0a70d92c9e34637b0f660ba45cd214bc600533187':'gpt-6.2-sol'
  };
  assert.ok(Object.hasOwn(versions,hash(manifest)),'Reconcile the service pair first');
  assert.equal(versions[hash(manifest)],m.trial.model);
  assert.equal(m.project,'gradecrew-staging-2026');
  assert.equal(m.request,'OSKAR-0b9f576c');
  assert.equal(m.region,'europe-west1');
  assert.equal(m.budgetChange,0);
  assert.equal(m.execute,false);
  assert.equal(m.hostingPath,'/remy-labor/pilot.mjs');
  for(const [name,service] of Object.entries(m.services))
    assert.equal(hash(read(RELEASE+'/'+name+'.private.zip')),service.archive);
  const base='projects/'+m.project+'/sites/'+m.project+'/versions/';
  assert.ok(receipt.name.startsWith(base) && /^[a-f0-9]{16}$/.test(receipt.name.slice(base.length)));
  // A concurrent hosting-only release is safe if all four touched/dependent assets are still identical.
  const baseline=JSON.parse(read(STAGE+'/receipt/after.json'));
  assert.equal(baseline.name,base+'16349aed25088f30');
  assert.equal(Object.keys(baseline.files).length,857);
  assert.equal(baseline.files['/lab-entry.mjs'],'4d6a8b6a50b72ca0dcd5ed300179964f99e771d9c552bacf0f0ca1240c811672');
  assert.equal(baseline.files['/workspace.html'],'bd2a9bf949ba1a75ca1e4eb0ffa3d5cb200f76e4c01b9dd9bd3f859086d03dac');
  assert.equal(baseline.files['/app.js'],'753f9c5fe5e78502fa3674b8d5c4b5721082e66595d1600a82bd02568a3167f4');
  assert.ok(Object.keys(baseline.files).every(k=>Object.hasOwn(receipt.files,k)),'A previous asset is missing');

  const check=(name,file)=>{
    const bytes=read(file);
    assert.equal(hosted(bytes),baseline.files[name],name);
    assert.equal(baseline.files[name],receipt.files[name],name);
    return bytes;
  };
  const entry=check('/lab-entry.mjs',APP+'/lab-entry.mjs').toString();
  const app=check('/app.js',STAGE+'/candidate/app.js').toString();
  const workspace=check('/workspace.html',WORKSPACE_HTML).toString();
  assert.ok(app.includes("import {installLabEntry} from './lab-entry.mjs'") && app.includes('labEntry=installLabEntry('));
  for (const id of ['adminPanelOverview','adminTopBtn','adminView','refreshAdminBtn']) assert.ok(workspace.includes('id="'+id+'"'));
  assert.equal(hash(check(m.hostingPath,BEFORE)),m.hostingBefore);
  const joined=joinEntry(entry,m.binding,m.trial.scope);
  const pilot=read(RELEASE+'/hosting'+m.hostingPath);
  assert.equal(hash(pilot),m.hostingAfter);
  const files={'/lab-entry.mjs':Buffer.from(joined),[m.hostingPath]:pilot};
  const changes={};
  for(const [name,buf] of Object.entries(files)){
    changes[name]={before:receipt.files[name],after:hosted(buf),raw:hash(buf)};
    assert.notEqual(changes[name].after,changes[name].before);
  }
  const plan={task:'GC-EXTENDED-QUESTION-TYPES-01',request:m.request,execute:false,budgetChange:0,
    base:receipt.name,unchanged:Object.keys(receipt.files).length-2,serviceManifest:hash(manifest),
    binding:m.binding,scope:m.trial.scope,model:m.trial.model,changes};
  fs.mkdirSync(out,{mode:0o700});
  for (const [name,buf] of Object.entries(files)){
    const file=out+'/hosting'+name;
    fs.mkdirSync(path.dirname(file),{recursive:true});
    fs.writeFileSync(file,buf,{flag:'wx'});
  }
  fs.writeFileSync(out+'/workspace-release.json',JSON.stringify(plan,null,2)+'\n',{flag:'wx'});
  return plan;
}
function workspaceSource(binding,scope) {
  let source=read(path.join(__dirname,'workspace.mjs'),'utf8');
  source=replace(source,'__OSKAR_BINDING__',binding);
  return replace(source,'__OSKAR_SCOPE__',scope);
}

// The normal Staging build and the selective hosting patch use the same admin surface.
// Load it only for admins. Never delay sign-in, pupil sessions or the other admin tabs.
function attachToStaging(output,files) {
  const appFile=path.join(output,'app.js');
  const app=read(appFile,'utf8'), html=read(path.join(output,'workspace.html'),'utf8');
  for(const name of ['appEnvironment','guestTourRepo','authStateGeneration','extendedPreview'])
    assert.ok(app.includes(name),'Reconcile workspace state: '+name);
  for(const id of ['adminPanelOverview','adminTopBtn','adminView','studentView','refreshAdminBtn'])
    assert.ok(html.includes('id="'+id+'"'),'Reconcile admin panel: '+id);
  assert.doesNotMatch(app,/installLabEntry|oskar-admin\.mjs|installOskar/, 'Reconcile existing lab entry first');
  const binding='e55d2a3b87e8cf13725715039588abb4c9a97f6591c5ed24df0ede0b14edce40';
  const scope='b482fe90fe1345328d0c77c984cb5d9710e6a250d316cc1d3d67b7f4dd73f35a';
  const moduleSource=workspaceSource(binding,scope)+'\nexport {installOskar};\n';
  const anchor='  $("adminTopBtn")?.classList.toggle("hidden", !loggedIn || !isAdmin());';
  const hook=read(path.join(__dirname,'workspace-entry.js'),'utf8');
  const installed=replace(app,anchor,anchor+'\n  syncOskarAdmin();');
  const result=replace(installed,'function setTeacherBar() {',hook+'\nfunction setTeacherBar() {');
  fs.writeFileSync(path.join(output,'oskar-admin.mjs'),moduleSource,{flag:'wx'});
  fs.writeFileSync(appFile,result);
  files.push('oskar-admin.mjs');
}
function joinEntry(entry,binding,scope) {
  const source=workspaceSource(binding,scope);
  return replace(entry,"button.addEventListener('click',open);refresh();return{element:button,refresh,destroy(){dead=true;",
    "button.addEventListener('click',open);const oskar=installOskar({document,getScope});refresh();return{element:button,refresh(){refresh();oskar.refresh()},destroy(){oskar.destroy();dead=true;")+'\n'+source;
}
module.exports={build,attachToStaging,joinEntry};
if(require.main===module) console.log(JSON.stringify(build(process.env,process.argv[2])));
