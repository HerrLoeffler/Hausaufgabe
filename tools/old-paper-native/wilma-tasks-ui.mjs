import {groupWilmaTasks,createTaskSession,verifiedTaskImages,teacherTaskRubric,compareTaskCells} from './wilma-tasks.mjs';

// The class monitor is already bound to the assignment. Its QR code must
// never send the class to the classic guest form or contain a personal code.
export function showClassEntry(doc,origin,QRCode){
  if(doc.querySelector('dialog.gcClassEntry[open]'))return;
  const url=new URL('/workspace.html?student=1',origin).href;
  const dialog=doc.createElement('dialog');
  dialog.className='gcClassEntry';dialog.setAttribute('aria-label','Persönlicher Schülerzugang');
  const h=doc.createElement('h2'),box=doc.createElement('div'),p=doc.createElement('p'),field=doc.createElement('input'),close=doc.createElement('button');
  h.textContent='Meine Tests öffnen';
  p.textContent='Scanne den QR-Code und melde dich mit deinem persönlichen Schülercode an. Wähle dann den Test deiner Klasse.';
  field.readOnly=true;field.value=url;field.setAttribute('aria-label','Link zur persönlichen Schüleranmeldung');
  field.onclick=()=>field.select();
  close.className='button secondary';close.type='button';close.textContent='Schließen';close.onclick=()=>dialog.close();
  box.className='gcEntryQr';dialog.append(h,p,box,field,close);doc.body.append(dialog);
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.showModal();
  try{new QRCode(box,{text:url,width:224,height:224,correctLevel:QRCode.CorrectLevel.M});
    for(const n of box.querySelectorAll('img,canvas'))n.setAttribute('aria-label','QR-Code zur persönlichen Anmeldung');
  }catch{box.textContent='Nutze den Link zur Anmeldung.';}
}

