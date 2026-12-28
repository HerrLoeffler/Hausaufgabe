const localId=id=>document.getElementById(id);
const stageStart=localId('start'),stageEditor=localId('editor'),picker=localId('file');
const emptyCopy=document.documentElement.cloneNode(true);
const content=JSON.parse(localId('payload').textContent);
emptyCopy.querySelector('#payload').textContent='null';
let mounted,loading=false;
function localDownload(name,str){
  const url=URL.createObjectURL(new Blob([str],{type:'text/html;charset=utf-8'}));
  const link=document.createElement('a');link.download=name;link.href=url;
  document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function saveTeacher(sheet,scores){
  // Serialize only a clean template plus immutable source pixels and geometry.
  // Never clone active controls, test values, file handles or the current DOM.
  const page=emptyCopy.cloneNode(true);
  page.querySelector('#payload').textContent=JSON.stringify({sheet,scores}).replaceAll('<','\\u003c');
  localDownload('Probe-Arbeitskopie.html','<!doctype html>\n'+page.outerHTML);
}
function saveLearner(sheet){
  // A static answer sheet, without scripts, original file, answer keys,
  // editor state or model calls. All pages are printable together.
  const doc=document.implementation.createHTMLDocument('Aufgabenblatt');
  const meta=(key,value)=>{const n=doc.createElement('meta');n.setAttribute(key,value);doc.head.prepend(n);return n;};
  meta('name','viewport').content='width=device-width,initial-scale=1';
  meta('http-equiv','Content-Security-Policy').content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'";
  meta('charset','utf-8');
  doc.documentElement.lang='de';
  const style=doc.createElement('style');style.textContent=learnerStyle;doc.head.append(style);
  const title=doc.createElement('header');
  title.textContent='Aufgabenblatt · Trage deine Antworten in die blauen Felder ein. Es gibt keine Online-Abgabe. Drucke deine Antworten vor dem Schließen oder sichere sie über „Drucken“ als PDF.';
  const opt=doc.createElement('input'),label=doc.createElement('label');
  opt.id='zoom';opt.type='checkbox';opt.autocomplete='off';
  label.htmlFor='zoom';label.textContent='Aufgaben vergrößern';
  doc.body.append(title,opt,label);
  for(const p of sheet.pages){
    const frame=doc.createElement('section'),img=doc.createElement('img');
    frame.setAttribute('aria-label','Seite '+p.page);img.alt='Aufgabenblatt, Seite '+p.page;
    img.src=p.image;frame.append(img);
    for(const f of p.fields){
      const box=doc.createElement('div');box.setAttribute('contenteditable','plaintext-only');
      box.setAttribute('role','textbox');box.setAttribute('aria-multiline','true');
      box.setAttribute('aria-label',f.label);box.setAttribute('spellcheck','false');
      for(const [key,v] of Object.entries({left:f.x/p.width,top:f.y/p.height,width:f.w/p.width,height:f.h/p.height}))box.style[key]=v*100+'%';
      const size=Math.max(0.7,Math.min(1.95,f.h/p.width*66));
      box.style.fontSize=size+'cqw';
      frame.append(box);
    }
    doc.body.append(frame);
  }
  localDownload('Probe-Schuelerblatt.html','<!doctype html>\n'+doc.documentElement.outerHTML);
}
const learnerStyle=`
*{box-sizing:border-box}
body{margin:0;padding:16px;background:#edf3fa;color:#142942;font:16px/1.45 Arial,sans-serif}
header,section{margin:0 auto 20px;width:min(1024px,100%)}
section{isolation:isolate;position:relative;container-type:inline-size;background:white;box-shadow:0 2px 10px #1839601c}
img{width:100%;height:auto;display:block}
#zoom,label{display:none}
section>div{position:absolute;overflow:auto;line-height:1.15;padding:.12em .25em;background:#d9ecff88;outline:1px solid #3466bc80;overflow-wrap:anywhere;white-space:pre-wrap}
section>div:focus{z-index:2;outline:2px solid #2357c8;background:white}
@media screen and (max-width:980px){
  body{padding:10px}
  header{font-size:14px;margin-bottom:0}
  #zoom{display:inline-block;width:20px;height:20px;vertical-align:middle;accent-color:#2857cb}
  #zoom:checked~section{width:max(900px,160vw)}
  label{display:inline-flex;align-items:center;min-height:48px;vertical-align:middle;padding-inline:8px;cursor:pointer;font-weight:bold}
}
@page{size:auto;margin:8mm}
@media print{
  body{padding:0;background:white}header{display:none}
  section{width:100%;box-shadow:none;margin:0 auto;break-inside:avoid;break-after:page}
  section:last-child{break-after:auto}
  section>div,section>div:focus{outline:none;background:none;overflow:hidden}
}`;
function localDisplay(sheet,scores=[]){
  mounted?.dispose();
  stageStart.hidden=true;stageEditor.hidden=false;
  mounted=mountReview(stageEditor,{sheet,scores,title:'Original prüfen',saveCopy:saveTeacher,saveStudent:saveLearner,
    notice:'Nur auf diesem Gerät. Die Arbeitskopie enthält die Aufgaben, Felder und Punkte. Testeingaben und Lösungen werden nicht übernommen.',
    openFile:()=>{
      localId('back').hidden=false;localId('error').textContent='';
      stageEditor.hidden=true;stageStart.hidden=false;picker.focus();
    }});
}
localId('back').onclick=()=>{stageEditor.hidden=false;stageStart.hidden=true;mounted.refresh();};
async function chooseFile(file){
  if(!file||loading)return;
  loading=true;picker.disabled=true;localId('back').disabled=true;
  const message=localId('progress');localId('error').textContent='';
  try{
    const photo=isPagePhoto(file);
    if(!photo&&!/\.pdf$/i.test(file.name))throw Error('Bitte ein PDF oder Bild mit den Aufgaben auswählen.');
    if(resemblesSolution(file.name))
      throw Error('Diese Datei sieht wie ein Lösungsblatt aus. Wähle bitte das Aufgabenblatt.');
    message.textContent=photo?'Bild wird gelesen …':'PDF wird gelesen …';
    // A file URL has an opaque origin in WebKit. Load PDF.js in its
    // supported same-thread mode before it tries a second blob worker.
    if(!photo)await import(offlineWorker);
    const options={onProgress:({page,total})=>{message.textContent='Seite '+page+' von '+total+' …';}};
    const raw=photo?await readPagePhoto(file,options,analyzeSheet):await importWorksheet(file,options);
    message.textContent='Felder und Bilder werden geprüft …';
    const sheet=await repairSheet(file,raw);
    localDisplay(sheet);
  }catch(error){
    localId('error').textContent=/^(Bitte |Die Datei |Die Seite|Das PDF|Dieses PDF|Diese Datei|Keine gültige|Ungewöhnliches|Zu viele|Ungültige|Die Seitenbilder)/.test(error.message)?
      error.message:'Das Blatt konnte hier nicht geöffnet werden. Prüfe die Datei und öffne diese Arbeitskopie in einem aktuellen Browser.';
  }finally{loading=false;picker.disabled=localId('back').disabled=false;message.textContent='';picker.value='';}
}
picker.onchange=()=>chooseFile(picker.files[0]);
stageStart.ondragover=e=>{e.preventDefault();stageStart.classList.add('drag');};
stageStart.ondragleave=()=>stageStart.classList.remove('drag');
stageStart.ondrop=e=>{e.preventDefault();stageStart.classList.remove('drag');chooseFile(e.dataTransfer?.files[0]);};
if(content)localDisplay(content.sheet,content.scores);
