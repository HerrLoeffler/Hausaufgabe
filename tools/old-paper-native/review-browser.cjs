'use strict';
// Run with a clean offline editor, no real school material. The page itself
// creates the test image, so this check only needs playwright-core.
const fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');

async function exercise({html,playwright,engine='chromium',width=1366,out}){
  if(process.env.CODEX_SANDBOX==='seatbelt')throw Error('Für den Browser ist eine freigegebene Sitzung mit Grafikzugriff nötig.');
  assert(fs.statSync(html).isFile());
  fs.mkdirSync(out,{mode:0o700});
  const browser=await playwright[engine].launch({headless:true,...(engine==='chromium'?{channel:process.env.GC_CHROME_CHANNEL||undefined}: {})});
  try{
    const touch=width<900;
    const context=await browser.newContext({locale:'de-DE',viewport:{width,height:touch?844:930},acceptDownloads:true,
      hasTouch:touch,serviceWorkers:'block',reducedMotion:'reduce'});
    const blocked=[],errors=[];
    await context.route(/^https?:/,r=>{blocked.push(r.request().method());return r.abort();});
    await context.routeWebSocket('**/*',s=>{blocked.push('ws');s.close();});
    const p=await context.newPage();
    p.on('pageerror',e=>errors.push(e.message.slice(0,100)));
    p.setDefaultTimeout(7500);
    const open=file=>p.goto(pathToFileURL(path.resolve(file)).href);
    const button=name=>p.getByRole('button',{name,exact:true});
    const tap=(locator,position)=>touch?locator.tap({position}):locator.click({position});
    const press=name=>tap(button(name));
    const total=async re=>assert.match(await p.locator('.gcr-total').innerText(),re);
    const fields=p.locator('.gcr-box'),board=p.locator('.gcr-paper');
    const boxes=()=>fields.evaluateAll(ns=>ns.map(n=>[n.style.left,n.style.top,n.style.width,n.style.height].map(parseFloat)));
    const photo=()=>board.locator('img').getAttribute('src');
    const fits=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&
      document.querySelector('.gcr-scroll').scrollWidth<=document.querySelector('.gcr-scroll').clientWidth+1));
    const pin=async(x,y)=>{
      const scale=await board.evaluate(n=>n.clientWidth);
      await tap(board,{x:Math.round(x*scale),y:Math.round(y*scale)});
    };
    const download=async(label,name)=>{
      const [file]=await Promise.all([p.waitForEvent('download',{timeout:30000}),press(label)]);
      const output=path.join(out,name);
      await file.saveAs(output);
      assert(!fs.readFileSync(output).includes('PRIVATE_QA'));
      return output;
    };
    try{
      await open(html);
      await p.locator('#file').waitFor();
      const png=await p.evaluate(()=>{
        const canvas=document.createElement('canvas');canvas.width=1240;canvas.height=1700;
        const c=canvas.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,1240,1700);
        c.fillStyle='#277CB1';c.beginPath();c.arc(990,210,90,0,2*Math.PI);c.fill();
        c.fillStyle='#152A41';c.font='bold 34px Arial';c.fillText('Beschrifte den Kreis.',75,115);
        return canvas.toDataURL().split(',')[1];
      });
      const upload=name=>p.setInputFiles('#file',{name,mimeType:'image/png',buffer:Buffer.from(png,'base64')});
      await upload('Musterlösung.png');await p.locator('#error').getByText(/Lösungsblatt/).waitFor();
      await upload('Aufgabenblatt.png');await board.waitFor();await total(/1 Aufgabe.*0 Felder/);
      const initial=await photo();await fits();
      await press('+ Feld');await pin(.29,.25);await total(/1 Feld/);
      await press('+ Feld');await pin(.29,.25);
      assert.equal(await fields.count(),1);
      assert.match(await p.locator('.gcr-status').innerText(),/bereits/);
      await p.keyboard.press('Escape');
      await press('+ Feld');await pin(.46,.51);await total(/2 Felder/);
      await tap(fields.first());const before=await boxes();
      await p.keyboard.press('ArrowDown');await p.keyboard.press('Shift+ArrowRight');
      const adjusted=await boxes();
      assert(adjusted[0][1]>before[0][1]&&adjusted[0][2]>before[0][2]);
      await p.keyboard.press('Backspace');await total(/1 Feld/);
      await press('Rückgängig');assert.deepEqual(await boxes(),adjusted);
      await press('Wiederholen');await total(/1 Feld/);
      await press('Rückgängig');await total(/2 Felder/);
      await press('Aufgabe teilen');await pin(.51,.385);await total(/2 Aufgaben/);
      const scores=p.locator('.gcr-points');
      await scores.first().fill('2');await scores.last().fill('1');await total(/3 Punkte/);
      await tap(p.locator('.gcr-more summary'));
      await press('Aufgaben 1 und 2 verbinden');await total(/1 Aufgabe.*2 Felder.*3 Punkte/);
      await press('Rückgängig');await total(/2 Aufgaben.*2 Felder.*3 Punkte/);
      await p.getByLabel('Vergrößerung',{exact:true}).selectOption('2');
      assert.deepEqual(await boxes(),adjusted);
      await p.getByLabel('Vergrößerung',{exact:true}).selectOption('1');await fits();
      await press('Original');assert.equal(await fields.count(),0);assert.equal(await photo(),initial);
      await press('Ausprobieren');
      await p.locator('.gcr-answer').first().fill('PRIVATE_QA');
      await press('Felder');assert.deepEqual(await boxes(),adjusted);
      const htmlFile=await download('Arbeitskopie sichern','teacher.html');
      const student=await download('Schülerblatt speichern','student.html');
      const form=await download('Ausfüllbare PDF speichern','portable.pdf');
      assert(fs.readFileSync(form).subarray(0,5).toString()==='%PDF-');
      await press('Andere Probe öffnen');await p.setInputFiles('#file',form);
      await board.waitFor();assert.equal(await fields.count(),2);
      await open(htmlFile);await board.waitFor();
      assert.equal(await photo(),initial);assert.deepEqual(await boxes(),adjusted);
      await total(/2 Aufgaben.*2 Felder.*3 Punkte/);
      await press('Ausprobieren');assert.equal(await p.locator('.gcr-answer').first().inputValue(),'');
      await open(student);assert.equal(await p.locator('script').count(),0);
      assert.equal(await p.locator('[contenteditable]').count(),2);
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      await p.locator('[contenteditable]').last().fill('Antwort');
      assert.deepEqual(blocked,[]);assert.deepEqual(errors,[]);
      return {browser:browser.version(),width,touch,fields:2,tasks:2,points:3,reopened:true,network:0};
    }catch(error){
      await p.screenshot({path:path.join(out,'failure.png')}).catch(()=>{});
      console.error(errors,blocked);throw error;
    }finally{await context.close();}
  }finally{await browser.close();}
}
module.exports={exercise};
if(require.main===module){
  const [html,out]=process.argv.slice(2);
  exercise({html,out,engine:process.env.GC_ENGINE||'chromium',width:Number(process.env.GC_WIDTH||1366),
    playwright:require('playwright-core')}).then(console.log).catch(e=>{console.error(e.message.slice(0,350));process.exitCode=1;});
}
