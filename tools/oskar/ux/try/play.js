    // Admin-only rehearsal. The answer remains in the admin response and is
    // never used to construct input choices, validate a guess or grade work.
    function playTransfer(host,card) {
      const t=card?.transfer;
      if(!t?.question||!t.material||!t.answer)return;
      const kind=card.kind, material=String(t.material), doc=host.ownerDocument;
      const root=add(host,'section','','ox-play');
      root.setAttribute('aria-label','Aufgabe ausprobieren');
      add(root,'strong',t.question,'ox-play-question');
      const lines=material.split(/\r?\n/);
      const tableLines=lines.filter(line=>line.includes(' | ')).map(line=>line.split(' | ').map(s=>s.trim()));
      const [heads=[],...rows]=tableLines;
      const hasTable=rows.length>0&&heads.length>1&&tableLines.every(row=>row.length===heads.length);
      const names=hasTable?rows.map(row=>row[0]):[];
      if(hasTable){
        const note=lines.filter(line=>!line.includes(' | ')).join('\n');
        if(note)add(root,'p',note,'ox-play-material');
        const wrap=add(root,'div','','ox-play-table');
        wrap.tabIndex=0;
        wrap.setAttribute('role','region');
        wrap.setAttribute('aria-label','Aufgabendaten');
        const table=add(wrap,'table');
        const head=add(add(table,'thead'),'tr');
        for(const label of heads)add(head,'th',label).scope='col';
        const tbody=add(table,'tbody');
        for(const [name,...values] of rows){
          const tr=add(tbody,'tr');
          add(tr,'th',name).scope='row';
          for(const cell of values)add(tr,'td',cell);
        }
      }else if(kind==='rhythm'&&/Startsignal: ([●–](?: [●–]){7})\./.test(material)){
        const signal=material.match(/Startsignal: ([●–](?: [●–]){7})\./)[1].split(' ');
        add(root,'p',material.replace(/Startsignal: [●– ]+\. /,''),'ox-play-material');
        const beats=add(root,'div','','ox-play-beats');
        beats.setAttribute('role','img');
        beats.setAttribute('aria-label','Startsignal an den Positionen '+signal.flatMap((s,i)=>s==='●'?[i+1]:[]).join(', '));
        for(const [i,s] of signal.entries()){
          const beat=add(beats,'span',s);
          add(beat,'small',String(i+1));
        }
      }else add(root,'p',material,'ox-play-material');
      const area=add(root,'div','','ox-play-area');
      function begin(reset=false){
        area.replaceChildren();
        const fields=add(area,'div','','ox-play-fields');
        const send=button(area,'Antwort vergleichen',finish,true);
        send.disabled=true;
        const chosen=[],numeric=[];
        let order,control,done=false;
        const unique=list=>list.length&&list.every(Boolean)&&new Set(list).size===list.length;
        function numbers(labels){
          const line=add(fields,'div','','ox-play-numbers');
          for(const name of labels){
            const label=add(line,'label',name);
            const el=add(label,'input');
            el.type='text';
            el.inputMode='decimal';
            el.autocomplete='off';
            el.maxLength=32;
            el.addEventListener('input',refresh);
            numeric.push(el);
          }
        }
        // Selection is checked for structural completeness only. A route may
        // include an unavailable link. No scoring is inferred from the choices.
        function choices(labels,prompt,max,ordered=false,endpoints=[]){
          const set=add(fields,'fieldset');
          add(set,'legend',prompt);
          const tiles=add(set,'div','','ox-play-tiles'+(kind==='rhythm'?' ox-play-ticks':''));
          const controls=labels.map(value=>{
            const el=button(tiles,value,()=>{
              const index=chosen.indexOf(value);
              if(index>=0)chosen.splice(index,1);
              else{
                if(chosen.length===max)chosen.shift();
                chosen.push(value);
              }
              controls.forEach((tile,i)=>{
                const pos=chosen.indexOf(labels[i]);
                tile.setAttribute('aria-pressed',String(pos>=0));
                if(ordered)tile.setAttribute('aria-label',labels[i]+(pos<0?'':', Platz '+(pos+1+(endpoints.length?1:0))));
              });
              refresh();
            });
            el.setAttribute('aria-pressed','false');
            return el;
          });
          order=add(fields,'output','','ox-play-order');
          order.setAttribute('aria-live','polite');
          return ()=>endpoints.length?[endpoints[0],...chosen,endpoints[1]].join(' → '):
            ordered?chosen.join(' → '):kind==='rhythm'?chosen.slice().sort().join(' · '):chosen.join(' + ');
        }
        function setup(){
          if(kind==='rhythm'&&root.querySelector('.ox-play-beats')){
            const result=choices(['1','2','3','4','5','6','7','8'],'Markiere die Zeitstempel des neuen Signals.',8);
            return ()=>chosen.length?result():'';
          }
          if(kind==='witness'||kind==='cipher'){
            const values=kind==='witness'
              ?lines[0].match(/^Ereignisse: (.+)\.$/)?.[1].split(', ')
              :material.match(/^Start: (.+)\. Befehle nacheinander:/)?.[1].split(' → ');
            if(values?.length===4&&unique(values)){
              const result=choices(values,'Tippe alle vier Karten in der gewünschten Reihenfolge an. Erneutes Tippen entfernt eine Karte.',4,true);
              return ()=>chosen.length===4?result():'';
            }
          }
          if(kind==='route'){
            const ends=material.match(/\. Start: (.+)\. Ziel: (.+)\.$/);
            const links=lines.map(line=>line.match(/^(.+?) ↔ (.+?): \d+ ms/));
            if(ends&&links.every(Boolean)){
              const stations=Array.from(new Set(links.flatMap(link=>[link[1],link[2]])));
              const inner=stations.filter(s=>s!==ends[1]&&s!==ends[2]);
              if(inner.length&&stations.includes(ends[1])&&stations.includes(ends[2])){
                const result=choices(inner,'Wähle die Zwischenstationen in Reihenfolge. Für eine direkte Verbindung lässt du die Auswahl leer.',inner.length,true,ends.slice(1));
                numbers(['Gesamtzeit in ms']);
                return ([value])=>result()+' ('+value+' ms)';
              }
            }
          }
          if(kind==='mix'&&unique(names)&&names.length>=2){
            const result=choices(names,'Wähle zwei Maßnahmen.',2);
            return ()=>chosen.length===2?result():'';
          }
          if(kind==='habitat'&&unique(names)){
            const result=choices(names,'Wähle eine Station.',1);
            return ()=>result();
          }
          if(kind==='fair'&&unique(names)){
            choices(names,'Wähle ein Projekt.',1);
            numbers(['Höhe in Punkten']);
            return ([value])=>chosen.length?chosen[0]+' – '+value+' Punkte':'';
          }
          if(kind==='atoms'){
            numbers(['Ganze Bausätze','Übrige Teile A','Übrige Teile B']);
            return ([n,a,b])=>n+' Bausätze; Rest '+a+' A und '+b+' B';
          }
          const unit=kind==='data'&&heads.length===2?heads[1]:kind==='system'&&hasTable?
             lines[0].match(/^Startbestand: \d+ (.+)\.$/)?.[1]:kind==='lever'?'m':'';
          if(unit){
            const label=kind==='lever'?'Abstand x':kind==='system'?'Endbestand':'Spannweite';
            numbers([label+' in '+unit]);
            return ([value])=>value+' '+unit;
          }
          const label=add(fields,'label','Deine Antwort');
          const input=add(label,'textarea');
          input.rows=3;
          input.maxLength=1200;
          input.autocomplete='off';
          input.addEventListener('input',refresh);
          return ()=>input.value.trim();
        }
        function response(){
          const values=numeric.map(el=>el.value.trim());
          if(!values.every(s=>/^[+\-−]?(?:\d+(?:[,.]\d+)?|[,.]\d+)$/.test(s)))return '';
          return control(values);
        }
        function refresh(){
          send.disabled=done||!response();
          if(order){
            const chain=kind==='route'?material.match(/\. Start: (.+)\. Ziel: (.+)\.$/):null;
            order.textContent=chain?[chain[1],...chosen,chain[2]].join(' → '):chosen.length?
              kind==='rhythm'?chosen.slice().sort().join(' · '):chosen.join(kind==='mix'?' + ':' → '):'Noch keine Auswahl';
          }
        }
        function finish(){
          const answer=response();
          if(done||!answer||!area.contains(send))return;
          done=true;
          const result=doc.createElement('div');
          result.className='ox-play-result';
          result.tabIndex=-1;
          result.setAttribute('role','group');
          result.setAttribute('aria-label','Vergleiche deine Antwort mit der Lehrerlösung');
          add(result,'strong','Deine Antwort');
          add(result,'p',answer);
          add(result,'strong','Lehrerlösung');
          add(result,'p',String(t.answer).replace(/^Lehrkraftlösung:\s*/,''));
          if(t.method||t.limit){
            const context=add(result,'details');
            add(context,'summary','Was prüft diese Aufgabe?');
            if(t.method)add(context,'p',t.method);
            if(t.limit)add(context,'p',t.limit);
          }
          button(result,'Neu versuchen',()=>begin(true));
          area.replaceChildren(result);
          result.focus();
        }
        control=setup();
        refresh();
        if(reset)fields.querySelector('input,button,textarea')?.focus();
      }
      begin();
      return root;
    }
