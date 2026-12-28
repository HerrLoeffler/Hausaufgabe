'use strict';
// The same interactions are the acceptance test and the source of the film.
// An unsuccessful run never emits a renderable timeline.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const {sandbox}=require('./sandbox.cjs');

const topic='Rabatt beim Einkaufen';
const notes='Ein Rucksack kostet 80 €. Baue 25 % Rabatt ein.';
const start='[data-test-create="createAiBtn"]';
const wish='.aiOptionalTestOptions > summary';
const screen={width:1440,height:960};
const waitPaint=p=>p.evaluate(async()=>{
  await document.fonts.ready;
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
});
async function position(loc) {
  // Check geometry and hit targets before pointer input. A successful click
  // alone can hide a clipped or covered button, even with no forced scrolling.
  await loc.waitFor({state:'visible'});
  const rect=await loc.evaluate(el=>{
    const {x,y,width:w,height:h}=el.getBoundingClientRect();
    const samples=[[.5,.5],[.15,.22],[.85,.22],[.15,.78],[.85,.78]];
    return {x,y,w,h,visible:x>=-.5 && x+w<=innerWidth+.5 && y>=-.5 && y+h<=innerHeight+.5 &&
      samples.every(([u,v])=>el.contains(document.elementFromPoint(x+u*w,y+v*h)))};
  });
  assert(rect.visible, 'Control clipped or covered: '+loc+' '+JSON.stringify(rect));
  assert(await loc.isEnabled(),'Disabled: '+loc);
  return rect;
}
async function capture({assets,build,out,playwright,engine='chromium',raw=false,checkOnly=false}){
  fs.mkdirSync(out,{recursive:true});
  // Refuse to accidentally combine a failed run and a previously good render.
  const final=path.join(out,'timeline.json');
  assert(!fs.existsSync(final),'Use a new capture folder.');
  const recording=raw?{dir:path.join(out,'raw'),size:screen}:undefined;
  const t=await sandbox({playwright,assets,build,engine,screen,scale:checkOnly?1:2,recordVideo:recording});
  const actions=[],frames=[],marks={};
  let p=t.page;
  const loc=s=>p.locator(s).first();
  const mark=async(key,s)=>{marks[key]=await loc(s).boundingBox();};
  async function shot(key,time){
    if(checkOnly)return;
    const file=key+'.png';
    await waitPaint(p);
    await p.screenshot({path:path.join(out,file),animations:'disabled',caret:'hide',timeout:8500});
    frames.push({key,time,file});
  }
  async function scroll(s,top){
    await loc(s).waitFor({state:'visible'});
    await loc(s).evaluate((el,n)=>scrollBy({top:el.getBoundingClientRect().top-n,behavior:'instant'}),top);
    await waitPaint(p);
  }
  async function click(key,time,s){
    const l=loc(s), r=await position(l);
    actions.push({key,time,rect:r});
    await p.mouse.click(r.x+r.w/2,r.y+r.h/2);
  }
  async function fill(key,from,to,s,text,chunk=2){
    await click(key,from,s);
    const l=loc(s);
    await l.selectText();
    if(checkOnly)await l.fill(text);
    else {
      for(let i=0;i<text.length;i+=chunk){
        const part=text.slice(i,i+chunk);
        await p.keyboard.insertText(part);
        await shot(key+(i+part.length),from+(to-from)*(i+part.length)/text.length);
      }
    }
    assert.equal(await l.inputValue(),text);
  }
  try{
    await p.goto(t.origin+'/workspace.html');
    await loc(start).waitFor({state:'visible'});
    await loc('#createAiBtn').waitFor({state:'attached'});
    await waitPaint(p);
    await shot('home',0);
    await click('open',7.4,start);
    await loc('#gcRemyCreateInput').waitFor({state:'visible'});
    await waitPaint(p);
    await shot('remy',7.56);
    await scroll('#aiSubject',275);
    await shot('form',9.4);
    await fill('subject',10.4,11.72,'#aiSubject','Mathematik');
    await fill('grade',12.46,12.88,'#aiGrade','7');
    await fill('topic',14.27,16.9,'#aiTopic',topic);
    await fill('count',18.9,19.37,'#aiCount','3');
    await fill('points',20.5,21.03,'#aiPoints','6');
    await scroll(wish,405);
    await shot('options',23.4);
    await click('wish',25.7,wish);
    await loc('#aiCustomNotes').waitFor({state:'visible'});
    await shot('expanded',25.84);
    await fill('notes',27.15,31.75,'#aiCustomNotes',notes,3);
    await click('generate',34.05,'#generateAiTestBtn');
    await p.waitForFunction(()=>window.__demoRequest?.topic);
    const request=await p.evaluate(()=>window.__demoRequest);
    for(const [key,value] of Object.entries({topic,grade:'7',subject:'Mathematik',points:6,count:3}))
      assert.equal(request[key],value,key);
    assert(request.notes.includes(notes));
    assert(!request.materials?.length);
    await loc('#aiJobsList').waitFor({state:'visible'});
    await shot('running',34.26);
    const edit='button.edit:visible';
    await loc(edit).waitFor({state:'visible'});
    await p.locator('#toast.show').waitFor({state:'detached'});
    assert.match(await p.locator('body').innerText(),/Rabatt beim Einkaufen[\s\S]*Entwurf/);
    await shot('ready',37.94);
    await click('edit',42.05,edit);
    await loc('#questionList .questionCard').waitFor({state:'visible'});
    await p.waitForFunction(()=>document.querySelectorAll('#questionList .questionCard').length===3);
    const pts=await p.locator('#questionList .qPoints').evaluateAll(nodes=>nodes.map(el=>Number(el.value)));
    assert.deepEqual(pts,[1,2,3]);
    await shot('editor',42.22);
    await scroll('#questionList .questionCard',220);
    await mark('question','#questionList .questionCard');
    await mark('text','#questionList .qText');
    await shot('check',43.43);
    await scroll('#previewBtn',180);
    await shot('beforePreview',45.16);
    const next=t.context.waitForEvent('page',{timeout:8500});
    await click('preview',46.63,'#previewBtn');
    p=await next;
    p.setDefaultTimeout(8500);
    await loc('.studentPreviewNotice').waitFor({state:'visible'});
    assert.equal(new URL(p.url()).searchParams.get('preview'),'1');
    assert.equal(await p.locator('.studentQuestion').count(),3);
    const body=await p.locator('body').innerText();
    assert.match(body,/3 Aufgaben/);
    assert.match(body,/6 Punkte/);
    assert.match(body,/80 €. Du bekommst 25 % Rabatt/);
    assert(!body.includes('80 € − 20 €'));
    await shot('preview',46.95);
    await scroll('.studentQuestion',170);
    await mark('task','.studentQuestion');
    await shot('question',48.42);
    const correct='.studentQuestion label.choice:has-text("75 %")';
    await click('answer',50.19,correct);
    assert(await loc(correct+' input').isChecked());
    await shot('chosen',50.27);
    const draft=t.quizzes['quizzes/PROBE7'];
    assert.equal(draft.title,topic);
    assert.equal(draft.published,false);
    assert.equal(draft.shareEnabled,false);
    assert.equal(Object.keys(t.quizzes).filter(k=>k.includes('/questions/')).length,3);
    const report={engine,version:t.browser.version(),actualRequestChecked:true,points:pts,
      published:false,preview:true,selected:'75 %',networkForwarded:0,missing:[...t.missing],blocked:t.blocked,errors:t.errors};
    assert.deepEqual([...t.missing],[]);
    assert.deepEqual(t.blocked,[]);
    assert.deepEqual(t.errors,[]);
    assert.equal(await t.page.evaluate(()=>window.__demoCalls.filter(x=>x.name==='startAiTestJob').length),1);
    const inputs=Object.fromEntries([...t.used].sort().map(([file,source])=>[file,createHash('sha256').update(fs.readFileSync(source)).digest('hex')]));
    fs.writeFileSync(path.join(out,'proof.json'),JSON.stringify({report,actions,inputs},null,2));
    if(!checkOnly)fs.writeFileSync(final,JSON.stringify({report,screen,actions,frames,marks},null,2));
    return report;
  }catch(e){
    await p.screenshot({path:path.join(out,'failure.png')}).catch(()=>{});
    console.error('Last actions:',actions.map(x=>x.key),'Missing:',[...t.missing],t.blocked,t.errors);
    throw e;
  }finally{await t.context.close();await t.close();}
}
module.exports={capture,position,waitPaint};
if(require.main===module){
  const [assets,out,build]=process.argv.slice(2);
  capture({assets,out,build,playwright:require('playwright-core'),engine:process.env.GC_ENGINE||'chromium',
    checkOnly:process.env.GC_CHECK==='1',raw:process.env.GC_RAW==='1'}).then(console.log).catch(e=>{console.error(e);process.exitCode=1;});
}
