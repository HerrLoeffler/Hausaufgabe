// A teacher explicitly arms the next submission in the open live panel.
// A student never receives teaching credentials or the draft mark.
export function watchTrial({panel,authorized,review,feedback}){
  let active=true,prior=null,armed=false,spent=false;
  const eligible=row=>{
    const ids=Object.keys(row.scanBindings||{});
    if(!['submitted','review'].includes(row.status)||ids.length!==1||row.id!==row.attemptId)return false;
    const binding=row.scanBindings[ids[0]],text=row.answers?.[ids[0]];
    return binding?.version===1&&binding.pages?.length&&binding.pageSources?.length===binding.pages.length&&
      binding.pageSources.every(s=>s==='ocr')&&typeof text==='string'&&text.trim()&&!/\[unleserlich/i.test(text);
  };
  function render(rows,fromServer=false){
    if(!active||spent||!authorized())return;
    if(fromServer&&armed&&prior){
      const incoming=rows.filter(s=>!prior.has(s.id));
      if(incoming.length){
        armed=false;spent=true;
        const row=incoming[0];
        if(incoming.length!==1||!eligible(row)){
          feedback('Bitte öffne die Ergebnisse und prüfe die Abgabe selbst. Keine KI gestartet.');return;
        }
        const questionId=Object.keys(row.scanBindings)[0];
        feedback('Abgabe erhalten. Wilma prüft den bestätigten Text.');
        void review(row.id,questionId,row.scanBindings[questionId].revision).catch(()=>feedback('Bitte öffne Wilma und prüfe den Status. Keine automatische Wiederholung.'));
        return;
      }
    }
    if(fromServer)prior=new Set(rows.map(s=>s.id));
    if(!prior)return;
    const box=document.createElement('section'),button=document.createElement('button'),note=document.createElement('p');
    box.className='essay-trial-watch';button.type='button';button.className='button secondary';
    note.textContent='Einmaliger KI-Vorschlag für den nächsten Testaufsatz. Lass dieses Fenster offen. Die endgültige Bewertung bleibt bei dir.';
    function label(){button.textContent=armed?'Wilma wartet auf die Abgabe · Abbrechen':'Wilma nach der nächsten Abgabe starten';}
    button.onclick=()=>{if(active&&!spent&&authorized()){armed=!armed;label();}};
    label();box.append(note,button);panel.querySelector('.essay-trial-watch')?.remove();panel.append(box);
  }
  return {render,stop(){active=false;armed=false;panel.querySelector('.essay-trial-watch')?.remove();}};
}
export async function isTrialCode(code,pin){
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(code));
  return Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('')===pin;
}

// Bind only the already saved original. This never saves a question or calls a model.
export async function allowScan({call,sourceHash,question,current}){
  const valid=()=>current()&&question.type==='text'&&question.scanMode==='extend'&&
    question.answerFormat==='essay'&&question.essayRubric?.criteria?.length===19&&question.points===27;
  if(!valid())throw Error('Stand prüfen');
  const hash=await sourceHash(question);
  if(!valid()||!/^[a-f0-9]{64}$/.test(hash))throw Error('Fassung prüfen');
  const matches=r=>valid()&&r?.version===1&&r.questionId===question.id&&r.sourceHash===hash;
  const before=await call({action:'configuration'});
  if(!matches(before))throw Error('Fassung prüfen');
  if(before.enabled===true)return;
  const result=await call({action:'configure',enabled:true,confirm:true,expectedSourceHash:hash});
  if(!matches(result)||!result.enabled||!Number.isInteger(result.revision))throw Error('Freigabe prüfen');
}
