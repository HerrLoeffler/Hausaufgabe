import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildFieldPlan,saveAnswers,restoreAnswers,progress} from './fields.mjs';

const table = [1,2].flatMap(row=>[1,2].map(column=>({
  task:1,role:'cell',kind:'input',row,column,table:1,x:(column-1)*100,
  y:(row-1)*40,w:100,h:40,id:'r'+row+'c'+column
})));
const grid = {task:1,role:'grid',kind:'textarea',x:10,y:95,w:180,h:80,id:'notes'};
const line = {task:2,role:'line',kind:'input',x:15,y:16,w:120,h:48,id:'finish'};
const layout = ()=>structuredClone({sourceSha256:'a'.repeat(64),pages:[
  {page:1,width:200,height:200,tasks:[{task:1}],fields:[...table,grid],image:'PRIVATE'},
  {page:2,width:200,height:200,tasks:[{task:2}],fields:[line]}
]});
const fixture = ()=>buildFieldPlan(layout(),{optionalIds:['notes']});
test('counts distinct empty cells including entire rows',()=>{
  const plan=fixture();
  assert.equal(plan.groups.length,2);
  assert.equal(plan.total,6);
  assert.equal(plan.required,5);
  assert.equal(plan.groups[0].byRole.cell.length,4);
  assert.deepEqual(plan.groups[1].fields[0].rect,{x:.075,y:.08,w:.6,h:.24});
  assert.deepEqual(plan.issues,[]);
});
test('preserves detector IDs, omits private metadata and images',()=>{
  const raw=layout();
  raw.pages[0].fields[0].answer='PRIVATE';
  raw.pages[1].tasks[0].rubric='PRIVATE';
  const plan=buildFieldPlan(raw);
  assert.ok(!JSON.stringify(plan).includes('PRIVATE'));
  assert.equal(plan.fields[0].id,'r1c1');
  assert.equal(plan.required,6);
});
test('zero, decimal comma, whitespace, long text and line breaks survive JSON',()=>{
  const input={r1c1:0,r1c2:'   ',r2c1:'11,90',r2c2:'\n',notes:'ü\nx²',finish:'ö'.repeat(6116)};
  const plan=fixture();
  const saved=saveAnswers(plan,input);
  const output=restoreAnswers(plan,JSON.parse(JSON.stringify(saved)));
  assert.deepEqual(output,{...input,r1c1:'0'});
  assert.deepEqual(progress(plan,output),{filled:3,required:5,missing:['r1c2','r2c2'],optionalFilled:1});
});
test('optional field stays editable and does not create outstanding work',()=>{
  const plan=fixture();
  const input=Object.fromEntries(plan.fields.filter(f=>!f.optional).map(f=>[f.id,'X']));
  const restored=restoreAnswers(plan,saveAnswers(plan,input));
  assert.equal(restored.notes,'');
  assert.deepEqual(progress(plan,restored),{filled:5,required:5,missing:[],optionalFilled:0});
  assert.equal(progress(plan,{...restored,notes:'23'}).optionalFilled,1);
});
test('display order may change, swapped values must not follow array indexes',()=>{
  const a=fixture();
  const input=Object.fromEntries(a.fields.map((f,i)=>[f.id,'value-'+i]));
  const saved=saveAnswers(a,input);
  const b=layout();
  b.pages.reverse().forEach(p=>p.fields.reverse());
  assert.deepEqual(restoreAnswers(buildFieldPlan(b,{optionalIds:['notes']}),saved),input);
});
test('fallback geometry IDs survive reordering when detector supplies none',()=>{
  const raw=layout();
  raw.pages[0].fields.forEach(f=>delete f.id);
  const ids=x=>buildFieldPlan(x).fields.map(f=>f.id).sort();
  const before=ids(raw);
  raw.pages[0].fields.reverse();
  assert.deepEqual(ids(raw),before);
});
test('wrong PDF, moved input or changed optional mask rejects saved answers',()=>{
  const saved=saveAnswers(fixture(),{});
  const raw=layout();
  raw.sourceSha256='b'.repeat(64);
  assert.throws(()=>restoreAnswers(buildFieldPlan(raw,{optionalIds:['notes']}),saved));
  raw.sourceSha256='a'.repeat(64);
  raw.pages[1].fields[0].x++;
  assert.throws(()=>restoreAnswers(buildFieldPlan(raw,{optionalIds:['notes']}),saved));
  assert.throws(()=>restoreAnswers(buildFieldPlan(layout()),saved));
});
test('missing hash explicitly disables save and restore',()=>{
  const raw=layout();
  delete raw.sourceSha256;
  const plan=buildFieldPlan(raw);
  assert.equal(plan.issues.length,1);
  assert.throws(()=>saveAnswers(plan,{}));
  assert.throws(()=>restoreAnswers(plan,saveAnswers(fixture(),{})));
});
test('unknown, truncated or malformed response entries fail closed',()=>{
  const plan=fixture();
  assert.throws(()=>saveAnswers(plan,{unknown:'x'}));
  assert.throws(()=>saveAnswers(plan,{notes:{text:'x'}}));
  assert.throws(()=>saveAnswers(plan,{notes:NaN}));
  const saved=saveAnswers(plan,{});
  delete saved.answers.notes;
  assert.throws(()=>restoreAnswers(plan,saved));
  assert.throws(()=>restoreAnswers(plan,{...saved,version:2}));
});
test('duplicate ID, malformed positions, invalid roles or missing task are rejected',()=>{
  for (const change of [{id:'finish'},{id:'constructor'},{id:'__proto__'},{x:-1},
      {w:9999},{h:0},{task:3},{role:'other'},{row:0},{column:2},{kind:'choice'}]) {
    const raw=layout();
    Object.assign(raw.pages[0].fields[0],change);
    assert.throws(()=>buildFieldPlan(raw),JSON.stringify(change));
  }
  assert.throws(()=>buildFieldPlan(layout(),{optionalIds:['unknown']}));
});
test('duplicate box blocks, partial overlap is reported to caller',()=>{
  const raw=layout();
  raw.pages[0].fields[1].x=0;
  assert.throws(()=>buildFieldPlan(raw));
  raw.pages[0].fields[1].x=1;
  assert.match(buildFieldPlan(raw).issues[0],/Überschneidung/);
});
test('unmapped pages and answerless groups are not silently discarded',()=>{
  const raw=layout();
  raw.pages[1].fields=[];
  assert.match(buildFieldPlan(raw).issues[0],/kein erkanntes/);
  raw.pages[1].tasks=[];
  assert.match(buildFieldPlan(raw).issues[0],/keinen erkannten/);
});
