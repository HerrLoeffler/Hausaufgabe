const by=id=>document.getElementById(id);
const showText=t=>{by('message').textContent=t};
const pick=(i)=>by(i).files[0]||null;
const decoded=b=>Uint8Array.from(atob(b),s=>s.charCodeAt(0));
const shaFile=async file=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await file.arrayBuffer())),n=>n.toString(16).padStart(2,'0')).join('');
function resetFiles(){
 by('pname').textContent=pick('paper')?.name||'PDF hier ablegen';
 by('kname').textContent=pick('key')?.name||'Optional · nur für dich';
 by('go').disabled=!pick('paper');showText('');
}
by('reset').onclick=()=>{by('paper').value=by('key').value='';resetFiles()};
by('paper').onchange=by('key').onchange=resetFiles;
by('go').onclick=()=>run(pick('paper'),pick('key'));
if(privatePair){
 by('quick').hidden=false;
 by('quick').onclick=()=>run(...privatePair.files.map((b,i)=>new File([decoded(b)],i?'Lösung.pdf':'Probe.pdf',{type:'application/pdf'})));
}
let reading=false;
async function run(paper,key){
 if(!paper||reading)return;
 reading=true;by('meter').hidden=false;by('sources').setAttribute('aria-busy','true');
 const controls=document.querySelectorAll('main button,main input');
 for(const el of controls)el.disabled=true;
 try{
  showText('Dateien prüfen …');
  if(!crypto.subtle)throw Error('Bitte die HTML-Datei lokal in Chrome öffnen.');
  if(paper.size>8388608||key?.size>8388608)throw Error('Pro Datei sind 8 MB möglich.');
  const source=await shaFile(paper),solutionHash=key?await shaFile(key):null;
  if(solutionHash===source)throw Error('Du hast zweimal dieselbe Datei gewählt.');
  if(source===privatePair?.solution||solutionHash===privatePair?.source||/(?:lösung|loesung|solution)/i.test(paper.name))throw Error('Bitte Aufgabenblatt und Lösung prüfen. Die Lösung gehört rechts in das zweite Feld.');
  const opts=title=>({onProgress:({page,total})=>showText(title+' · Seite '+page+' von '+total)});
  const sheet=await importWorksheet(paper,opts('Aufgabenblatt'));
  const solution=key?await importSolution(key,opts('Lösung')):null;
  let marks=[];
  showText('Punkte lesen …');
  try{marks=await globalThis.gcReadPoints(sheet,{onProgress:({done,total})=>showText('Punkte lesen · Aufgabe '+done+' von '+total)})}catch{marks=[]}
  const adapter=privatePair?.match(sheet,source,solutionHash)||null;
  openSheetRoom({sheet,solution,marks,css:roomStyle,adapter,onExit:resetFiles});
 }catch(e){showText('Einlesen nicht abgeschlossen. '+(e.message||'Bitte PDF prüfen.'))}
 finally{
  reading=false;by('meter').hidden=true;by('sources').setAttribute('aria-busy','false');
  for(const el of controls)el.disabled=false;by('go').disabled=!pick('paper');
 }
}
resetFiles();
