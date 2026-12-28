"""One module for the authenticated authoring area. No solution or server import in browser."""
from pathlib import Path
import re
def complete(code:bytes)->bytes:
    if code.count(b'showExperiment(root,') != 1 or b'function showExperiment(' in code:
        raise ValueError('Kein eindeutiger Bedienweg zur Versuchsprobe')
    player=(Path(__file__).parent/'fundus'/'bedienen.mjs').read_text(encoding='utf-8')
    marker='export async function mountExperiment('
    if player.count(marker)!=1 or re.search(r'\b(import|fetch|eval|require)\s*\(|\b(import|export)\s+',player.replace(marker,'')):
        raise ValueError('Bedienmodul hat unerwartete Abhängigkeiten')
    player=player.replace(marker,'async function mountExperiment(')
    return code+b'\n'+('''
const showExperiment=(()=>{
''' + player + '''
 return function showExperiment(root,row,request){
  if(row.status!=='done'||row.inFlight||row.reservedMicros!==0||row.ideas?.[0]?.review?.state!=='verify')return;
  const {id,mission,missionBinding:binding}=row;
  const box=document.createElement('details'),label=document.createElement('summary');
  label.textContent='Versuch ausprobieren';
  box.append(label);
  const target=root.querySelector('.mg-results article')||root;
  target.append(box);
  const alive=()=>root.contains(box)&&box.isConnected;
  let started=false;
  box.addEventListener('toggle',async()=>{
   if(!box.open||started||!alive())return;
   started=true;
   const mount=document.createElement('div');
   box.append(mount);
   try{
    await mountExperiment(mount,async probe=>{
      if(!alive())throw Error('Aufgabe gewechselt');
      const r=await request('Experiment',{id,binding,probe});
      if(!alive()||r?.mission!==mission||r.id!==id||r.missionBinding!==binding||
         r.seed!==probe.seed||r.mode!==probe.op||!r.payload)throw Error('Andere Aufgabenversion');
      return r.payload;
    });
   }catch{
    if(alive())mount.textContent='Versuch nicht abrufbar. Öffne den Teamstand erneut.';
   }
  });
 };
})();
''').encode('utf-8')

