// Run only the pinned, pre-existing reference implementation.
import {models as language} from './probe.mjs';
import {models as space} from './raum.mjs';
import {execute} from './kern.mjs';
const audit=execute({op:'check'});
if (audit.reports.length!==10 || audit.reports.some(r=>r.passed!==20||r.solved!==20||r.issues.length)) throw Error('Baseline');
const rows=[];
for (const model of [...language,...space]) for(let seed=0;seed<20;seed++){
  const id=model.id, v=model.make(seed);
  const open=execute({op:'open',id,seed});
  const checks=Object.fromEntries(['solution','alternative','partial','wrong','blank'].map(k=>{
    const a=execute({op:'score',id,seed,revision:open.revision,answer:v[k]??null});
    return [k,a.points];
  }));
  rows.push({id,seed,revision:open.revision,prompt:open.prompt,data:open.data,checks,action:model.action,answer:v.solution});
}
console.log(JSON.stringify(rows));
