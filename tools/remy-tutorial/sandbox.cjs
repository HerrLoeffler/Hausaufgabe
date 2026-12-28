// Run the real UI in a fresh Playwright context, with NO network fallback.
// Only a supplied public hosting snapshot and optional local build are mounted.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const LOOPBACK = 'http://127.0.0.1:35901';
const types = {js:'application/javascript',mjs:'application/javascript',html:'text/html',css:'text/css',
  json:'application/json',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',svg:'image/svg+xml',
  webp:'image/webp',ico:'image/x-icon',woff2:'font/woff2',woff:'font/woff',wasm:'application/wasm',traineddata:'application/octet-stream'};
function localFile(dir,name) {
  if(!dir || !name || !/^[\w./@-]+$/.test(name) || name.includes('..') || name.startsWith('/'))return;
  const root=fs.realpathSync(dir);
  const file=path.join(root,name);
  if(fs.existsSync(file)&&fs.realpathSync(file).startsWith(root+path.sep)&&fs.statSync(file).isFile()) return file;
}
async function sandbox({playwright,assets,build,engine='chromium',screen={width:1366,height:768},scale=1,touch=false,debug=false,extra={},recordVideo,stageFixture=false}){
  if(process.env.CODEX_SANDBOX==='seatbelt')throw Error('Für den Browser ist eine freigegebene Sitzung mit Grafikzugriff nötig.');
  // The old-paper entry point is only present under the staging hostname.
  // Fulfil every request locally. WebKit in offline emulation rejects even intercepted document navigations.
  const ORIGIN=stageFixture?'https://gradecrew-staging-2026.web.app':LOOPBACK;
  assert(assets && fs.existsSync(path.join(assets,'workspace.html')), 'Provide a local snapshot of the workspace.');
  const browser=await playwright[engine].launch({headless:true, ...(engine==='chromium'?{channel:process.env.GC_CHROME_CHANNEL||undefined,args:['--disable-background-networking']}: {})});
  try {
    const context=await browser.newContext({locale:'de-DE',timezoneId:'Europe/Berlin',viewport:screen,hasTouch:touch,
      deviceScaleFactor:scale,offline:stageFixture&&engine==='chromium',serviceWorkers:'block',recordVideo,reducedMotion:'reduce'});
    const blocked=[], missing=new Set(), errors=[], used=new Map();
    await context.routeWebSocket('**/*',ws=>{blocked.push('WebSocket');ws.close();});
    await context.route('**/*',async route=>{
      const req=route.request(), url=new URL(req.url());
      const name=decodeURIComponent(url.pathname.slice(1));
      if(req.method()==='GET' && url.origin==='https://www.gstatic.com' && /^firebasejs\/[\d.]+\/firebase-[a-z-]+\.js$/.test(name))
        return route.fulfill({contentType:types.js, headers:{'Access-Control-Allow-Origin':ORIGIN},body:'export * from "'+ORIGIN+'/__fixture.mjs";'});
      if(req.method()!=='GET'||url.origin!==ORIGIN){
        blocked.push(req.method()+' '+url.origin);
        return route.abort('blockedbyclient');
      }
      if(name==='__fixture.mjs')return route.fulfill({contentType:types.mjs,path:path.join(__dirname,'fixture.mjs')});
      if(Object.hasOwn(extra,name))return route.fulfill(extra[name]);
      const ext=path.extname(name).slice(1).toLowerCase();
      const f=Object.hasOwn(types,ext)&&(localFile(build,name)||localFile(assets,name));
      if(!f){missing.add(name);return route.fulfill({status:404,body:''});}
      used.set(name,f);
      return route.fulfill({contentType:types[ext],path:f});
    });
    // A popup must read the very same draft produced by the teacher tab.
    // Scope the synthetic store to this one disposable browser context.
    const quizzes=Object.create(null);
    await context.exposeBinding('__demoStore',({frame},entries=[])=>{
      assert.equal(new URL(frame.url()).origin,ORIGIN);
      for(const [key,value] of entries){
        assert(/^quizzes\/[a-zA-Z0-9_-]+(?:\/questions\/[a-zA-Z0-9_-]+)?$/.test(key));
        assert(value && !value.published && !value.shareEnabled);
        quizzes[key]=value;
      }
      return entries.length?undefined:quizzes;
    });
    const page=await context.newPage();
    context.on('page',p=>attach(p)); attach(page);
    function attach(p){
      p.on('pageerror',err=>errors.push(err.message));
      if(debug)p.on('console',m=>{if(['warning','error'].includes(m.type()))console.log(m.type(),m.text().slice(0,200));});
    }
    page.setDefaultTimeout(7500);
    return {page,context,browser,quizzes,origin:ORIGIN,errors,blocked,missing,used,close:()=>browser.close()};
  }catch(e){await browser.close();throw e;}
}
module.exports={sandbox};
