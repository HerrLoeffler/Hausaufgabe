const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
import fs from 'node:fs/promises';
import {compile,template} from '../i18n/packs.mjs';
import {candidates} from '../../shared/i18n/ui-locales.mjs';
import assert from 'node:assert/strict';
import path from 'node:path';
const root=path.resolve(process.argv[2],'public');
const browser=await chromium.launch({channel:'chrome',headless:true});
try {
const all=candidates.map(({locale})=>{
  const draft=template(locale);
  for(const entry of draft.entries)entry.text='△ '+entry.en+' ——— "Quote"';
  return compile(draft);
});
for (const width of [390,1366]) {
  const page=await browser.newPage({serviceWorkers:'block',viewport:{width,height:860},locale:'fr-FR'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  let published=false, active=true, requests=0;
  await page.route('**/*',async r=>{
    const url=new URL(r.request().url()),path=url.pathname;
    if(path.endsWith('/getUiPackState'))return r.fulfill({json:{result:{projectId:'gradecrew-staging-2026',revision:2,activeVersions:active?Object.fromEntries(all.map(p=>[p.meta.locale,p.meta.version])):{}}},headers:{'Access-Control-Allow-Origin':'*'}});
    if(url.hostname!=='localhost')return r.abort();
    if(published&&path.endsWith('ui-manifest.mjs'))return r.fulfill({contentType:'text/javascript',body:'export const manifest='+JSON.stringify({schema:1,packs:all.map(p=>p.meta)})});
    if(path.includes('/packs/')){requests++;return r.fulfill({contentType:'application/json',body:all.find(p=>path.includes(p.meta.version)).data})}
    try {
      let body=await fs.readFile(root+path);
      if(path==='/secure-student.html'||path==='/workspace.html') {
        body=body.toString().replace(/<script[^>]*>[\s\S]*?<\/script>/g,'').replace('</body>','<script type="module" src="/shared/i18n/bootstrap.mjs?v=4"></script></body>');
      }
      return r.fulfill({body,contentType:({js:'text/javascript',mjs:'text/javascript',css:'text/css',html:'text/html',svg:'image/svg+xml'})[path.split('.').pop()]||'application/octet-stream'});
    }catch{return r.fulfill({status:404})}
  });
  const go=path=>page.goto('http://localhost/'+path);
  await go('index.html?lang=ar-SA');
  assert.equal(await page.locator('.lang').count(),2);
  await page.locator('[data-lang="en"]').click();
  assert.equal(await page.locator('#loginLink').textContent(),'Sign in');
  published=true;
  await go('index.html');
  await page.waitForSelector('.language select',{timeout:3000});
  assert.equal(await page.locator('.language option').count(),40);
  assert.equal(requests,0);
  await page.selectOption('.language select','ar-SA');
  await page.waitForSelector('html[dir=rtl]',{timeout:3000});
  assert.match(await page.locator('#loginLink').textContent(),/△ Sign in/);
  assert.match(await page.locator('[data-grid]').getAttribute('aria-label'), /not placed yet.*"Quote"/);
  for(const path of ['workspace.html','secure-student.html']){
    await go(path);
    await page.waitForSelector('html[dir=rtl]',{timeout:3000});
    assert.equal(await page.locator('[data-gradecrew-locale-select] option').count(),40);
  }
  assert.equal(requests,3);
  await page.evaluate(()=>localStorage.removeItem('gradecrew.uiLocale'));
  await go('secure-student.html');
  await page.waitForFunction(()=>window.GradeCrewI18n?.supportedUiLocales.length===40);
  assert.equal(await page.locator('html').getAttribute('lang'),'de-DE');
  assert.equal(requests,3);
  await page.evaluate(()=>localStorage.setItem('gradecrew.uiLocale','ar-SA'));
  active=false;
  await go('secure-student.html');
  await page.waitForSelector('#uiLanguageNotice',{timeout:3000});
  assert.equal(await page.locator('[data-gradecrew-locale-select] option').count(),2);
  assert.equal(requests,3);
  assert.deepEqual(errors,[]);
  console.log('PASS',width,'DE/EN → 40 → RTL → 2, three on-demand file requests across three pages');
  await page.close();
}
} finally {await browser.close()}