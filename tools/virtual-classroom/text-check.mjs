// Probe one trusted local version of the answer serializer, independent of Gate E.
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const file=process.argv[2]?resolve(process.argv[2]):fileURLToPath(new URL('../../assessment-functions/lib/assessment-core.js',import.meta.url));
const { sanitizeAnswersForStorage:save }=createRequire(import.meta.url)(file);
const results=[];
for(const length of [3999,4000,4001,6116,8000,20000,20001]){
  const value='Ä\nß🌱'.repeat(length).slice(0,length-6)+' ENDE!';
  try {
    const actual=save([{id:'q',type:'text'}],{q:value}).q;
    results.push({length,saved:actual.length,ok:length<=20000&&actual===value});
  } catch(e) {
    results.push({length,rejected:e.code,ok:length>20000&&e.code==='text-answer-too-long'});
  }
}
console.log(JSON.stringify({sha256:createHash('sha256').update(readFileSync(file)).digest('hex'),results}));
if(!results.every(r=>r.ok))process.exitCode=1;
