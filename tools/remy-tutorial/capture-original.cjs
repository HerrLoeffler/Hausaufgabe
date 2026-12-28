'use strict';
// A separate, opt-in exercise using a known pair supplied only at runtime.
// Never put the originals, student data, output files or a login in this tree.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const {sandbox}=require('./sandbox.cjs');
const {position,waitPaint}=require('./capture.cjs');

const screen={width:1440,height:960};
const counts=[18,6,4,7,4,4,4,4,3],scores=[6,2,2,3,3,3,3,3,4];
const hash=data=>createHash('sha256').update(data).digest('hex');
async function original({assets,build,out,files,playwright,engine='chromium',raw=false,checkOnly=false,core=null,studentWidth=390}){
  assert(build&&fs.existsSync(path.join(build,'paper-check.mjs')));
  const sources=files.map(file=>fs.readFileSync(file));
  assert.equal(hash(JSON.stringify(sources.map(hash))),'3938fa0ffcd8521ce3f0770b7657c7511fccb3b718d74632a42bd65db06fce3c','Use the reviewed, unfilled local price worksheet and its separate answer PDF.');
  fs.mkdirSync(out,{mode:0o700});
  const t=await sandbox({playwright,assets,build,engine,screen,scale:checkOnly?1:2,stageFixture:true,
    recordVideo:raw?{dir:path.join(out,'raw'),size:screen}:undefined});
  let p=t.page;
  const actions=[],frames=[],marks={};
  const loc=s=>typeof s==='string'?p.locator(s).first():s;
  const button=name=>p.getByRole('button',{name,exact:true});
  async function shot(key,time){
    if(checkOnly)return;
    const file=key+'.png';
    await waitPaint(p);
    await p.screenshot({path:path.join(out,file),animations:'disabled',caret:'hide'});
    frames.push({key,time,file});
  }
  async function click(key,time,s){
    const r=await position(loc(s));
    actions.push({key,time,rect:r});
    await p.mouse.click(r.x+r.w/2,r.y+r.h/2);
    await waitPaint(p);
  }
  const upload=async (n,time)=>{
    const selector=n?'[data-file=solution]':'[data-file=paper]';
    const picker=loc(selector);
    const r=await position(picker);
    actions.push({key:n?'key':'file',time,rect:r});
    await picker.setInputFiles({name:n?'Loesung.pdf':'Probe.pdf',mimeType:'application/pdf',buffer:sources[n]});
    await waitPaint(p);
  };
  async function drag(s,dx,dy,key,start,end){
    const r=await position(loc(s)),x=r.x+r.w/2,y=r.y+r.h/2;
    await p.mouse.move(x,y);await p.mouse.down();
    if(key)actions.push({key,time:start,until:end,dx,dy,rect:r});
    const steps=key&&!checkOnly?12:2;
    for(let i=1;i<=steps;i++){
      await p.mouse.move(x+dx*i/steps,y+dy*i/steps);
      if(key&&!checkOnly)await shot(key+i,start+(end-start)*i/steps);
    }
    await p.mouse.up();await waitPaint(p);
    assert.equal(await loc('.gcr-status[data-error=true]').count(),0);
  }
  const paper=()=>loc('.gcr-paper');
  const box=()=>p.locator('.gcr-box').last();
  const geometry=()=>paper().evaluate(el=>Array.from(el.querySelectorAll('.gcr-box')).map(n=>n.getAttribute('style')));
  try{
    await p.goto(t.origin+'/workspace.html');
    p.setDefaultTimeout(15500);
    const shortcut='[data-test-create="createDigitizeBtn"]';
    await loc(shortcut).waitFor({state:'visible',timeout:5000});
    await shot('home',0);
    await click('open',8.07,shortcut);
    await loc('.oldTestDigitize[open]').waitFor();await shot('import',8.23);
    await upload(0,10.36);await shot('paper',10.53);
    await upload(1,12.69);await shot('key',12.85);
    await click('consent',15.62,'.oldTestDigitize [data-consent]');await shot('ready',15.78);
    await click('check',18.18,'.oldTestDigitize [data-start]');
    const open=button('Original prüfen und bearbeiten');
    await open.waitFor({state:'visible'});
    await open.scrollIntoViewIfNeeded();
    await shot('checked',18.53);
    await click('review',21.94,open);
    await loc('.gcr-review').waitFor();
    assert.match(await loc('.gcr-total').innerText(),/9 Aufgaben.*54 Felder.*29 Punkte/u);
    assert.equal(await p.locator('.gcr-box').count(),24);
    await p.mouse.move(20,18);
    await shot('first',22.16);
    const firstGeometry=await geometry();
    await click('page',28.86,button('Nächste Seite'));
    assert.equal(await p.locator('.gcr-box').count(),15);
    await shot('pageTwo',29.02);
    await loc('.gcr-scroll').evaluate(el=>el.scrollTo(0,el.scrollHeight));
    await p.mouse.move(20,18);await shot('second',29.65);
    const before=await geometry();
    const originalPixels=await paper().locator('img').getAttribute('src');
    await click('clean',31.3,button('Original'));
    assert.equal(await p.locator('.gcr-box,.gcr-answer').count(),0);
    await shot('clean',31.45);
    await click('fields',35.12,button('Felder'));
    assert.deepEqual(await geometry(),before);
    await p.mouse.move(20,18);await shot('boxes',35.28);
    // Deliberately misplace and shorten a field for this demonstration, then
    // restore both coordinates with actual pointer input, including the handle.
    const bottom=await position(box());
    marks.bottom=bottom;
    await drag(box(),-58,0);await drag(box().locator('.gcr-handle'),-140,0);
    assert.notDeepEqual(await geometry(),before);
    await shot('misplaced',38.1);
    await drag(box(),58,0,'move',39.89,40.86);await shot('moved',40.94);
    await drag(box().locator('.gcr-handle'),140,0,'resize',42.42,43.53);await shot('restored',43.62);
    const after=await position(box());
    for(const k of ['x','y','w','h'])assert(Math.abs(bottom[k]-after[k])<1.6,'Drag mismatch '+k);
    // Keep the published exercise geometry identical to the validated source.
    for(let i=0;i<4;i++)await button('Rückgängig').click();
    assert.deepEqual(await geometry(),before);
    assert.equal(await paper().locator('img').getAttribute('src'),originalPixels);
    await p.mouse.move(20,18);await shot('trial',43.95);
    await click('try',45.47,button('Ausprobieren'));await shot('pupil',45.64);
    const answer=p.locator('.gcr-answer').last();
    await click('write',46.45,answer);
    const value='Meine Antwort';
    for(let i=0;i<value.length;i+=2){
      await p.keyboard.insertText(value.slice(i,i+2));
      await shot('ink'+i,46.6+i*.1);
    }
    assert.equal(await answer.inputValue(),value);
    await click('return',49.34,button('Felder'));await shot('scores',49.51);
    assert.deepEqual(await geometry(),before);
    await click('confirm',51.23,'.gcr-consent input');await shot('confirm',51.4);
    await click('editor',53.83,'.gcr-primary');
    await loc('#questionList .questionCard').waitFor({timeout:30000});
    const readScores=()=>p.locator('#questionList .qPoints').evaluateAll(a=>a.map(e=>Number(e.value)));
    assert.deepEqual(await readScores(),scores);
    await p.mouse.move(60,40);
    await shot('editor',54.12);
    await click('save',55.38,'#saveQuizBtn');
    await p.waitForFunction(()=>window.__demoCalls?.some(r=>r.name==='syncQuestionAudioDrafts'));
    await p.locator('#saveState').filter({hasText:'Auf dem Server gespeichert'}).waitFor();
    const rows=Object.entries(t.quizzes).filter(([k])=>k.includes('/questions/')).map(([,q])=>q).sort((a,b)=>a.position-b.position);
    assert.deepEqual(rows.map(q=>q.points),scores);
    assert.equal(JSON.stringify(t.quizzes).includes(value),false);
    assert.equal(await p.evaluate(()=>window.__demoCalls.some(x=>x.name==='startAiTestJob')),false);
    await shot('saved',55.65);
    const popup=t.context.waitForEvent('page');
    await click('preview',57.16,'#previewBtn');
    p=await popup;
    await p.waitForSelector('.studentPreviewNotice');
    await p.waitForFunction(()=>document.querySelectorAll('.gc-original-switch').length===9);
    const cards=p.locator('.studentQuestion');
    assert.equal(await cards.count(),9);
    assert.equal(await cards.locator('figure:not([hidden]) img').count(),9);
    assert.deepEqual(await cards.evaluateAll(ns=>ns.map(n=>n.querySelectorAll('.gc-original-input').length)),counts);
    assert.equal(await p.locator('.gc-original-input').evaluateAll(ns=>ns.some(n=>!!n.value)),false);
    await shot('preview',57.41);
    await cards.nth(4).locator('.gc-original-stage').evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
    await waitPaint(p);await p.waitForTimeout(300);
    marks.result=await cards.nth(4).locator('.gc-original-stage').boundingBox();
    await shot('result',58.47);
    const assessment=core?await require('./student-original.cjs').studentOriginal(t,core,studentWidth):null;
    assert.deepEqual([...t.missing],[]);assert.deepEqual(t.blocked,[]);assert.deepEqual(t.errors,[]);
    const report={engine,browser:t.browser.version(),simulation:true,original:true,preview:true,published:false,
      counts,scores,firstPage:firstGeometry.length,corrected:true,blank:true,assessment,errors:t.errors};
    const inputs=Object.fromEntries([...t.used].sort().map(([file,source])=>[file,hash(fs.readFileSync(source))]));
    fs.writeFileSync(path.join(out,'proof.json'),JSON.stringify({report,actions,marks,inputs},null,2));
    if(!checkOnly)fs.writeFileSync(path.join(out,'timeline.json'),JSON.stringify({report,screen,actions,frames,marks},null,2));
    return report;
  }catch(error){
    await p.screenshot({path:path.join(out,'failure.png')}).catch(()=>{});
    console.error('Completed controls',actions.map(a=>a.key).join(' '));
    throw error;
  }finally{await t.context.close();await t.close();}
}
module.exports={original};
if(require.main===module){
  const [assets,build,out,...files]=process.argv.slice(2);
  const core=process.env.GC_ASSESSMENT_CORE?require(path.resolve(process.env.GC_ASSESSMENT_CORE)):null;
  original({assets,build,out,files,core,studentWidth:Number(process.env.GC_STUDENT_WIDTH||390),playwright:require('playwright-core'),engine:process.env.GC_ENGINE||'chromium',
    checkOnly:process.env.GC_CHECK==='1',raw:process.env.GC_RAW==='1'}).then(console.log).catch(e=>{console.error(e.message.slice(0,280));process.exitCode=1;});
}
