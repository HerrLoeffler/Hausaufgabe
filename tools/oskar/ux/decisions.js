    // Scoped to the current project administrator and epoch by installOskar.create.
    async function load(ev) {
      return request({op:'roundState',...(typeof ev==='string'?{roundId:ev}:{})});
    }
    function validated(value,roundId,day) {
      if(value?.role!=='admin')throw Error('role');
      if(!Number.isSafeInteger(value.version)||(roundId&&value.round?.id!==roundId)||
          (day&&value.round?.day!==day))throw Error('version');
      return value;
    }
    function voteConfirmed(msg,lab,previous){
      if(!lab||msg.revision===lab.revision||!previous.length)return false;
      return previous.every(({id,index,version})=>{
        const updated=lab.cards.find(c=>c.id===id);
        if(msg.vote==='revise')return (updated||lab.cards[index])?.version===version+1;
        if(!updated)return false;
        if(msg.vote==='release')return updated.vote==='accept'&&updated.live===true;
        if(msg.vote==='withdraw')return updated.vote==='accept'&&updated.live===false;
        return updated.vote===msg.vote;
      });
    }
    async function request(msg,previous=[]){
      if(busy||!valid()||dialog)return;
      setBusy(true);
      const paid=msg.op==='roundStart';
      body.replaceChildren();
      status.textContent=({roundStart:'Oskar entwickelt zehn Ideen …',roundRecover:'Gesicherte Antwort wird geprüft …',
        roundCheck:'Oskar prüft Varianten und Gegenbeispiele …',roundVote:'Entscheidung wird gespeichert …'})[msg.op]||'Runden werden geladen …';
      try{
        await access();
        if(!valid())return;
        let data=validated(await call(msg),msg.roundId,msg.day);
        const stale=paid&&data.round?.id!==msg.requestId;
        if(!stale&&(paid||msg.op==='roundRecover')&&data.round?.status==='done'&&!data.round.lab){
          status.textContent='Ideen gespeichert. Die Prüfung läuft ohne weitere KI-Kosten …';
          // Only the matching request may continue. A failed role check discards all private content.
          data=validated(await call({op:'roundCheck',roundId:data.round.id}),data.round.id);
        }
        if(!valid())return;
        setBusy(false);
        const unconfirmed=msg.op==='roundVote'&&!voteConfirmed(msg,data.round?.lab,previous);
        render(data,stale,{...msg,selectionIndex:previous[0]?.index,unconfirmed});
      }catch(e){failure(e,paid)}
      finally{if(valid())setBusy(false)}
    }
    function failure(e,paid){
      if(!valid())return;
      body.replaceChildren();
      status.textContent=e.message==='role'||e.code==='functions/permission-denied'?'Kein aktiver Administrationszugang.':
        e.message==='version'?'Die Laborversion hat sich geändert. Bitte neu laden.':
        paid?'Antwort unklar. Nur „Stand prüfen“ wählen. Es erfolgt kein erneuter Versand.':
        'Stand derzeit unklar. „Stand prüfen“ lädt nur gespeicherte Daten.';
    }
    function focusHere(target){
      target.tabIndex=-1;
      target.focus({preventScroll:true});
      target.scrollIntoView?.({block:'nearest',behavior:'instant'});
    }
    function oxGroup(host,cls){return add(host,'div','','ox-'+cls)}
    function oxMore(host,label){
      const details=add(host,'details','','ox-more');add(details,'summary',label);return details;
    }
    function render(data,stale=false,msg={}){
      body.replaceChildren();
      const r=data.round, ready=r?.status==='done'&&r.lab;
      const notice={accept:'Im Fundus gespeichert.',reject:'Verworfen.',revise:'Neue Fassung geprüft.',release:'Für Remy freigegeben.',withdraw:'Freigabe zurückgezogen.'};
      status.textContent=msg.unconfirmed?'Entscheidung noch nicht bestätigt. Bitte „Stand prüfen“ wählen.':stale?'Der Stand hat sich geändert. Kein weiterer Start.':data.busy?
        'Eine KI-Runde läuft. „Stand prüfen“ lädt den aktuellen Stand.':msg.op==='roundVote'?notice[msg.vote]:
        !r?'Noch keine eigene Runde. Öffne das Studio oder lass Oskar zehn Ideen entwickeln.':
        ({running:'Diese Runde läuft noch.',unknown:'Keine Antwort gesichert. Dieser Auftrag wird nicht erneut versendet.',
          saved:'Antwort gesichert. Die Prüfung ist noch offen.',rejected:'Die Antwort hat die Inhaltsprüfung nicht bestanden.',
          done:ready?'':'Die Ideen sind gespeichert. Die Lernprüfung steht noch aus.'})[r.status]??'Status unbekannt.';
      if(data.priorUnresolved)add(body,'p','Früherer Einmalversuch · Kosten ungeklärt. Die Reservierung bleibt bestehen. Damals wurde keine auswertbare Antwort gespeichert.','ox-warning');
      const nav=oxGroup(body,'row');
      if(r){
        const date=new Date(r.at).toLocaleString('de-DE',{dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Berlin'});
        add(nav,'strong',r.day?'Morgenauswahl vom '+r.day.split('-').reverse().join('.'):'Runde vom '+date);
        if(['saved','rejected'].includes(r.status))
          button(nav,'Antwort erneut prüfen · kostenlos',()=>request({op:'roundRecover',roundId:r.id}),true);
        if(r.status==='done'&&!ready&&!r.day)button(nav,'Kostenlos prüfen',()=>request({op:'roundCheck',roundId:r.id}),true);
        if(r.previous)button(nav,'Vorherige Runde',()=>load(r.previous));
        if(data.latest!==r.id||r.day)button(nav,'Neueste Runde',()=>load());
      }
      if(data.morning&&!r?.day)button(nav,'Morgenauswahl ansehen',()=>request({op:'roundMorning',roundId:data.morning.roundId,day:data.morning.day}),true);
      if(ready)renderLearning(data,r,msg);
      else if(r?.status==='done'){
        const raw=oxMore(body,'Gespeicherte Ideen · '+r.plans.length);
        for(const idea of r.plans){add(raw,'strong',idea.title);add(raw,'p',idea.scene);add(raw,'p',idea.reason)}
      }
      if(r){
        const cost=Number.isSafeInteger(r.cost)?'Rechnerischer Verbrauch '+(r.cost/1000000).toLocaleString('de-DE',{maximumFractionDigits:6})+' USD':
          'Kosten ungeklärt. Die Reservierung bleibt bestehen.';
        const info=oxMore(body,'KI-Runde · '+cost);
        add(info,'p',(r.plans||[]).length+' von 10 angeforderten Ideen nutzbar. '+(r.input??'Unbekannt')+' Eingabetokens · '+(r.output??'unbekannt')+' Ausgabetokens.');
        if(r.day)add(info,'p','Die Morgenauswahl verwendet diese vorhandene Runde ohne neue KI-Anfrage.');
        if(r.lab)add(info,'p',(r.lab.explored??r.lab.count)+' Entwürfe einschließlich lokaler Abwandlungen · '+r.lab.count+' geprüft · '+r.lab.variants+' Varianten insgesamt · '+r.lab.blind+' Gegenproben.');
      }
      const actions=r?oxGroup(body,'row'):nav;
      button(actions,'Studio ohne KI öffnen',openStudio,!r&&!data.morning);
      button(actions,'Prüfläufe und Archiv',openArchive);
      if(!data.busy&&!msg.unconfirmed&&r?.status!=='running')button(actions,'Neue KI-Runde · 0,60 USD reserviert',()=>{
        if(busy||!valid()||dialog)return;
        if(!win.confirm('Zehn neue Ideen kostenpflichtig mit KI entwickeln? 0,60 USD werden reserviert. Der tatsächliche Preis kann abweichen. Frühere Runden bleiben erhalten.'))return;
        request({op:'roundStart',requestId:win.crypto.randomUUID(),version:data.version,confirm:true,oskarScope});
      });
    }
    function renderLearning(data,r,msg){
      const lab=r.lab, cards=lab.cards, byId=new Map(cards.map(c=>[c.id,c]));
      const shortlist=[...new Set(lab.top)].map(id=>byId.get(id)).filter(c=>c&&!c.vote&&!c.score.blocked.length&&c.verdict!=='blocked').slice(0,5);
      const recommended=shortlist.filter(c=>c.verdict==='recommended');
      const other=cards.filter(c=>!shortlist.includes(c));
      const methods=new Map();
      for(const c of cards)if(c.live||(c.canRelease&&c.vote==='accept'&&c.verdict==='recommended'&&!c.score.blocked.length))methods.set(c.tactic||c.id,c);
      const menu=oxGroup(body,'choice');
      add(menu,'strong',shortlist.length?(shortlist.length===1?'Ein Vorschlag':shortlist.length+' Vorschläge')+' von Oskar':'Keine offenen Vorschläge','ox-heading');
      const vote=(idea,value,confirm)=>{
        if(!valid()||busy||dialog||msg.unconfirmed||confirm&&!win.confirm(confirm))return;
        const affected=idea==='top'?recommended:[byId.get(idea)];
        const previous=affected.map(c=>({id:c.id,version:c.version,index:cards.indexOf(c)}));
        request({op:'roundVote',roundId:r.id,revision:lab.revision,idea,vote:value,...(r.day?{day:r.day}:{})},previous);
      };
      if(recommended.length>1&&!msg.unconfirmed)button(menu,'Alle '+recommended.length+' Empfehlungen übernehmen',()=>vote('top','accept',
        recommended.length+' Empfehlungen im Fundus speichern? Eine Freigabe für Remy erfolgt separat.'));
      const layout=oxGroup(body,'layout');
      const list=oxGroup(layout,'list'), article=add(layout,'article','','ox-idea');
      list.setAttribute('role','group');list.setAttribute('aria-label','Oskars Auswahl');
      const links=new Map();
      function choose(c,focus=true){
        for(const [id,b] of links)b.setAttribute('aria-pressed',String(id===c.id));
        article.replaceChildren();
        const label=c.live?'Für Remy aktiv':c.vote==='accept'?'Im Fundus':c.vote==='reject'?'Verworfen':
          c.score.blocked.length||c.verdict==='blocked'?'Gesperrt':c.verdict==='recommended'?'Empfohlen':'Noch prüfen';
        const meta=oxGroup(article,'row');
        add(meta,'strong',label,'ox-flag');
        add(meta,'span',[c.source==='KI'?'KI-Idee':c.source==='Überarbeitung'?'Überarbeitung':'Variation',c.field,c.view,'Fassung '+c.version].filter(Boolean).join(' · '));
        const title=add(article,'h3',c.title);
        add(article,'p',c.scene);
        if(c.transfer){
          const sample=oxMore(article,'Als Schüler ausprobieren');
          sample.classList.add('ox-sample');
          sample.addEventListener('toggle',()=>{
            if(sample.open&&!sample.dataset.playing){sample.dataset.playing='1';playTransfer(sample,c)}
          });
        }
        add(article,'p',c.why||c.reason,'ox-why');
        const actions=oxGroup(article,'row');
        if(!c.vote){
          if(c.verdict==='recommended'&&!c.score.blocked.length)voteAction(actions,c,'accept','Übernehmen',null,true);
          if(c.version<3)voteAction(actions,c,'revise','Weiterentwickeln',c.version===2?'Letzte Überarbeitung mit erneuter Prüfung starten?':null,c.verdict!=='recommended');
          else add(actions,'small','Zwei Überarbeitungen durchgeführt.');
        }
        if(!c.vote&&!c.live)voteAction(actions,c,'reject','Verwerfen',
          'Diese Idee verwerfen? Eine betroffene Freigabe kann dadurch entfallen. Der Verlauf bleibt erhalten.');
        if(!actions.children.length)actions.remove();
        if(!c.vote&&c.verdict==='recommended'&&!c.score.blocked.length)add(article,'p','Übernehmen speichert die Idee im Fundus. Die Freigabe für Remy entscheidest du separat.','ox-sub');
        if(c.vote==='accept'&&!c.live&&!c.canRelease)add(article,'p','Im Fundus gespeichert. Für Remy fehlen noch Bestätigungen aus anderen Situationen oder Fächern.','ox-sub');
        const score=c.score;
        const proof=oxMore(article,'Prüfergebnis · '+(score.total??0)+' von 36 Punkten');
        add(proof,'p',(score.variants??0)+' Varianten · '+(score.blind??0)+' Gegenproben · '+(score.lenses||[]).join(', '));
        for(const reason of score.blocked)add(proof,'p',reason,'ox-warning');
        for(const reason of score.open||[])add(proof,'p',reason,'ox-sub');
        for(const k of score.criteria||[]){
          const row=oxGroup(proof,'criterion');add(row,'strong',k.name);add(row,'b',k.score+' / 3');add(row,'span',k.reason);
        }
        if(c.transfer){add(proof,'strong','Übertragung');add(proof,'p',c.transfer.method);add(proof,'p',c.transfer.limit)}
        if(focus)focusHere(title);
      }
      function voteAction(host,card,v,label,question,main=false){
        const b=button(host,label,()=>vote(card.id,v,question),main);
        b.dataset.vote=v;if(msg.unconfirmed)b.disabled=true;return b;
      }
      function link(parent,c){
        const b=button(parent,'',()=>choose(c));
        b.className='ox-select';
        add(b,'span',[c.field,c.lens].filter(Boolean).join(' · '));add(b,'strong',c.title);
        links.set(c.id,b);
      }
      for(const c of shortlist)link(list,c);
      const revised=msg.vote==='revise'?(byId.get(msg.idea)||cards[msg.selectionIndex]):null;
      const first=revised||shortlist[0];
      if(!shortlist.length)layout.classList.add('ox-single');
      if(methods.size){
        const shelf=add(body,'section','','ox-methods');
        add(shelf,'h3','Methoden für Remy');
        for(const c of methods.values()){
          const row=oxGroup(shelf,'row');
          const name=button(row,c.tactic||c.title,()=>choose(c));name.className='ox-name';
          add(row,'span',c.live?'Aktiv':'Bereit zur Freigabe');
          voteAction(row,c,c.live?'withdraw':'release',c.live?'Zurückziehen':'Für Remy freigeben',c.live?
            'Diese Methode für künftige Remy-Entwürfe zurückziehen?':'Diese Methode für passende Staging-Entwürfe freigeben?',!c.live);
        }
      }
      if(other.length){
        const more=oxMore(body,'Weitere Ideen und Entscheidungen · '+other.length);
        const grid=oxGroup(more,'others');
        for(const c of other)link(grid,c);
      }
      if(first)choose(first,msg.op==='roundVote');
      else{
        const heading=add(article,'h3',other.some(c=>!c.vote)?'Keine weitere Empfehlung':'Auswahl abgeschlossen');
        add(article,'p','Du kannst die übrigen Entwürfe und deine Entscheidungen weiterhin ansehen.');
        if(msg.op==='roundVote')focusHere(heading);
      }
      const m=data.memory||{};
      const memory=oxMore(body,'Was Oskar gelernt hat · '+(m.active??0)+' Methoden für Remy aktiv');
      add(memory,'p','Gespeicherte Entscheidungen · '+(m.accepted??0)+' übernommen · '+(m.refined??0)+' weiterentwickelt · '+(m.rejected??0)+' verworfen');
      if(m.next){add(memory,'strong','Nächste Prüfung');add(memory,'p',m.next)}
      for(const lesson of m.lessons||[])add(memory,'p',lesson);
    }
