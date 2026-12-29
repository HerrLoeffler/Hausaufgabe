// Local teacher copy. Includes examples and local solutions. Never serve as a student or Staging page.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {execute} from './kern.mjs';
function read(file) {return readFileSync(new URL(file,import.meta.url),'utf8')}
function body(file) {return read(file).replace(/^import .*$/gm,'').replace(/^export /gm,'')}
export function standalone(image) {
  const report=execute({op:'check'});
  const src=[['space','raum','models'],['proof','probe','models'],['spaceUI','raum-ui','mounts'],['proofUI','probe-ui','mounts']]
    .map(([symbol,file,field])=>'const '+symbol+'=(()=>{\n'+body(file+'.mjs')+'\nreturn '+field+';})();').join('\n');
  if (image && createHash('sha256').update(image).digest('hex')!=='f1eefb5553ce158f98c9fa0daa524bfb8a969215b2653af60a72651af3e513bc') throw Error('Oskar-Motiv kontrollieren.');
  const js=[
    '(()=>{"use strict";',
    'const structuredClone=globalThis.structuredClone?.bind(globalThis) || (x=>x==null?x:JSON.parse(JSON.stringify(x)));',
    src,'const monitor=()=>('+JSON.stringify(report)+');',body('kern.mjs'),'const call=execute;',
    body('app.mjs').replace('const offline = false;','const offline = true;'), '})();'
  ].join('\n');
  if(/<\/script/i.test(js)||/\bimport\s*\(/.test(js)||!js.includes('const offline = true;'))throw Error('Offline-Inhalt prüfen.');
  return read('index.html')
    .replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data:; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; connect-src \'none\'; base-uri \'none\'; form-action \'none\'">')
    .replace('<link rel="stylesheet" href="./styles.css">',()=>'<style>'+read('styles.css')+'</style>')
    .replace('<img src="/remy-labor/studio/oskar-oktopus.webp" alt="">',()=>image?'<img src="data:image/webp;base64,'+image.toString('base64')+'" alt="">':'')
    .replace('<script type="module" src="./app.mjs"></script>',()=>'<script>\n'+js+'\n</script>');
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const [picture,target]=process.argv.slice(2);
  if(!target?.endsWith('.html'))throw Error('node pack.mjs oskar-oktopus.webp private-kopie.html');
  writeFileSync(target,standalone(readFileSync(picture)),{flag:'wx',mode:0o600});
}
