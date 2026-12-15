    async function load(ev) {
      return request({op:'roundState',...(typeof ev==='string'?{roundId:ev}:{})});
    }
    async function request(msg){
      if(busy||!valid()||dialog)return;
      setBusy(true);
      const paid=msg.op==='roundStart';
      body.replaceChildren();
      status.textContent=paid?'Oskar erstellt zehn Ideen …':msg.op==='roundRecover'?'Gespeicherte Antwort wird geprüft …':
        msg.op==='roundCheck'?'Oskar prüft Ideen, Varianten und Gegenbeispiele …':msg.op==='roundVote'?'Entscheidung wird gespeichert …':'Runden werden geladen …';
      try{
        await access();
        let data=await call(msg),checkFailed=false;
        if(data?.role!=='admin'||!Number.isSafeInteger(data.version))throw Error('version');
        // A newly paid round continues directly into the free learning pass. If
        // that second call fails, keep the generated ideas visible and never
        // repeat the paid provider call.
        if((paid||msg.op==='roundRecover')&&data.round?.status==='done'&&!data.round.lab){
          status.textContent='Die Ideen sind da. Oskar prüft sie jetzt ohne weitere KI-Kosten …';
          try{
            const checked=await call({op:'roundCheck',roundId:data.round.id});
            if(checked?.role!=='admin'||!Number.isSafeInteger(checked.version))throw Error('version');
            data=checked;
          }catch{checkFailed=true}
        }
        if(valid())render(data,paid&&data.round?.id!==msg.requestId,checkFailed);
      }catch(e){failure(e,paid)}
      finally{if(valid())setBusy(false)}
    }
    function failure(e,paid){
      if(!valid())return;
      body.replaceChildren();
      status.textContent=e.code==='functions/failed-precondition'?'Diese Ansicht ist veraltet. Bitte „Stand prüfen“ wählen.':e.message==='role'||e.code==='functions/permission-denied'?'Kein aktiver Administrationszugang.':
        e.message==='version'?'Die Laborversion hat sich geändert. Bitte neu laden.':
        paid?'Antwort unklar. Nur „Stand prüfen“ wählen. Es erfolgt kein erneuter Versand.':
        'Runde derzeit nicht abrufbar. „Stand prüfen“ lädt nur gespeicherte Daten.';
    }
    function render(data,stale,checkFailed=false){
      const r=data.round;
      body.replaceChildren();
      const actions=add(body,'div');
      actions.style.cssText='display:flex;flex-wrap:wrap;gap:8px;align-items:center';
      button(actions,'Kreativlabor öffnen · kostenfrei',openStudio);
      if(data.morning&&!r?.day)button(actions,'Morgenauswahl · '+data.morning,()=>request({op:'roundMorning'}));
      if(!data.busy){
        button(actions,'Neue Runde · 10 Ideen · kostenpflichtig · 0,60 USD reserviert',()=>{
          if(busy||!valid())return;
          if(!win.confirm('Neue kostenpflichtige KI-Runde mit zehn Ideen starten? 0,60 USD werden reserviert. Der tatsächliche Preis kann abweichen. Frühere Runden bleiben erhalten.'))return;
          request({op:'roundStart',requestId:win.crypto.randomUUID(),version:data.version,confirm:true,oskarScope});
        },true);
      }
      status.textContent=stale?'Der Stand hat sich geändert. Kein weiterer Start.':data.busy?
        'Eine KI-Runde läuft. „Stand prüfen“ liest den aktuellen Stand.':
        'Öffnen und Stand prüfen sind kostenfrei. Nur „Neue Runde“ startet eine KI-Anfrage.';
      if(data.priorUnresolved)add(body,'p','Früherer Einmalversuch · Kosten ungeklärt, Reservierung bleibt bestehen. Damals wurde keine auswertbare Antwort gespeichert.');
      if(!r){if(!data.priorUnresolved)add(body,'p','Noch keine eigenen Runden.');return}
      const nav=add(body,'div');
      nav.style.cssText='display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:4px';
      add(nav,'strong','Eigene Runde · '+new Date(r.at).toLocaleString('de-DE',{timeZone:'Europe/Berlin'}));
      if(r.previous)button(nav,'Vorherige Runde',()=>load(r.previous));
      if(r.day)add(nav,'strong','Morgenauswahl vom '+r.day);
      if(r.day||data.latest!==r.id)button(nav,'Neueste Runde',()=>load());
      const note=add(body,'p');
      note.setAttribute('role','status');
      note.textContent=({
        running:'Diese Runde läuft noch. Bitte den Stand prüfen.',
        unknown:'Ausgang ungeklärt. Keine gespeicherte Antwort. Dieser Auftrag wird nicht erneut gesendet.',
        saved:'Die Antwort ist gesichert. Sie kann ohne weitere KI-Anfrage geprüft werden.',
        rejected:'Die gesicherte Antwort hat die Inhaltsprüfung nicht bestanden.',
        done:r.plans.length+' von 10 Ideen erfüllen die Inhaltsprüfung.'
      })[r.status]||'Status unklar.';
      if(['saved','rejected'].includes(r.status))button(body,'Antwort erneut prüfen · ohne KI-Kosten',()=>request({op:'roundRecover',roundId:r.id}));
      const price=r.cost===null?'Kosten ungeklärt. Reservierung bleibt bestehen.':
        'Rechnerischer Verbrauch '+(r.cost/1000000).toLocaleString('de-DE',{maximumFractionDigits:6})+' USD.';
      add(body,'small',price+' Eingabetokens '+(r.input??'unbekannt')+' · Ausgabetokens '+(r.output??'unbekannt'));
      if(r.status!=='done')return;
      if(!r.lab){
        const pending=add(body,'section');
        pending.style.cssText='margin-top:14px;padding:18px;border:1px solid #c9d8e8;border-radius:16px;background:#f5f9fc';
        add(pending,'h3','Ideen vorhanden – Lernprüfung fehlt');
        add(pending,'p',checkFailed?'Die automatische Prüfung war nicht erreichbar. Die KI-Runde wird nicht wiederholt.':'Diese ältere Runde wurde noch nicht auf Qualität, Gegenbeispiele und Übertragbarkeit geprüft.');
        button(pending,'Kostenlos prüfen',()=>request({op:'roundCheck',roundId:r.id}),true);
        const raw=add(pending,'details');
        add(raw,'summary','Vorhandene Ideen ansehen');
        for(const [i,idea] of r.plans.entries())add(raw,'p',(i+1)+'. '+idea.title+' – '+idea.reason);
        return;
      }
      renderLearning(data,r);
    }
    function renderLearning(data,r){
      const lab=r.lab,memory=data.memory||{},cards=Array.isArray(lab.cards)?lab.cards:[];
      const byId=new Map(cards.map(card=>[card.id,card]));
      const top=(lab.top||[]).map(id=>byId.get(id)).filter(Boolean).slice(0,5);
      const shown=new Set(top.map(card=>card.id));
      const recommendations=top.filter(card=>card.verdict==='recommended'&&!card.vote&&!card.score?.blocked?.length);
      const hero=add(body,'section');
      hero.style.cssText='margin-top:16px;padding:20px;border-radius:18px;background:linear-gradient(135deg,#102b3c,#173e49);color:#fff;box-shadow:0 12px 30px rgba(16,43,60,.16)';
      const head=add(hero,'div');head.style.cssText='display:flex;gap:16px;justify-content:space-between;align-items:flex-start;flex-wrap:wrap';
      const copy=add(head,'div');copy.style.cssText='max-width:680px';
      add(copy,'small','Oskars Auswahl');
      add(copy,'h2',top.length?(top.length===1?'Eine Empfehlung':top.length+' Empfehlungen'):'Keine weiteren Empfehlungen');
      if(!top.length&&cards.length&&cards.every(c=>c.verdict==='blocked'))add(copy,'p','Alle Vorschläge sind gesperrt. Unter „Weitere Ideen“ siehst du die Gründe und kannst einen Entwurf überarbeiten.');
      add(copy,'p',(lab.explored??cards.length)+' Entwürfe erkundet · '+lab.count+' Ideen geprüft · '+lab.variants+' Varianten insgesamt · '+lab.blind+' bestandene Gegenproben');
      if(recommendations.length>1)button(head,'Alle Empfehlungen in den Fundus übernehmen',()=>{
        if(win.confirm(recommendations.length+' Empfehlungen im Fundus bestätigen? Für Remy werden sie dadurch noch nicht freigegeben.'))
          request({op:'roundVote',roundId:r.id,...(r.day?{day:r.day}:{}),revision:lab.revision,idea:'top',vote:'accept'});
      },true);
      const list=add(body,'div');
      list.style.cssText='display:grid;gap:14px;margin-top:14px';
      for(const card of top)renderCard(list,data,r,card);
      const promoted=new Set();
      for(const c of cards)if(!shown.has(c.id)&&(c.live||c.canRelease)&&!promoted.has(c.tactic)){
        promoted.add(c.tactic);shown.add(c.id);renderCard(list,data,r,c)
      }
      const more=cards.filter(card=>!shown.has(card.id));
      if(more.length){
        const rest=add(body,'details');rest.style.cssText='margin-top:14px;padding:14px;border:1px solid #d6e0e9;border-radius:14px';
        add(rest,'summary','Weitere Ideen · '+more.length);
        for(const card of more){
          const row=add(rest,'div');row.style.cssText='padding:10px 0;border-top:1px solid #e5ebf1';
          add(row,'strong',card.title+' · '+card.lens);add(row,'p',card.vote==='accept'?'Im Fundus bestätigt':card.vote==='reject'?'Verworfen':card.why||card.reason);
          button(row,'Ansehen',()=>{shown.add(card.id);renderCard(list,data,r,card);row.remove()});
        }
      }
      renderMemory(body,memory);
    }
    function renderCard(host,data,r,card){
      const score=card.score||{},blocked=score.blocked||[],open=score.open||[];
      const item=add(host,'article');
      item.style.cssText='padding:18px;border:1px solid #ccd9e5;border-radius:16px;background:#fff;box-shadow:0 5px 16px rgba(33,58,79,.07)';
      const header=add(item,'div');header.style.cssText='display:flex;gap:12px;justify-content:space-between;align-items:flex-start;flex-wrap:wrap';
      const title=add(header,'div');title.style.cssText='min-width:min(100%,420px);flex:1';
      add(title,'small',(card.source||'KI')+' · '+(card.field||'Aufgabe')+' · '+(card.view||card.tactic||card.kind||'Denkaufgabe')+' · '+(card.lens||'Direkte Prüfung')+' · Fassung '+card.version);
      add(title,'h3',card.title);
      add(title,'p',card.scene);
      const mark=add(header,'span',card.verdict==='recommended'?'Empfohlen':card.verdict==='blocked'?'Gesperrt':'Weiter prüfen');
      mark.style.cssText='padding:6px 10px;border-radius:999px;font-weight:700;background:'+(card.verdict==='recommended'?'#d8f3e7':card.verdict==='blocked'?'#ffe1dd':'#fff0c8')+';color:#17323f';
      const why=add(item,'p');why.style.cssText='margin:10px 0 4px;font-weight:650';why.textContent=card.why||card.reason;
      if(score.summary)add(item,'p',score.summary);
      const actionRow=add(item,'div');actionRow.style.cssText='display:flex;gap:8px;flex-wrap:wrap;margin-top:12px';
      const vote=(value,label,primary=false,question='')=>button(actionRow,label,()=>{
        if(question&&!win.confirm(question))return;
        request({op:'roundVote',roundId:r.id,...(r.day?{day:r.day}:{}),revision:r.lab.revision,idea:card.id,vote:value});
      },primary);
      if(card.live)vote('withdraw','Zurückziehen',false,'Diese Methode für künftige Remy-Entwürfe zurückziehen?');
      else if(card.vote==='accept'&&card.canRelease)vote('release','Für Remy freigeben',true);
      else if(card.vote==='accept')add(actionRow,'strong','Im Fundus bestätigt');
      else if(card.vote==='reject')add(actionRow,'strong','Verworfen');
      else{
        if(card.verdict==='recommended'&&!blocked.length)vote('accept','In den Fundus übernehmen',true);
        if(card.version<3)vote('revise','Weiterentwickeln',card.verdict!=='recommended',card.version===2?'Letzte mögliche Überarbeitung starten und anschließend erneut prüfen?':'Neue Fassung entwickeln und anschließend erneut prüfen?');
        else add(actionRow,'small','Nach zwei Überarbeitungen gesperrt.');
        vote('reject','Verwerfen',false,'Diese Idee verwerfen? Der Prüfverlauf bleibt erhalten.');
      }
      const evidence=add(item,'details');evidence.style.cssText='margin-top:14px';
      add(evidence,'summary','Scorecard · '+(Number.isFinite(score.total)?score.total+' Punkte':'noch offen'));
      const grid=add(evidence,'div');grid.style.cssText='display:grid;gap:8px;margin-top:10px';
      for(const criterion of score.criteria||[]){
        const row=add(grid,'div');row.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(150px,100%),1fr));gap:10px;align-items:start;padding:8px;border-radius:10px;background:#f4f7fa';
        add(row,'strong',criterion.name);add(row,'span',criterion.score+' / 3');add(row,'span',criterion.reason);
      }
      if(blocked.length){add(evidence,'strong','Sperrgründe');for(const issue of blocked)add(evidence,'p',issue)}
      if(open.length){add(evidence,'strong','Noch offen');for(const issue of open)add(evidence,'p',issue)}
      add(evidence,'small',(score.variants??0)+' Varianten · '+(score.blind??0)+' Gegenproben · '+(score.lenses||[]).join(', '));
      if(card.transfer){
        const task=add(item,'details');task.style.cssText='margin-top:10px';
        add(task,'summary','Als Schüler ausprobieren · '+card.transfer.from+' → '+card.transfer.to);
        add(task,'strong',card.transfer.question);
        const info=add(task,'p',card.transfer.material);info.style.whiteSpace='pre-wrap';
        const label=add(task,'label','Dein Lösungsversuch');
        const field=add(label,'textarea');field.rows=2;field.style.cssText='display:block;width:100%;margin-top:8px;box-sizing:border-box';field.placeholder='Hier ausprobieren · bleibt auf diesem Gerät';
        
        add(task,'p','Methode · '+card.transfer.method);add(task,'small','Grenze · '+card.transfer.limit);
        const answer=add(task,'details');add(answer,'summary','Lehrerlösung anzeigen');add(answer,'p',card.transfer.answer);
        if(score.feedback)add(answer,'p','Hinweis zur Ausgangsaufgabe · '+score.feedback);
      }
      const remy=add(item,'p');remy.style.cssText='margin-top:12px;padding:10px 12px;border-left:4px solid #2b7a78;background:#edf7f5';
      remy.textContent=card.live?'Remy darf diese Methode bei passenden Aufgaben verwenden.':card.canRelease?'Die Belege reichen für eine getrennte Freigabe an Remy.':card.vote==='accept'?'Im Fundus bestätigt. Für Remy braucht es drei unabhängige Situationen, zwei Fächer und zwei Perspektiven.':'Remy verwendet diese Idee noch nicht.';
    }
    function renderMemory(host,memory){
      const section=add(host,'section');section.style.cssText='margin-top:16px;padding:18px;border:1px solid #c9d7e3;border-radius:16px;background:#f7fafc';
      add(section,'h2','Labor-Gedächtnis');
      const stats=add(section,'p');stats.textContent=(memory.accepted??0)+' im Fundus übernommen · '+(memory.refined??0)+' weiterentwickelt · '+(memory.rejected??0)+' verworfen · davon '+(memory.active??0)+' getrennt für Remy freigegeben';
      if(memory.usage){
        const use=memory.usage;
        add(section,'p',(memory.origins||0)+' unabhängige Ausgangsrunden mit Bestätigungen · '+use.included+' von '+use.attempted+' Remy-Entwürfen mit belegter Übernahme');
        if(use.positive||use.negative)add(section,'small','Rückmeldungen zu übernommenen Aufgaben · '+use.positive+' positiv · '+use.negative+' negativ');
      }
      if(memory.next){add(section,'strong','Nächster Versuch');add(section,'p',memory.next)}
      if(memory.lessons?.length){
        const lessons=add(section,'details');add(lessons,'summary','Was Oskar gelernt hat · '+memory.lessons.length);
        for(const lesson of memory.lessons)add(lessons,'p',lesson);
      }
    }
