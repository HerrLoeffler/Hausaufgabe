'use strict';
// A separate, disposable recording. All document and exercise content is supplied privately.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const hash=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const {sandbox}=require('./sandbox.cjs');

async function editing({assets,build,out,files,example,playwright,core,width=390,checkOnly=false,compare=false}){
 assert(core&&fs.existsSync(path.join(build,'paper-check.mjs')));
 assert.equal(hash(JSON.stringify(files.map(file=>hash(fs.readFileSync(file))))),'3938fa0ffcd8521ce3f0770b7657c7511fccb3b718d74632a42bd65db06fce3c','Use the reviewed, unfilled local price worksheet and its separate answer PDF.');
 assert(example.text.includes('65')&&example.question&&example.options?.length===4);
 fs.mkdirSync(out,{mode:0o700});
 const t=await sandbox({assets,build,playwright,engine:'webkit',screen:{width:1376,height:1040},scale:checkOnly?1:2,stageFixture:true});
 let p=t.page;const button=(text,root=p)=>root.getByRole('button',{name:text,exact:true});
 const shot=async n=>!checkOnly||n==='failure'?p.screenshot({path:out+'/'+n+'.png',animations:'disabled',caret:'hide'}):undefined;
 try{
  await p.goto(t.origin+'/workspace.html');p.setDefaultTimeout(12100);
  await p.locator('[data-test-create="createDigitizeBtn"]').click();
  for(const [i,slot] of ['paper','solution'].entries())await p.locator('.oldTestDigitize[open] [data-file='+slot+']').setInputFiles({name:i?'Loesungen.pdf':'Preisrechnung.pdf',mimeType:'application/pdf',buffer:fs.readFileSync(files[i])});
  await p.locator('.oldTestDigitize[open] [data-consent]').check();
  await p.locator('.oldTestDigitize[open] [data-start]').click();
  await button('Original prüfen und bearbeiten').click();await p.locator('.gcr-consent input').check();
  await p.locator('.gcr-primary').click();const all=p.locator('#questionList .questionCard');
  await all.first().waitFor({timeout:40000});
  const ready=all.locator('.gcp-convert');
  console.log('ready',await ready.count());
  assert.equal(await ready.count(),9);

  const marks={};
  async function scene(n,items={}){
    await p.evaluate(()=>document.fonts.ready);
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
    await shot(n);
    const entry={};
    for(const [k,l] of Object.entries(items)){
      const rect=Array.isArray(l)?l:await l.boundingBox();
      if(!rect)throw Error(n+' missing '+k);
      entry[k]=Array.isArray(rect)?rect:[rect.x,rect.y,rect.width,rect.height].map(n=>Math.round(n*10)/10);
    }
    marks[n]=entry;
    fs.writeFileSync(out+'/marks.json',JSON.stringify(marks,null,1));
  }
  async function center(l,at=280){
    await l.evaluate((n,y)=>window.scrollBy({top:n.getBoundingClientRect().top-y,behavior:'instant'}),at);
    await p.waitForTimeout(190);
  }
  const teacher=p, save=p.locator('#saveQuizBtn'),test=p.locator('#previewBtn');
  async function stored(){
    const n=await teacher.evaluate(()=>window.__demoCalls?.filter(c=>c.name==='syncQuestionAudioDrafts').length||0);
    await save.click();
    await teacher.waitForFunction(count=>window.__demoCalls?.filter(c=>c.name==='syncQuestionAudioDrafts').length>count,n);
    await teacher.locator('#saveState').filter({hasText:'Auf dem Server gespeichert'}).waitFor();
  }
  async function openPreview(n){
    const pending=t.context.waitForEvent('page');
    await test.click();
    p=await pending;p.setDefaultTimeout(10500);
    await p.waitForSelector('.studentPreviewNotice');
    await p.waitForFunction(total=>document.querySelectorAll('.gc-original-switch').length===total,n);
    const qs=p.locator('.studentQuestion');
    assert.equal(await qs.count(),9);
    assert.equal(await qs.locator('figure:not([hidden]) img').count(),9);
    return qs;
  }

  // A separate visual comparison at a fixed width. Retain the actual blank
  // student cards, without a teacher identity or the surrounding dashboard.
  async function gallery(qs,prefix){
    const viewport=p.viewportSize();
    const images=[];
    try{
      await p.setViewportSize({width:1376,height:2060});
      await p.evaluate(()=>document.fonts.ready);
      for(let i=0;i<9;i++){
        const card=qs.nth(i);
        await center(card,247);
        await card.evaluate(async n=>Promise.all([...n.querySelectorAll('img')].filter(el=>el.clientWidth).map(el=>el.decode())));
        const img=card.locator('.gc-original-stage'),source=await img.count()?img:card;
        if(await img.count()){
          const body=await source.screenshot({animations:'disabled',caret:'hide'});
          const details=await source.evaluate(el=>{
            const im=el.querySelector('img'),rect=im.getBoundingClientRect();
            const fields=[...el.querySelectorAll('.gc-original-input')].map(input=>{
              const r=input.getBoundingClientRect();
              return {
                blank:input.value==='',css:['left','top','width','height'].map(k=>input.style[k]),
                plane:[(r.x-rect.x)/rect.width*im.naturalWidth,(r.y-rect.y)/rect.height*im.naturalHeight,
                  r.width/rect.width*im.naturalWidth,r.height/rect.height*im.naturalHeight].map(Math.round)
              };
            });
            return {src:im.currentSrc||im.src,fields,natural:[im.naturalWidth,im.naturalHeight]};
          });
          assert(details.src.startsWith('data:image/'));assert(details.fields.length&&details.fields.every(f=>f.blank));
          const {src,...layout}=details;
          images.push({png:hash(body),image:hash(Buffer.from(src.split(',')[1],'base64')),layout});
        }else images.push(null);
        await card.screenshot({path:path.join(out,prefix+'-'+(i+1)+'.png'),animations:'disabled',caret:'hide'});
      }
    }finally{
      await p.setViewportSize(viewport);
    }
    return images;
  }
  await stored();
  const os=await openPreview(9),pack=os.nth(4),field=pack.locator('.gc-original-input').last();
  assert.equal(await os.locator('.gc-original-input').count(),54);
  const before=compare?await gallery(os,'original'):null;
  await center(pack,240);
  await scene('paper',{task:pack,img:pack.locator('figure img'),answer:field});
  await field.click();
  for(const [i,s] of ['7','78','78 €'].entries()){
    await field.fill(s);
    await scene('write'+i,{answer:field});
  }
  assert.equal(await field.inputValue(),'78 €');
  await p.close();p=teacher;await p.bringToFront();
  console.log('Original geprüft');
  const a=all.nth(4),c=all.nth(8),d=p.locator('.gcp-format[open]');
  const open=async(slot,key)=>{
    const start=button('Als Remy-Aufgabe bearbeiten',slot);
    await center(start,535);
    await start.hover();await scene(key+'-start',{button:start,card:slot});
    await start.click();await d.waitFor();
    await p.mouse.move(70,80);
    await p.waitForTimeout(120);
  };
  const format=d.locator('[aria-label="Antwortformat"]'),media=d.locator('[aria-label="Bild für die Klasse"]'),prompt=d.locator('textarea'),img=d.locator('.gcp-picture img'),take=button('Aufgabe übernehmen',d),thumb=d.locator('.gcp-source > img'),mark=button('Lücke markieren',d);
  const controls={d,format,media,img,prompt,take};
  async function setType(key,value){
   await scene(key+'-dialog',controls);
   console.log('Initial',key,await format.inputValue());
   await format.selectOption(value);
   await scene(key+'-type',controls);
  }
  async function crop(edges,key){
   await media.selectOption('area');
   await img.scrollIntoViewIfNeeded();
   const b=await img.boundingBox();
   const [l,top,r,bottom]=edges,s=[b.x+b.width*l/100,b.y+b.height*top/100],e=[b.x+b.width*(1-r/100),b.y+b.height*(1-bottom/100)];
   await scene(key+'-area',{...controls,s,e});
   await p.mouse.move(...s);await p.mouse.down();
   for(let i=1;i<=16;i++){
    const xy=s.map((a,j)=>a+(e[j]-a)*i/16);
    await p.mouse.move(...xy);await scene(key+'-move'+i,{xy});
   }
   await p.mouse.up();
   assert.deepEqual(await d.locator('.gcp-edges input').evaluateAll(fields=>fields.map(f=>f.valueAsNumber)),edges);
   await thumb.waitFor({state:'visible'});
   await thumb.evaluate(i=>i.decode());
   await p.mouse.move(78,55);
   await scene(key+'-crop',{...controls,thumb});
   console.log('Bild',key,await thumb.evaluate(a=>[a.naturalWidth,a.naturalHeight]));
  }
  await open(a,'pack');await setType('pack','gapfill');
  await crop([67,10,2,54],'pack');
  const words=example.text;
  const prev=d.locator('.gcp-preview');
  for(const [i,n] of [15,28,44,61,64,84,108,126,words.length].entries()){
   await prompt.fill(words.slice(0,n));await scene('text'+i,{prompt,mark,prev});
  }
  assert.equal(await prompt.inputValue(),words);
  await prompt.evaluate(n=>{const i=n.value.indexOf('65');n.focus();n.setSelectionRange(i,i+2)});
  await scene('selected',{prompt,mark,prev});
  await mark.click();assert.equal(await prompt.inputValue(),words.replace('65','[65]'));
  await scene('marked',{...controls,thumb,prev,mark});
  await take.hover();await scene('gap-final',{...controls,thumb,prev,mark});
  await take.click();assert.equal(await a.locator('.qType').inputValue(),'gapfill');
  await button('Zurück zum Original',a).waitFor();
  await center(a);await scene('gap-done',{card:a,back:button('Zurück zum Original',a)});
  await open(c,'bikes');await setType('bikes','multi');
  await crop([2,17,2,52],'bikes');
  const newQuestion=example.question;
  await prompt.fill(newQuestion);
  const add=button('Antwort hinzufügen',d),answer=i=>d.getByLabel('Antwort '+i,{exact:true}),correct=i=>d.getByLabel('Antwort '+i+' richtig');
  await add.click();await add.click();
  for(const [i,value] of example.options.entries())await answer(i+1).fill(value);
  const choices={...controls,thumb,c1:correct(1),c3:correct(3),a4:answer(4),add};
  await scene('options',choices);
  for(const i of [1,3]){await correct(i).check();await scene('right'+i,choices)}
  await take.click();assert.equal(await c.locator('.qType').inputValue(),'multi');
  await p.mouse.move(45,180);await p.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));await p.waitForTimeout(200);
  await scene('save',{save,test});await stored();
  await test.hover();await scene('saved',{save,test});
  const rows=Object.entries(t.quizzes).filter(([k])=>k.includes('/questions/')).map(([,q])=>q).sort((a,b)=>a.position-b.position);
  assert.equal(rows.length,9);assert.equal(rows.reduce((s,q)=>s+q.points,0),29);assert(rows.every(q=>q.imageDataUrl));
  assert.equal(rows[4].type,'gapfill');assert.equal(rows[8].type,'multi');assert.equal(rows[8].options.filter(o=>o.correct).length,2);
  assert(!rows[4].paperPartsV1&&!rows[8].paperPartsV1);
  const {paper}=core.buildAssessmentContract(rows,require('crypto').randomBytes(32).toString('hex'));
  core.assertNoSolutionLeak(paper);assert.equal(paper[4].segments.filter(x=>x.type==='gap').length,3);
  assert.doesNotMatch(JSON.stringify(paper[4].segments.map(x=>x.text)),/78|65/);
  const calls=await p.evaluate(()=>window.__demoCalls.map(x=>x.name).filter(s=>/startAiTestJob|regenerate|remyMehrfeld|reviewWilma|reviseWholeTest/i.test(s)));
  assert.deepEqual(calls,[]);

  const cards=await openPreview(7),g=cards.nth(4),bikes=cards.nth(8),inputs=g.locator('.inlineGap'),boxes=bikes.locator('input[type=checkbox]');
  assert.equal(await inputs.count(),3);assert.equal(await boxes.count(),4);
  assert.deepEqual(await inputs.evaluateAll(arr=>arr.map(n=>n.value)),['','','']);
  assert.equal(await bikes.locator('input:checked').count(),0);
  assert.equal(await cards.locator('.gc-original-input').count(),47);
  for(const [pos,size] of [[4,[434,275]],[8,[1344,291]]])assert.deepEqual(await cards.nth(pos).locator('figure img').evaluate(img=>[img.naturalWidth,img.naturalHeight]),size);
  if(compare){
    const after=await gallery(cards,'mixed');
    assert(before.every(Boolean));
    // Earlier cards change height when converted. Fractional scroll origins affect
    // antialiasing and edge rounding, so compare the actual image bytes AND
    // the CSS coordinates AND each rendered box in source pixels.
    const unchanged=before.map((v,i)=>v.image===after[i]?.image?i+1:null).filter(Boolean);
    const sameRendering=before.map((v,i)=>v.png===after[i]?.png?i+1:null).filter(Boolean);
    fs.writeFileSync(out+'/comparison.json',JSON.stringify({before,after,unchanged,sameRendering},null,2));
    assert.deepEqual(unchanged,[1,2,3,4,6,7,8]);
    assert.deepEqual(after.map(v=>v?.layout.fields.length||0),[18,6,4,7,0,4,4,4,0]);
    for(const n of unchanged)assert.deepEqual(before[n-1].layout,after[n-1].layout);
  }
  await center(g,240);
  const fields={task:g,img:g.locator('figure img'),gap1:inputs.nth(0),gap2:inputs.nth(1),gap3:inputs.nth(2)};
  await scene('pupil-gap',fields);
  for(const [i,x] of ['65','42','78'].entries()){
    await inputs.nth(i).fill(x);await scene('num'+i,fields);
  }
  await center(bikes,235);
  const checks={task:bikes,img:bikes.locator('figure img'),c1:boxes.nth(0),c3:boxes.nth(2),c4:boxes.nth(3)};
  await scene('pupil-bikes',checks);
  for (const i of [1,3]){await boxes.nth(i-1).check();await scene('tick'+i,checks)}
  assert.equal(await bikes.locator('input:checked').count(),2);
  assert.deepEqual(await inputs.evaluateAll(arr=>arr.map(n=>n.value)),['65','42','78']);
  for (const i of [0,1,2,3,5,6,7]){
    const q=cards.nth(i);
    await center(q,223);
    await scene('old'+(i+1),{task:q,img:q.locator('figure img')});
  }
  assert.deepEqual([...t.missing],[]);assert.deepEqual(t.blocked,[]);assert.deepEqual(t.errors,[]);
  const acceptance=await require('./student-original.cjs').studentOriginal(t,core,width,true);
  fs.writeFileSync(out+'/student.json',JSON.stringify(acceptance,null,2));
  assert.equal(acceptance.restored,46);
  const resources=Object.fromEntries([...t.used].map(([key,f])=>[key,hash(fs.readFileSync(f))]));
  const report={acceptance,resources,simulatedAuth:true,simulatedSave:true,engine:'webkit',version:t.browser.version(),nineCards:true,points:29,images:9,originals:7,converted:['gapfill','multi'],gaps:3,checks:4,unticked:true,originalInputs:54,retained:47,published:false,calls,blocked:t.blocked,errors:t.errors,shots:checkOnly?0:Object.keys(marks).length};
  fs.writeFileSync(out+'/report.json',JSON.stringify(report,null,2));console.log({width:acceptance.width,restored:acceptance.restored,native:acceptance.native,shots:report.shots});return report;
 }catch(e){await shot('failure').catch(()=>{});console.error('UI issues',t.errors.map(v=>v.slice(0,100)),[...t.missing].slice(0,3));throw e;}
 finally{await t.context.close();await t.close();}
}

module.exports={editing};
if(require.main===module){
 const [assets,build,out,sheet,key,exercise]=process.argv.slice(2);
 const example=JSON.parse(fs.readFileSync(exercise,'utf8'));
 const core=require(path.resolve(process.env.GC_ASSESSMENT_CORE));
 editing({assets,build,out,files:[sheet,key],example,core,width:Number(process.env.GC_STUDENT_WIDTH||390),
  playwright:require('playwright-core'),checkOnly:process.env.GC_CHECK==='1',compare:process.env.GC_COMPARE==='1'})
  .catch(e=>{console.error(e.message.slice(0,320),e.stack.split('\n').filter(l=>l.includes('.cjs:')).slice(-3));process.exitCode=1;});
}
