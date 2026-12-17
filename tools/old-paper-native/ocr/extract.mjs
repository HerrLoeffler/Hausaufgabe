import fs from 'node:fs';
import {readPage,analyze,reconcile} from './marks.mjs';
function parse(root){
  const files=fs.readdirSync(root).filter(x=>/^\d+\.png\.tsv$/.test(x)).sort((a,b)=>parseInt(a)-parseInt(b));
  return analyze(files.map(f=>readPage(parseInt(f),fs.readFileSync(root+'/'+f,'utf8'),fs.readFileSync(root+'/'+parseInt(f)+'.gray'))));
}
console.log(JSON.stringify(reconcile(parse(process.argv[2]),process.argv[3]?parse(process.argv[3]):null)));