export function mountTeacherAssessment({doc,host,quiz,submissions,questions,isCurrent,send,save,
  parseGaps,answerDisplay,correctDisplay,load=async()=>Promise.all([
    import('./wilma/wilma-review-context.mjs'),import('./wilma/wilma-review-source.mjs'),
    import('./wilma/wilma-answer-review.mjs'),import('./wilma/wilma-review-client.mjs'),
    import('./wilma/wilma-decision-client.mjs')])}){
  if(!host||!isCurrent())return ()=>{};
  let displayImages=new Map();
  const attempts=submissions.filter(s=>s.teacherReviewSnapshotVersion===1&&s.teacherPaperVersion!==1);
  if(!attempts.length)return ()=>{};
  const make=(tag,cls,text)=>{
    const e=doc.createElement(tag);if(cls)e.className=cls;
    if(text!=null)e.textContent=String(text);return e;
  };
  const button=(label,run,primary=false)=>{
    const b=make('button','button '+(primary?'primary':'secondary'),label);
    b.type='button';b.onclick=run;return b;
  };
  const root=make('section','gctReview card');
  root.setAttribute('aria-label','Aufgaben mit Wilma prüfen');root.dataset.telemetryPrivate='true';
  const header=make('div','gctTop'),head=make('div','gctTitle'),pic=make('img');
  pic.src='./wilma/assets/gradecrew/wilma-grading.png';pic.alt='';pic.width=46;pic.height=48;
  head.append(make('h2','','Mit Wilma korrigieren'),make('p','',
    attempts.length+' von '+submissions.length+' Abgaben mit gesicherter Originalfassung. Wähle eine Aufgabe und vergleiche die Antworten.'));
  const panel=make('div','gctPanel'),status=make('div','gctNotice');
  status.setAttribute('role','status');status.setAttribute('aria-live','polite');
  const toggle=button('Aufgaben prüfen',open,true);
  panel.hidden=true;toggle.setAttribute('aria-expanded','false');
  header.append(pic,head,toggle);root.append(header,panel,status);host.before(root);
  let live=true,busy=false,session,groups,index=0,source;
  const drafts=new Map(),values=new Map(),selected=new Map();
  const valid=()=>live&&root.isConnected&&isCurrent();
  const dispose=()=>{live=false;root.remove();drafts.clear();values.clear();selected.clear();};
  function notice(msg,bad=false){
    if(!valid())return;status.textContent=msg;status.classList.toggle('is-error',bad);
  }
  async function during(msg,work){
    if(!valid()||busy)return;
    busy=true;toggle.disabled=true;panel.inert=true;panel.setAttribute('aria-busy','true');notice(msg);
    try{
      const text=await work();
      if(valid()){paint();notice(text);}
    }catch(error){
      if(valid())notice(error?.message||'Prüfung unterbrochen. Bitte kontrolliere die Ergebnisse.',true);
    }finally{
      busy=false;toggle.disabled=false;panel.inert=false;panel.setAttribute('aria-busy','false');
    }
  }
  async function open(){
    if(!valid()||busy)return;
    if(session){
      panel.hidden=!panel.hidden;toggle.textContent=panel.hidden?'Aufgaben prüfen':'Einklappen';
      toggle.setAttribute('aria-expanded',String(!panel.hidden));return;
    }
    await during('Ursprüngliche Aufgaben und Antworten werden abgeglichen …',async()=>{
      const [context,original,view,reviewer,decisions]=await load();
      if(!valid())return;
      const allowed=new Set(attempts.map(a=>a.id));
      const request=async payload=>{
        const ids=payload.action==='context'?payload.submissionIds:
          payload.action==='review'?payload.answerIds:payload.action==='decision'?[payload.submissionId]:[];
        if(!valid()||payload.quizId!==quiz.id||!Array.isArray(ids)||!ids.length||
           ids.some(id=>!allowed.has(id))||ids.length>(payload.action==='context'?5:10)||new Set(ids).size!==ids.length)
          throw Error('Auswahl oder Berechtigung hat sich geändert. Bitte öffne die Ergebnisse erneut.');
        const receipt=await send(payload);
        if(!valid())throw Error('Diese Ergebnisansicht ist nicht mehr aktuell.');
        return receipt;
      };
      const loaded=await context.loadReviewContexts(questions,attempts.map(context.stripReviewContext),
        {quizId:quiz.id,request,isCurrent:valid});
      if(!valid())return;
      groups=groupWilmaTasks({submissions:loaded.submissions,questionSnapshot:original.questionSnapshot,reviewItem:view.reviewItem,parseGaps})
        .filter(group=>group.rows.some(row=>row.eligible()));
      if(!groups.length)throw Error('Für diese Abgaben ist nur die Einzelansicht verfügbar.');
      displayImages=await verifiedTaskImages(groups,questions,valid);
      if(!valid())return;
      index=Math.max(0,groups.findIndex(g=>g.rows.some(r=>r.item().requiresReview)));
      const review=reviewer.createWilmaReviewClient({request:data=>request({...data,action:'review'})});
      const decide=decisions.createWilmaDecisionClient({request,getUid:()=>valid()?quiz.ownerId:''});
      session=createTaskSession({groups,quizId:quiz.id,valid,review,decide,onSave:save});
      source=original;
      panel.hidden=false;toggle.textContent='Einklappen';toggle.setAttribute('aria-expanded','true');
      return 'Aufgaben geladen. Die Prüfung mit Wilma startet erst auf deinen Klick.';
    });
  }
  const decimal=n=>String(n).replace('.',',');
  const questionTitle=g=>'Aufgabe '+g.position+(g.versions>1?' · Fassung '+g.version+' von '+g.versions:'');
  function paint(){
    if(!valid()||!groups||!session)return;
    const g=groups[index],q=g.question;
    const nav=make('nav','gctNav');nav.setAttribute('aria-label','Aufgabe zur Korrektur');
    const choices=make('select');choices.setAttribute('aria-label','Aufgabenfassung');
    groups.forEach((v,i)=>{
      const open=v.rows.filter(r=>r.item().requiresReview).length;
      const o=make('option','',questionTitle(v)+' · '+decimal(v.question.points)+' P · '+(open?open+' offen':'geprüft'));
      o.value=String(i);o.selected=i===index;choices.append(o);
    });
    function go(next){
      if(!valid()||busy||next<0||next>=groups.length)return;
      index=next;notice('');paint();
      panel.querySelector('select').focus({preventScroll:true});
      header.scrollIntoView({block:'nearest'});
    }
    choices.onchange=()=>go(Number(choices.value));
    const prev=button('←',()=>go(index-1)),next=button('→',()=>go(index+1));
    prev.setAttribute('aria-label','Vorherige Aufgabe');next.setAttribute('aria-label','Nächste Aufgabe');
    prev.disabled=!index;next.disabled=index===groups.length-1;nav.append(prev,choices,next);
    const entries=make('div','gctEntries'),brief=make('div','gctBrief'),info=make('div','gctInfo');
    const description=String(q.text||'').replace(/\s*Antwortfelder:\s*1\.[\s\S]*$/u,'').trim();
    info.append(make('h3','',questionTitle(g)+' · '+decimal(q.points)+(Number(q.points)===1?' Punkt':' Punkte')),
      make('p','gctQuestion',q.type==='gapfill'?description.replace(/\[[^\]]+\]/gu,'___'):description));
    const criteria=Array.isArray(q.reviewCriteria)?q.reviewCriteria.map(c=>typeof c==='string'?c:c?.text).filter(Boolean).join('\n'):typeof q.reviewCriteria==='string'?q.reviewCriteria:'';
    const reference=q.type==='text'?q.acceptedAnswers?.join('\n'):correctDisplay(q,quiz.contentLocale);
    info.append(make('strong','','Musterlösung und Bewertung'),make('p','gctSolution',
      [criteria,reference].filter(Boolean).join('\n')||'Keine Musterlösung hinterlegt. Prüfe den Maßstab vor der Bewertung.'));
    const resolved=displayImages.get(g);
    const media=source.reviewMediaContext(resolved?{...q,reviewResolvedImage:resolved}:q);
    if(media.displayImage){
      const fig=make('details','gctMedia'),img=make('img');
      img.alt='Bild zur geprüften Aufgabe';
      img.onerror=()=>{img.removeAttribute('src');fig.replaceChildren(make('summary','','Aufgabenbild konnte nicht angezeigt werden.'));};
      img.src=media.displayImage;
      fig.append(make('summary','','Aufgabenbild ansehen'),img);info.append(fig);
    }else if(media.missingReason||media.imageDisplayNotice)info.append(make('p','',media.missingReason||media.imageDisplayNotice));
    if(g.versions>1)info.append(make('p','gctWarning','Es gibt mehrere Fassungen. Die Auswahl enthält nur diese Version.'));
    const form=make('div','gctForm'),hint=make('textarea'),prompt=make('label','','Dein Korrekturhinweis');
    hint.rows=3;hint.maxLength=1600;hint.placeholder='Welche Rechenwege oder Teilpunkte soll Wilma berücksichtigen?';
    hint.value=drafts.get(g)||'';prompt.append(hint);
    const pick=make('div','gctPick'),sendNotice=make('small','','Nur für diese Auswahl. Keine Namen eingeben. Die KI-Prüfung kann Kosten verursachen. Die Punkte bestätigst du einzeln.');
    if(!selected.has(g))selected.set(g,new Set(g.rows.filter(r=>r.eligible()&&r.item().requiresReview&&!r.proposal).slice(0,10)));
    const chosen=selected.get(g),checks=new Map();
    const run=button('Mit Wilma prüfen',async()=>{
      if(!valid()||busy||groups[index]!==g)return;
      const people=[...chosen];
      await during('Wilma prüft die ausgewählten Antworten …',async()=>{
        const count=await session.ask(g,people.map(r=>r.submission.id),hint.value);
        if(!valid())return;
        chosen.clear();
        return (people.length===1?(count===1?'Ein Punktevorschlag liegt vor.':'Kein Punktevorschlag für diese Antwort.'):
          count+' von '+people.length+' Antworten mit Punktevorschlag.')+' Die bisherigen Punkte bleiben bis zu deiner Entscheidung erhalten.';
      });
    },true);
    const selection=make('span');
    const all=button('Offene auswählen',()=>{
      chosen.clear();g.rows.filter(r=>r.eligible()&&r.item().requiresReview&&!r.proposal).slice(0,10).forEach(r=>chosen.add(r));refresh();
    });
    const none=button('Auswahl leeren',()=>{chosen.clear();refresh();});
    function refresh(){
      for(const [row,box] of checks)box.checked=chosen.has(row);
      const count=chosen.size;
      selection.textContent=count+' von '+g.rows.length+' ausgewählt';
      run.textContent=count===0?'Antworten auswählen':count===1?'1 Antwort mit Wilma prüfen':count+' Antworten mit Wilma prüfen';
      run.disabled=!hint.value.trim()||!count||count>10;
      none.disabled=!count;
    }
    hint.oninput=()=>{drafts.set(g,hint.value);refresh();};
    pick.append(selection,all,none);
    form.append(prompt);
    const rubric=teacherTaskRubric(q,criteria,reference);
    if(['text','gapfill','visual','number','single','multi','truefalse','dropdown'].includes(q.type)&&rubric&&rubric.length<=1600&&reference!=='Aufgabe prüfen'){
      const use=button('Bewertung aus der Aufgabe einsetzen',()=>{
        if(!valid()||busy||groups[index]!==g)return;
        const text=[hint.value.trim(),rubric].filter(Boolean).join('\n');
        if(text.length>1600||hint.value.includes(rubric))return;
        hint.value=text;drafts.set(g,text);refresh();hint.focus();
      });
      const paint=()=>{
        use.disabled=hint.value.includes(rubric)||[hint.value.trim(),rubric].filter(Boolean).join('\n').length>1600;
      };
      hint.addEventListener('input',paint);use.addEventListener('click',paint);paint();form.append(use);
    }
    form.append(pick,run,sendNotice);brief.append(info,form);
    for(const row of g.rows){
      const s=row.submission,item=row.item(),name=s.studentName||'Abgabe',eligible=row.eligible();
      const line=make('article','gctLine'),top=make('div','gctStudent'),box=make('input'),pickName=make('label');
      box.type='checkbox';box.disabled=!eligible;box.setAttribute('aria-label','Mit Wilma prüfen · '+name);
      checks.set(row,box);box.onchange=()=>{
        if(box.checked&&chosen.size>=10){box.checked=false;notice('Pro Prüfung sind bis zu zehn Antworten möglich.',true);return;}
        if(box.checked)chosen.add(row);else chosen.delete(row);refresh();
      };
      pickName.append(box,make('strong','',name));
      const state=!eligible?'Einzeln prüfen':item.confirmed?'Bestätigt':item.requiresReview?'Offen':'Automatisch bewertet';
      top.append(pickName,make('span','gctState',state+(item.requiresReview||!eligible?'':' · '+decimal(item.awarded)+' / '+decimal(q.points)+' P')));
      const answer=make('div','gctResponse');
      if(item.parts?.length){
        const list=make('ol','gctGapValues');
        for(const p of item.parts)list.append(make('li',p.known?'is-known':'',String(p.value??'').trim()||'Leer'));
        answer.append(list);
      }else answer.append(make('p','',answerDisplay(q,s.answers?.[q.id],quiz.contentLocale)));
      const cells=compareTaskCells(q,s.answers?.[q.id]);
      if(cells){
        const compare=make('details','gctCells'),hits=cells.filter(c=>c.matches).length;
        compare.append(make('summary','',hits+' von '+cells.length+' '+(cells.length===1?'Zelle stimmt':'Zellen stimmen')+' mit dem Schlüssel überein'));
        const grid=make('table'),head=make('tr'),thead=make('thead'),body=make('tbody');
        grid.setAttribute('aria-label','Zellen mit der Musterlösung vergleichen');
        for(const label of ['Zelle','Eingabe','Lösung']){
          const th=make('th','',label);th.scope='col';head.append(th);
        }
        thead.append(head);
        for(const c of cells){
          const tr=make('tr',c.matches?'':'gctChanged'),th=make('th','','Z. '+c.row+' · '+c.title);
          th.scope='row';
          const value=make('td','',c.actual||'Leer');
          value.append(make('small','',c.matches?'Stimmt':'Abweichung'));
          tr.append(th,value,make('td','',c.expected));body.append(tr);
        }
        grid.append(thead,body);compare.append(grid);answer.append(compare);
      }
      const controls=make('div','gctActions'),proposal=row.proposal;
      if(proposal){
        const score=Number.isFinite(proposal.points)?decimal(proposal.points)+' / '+decimal(q.points)+' P':'ohne Punkte';
        const advice=make('div','gctAdvice');
        advice.append(make('strong','','Wilmas Vorschlag · '+score),make('p','',proposal.reason));
        const details=make('details');details.append(make('summary','','Verwendeter Hinweis'),make('p','',proposal.hint));
        if(proposal.assessment?.reason)details.append(make('p','',proposal.assessment.reason));
        advice.append(details);
        if(proposal.volatile)advice.append(make('small','','Dieser Vorschlag ist nur in dieser Ansicht verfügbar.'));
        answer.append(advice);
      }
      if(eligible){
        const points=make('input'),label=make('label','','Deine Punkte');
        points.type='text';points.inputMode='decimal';points.maxLength=6;
        points.setAttribute('aria-label','Punkte für '+name);points.placeholder='0 – '+decimal(q.points);
        points.value=values.get(row)??(item.requiresReview?'':decimal(item.awarded));label.append(points);
        const confirm=button('Punkte speichern',()=>during('Entscheidung wird gespeichert …',async()=>{
          await session.save(g,row,points.value);values.delete(row);chosen.delete(row);
          return 'Punkte gespeichert. Die Lösung bleibt unverändert.';
        }),true);
        function changed(){values.set(row,points.value);confirm.disabled=!points.value.trim();}
        points.oninput=changed;confirm.disabled=!points.value.trim();
        if(Number.isFinite(proposal?.points)){
          const use=button('Vorschlag eintragen',()=>{points.value=decimal(proposal.points);changed();points.focus();});
          controls.append(use);
        }
        controls.append(label,confirm);
        if(session.canUndo(g,row))controls.append(button('Rückgängig',()=>during('Entscheidung wird zurückgenommen …',async()=>{
          await session.undo(g,row);values.delete(row);return 'Letzte Entscheidung zurückgenommen.';
        })));
      }else controls.append(make('p','','Prüfe diese Abgabe im Einzelvergleich.'));
      line.append(top,answer,controls);entries.append(line);
    }
    refresh();panel.replaceChildren(nav,brief,entries);
  }
  return dispose;
}
