const {JSDOM,VirtualConsole}=require('jsdom'),assert=require('node:assert/strict'),fs=require('fs');
const data=fs.readFileSync(process.argv[2],'utf8'),faults=[],log=[],v=new VirtualConsole();
v.on('jsdomError',e=>{faults.push(e.message);console.error(String(e).slice(0,170))});
function start(saved,hash=''){
 return new JSDOM(data,{url:'https://gradecrewnew.web.app/'+hash,virtualConsole:v,runScripts:'dangerously',beforeParse(w){
 w.scrollTo=()=>{};w.print=()=>log.push('Druckansicht');w.HTMLDialogElement.prototype.showModal=function(){this.open=true};w.HTMLDialogElement.prototype.close=function(){this.open=false};if(saved)w.localStorage.setItem('gc.new.local.v1',saved)
 }}).window
}
let w=start();
const $=sel=>w.document.querySelector(sel),all=sel=>[...w.document.querySelectorAll(sel)],exists=s=>assert.ok($(s),s),next=()=>new Promise(r=>setTimeout(r,9)),click=async s=>{exists(s);$(s).click();await next()},go=a=>click(`[data-go="${a}"]`),prefix=a=>click(`[data-go^="${a}:"]`),type=(s,t,e='input')=>{exists(s);$(s).value=t;$(s).dispatchEvent(new w.Event(e,{bubbles:true}))},save=()=>w.localStorage.getItem('gc.new.local.v1'),state=()=>JSON.parse(save());
(async()=>{
 assert.equal(all('.focuscard').length,2);assert.equal(all('main .testrow').length,4);assert.match($('h1').textContent,/Alex/);
 await click('.monitor button');await go('pause');let t=state().tests[0];assert.ok(t.pause>0);await go('extend');assert.equal(state().tests[0].pause,t.pause+300);await go('pause');await go('stop');await go('close');assert.equal(state().tests[0].stage,'live');log.push('Live und Abbruch');
 await go('home');await click('.grading button');assert.equal(all('[data-score]').length,3);for(let n of all('[data-score]'))type(`[data-score="${n.dataset.score}"]`,2.5);
 type('#feedback','Starker Einstieg!');await click('#score button.primary');assert.equal(state().tests[1].docs[18].reviewed,true);assert.equal(state().tests[1].docs[18].note,'Starker Einstieg!');log.push('Rubrik und nächste Arbeit');
 await go('home');await go('new');await go('manual');type('#create [name=title]','Lang & <meine> Probe');await click('#create button');exists('#format');type('[data-edit=text]','Erkläre die Lösung.');type('#pts','3.5','change');await go('addq');type('#format','grid','change');type('[data-edit=text]','Färbe 15 %.');assert.equal(state().tests[0].q.length,2);
 await prefix('preview');type('[name=response]','Das ist eine Antwort.');await go('goto:1');await go('tile:43');assert.equal(all('.square[aria-pressed=true]').length,1);const saved=save(),hash=w.location.hash;w.close();w=start(saved,hash);assert.equal(all('.square[aria-pressed=true]').length,1);log.push('Editor, 0,5 Punkte, Raster und Reload');
 await go('handin');await go('submitPreview');exists('#score');assert.ok($('.response').textContent.includes('eine Antwort'));assert.equal(state().tests[1].stage,'draft');
 for(let n of all('[data-score]'))type(`[data-score="${n.dataset.score}"]`,1);await click('#score button.primary');exists('.graderow');assert.equal(state().tests[0].stage,'done');log.push('Übungsabgabe, Bewertung und Ergebnissicherung');
 await go('tests');await prefix('more');await prefix('archive');await go('filter:archive');assert.equal(all('.testrow').length,2);await prefix('more');await prefix('clone');exists('#format');assert.equal(state().tests[0].docs.length,0);log.push('Archiv und Kopie ohne Ergebnisse');
 await prefix('print');exists('#paper section');w.dispatchEvent(new w.Event('afterprint'));
 await go('classes');await go('classnew');type('[name=name]','9z');await click('#class button');assert.equal(all('.roster .btn').length,24);await go('new');await go('import');type('[name=title]','Klassenarbeit');type('[name=paste]','Eins\n\nZwei');await click('#create button');assert.equal(state().tests[0].q.length,2);assert.ok($('.pagehead').textContent.includes('9z'));log.push('Klasse und Import');
 await go('ready');await prefix('run');await prefix('preview');type('[name=response]','Antwort');await go('goto:1');await go('handin');await go('submitPreview');await go('stop');await go('endnow');exists('#score');assert.equal(state().tests[0].docs.length,1);log.push('Testlauf bis Korrektur');
 await go('home');await go('search');type('#quick','Koordinaten');assert.equal(all('.searchres .linkrow').length,1);await go('close');await go('scan');exists('#scanFiles');assert.equal($('#submitScan').disabled,true);await go('close');log.push('Suche und Bilddialog');
 await go('profile');await go('reset');await go('resetgo');assert.equal(state().tests.length,7);
 for(const k of ['math','story','coords','plants','language','english','europe']){
 await go('tests');await go('library');await go('template:'+k);await click('#create button');await prefix('preview');let n=state().tests[0].q.length;for(let i=0;i<n;i++){await go('goto:'+i);exists('#answer');assert.ok($('#answer').childElementCount>0)}
 await click('.brand');log.push('Vorlage '+k)}
 await go('tests');await prefix('more');await prefix('star');assert.ok($('.fav'));log.push('Favorit');
 await go('home');assert.ok($('.sign').href.includes('lang=de'));assert.ok($('.studententry').href.includes('lang=de'));log.push('Deutsch beim Erstaufruf');
 await click('.monitor button');await prefix('preview');type('[name=response]','47');await go('goto:4');await go('handin');await go('submitPreview');await go('stop');await go('endnow');
 const run=state().tests.find(t=>t.code==='GC7A24');
 assert.equal(run.docs.length,17);assert.deepEqual(run.docs.map(d=>d.num),Array.from({length:17},(_,i)=>i+1));assert.equal(run.docs[16].answers[0],'47');log.push('16 Beispiele und eigene Abgabe ohne doppelte Nummer');
 assert.deepEqual(faults,[]);console.log('PASS',log.length,log.join(', '));w.close()
})().catch(err=>{console.error(err.message.slice(0,250),w.location.hash,log);w.close();process.exitCode=1})
