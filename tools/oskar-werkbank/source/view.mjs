// Public module. Pass only the host snapshot and a revision-checked command port.
export function mount(root,initial,send){
  const doc=root.ownerDocument;
  let snapshot=initial,pending=false;
  function draw(focus,error=''){
    const s=snapshot,a=s.answer;
    const ids='ABCDE',controls=new Map();
    const verdict=['widerlegt','noch offen','belegt'];
    const add=(parent,tag,text='')=>{
      const el=doc.createElement(tag);
      el.textContent=text;
      parent.append(el);
      return el;
    };
    root.replaceChildren();
    const heading=add(root,'h2','Mindestens '+s.target+' Ja-Stimmen?');
    heading.tabIndex=-1;
    const p=text=>add(root,'p',text);
    const total=s.sizes.reduce((x,y)=>x+y);
    p('Die Schülerzeitung behauptet das nach einer Abstimmung. Jede Person gehört zu genau einer Gruppe und stimmt einmal ab. Pro Gruppe gibt es eine einzige Zählliste.');
    p('Gruppengrößen · '+s.sizes.map((n,i)=>ids[i]+' '+n).join(' · '));
    p('Rechnung der Schülerzeitung');
    const list=add(root,'ol');
    s.reports.forEach(({group,votes,total},i)=>{
      const line=add(list,'li','Laut Liste '+ids[group]+' kommen '+votes+' Ja-Stimmen dazu. Zwischenstand '+total+'.');
      if(a.cut===i)line.append(' (von dir gestrichen)');
    });
    function bind(el,key){
      controls.set(key,el);
      el.style.cssText='font:inherit;min-height:48px;min-width:52px;max-width:100%;margin:4px 0;display:block';
      el.dataset.key=key;
      return async value=>{
        if(pending||snapshot!==s)return;
        pending=true;
        for(const c of controls.values())c.disabled=true;
        try{
          snapshot=await send(s.revision,{key,value});
          draw(key);
        }catch(e){
          draw(key,e instanceof RangeError?e.message:'Speichern unklar. Öffne den Versuch erneut.');
        }finally{pending=false}
      };
    }
    function button(text,key){
      const el=add(root,'button',text);
      el.type='button';
      const act=bind(el,key);
      el.onclick=()=>act(true);
      return el;
    }
    function select(text,key,choices){
      const label=add(root,'label',text);
      label.style.cssText='display:block';
      const el=add(label,'select');
      const act=bind(el,key);
      add(el,'option','–').value='';
      for(const [i,title] of choices)add(el,'option',title).value=String(i);
      el.value=a[key]===null?'':String(a[key]);
      el.onchange=()=>act(el.value===''?null:Number(el.value));
    }
    const numbers=()=>Array.from({length:total+1},(_,i)=>[i,String(i)]);
    function range(keys){
      select('Wie wenige Ja-Stimmen sind möglich?',keys[0],numbers());
      select('Wie viele höchstens?',keys[1],numbers());
      select('Damit ist die Meldung …',keys[2],verdict.entries());
    }
    if(!a.confirm){
      p('Die Zahlen auf den einzelnen Listen stimmen. Welche fehlende Liste könnte die Meldung widerlegen? Du darfst nur eine öffnen.');
      select('Welche Liste prüfst du?','request',[...ids].map((id,i)=>[i,id]).filter(([i])=>!s.reports.some(row=>row.group===i)));
      if(a.request!==null){
        select('Angenommen, Liste '+ids[a.request]+' meldet 0 Ja-Stimmen. Wie viele wären dann insgesamt höchstens möglich?','zero',numbers());
        button('Anfrage endgültig senden','confirm');
      }
    }else{
      p('Deine Anfrage · Liste '+ids[a.request]+' meldet '+s.reply+' Ja-Stimmen.');
      if(!a.seal){
        p('Streiche den ersten falschen Schritt. Rechne mit allen gültigen Listen neu. Auf fehlenden Listen sind alle Zahlen von 0 bis zur Gruppengröße möglich.');
        select('Schritt streichen','cut',s.reports.map((_,i)=>[i,'Schritt '+(i+1)]));
        range(['low','high','result']);
        button('Auswertung festhalten und weiter','seal');
      }else{
        p('Deine bisherige Spanne · '+a.low+' bis '+a.high+' ('+verdict[a.result]+')');
        p('Liste '+ids[s.withdraw]+' wurde zurückgezogen. Alle Angaben daraus sind jetzt unbekannt. Die Gruppengröße bleibt gleich. Prüfe die Meldung erneut.');
        range(['min','max','next']);
      }
    }
    button('Rückgängig','undo').disabled=!s.canUndo;
    const notice=p(error);
    notice.setAttribute('role','alert');
    if(focus)(controls.get(focus)??heading).focus();
  }
  draw();
}
