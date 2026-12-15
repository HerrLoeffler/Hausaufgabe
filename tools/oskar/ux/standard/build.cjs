'use strict';
// Byte-bound overlay for the four public resources from staging a36a117061aa735f.
// Leave authentication, the callable and the archived submissions untouched.
const {createHash}=require('node:crypto');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const base={
 '/remy-labor/index.html':'47a55c2820392089f5914de28651f7ed82f272df367a27c0bc2b4b03f2fcf137',
 '/remy-labor/lab-navigation.mjs':'c6677e1e176ee4015e2aa865a9dd69eb91510a1033733357be45db58babd4c4a',
 '/remy-labor/lab-runs.mjs':'740d33300639b739b164c50ca7aa35963725eed1bf993cbbf2a0e9bcaf6dd13e',
 '/remy-labor/pilot.css':'49ee4d40df787549550d053b514351cc49ede16f291844d2177eaec68a2646f4'
};
const paths=Object.freeze(Object.keys(base));
const read=name=>readFileSync(join(__dirname,name),'utf8');
function transform(path,sourceText){
 const key=path.startsWith('/')?path:'/'+path;
 if(!paths.includes(key))throw Error('Kein freigegebener Laborpfad '+path);
 const original=sourceText.toString();
 if(createHash('sha256').update(original).digest('hex')!==base[key])throw Error('Abweichender Ausgangsstand '+key);
 let text=original;
 const one=(a,b)=>{if(text.split(a).length!==2)throw Error('Kein eindeutiger Anker '+a);text=text.replace(a,()=>b)};
 if(key.endsWith('.html')){
  one('<p class="eyebrow">GRADECREW · TESTSEITE</p><h1>Aufgabenlabor</h1><p>Aufgaben erproben, prüfen und verbessern.</p>','<h1>Aufgabenlabor</h1>');
  one('data-lab-view="review">Aufgaben prüfen','data-lab-view="review">Archivaufgaben');
  one('data-lab-heading>Vorhandene Aufgaben prüfen','data-lab-heading>Aufgaben aus dem Archiv');
  one('data-lab-heading>Prüfläufe','data-lab-heading>Weitere Prüfungen');
  one('Offen bedeutet nicht bestanden. KI-Prüfung ist keine Freigabe durch eine Lehrkraft.','Offene Kriterien warten auf ein Urteil. Eine KI-Prüfung ersetzt keine Freigabe durch eine Lehrkraft.');
 }else if(key.endsWith('lab-navigation.mjs')){
  // An old archive visit must not hide an unfinished run on a new entry.
  one("show(views.has(saved)?saved:buttons[0]?.dataset.labView,{persist:false});","show(views.has('runs')?'runs':views.has(saved)?saved:buttons[0]?.dataset.labView,{persist:false});");
 }else if(key.endsWith('pilot.css')){
  text+='\n'+read('standard.css');
 }else{
  one("const title=el('h3',row.subject+' · '+row.id);","const title=el('h3',caseName(row));");
  one("detail.append(back,title,el('p','Aufgabenfassung: '+(row.revision||'noch nicht vorhanden')),el('p',stateFor(row)));",
      "const technical=el('details');technical.append(el('summary','Kennung und Aufgabenfassung'),el('p',row.id+' · '+(row.revision||'noch keine Fassung')));detail.append(back,title,el('p',stateFor(row)),technical);");
  one("const node=button(row.subject+' · '+row.id+' · '+stateFor(row),'case',()=>{selected=row.id;showCase(row,{reveal:true});});",
      "const node=button('','case',()=>inspectCase(row));describeCase(node,row);");
  one('showCase(run?.cases.find(c=>c.id===selected));drawHistory();drawModels();drawPresentation();',
      'showCase(run?.cases.find(c=>c.id===selected));drawHistory();drawModels();drawPresentation();drawGuide();');
  one("function setOwner(next){planning.open=false;", "function setOwner(next){resetGuide();planning.open=false;");
  one(' draw();return{setOwner,suspend()',read('guide.js')+'\n draw();return{setOwner,suspend()');
 }
 return text;
}
module.exports={paths,transform};
