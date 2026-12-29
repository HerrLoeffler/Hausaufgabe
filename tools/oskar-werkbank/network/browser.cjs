// Run offline with Playwright and local Chromium. No web server or remote requests.
const {chromium}=require('playwright');
const {readFileSync}=require('node:fs');
const assert=require('node:assert/strict');

async function exercise(browser,width,touch) {
  const page=await browser.newPage({viewport:{width,height:800},hasTouch:touch});
  await page.route('**/*',route=>route.abort());
  const {make,grade}=await import('./core.mjs');
  const {solve}=await import('./blind.mjs');
  await page.setContent('<html lang="de"><main style="font:16px sans-serif"></main></html>');
  await page.addScriptTag({content:readFileSync(__dirname+'/view.mjs','utf8').replace('export function mount','function mount')});
  const show=task=>page.evaluate(t=>{
    window.saved=null;
    window.resume=()=>mount(document.querySelector('main'),t,s=>{
      if(window.failSave) throw Error();
      window.saved=JSON.stringify(s);
    },window.saved?JSON.parse(window.saved):undefined);
    window.resume();
  },task);
  const buttons=page.locator('button');
  const fields=page.locator('select');
  const act=async b=>touch?b.tap():b.press('Space');
  for(let i=0;i<22;i++) {
    await show(make(i));
    const pipes=(await buttons.allTextContents()).slice(0,6).map(x=>x.match(/\d+/g).map(Number));
    const loads=(await page.locator('legend').allTextContents()).map(x=>[
      'ABC'.indexOf(x.split(' · ')[2][0]),Number(x.match(/(\d+) l/)[1])]);
    const [plan]=solve({limits:pipes.map(r=>r[0]),prices:pipes.map(r=>r[1]),loads});
    for(const j of plan.pipes) await act(buttons.nth(j));
    const before=await page.evaluate(()=>window.saved);
    await act(buttons.first());
    await act(buttons.last());
    assert.equal(await page.evaluate(()=>window.saved),before);
    for(const [j,x] of plan.flow.entries()){
      if(touch) await fields.nth(j).selectOption(String(x));
      else {
        await fields.nth(j).press('Home');
        for(let k=0;k<=x;k++) await fields.nth(j).press('ArrowDown');
      }
      if(j===2) await page.evaluate(()=>window.resume());
    }
    assert.equal(grade(i,{},JSON.parse(await page.evaluate(()=>window.saved))).points,4);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth &&
      [...document.querySelectorAll('button,select')].every(e=>e.offsetWidth>=48 && e.offsetHeight>=48)));
    assert.doesNotMatch(await page.locator('main').innerText(),/Punkte|richtige Lösung|falsch/i);
  }
  await page.evaluate(()=>window.failSave=true);
  const prior=await buttons.first().innerText();
  await act(buttons.first());
  assert.equal(await buttons.first().innerText(),prior);
  assert.match(await page.getByRole('alert').innerText(),/fehlgeschlagen/);
  console.log(width, touch?'tap + selectOption':'keyboard',22);
  await page.close();
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM || undefined});
  try {
    for(const w of [320,768,1280]) await exercise(browser,w,w<1000);
  } finally {await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
