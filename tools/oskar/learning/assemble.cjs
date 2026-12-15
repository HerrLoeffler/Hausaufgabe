'use strict';
// On the private operator checkout only. Offline assembly, never a deployment.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {execFileSync}=require('node:child_process'),{createHash}=require('node:crypto');
const I=require('./integrate.cjs');
const sha=x=>createHash('sha256').update(x).digest('hex');
const read=f=>fs.readFileSync(f);
const source=name=>read(path.join(__dirname,name)).toString();
const command=(cmd,args,cwd,input)=>execFileSync(cmd,args,{cwd,input,maxBuffer:160*1024*1024});
function guard(v,msg){if(!v)throw Error(msg)}
function pack(root,zip){
 const input=command('unzip',['-Z1',zip],root).toString().trim().split('\n');
 guard(input.every(p=>!path.isAbsolute(p)&&!p.split('/').includes('..'))&&new Set(input).size===input.length,'Archive prüfen.');
 command('unzip',['-oq',zip],root);
 const files=()=>Object.fromEntries(fs.readdirSync(root,{recursive:true}).map(s=>String(s).split(path.sep).join('/')).sort().flatMap(k=>{
  const f=path.join(root,k),st=fs.lstatSync(f);guard(!st.isSymbolicLink(),'Unerwarteter Archivpfad.');
  return st.isFile()?[[k,sha(read(f))]]:[]
 }));
 const before=files();
 return {save:(key,src)=>{
  command('node',['--check'],root,src);fs.writeFileSync(path.join(root,key),src)
 },finish:(dest,expected)=>{
  const after=files();
  const changed=Object.keys({...before,...after}).filter(k=>before[k]!==after[k]).sort();
  guard(JSON.stringify(changed)===JSON.stringify(expected.sort()),'Unerwartete Änderungen im Paket. '+changed.join(', '));
  command('zip',['-Xq',dest,'-@'],root,Object.keys(after).join('\n')+'\n');
  command('unzip',['-tq',dest],root);
  return {sha256:sha(read(dest)),changed:Object.fromEntries(changed.map(k=>[k,after[k]]))}
 }}
}
function main(parent,destination){
 const p=path.resolve(parent),dir=path.join(p,'candidate'),out=path.resolve(destination);
 guard(!fs.existsSync(out),'Nur einen neuen Ausgabeordner verwenden.');
 const lab='remyMehrfeld30Review.private.zip',worker='processAiTestJob.private.zip',host='lab-entry.mjs';
 const names=[lab,worker,host],inputs=Object.fromEntries(names.map(n=>[n,sha(read(path.join(dir,n)))]));
 guard(inputs[lab].startsWith('0bfac0b9')&&inputs[worker].startsWith('736a6acf')&&inputs[host].startsWith('9f9b975f'),'Staging-Grundlage erneut abgleichen.');
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'oskar-local-')),svc=path.join(tmp,'service'),job=path.join(tmp,'worker');
 try{
  fs.mkdirSync(svc);fs.mkdirSync(job);
  const a=pack(svc,path.join(dir,lab)),b=pack(job,path.join(dir,worker));
  const training='tools/remy-mehrfeld30/training/',file=training+'studio-service.cjs',fileWorker='lib/oskar/remy.cjs';
  const binding=()=>command('node',['-p',"require('./"+file+"').binding"],svc).toString().trim();
  const old=binding();guard(/^[a-f0-9]{64}$/.test(old),'Unbekannte Laborbindung.');
  const original=read(path.join(p,'rounds.cjs')).toString().trimEnd();
  const body=I.service(read(path.join(svc,file)).toString(),original);
  const added=['learning.cjs','transfer.cjs','nightly.cjs','scorecard.cjs'];
  for(const name of added)a.save(training+name,source(name));
  a.save(file,body);
  const next=binding();guard(/^[a-f0-9]{64}$/.test(next)&&next!==old,'Neue Laborbindung fehlt.');
  const replaceBinding=src=>{guard(src.includes(old),'Versionsbezug fehlt.');return src.replaceAll(old,next)};
  const index=read(path.join(job,'index.js')).toString();
  guard(index.includes('lib/oskar/remy.cjs'),'Worker ohne Oskar.');
  b.save('index.js',replaceBinding(index));b.save(fileWorker,source('remy.cjs'));
  const entry=replaceBinding(I.workspace(read(path.join(dir,host)).toString(),source('view.js')));
  command('node',['--input-type=module','--check'],tmp,entry);
  const probe="const G=require('./"+training+"studio-core.cjs'),L=require('./"+training+"learning.cjs'),m=L.blank('"+next+"');"+
   "const r=L.start(G,G.discovery.examples().plans,m,'sample','a'.repeat(64)),v=L.view(r,m);"+
   "process.stdout.write(JSON.stringify({explored:v.explored,checked:v.count,variants:v.variants,blind:v.blind,top:v.top.length,blocked:v.cards.filter(c=>c.verdict==='blocked').length,notes:v.cards.filter(c=>c.score.blocked.length).map(c=>[c.kind,c.score.blocked[0]])}));";
  const report=JSON.parse(command('node',['-e',probe],svc).toString());
  guard(report.top===5&&report.checked===20&&report.variants===400,'Echte Studio-Prüfung unvollständig. '+JSON.stringify(report));
  fs.mkdirSync(out,{mode:0o700});
  const outputs={
   [lab]:a.finish(path.join(out,lab),[file,...added.map(n=>training+n)]),
   [worker]:b.finish(path.join(out,worker),['index.js',fileWorker]),
   [host]:{sha256:sha(entry)}
  };
  fs.writeFileSync(path.join(out,host),entry);
  const manifest={task:'OSKAR-0b9f576c',target:'gradecrew-staging-2026',inputs,outputs,old,binding:next,report,deploy:false,paid:false,scheduler:false};
  fs.writeFileSync(path.join(out,'MANIFEST.json'),JSON.stringify(manifest,null,2)+'\n');
  process.stdout.write(JSON.stringify(report)+'\n')
 }finally{fs.rmSync(tmp,{force:true,recursive:true})}
}
if(require.main===module)main(process.argv[2],process.argv[3]);
module.exports={main};
