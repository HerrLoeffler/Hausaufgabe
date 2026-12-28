'use strict';
// Build a private, file://-capable worksheet editor. Never publish its
// generated HTML (or any working copy) alongside the application.
const fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto');
const [web,dest]=process.argv.slice(2);
if(!web||!dest)throw Error('node pack-review.cjs <verified web root> <private output.html>');
const here=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
function checked(file,sha){
  const bytes=fs.readFileSync(path.join(web,file));
  if(createHash('sha256').update(bytes).digest('hex')!==sha)throw Error('Check source '+file);
  return bytes;
}
const vendor='classroom/vendor/import-v1/pdfjs/build/';
const reader=checked(vendor+'pdf.mjs','d4b840a3238bf6fbebe3dec7a7665757dad60fe014d657351a3f1f067a3df924');
const worker=checked(vendor+'pdf.worker.min.mjs','7fc442c268d107d656755252cf38c422a88e825b7f0caaac6a5f58364dff4179');
const formLib=checked('wilma/assets/vendor/pdf-lib-1.17.1.min.js','0f9a5cad07941f0826586c94e089d89b918c46e5c17cf2d5a3c6f666e3bc694f');
const license=checked('wilma/assets/vendor/pdf-lib-LICENSE.md','f2c9fc00fdb66eb99ac156ba52d734af66d8d309f65753ae809ad34ee2883bcb');
const detector=checked('worksheet-import.mjs','6ac502ef647ddf470be5459b8ebd21ea7ae9b49b1d64b84d36f021731798bb43').toString();
const source=[
  'const moduleURL=s=>URL.createObjectURL(new Blob([Uint8Array.from(atob(s),x=>x.charCodeAt(0))],{type:"text/javascript"}));',
  'const offlinePDF=moduleURL("'+reader.toString('base64')+'"),offlineWorker=moduleURL("'+worker.toString('base64')+'");',
  '/* pdf-lib 1.17.1\n'+license+'\n*/',
  'const offlineForms=moduleURL("'+formLib.toString('base64')+'");',
  here('review-export.mjs').replace("import('/wilma/assets/vendor/pdf-lib-1.17.1.min.js')","import(offlineForms)"),
  detector.replace("import(VENDOR + 'pdf.mjs')","import(offlinePDF)").replace("VENDOR + 'pdf.worker.min.mjs'","offlineWorker"),
  here('pdf-elements.mjs').replace("import(vendor+'pdf.mjs')","import(offlinePDF)").replace("vendor+'pdf.worker.min.mjs'","offlineWorker"),
  here('answer-fields.mjs').split('\n').find(line=>line.startsWith('export const paperFieldLimit =')),
  ...['photo-page','layout-repair','review-model','review-ui'].map(f=>here(f+'.mjs').replace(/^import .*$/gm,'')),
  here('review-offline.js')
].join('\n').replace(/^export /gm,'');
if(/<\/script/i.test(source))throw Error('Unescaped script marker');
const html=here('review-offline.html').replace('/*REVIEW*/',()=>here('review-ui.css')).replace('/*BUNDLE*/',()=>source);
fs.writeFileSync(dest,html,{mode:0o600,flag:'wx'});
