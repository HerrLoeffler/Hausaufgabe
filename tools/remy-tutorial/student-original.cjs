'use strict';
// A separate real student page and the existing contract/grading code.
// Only synthetic answers enter the fixture, which never sends a request.
const assert=require('node:assert/strict');

async function studentOriginal(t,core,width=390,mixed=false){
 const d=t.quizzes;
 const qs=Object.entries(d).filter(([k])=>k.includes('/questions/')).map(([k,q])=>({...q,id:k.split('/').pop()})).sort((a,b)=>a.position-b.position);
 const {paper,gradingKey}=core.buildAssessmentContract(qs,'1'.repeat(64));
 assert(core.assertNoSolutionLeak(paper));assert(!JSON.stringify(paper).includes('paperPartsV1'));
 const count=mixed?7:9;
 const expected=mixed?[18,6,4,7,0,4,4,4,0]:[18,6,4,7,4,4,4,4,3];
 const total=expected.reduce((a,b)=>a+b,0);
 const quiz={title:'Lokale Prüfung',totalPoints:qs.reduce((s,q)=>s+q.points,0),questionCount:qs.length,contentLocale:'de-DE',startMode:'student'};
 const reply={quiz,studentName:'Demo',status:'running',attemptId:'local-only',sessionRunId:'local-run',paper};

 const p=await t.context.newPage();
 await p.setViewportSize({width,height:width<600?844:980});
 p.setDefaultTimeout(7500);
 let attempt=0,submitted;
 await p.exposeBinding('__paperApi',({frame},name,req)=>{
   assert.equal(new URL(frame.url()).origin,t.origin);
   assert.equal(frame,p.mainFrame());
   if(name==='getAssessmentInfo')return {quiz};
   if(name==='startAssessmentAttempt'){attempt++;return reply;}
   if(name==='resumeAssessmentAttempt')return req.stateOnly?{status:'running',attemptId:reply.attemptId}:reply;
   if(name==='submitAssessmentAttempt'){
     submitted=req.answers;
     return {receipt:{needsReview:true,received:true}};
   }
   throw Error('unexpected function');
 });

 try{
  await p.goto(t.origin+'/secure-student.html?test=LOCAL');
  await p.fill('#secureStudentName','Demo');await p.click('#secureStartBtn');
  const sections=p.locator('.secureQuestion');
  const enable=async()=>{
    await p.waitForFunction(count=>document.querySelectorAll('.gc-original-switch').length===count,count);
    for(let i=0;i<qs.length;i++){
      const s=sections.nth(i);
      if(expected[i]&&!await s.locator('.gc-original-stage').count())await s.locator('.gc-original-switch button').click();
    }
  };
  await enable();
  await p.waitForTimeout(300);
  const fitted=await p.evaluate(()=>[innerWidth,document.documentElement.scrollWidth,Array.from(document.querySelectorAll('.gc-original-window')).filter(n=>n.scrollWidth>n.clientWidth+1).length]);
  assert(fitted[1]<=fitted[0]+1&&fitted[2]===0);
  assert.equal(await sections.locator('.gc-original-stage').count(),count);
  if(width<600){
   const zoom=sections.first().locator('.gc-original-zoom');await zoom.click({timeout:1800});
   await p.waitForFunction(()=>{const n=document.querySelector('.gc-original-window');return n.scrollWidth>n.clientWidth+100;});
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await zoom.click();
   await p.waitForFunction(()=>{const n=document.querySelector('.gc-original-window');return n.scrollWidth<=n.clientWidth+1;});
  }
  const geometry=await sections.evaluateAll(async (arr,paper)=>{
    const view=await import('./paper-check.mjs');
    return await Promise.all(arr.map(async (s,i)=>{
      if(['gapfill','multi'].includes(paper[i].type)){
        const img=s.querySelector('figure img')||s.querySelector('img');
        return {count:0,max:0,src:[img.naturalWidth,img.naturalHeight],visible:img.getBoundingClientRect().width>0};
      }
      const crop=await view.readOriginalCrop(paper[i]),img=s.querySelector('.gc-original-stage img').getBoundingClientRect();
      const boxes=Array.from(s.querySelectorAll('.gc-original-input')).map((n,j)=>{
        const b=n.getBoundingClientRect(),f=crop.fields[j];
        const diff=[b.x-img.x-f.x*img.width/crop.width,b.y-img.y-f.y*img.height/crop.height,b.width-f.w*img.width/crop.width,b.height-f.h*img.height/crop.height];
        return Math.max(...diff.map(Math.abs));
      });
      return {count:boxes.length,max:Math.max(...boxes),src:[crop.width,crop.height],visible:img.width>0&&img.height>0};
    }));
  },paper);
  assert(geometry.every(k=>k.visible&&k.max<.1));
  assert.deepEqual(geometry.map(row=>row.count),expected);
  const gaps=sections.nth(4).locator('.secureGap');
  const choices=sections.nth(8).locator('.secureChoice input[type=checkbox]');
  const responses=['65','42,00','78,00'];
  const readNative=async()=>({
    gaps:await gaps.evaluateAll(ns=>ns.map(n=>n.value)),
    choices:await choices.evaluateAll(ns=>ns.map(n=>n.checked))
  });
  const marked={gaps:responses,choices:[true,false,true,false]};
  if(mixed){
    assert.deepEqual(geometry[4].src,[434,275]);assert.deepEqual(geometry[8].src,[1344,291]);
    assert.deepEqual(await readNative(),{gaps:['','',''],choices:[false,false,false,false]});
    for(const [i,s] of responses.entries())await gaps.nth(i).fill(s);
    for(const n of [0,2])await choices.nth(n).check();
    assert.deepEqual(await readNative(),marked);
  }
  const fields=p.locator('.gc-original-input');
  assert.equal(await fields.count(),total);
  for(let i=0;i<total;i++){
    const field=fields.nth(i),kind=await field.evaluate(el=>el.closest('.gc-working-note')?'note':el.hasAttribute('data-table')?'table':'text');
    const v=kind==='note'?'lokal-bleiben':kind==='table'?String(i+1):'Eintrag '+(i+1);
    await field.fill(v);
  }
  const clipped=await fields.evaluateAll(nodes=>nodes.filter(el=>{
    const css=getComputedStyle(el);
    return Math.max(parseFloat(css.fontSize),parseFloat(css.lineHeight))>el.clientHeight+.6;
  }).length);
  assert.equal(clipped,0,'Each input must display at least one full line.');
  const get=()=>p.evaluate(()=>JSON.parse(sessionStorage.getItem('gradecrew_secure_answers:v1:LOCAL:local-only')||'null'));
  const answered=await get();
  assert.equal(Object.keys(answered).length,9);assert(!JSON.stringify(answered).includes('lokal-bleiben'));
  const before=await fields.evaluateAll(nodes=>nodes.map(el=>el.value));
  assert(before.every(Boolean));
  await sections.first().locator('.gc-original-switch button').click();
  assert.equal(await sections.first().locator('.gc-original-input').count(),0);
  await sections.first().locator('.gc-original-switch button').click();
  assert.deepEqual(await get(),answered);
  await p.reload();await enable();
  if(mixed)assert.deepEqual(await readNative(),marked);
  const after=await fields.evaluateAll(nodes=>nodes.map(el=>el.value));
  const missing=before.map((s,i)=>s!==after[i]?[i+1,s,after[i]]:null).filter(Boolean);
  assert.equal(missing.length,1);assert.equal(missing[0][1],'lokal-bleiben');
  assert.equal(attempt,1);
  const submit=p.locator('#secureSubmitBtn');
  await submit.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));
  await submit.click({timeout:2600});
  await p.locator('dialog input').fill('ABGEBEN',{timeout:3200});
  await p.locator('dialog [data-action=confirm]').click();
  await p.getByText('Abgabe gespeichert – Bewertung folgt',{exact:true}).waitFor();
  assert(submitted);assert.deepEqual(submitted,answered);
  const safe=core.sanitizeAnswersForStorage(gradingKey,submitted);
  const grade=core.gradeSubmission(gradingKey,safe);
  for(const q of paper.filter(v=>v.type==='text'))assert.equal(safe[q.id],answered[q.id]);
  assert.equal(after.filter(Boolean).length,total-1);
  assert(!JSON.stringify(safe).includes('lokal-bleiben'));assert.equal(attempt,1);
  let native;
  if(mixed){
    const gap=paper[4].id,choice=paper[8].id;
    const points=grade=>[grade.grading[gap].autoPoints,grade.grading[choice].autoPoints];
    assert.deepEqual(safe[gap],responses);
    assert.deepEqual(points(grade),[3,4]);
    const wrong={...safe,[gap]:['65','',''],[choice]:paper[8].options.map(x=>x.id)};
    assert.deepEqual(points(core.gradeSubmission(gradingKey,wrong)),[1,0]);
    const decimalFree={...safe,[gap]:responses.map(s=>s.split(',')[0])};
    assert.deepEqual(points(core.gradeSubmission(gradingKey,decimalFree)),[3,4]);
    native={points:points(grade),mixedScore:7,wrongOrBlank:[1,0],restored:true};
  }
  assert.deepEqual(t.errors,[]);assert.deepEqual(t.blocked,[]);assert.equal(t.missing.size,0);
  return {width,geometry,clipped,native,typed:before.length,restored:after.filter(Boolean).length,notSubmitted:1,
    submitted:Object.keys(submitted).length,privateSolutionsAbsent:true,simulation:true,needsReview:grade.needsReview};
 }finally{await p.close();}
}
module.exports={studentOriginal};
