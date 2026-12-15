'use strict';
// Pure, selective web assembly. No credentials, uploads or deployment commands.
const fs=require('node:fs'),path=require('node:path');
const {createHash}=require('node:crypto'),{gzipSync}=require('node:zlib');
const sha=x=>createHash('sha256').update(x).digest('hex');
const packed=x=>sha(gzipSync(x,{level:9}));
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
const ensure=(value,message)=>{if(!value)throw Error(message)};
function once(text,match,replace){
  ensure(text.split(match).length===2,'Stand abweichend: '+match.slice(0,40));
  return text.replace(match,()=>replace);
}
function adapt(entry,assets=read){
  ensure(entry.includes("const oskarProject = 'gradecrew-staging-2026'")&&entry.includes("op:'roundVote'")&&
    entry.includes("op:'roundCheck'")&&entry.includes("op:'roundMorning'")&&entry.includes("op:'roundStart'"),
    'Nur die geprüfte Fassung mit Lernrunde verwenden.');
  const from='    async function load(ev)',end='    // The existing server-rendered editor';
  const i=entry.indexOf(from),j=entry.indexOf(end);
  ensure(i>0&&j>i&&entry.lastIndexOf(from)===i&&entry.lastIndexOf(end)===j,'Falsche Grenzen der Ansicht');
  const css=assets('decisions.css')+'\n'+assets('try/play.css');
  const view="    add(element,'style',"+JSON.stringify(css)+");\n"+assets('try/play.js')+'\n'+assets('decisions.js')+'\n';
  let result=entry.slice(0,i)+view+entry.slice(j);
  result=once(result,'async function open(){const actor=', 'async function open(event,archive=false){const actor=');
  result=once(result,"navigate('/remy-labor/');","if(archive||!focusOskar(document,getScope,actor,key))navigate('/remy-labor/');");
  result=once(result,'const oskar=installOskar({document,getScope});','const oskar=installOskar({document,getScope,openArchive:()=>open(null,true)});');
  result=once(result,'function installOskar({document:doc,getScope})',assets('entry.js')+'\nfunction installOskar({document:doc,getScope,openArchive})');
  // Keep the entire sandboxed studio and account guard unchanged.
  ensure(result.endsWith(entry.slice(j)),'Studio-Rahmen geändert');
  for(const name of ['oskarBinding','oskarScope']){
    const value=entry.match(new RegExp("const "+name+" = '[a-f0-9]{64}';"))?.[0];
    ensure(value&&result.split(value).length===2,'Bindung hat sich geändert');
  }
  return result;
}
function verifyLearning(meta,digest=name=>sha(fs.readFileSync(path.join(__dirname,'../learning',name)))){
  const changes=meta.changes?.remyMehrfeld30Review?.raw;
  for(const name of ['learning.cjs','scorecard.cjs','transfer.cjs']){
    const observed=changes?.['tools/remy-mehrfeld30/training/'+name];
    ensure(typeof observed==='string'&&observed.length===64&&observed===digest(name),'Lernmodul abweichend: '+name);
  }
}
function build(learning,root,inventory,dest){
  const get=(base,n)=>fs.readFileSync(path.join(base,n));
  const meta=JSON.parse(get(learning,'MANIFEST.json'));
  ensure(meta.project==='gradecrew-staging-2026'&&meta.request==='OSKAR-0b9f576c'&&meta.scheduled===false,'Falsches Ziel oder geplanter Betrieb');
  verifyLearning(meta);
  const raw=get(learning,'lab-entry.mjs');
  ensure(sha(raw)===meta.changes.hosting.after&&raw.includes(meta.binding),'Nicht zugeordnete Webfassung');
  for(const service of ['remyMehrfeld30Review','processAiTestJob']){
    ensure(sha(get(learning,service+'.private.zip'))===meta.changes[service].zip,'Dienstarchiv weicht ab');
  }
  const map=JSON.parse(fs.readFileSync(inventory,'utf8'));
  ensure(typeof map.name==='string'&&map.name.includes('sites/gradecrew-staging-2026/versions/')&&map.files,'Hosting-Ziel fehlt');
  const standard=require('./standard/build.cjs');
  const paths=['/lab-entry.mjs',...standard.paths];
  const files={},web=new Map();
  for(const n of paths){
    ensure(n==='/lab-entry.mjs'||/^\/remy-labor\/(index\.html|pilot\.css|lab-navigation\.mjs|lab-runs\.mjs)$/.test(n),'Unzulässiger Pfad');
    const before=get(root,n);
    ensure(packed(before)===map.files[n],n+' stimmt nicht mit dem Hosting-Inventar überein');
    if(n==='/lab-entry.mjs')ensure([meta.changes.hosting.before,meta.changes.hosting.after].includes(sha(before)),'Fremder Laborstand');
    const after=n==='/lab-entry.mjs'?adapt(raw.toString()):standard.transform(n,before.toString());
    ensure(typeof after==='string'&&after.trim()&&sha(after)!==sha(before),'Keine Änderung '+n);
    files[n]={before:packed(before),after:packed(after),raw:sha(after)};
    web.set(n,after);
  }
  ensure(!fs.existsSync(dest),'Ausgabe existiert');
  fs.mkdirSync(dest,{mode:0o700});
  for(const [name,data] of web){
    const target=path.join(dest,'web',name);
    fs.mkdirSync(path.dirname(target),{recursive:true});
    fs.writeFileSync(target,data,{flag:'wx'});
    if(name.endsWith('.mjs'))require('node:child_process').execFileSync(process.execPath,['--check',target]);
  }
  const receipt={stage:'branch_only',request:meta.request,project:meta.project,base:map.name,
    inputManifest:sha(get(learning,'MANIFEST.json')),binding:meta.binding,files,scheduled:false};
  fs.writeFileSync(path.join(dest,'UX.json'),JSON.stringify(receipt,null,2)+'\n',{flag:'wx'});
  return receipt;
}
module.exports={adapt,build,verifyLearning};
if(require.main===module){
  ensure(process.argv.length===6,'node compose.cjs LEARNING_CANDIDATE STAGING_ROOT HOSTING_INVENTORY NEW_DIRECTORY');
  console.log(build(...process.argv.slice(2)));
}
