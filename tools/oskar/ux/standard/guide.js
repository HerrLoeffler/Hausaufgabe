 // UI only. Never infer entitlement or submit a verdict from a local selection.
 const labels={
  'bio-vertebrates':'Wirbeltiergruppen zuordnen','bio-mammal-traps':'Tiergruppen unterscheiden',
  'nt-tools':'Messgeräte und Größen','nt-physical-states':'Aggregatzustände des Wassers',
  'math-fractions':'Brüche und Prozentwerte','math-equations':'Gleichungen lösen','math-lengths':'Längeneinheiten umrechnen',
  'de-gram':'Satzglieder erkennen','de-claims':'Behauptung, Begründung und Beispiel',
  'en-past':'Simple Past','en-short-answers':'Fragen und Kurzantworten','en-opposites':'Gegenteile finden',
  'art-techniques':'Bildtechniken erkennen','art-mixing':'Farben mischen','mus-lengths':'Notenwerte im Viervierteltakt','mus-tempo':'Tempobezeichnungen'
 };
 function caseName(row){
  const label=run.mode==='offline-fixture'&&Object.hasOwn(labels,row.id)?labels[row.id]:null;
  const wish=typeof row.wish==='string'?row.wish.trim():'';
  return (row.subject||'Aufgabe')+' · '+(label||(wish.length>84?wish.slice(0,81)+'…':wish)||'Fall '+(run.cases.indexOf(row)+1));
 }
 function needsAttention(row){
  return row.critical||['blocked','missing'].includes(row.status)||run.checks?.latest?.some(c=>c.caseId===row.id&&c.revision===row.revision&&c.decision==='blocked')||
   row.judgments?.some(v=>v.revision===row.revision&&v.state==='fail'&&v.critical);
 }
 function describeCase(node,row){
  node.append(el('span',caseName(row)),el('small',stateFor(row)));
  if(needsAttention(row))node.dataset.problem='';
  if(selected===row.id)node.setAttribute('aria-current','true');
 }
 function inspectCase(row){
  if(!row||busy||!owner||dead||!run?.cases.includes(row))return;
  selected=row.id;
  for(const node of list.querySelectorAll('[data-run-case]')){
   if(node.dataset.runCase===row.id)node.setAttribute('aria-current','true');
   else node.removeAttribute('aria-current');
  }
  showCase(row,{reveal:true});
  drawGuide();
 }
 function reviewTarget(){
  if(!run||run.mode!=='offline-fixture')return null;
  const visible=new Set([...list.querySelectorAll('[data-run-case]')].map(n=>n.dataset.runCase));
  const usable=run.cases.filter(c=>visible.has(c.id)&&c.revision&&(c.publicTask?.id===c.id&&
   c.publicTask.quizId==='training:'+run.runId&&typeof c.publicTask.version==='string'||
   c.status==='route-only'&&typeof c.reason==='string'&&c.reason.trim()));
  const waiting=usable.filter(c=>!c.judgments?.some(v=>v.revision===c.revision&&v.reviewerType==='teacher'));
  // Continue in the visible order. No judgment is inferred from looking at a case.
  const cursor=usable.findIndex(c=>c.id===selected);
  if(cursor<0)return waiting.find(needsAttention)||waiting[0]||usable.find(needsAttention)||usable[0];
  const rest=usable.slice(cursor+1).concat(usable.slice(0,cursor));
  const pendingRows=rest.filter(c=>waiting.includes(c));
  return pendingRows.find(needsAttention)||pendingRows[0]||rest.find(needsAttention)||rest[0]||null;
 }
 const inspect=button('Sichtprüfung starten','inspect',()=>{if(!unknown&&!loop)inspectCase(reviewTarget());});
 const progress=el('progress'),manage=el('details'),management=el('div'),newRun=freeStart.querySelector('summary');
 progress.setAttribute('aria-label','Technisch geprüfte Fälle');
 heading.dataset.labHeading='';
 toolbar.prepend(inspect);
 management.className='bar';
 manage.className='run-options';
 manage.append(el('summary','Lauf verwalten'),management);
 list.className='run-list';
 detail.className='run-focus';
 toolbar.classList.add('run-actions');
 readButton.className=pauseButton.className=cancelButton.className='secondary';
 filterLabel.className='run-filter';
 let guideId;
 function resetGuide(){guideId=undefined;manage.open=false;filter.value='all';}
 root.insertBefore(progress,nextStep);
 root.insertBefore(manage,caseHeading);
 root.insertBefore(detail,caseHeading);
 root.insertBefore(freeStart,runDetails);
 function drawGuide(){
  const local=run?.mode==='offline-fixture',rows=run?.cases||[];
  const checked=rows.filter(c=>!!c.revision).length,remaining=rows.length-checked;
  const complete=local&&rows.length>0&&remaining===0&&run.visible===rows.length;
  const open=local&&run.status==='running',paused=local&&run.status==='paused';
  const restored=unknown&&pending?.action==='trainingLabCreate'&&pending.mode==='offline-fixture';
  const mode=run?.runId??null;
  if(mode!==guideId){guideId=mode;manage.open=false;freeStart.open=!run||!!restored;}
  if(restored)freeStart.open=true;
  const title=!run?'Kostenfreier Prüflauf':local?'Zuordnungsaufgaben prüfen':'Modelllauf prüfen';
  heading.textContent=title;
  newRun.textContent=restored?'Gespeicherten Start prüfen':run?'Neuen kostenfreien Prüflauf einrichten':'Kostenfreien Prüflauf einrichten';
  if(!run)root.insertBefore(freeStart,caseHeading);
  else root.insertBefore(freeStart,runDetails);
  if(!run||local){
   intro.textContent=run?'Vorbereitete Beispiele · ohne KI':'Prüfe vorbereitete Beispiele aus mehreren Fächern. Es entstehen keine KI-Kosten.';
   if(!unknown&&!notice&&owner&&!run){
    status.textContent=busy?'Gespeicherter Stand wird geladen …':'';
    nextStep.textContent=busy?'':'Im Verlauf findest du bereits gespeicherte Läufe.';
   }
  }
  progress.hidden=!local||!rows.length;
  progress.max=Math.max(rows.length,1);progress.value=checked;
  inspect.hidden=true;
  if(local){
   // A run can remain open on the server after all visible fixtures were processed.
   // Preserve the actual server state and the option to end or pause it deliberately.
   if(!unknown&&!notice&&owner){
    const count=checked+' von '+rows.length+' technisch geprüft';
    const held=run.heldOut>0?' · '+run.heldOut+' Transferfälle zurückgehalten':'';
    const phase=paused?'Pausiert':open?(loop?'Prüfung läuft':complete?'Schnellprüfung abgeschlossen':'Bereit zur Prüfung'):(statuses[run.status]||'Status unklar');
    status.textContent=phase+' · '+count+held+(busy&&!loop?' · Stand wird geladen …':'');
    if(open&&!loop){
     if(!rows.length)nextStep.textContent='Aktuell sind keine Prüffälle sichtbar. Aktualisiere den Stand.';
     else if(complete)nextStep.textContent=rows.some(needsAttention)?
      'Prüfe zuerst die gemeldeten Probleme. Der Lauf bleibt offen.':
      'Prüfe jetzt die Aufgaben aus Schülersicht. Der Lauf bleibt für deine Urteile offen.';
     else if(remaining)nextStep.textContent='Der Schnelltest prüft die offenen Fälle. Du entscheidest anschließend über die fachliche Qualität.';
     else nextStep.textContent='Der gespeicherte Stand ist unvollständig. Bitte aktualisieren.';
    }else if(loop)nextStep.textContent='Du kannst die Prüfung nach dem aktuellen Fall anhalten.';
    else if(paused)nextStep.textContent='Die bisherigen Ergebnisse bleiben sichtbar. Du kannst den Lauf fortsetzen.';
   }
   counters.textContent='Prüfversuche · '+(Number.isSafeInteger(run.attempts)?run.attempts:'nicht erfasst')+' · '+(statuses[run.status]||'Status unklar');
   if(open&&complete)counters.textContent='Prüfversuche · '+(Number.isSafeInteger(run.attempts)?run.attempts:'nicht erfasst')+' · Lauf für Urteile geöffnet';
   runDetails.append(counters);
   // Existing blockers, warnings and pending reviews should stay visible.
   checkButton.hidden=!open||remaining===0||unknown||loop;
   checkButton.textContent=remaining===1?'1 offenen Fall kostenfrei prüfen':remaining+' offene Fälle kostenfrei prüfen';
   if(open&&complete&&!unknown&&!loop&&reviewTarget()){
    inspect.hidden=false;inspect.disabled=busy;
    inspect.textContent=selected?'Weitere Aufgabe prüfen':'Sichtprüfung starten';
   }
  }else{root.insertBefore(counters,issues);if(!run)checkButton.hidden=true;}
  // Keep the paid protocol and consent controls intact. Hide only administrative
  // actions in the completed free pass. Running checks retain a visible stop.
  if(local&&open&&complete&&!loop&&!unknown){
   if(pauseButton.parentNode!==management)management.append(pauseButton,cancelButton);
   manage.hidden=false;
  }else{
   if(pauseButton.parentNode===management){toolbar.insertBefore(pauseButton,resumeButton);toolbar.insertBefore(cancelButton,sealButton);}
   manage.hidden=true;manage.open=false;
  }
  if(!list.children.length&&rows.length)list.append(el('p','Keine Fälle für diese Auswahl. Wähle einen anderen Filter.'));
  if(!run)filter.value='all';
 }
