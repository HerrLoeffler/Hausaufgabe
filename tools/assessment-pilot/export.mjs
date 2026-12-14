import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {readFileSync,writeFileSync} from 'node:fs';
import {simulate,modes} from './scenarios.mjs';
import {version,recipes,reconcile} from './pilot.mjs';
if(!process.env.REMY_ROOT)throw Error('REMY_ROOT required');
const {validateTest}=createRequire(import.meta.url)(resolve(process.env.REMY_ROOT,'lib/validation.js'));
const cases={};
for(const mode of Object.keys(modes)){
  cases[mode]=[];
  for(let n=0;n<64;n++){
    const r=await simulate(mode,n,validateTest);
    if(r.complete!==(mode!=='missing'))throw Error('Unexpected outcome');
    const slots=r.slots.map(({recipe,origin,review,reason,q})=>[recipe,origin,review,reason,q?.text||'',q?.points||0]);
    cases[mode].push({slots,route:r.trace.map(t=>t.model),count:r.reservations});
  }
}
const alternatives=[];
for(let n=0;n<64;n++){
  const result=await simulate('local',n,validateTest,[{version,teacher:'demo',draft:'D1',recipe:recipes[0],verdict:'bad'}]);
  if(!result.complete)throw Error('reserve failed');
  const {recipe,origin,review,reason,q}=result.slots[0];
  alternatives.push([recipe,origin,review,reason,q.text,q.points]);
}
const source='Mit kalten Händen hielt ich das Seil fest. Unter mir knackte das Eis. Dann sprang ich.';
const a={score:2,quote:'Unter mir knackte das Eis.'};
const grades=[a,{score:1,quote:'Dann sprang ich.'},null].map(b=>reconcile(source,2,a,b));
const html=readFileSync(new URL('./page.html',import.meta.url),'utf8').replace('/*DATA*/',()=>JSON.stringify({cases,modes,source,grades,alternatives}).replaceAll('<','\\u003c'));
writeFileSync(process.argv[2]||'GradeCrew-Labor.html',html);
