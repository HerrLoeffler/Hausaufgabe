// Private Staging-Vorschau. Die zwei öffentlichen Modellvorhersagen sind Rechenhilfen.
// Der Server liefert die Beobachtung und die Punkte. Keine Lösung im Browser.
// Nur Übung. Für benotete Abgaben vor dem ersten Messwert den Versuch und
// Vorhersagen verbindlich an die Abgabe binden. Hier ist erneutes Messen erlaubt.
const styles = `
.oxlab{--ink:#172a48;--sub:#43586e;--line:#cbd9df;--sea:#00695a;--cloud:#f2f6fa;--indigo:#3856a0;color:var(--ink);font:400 16px/1.45 system-ui,sans-serif;max-width:740px;margin:12px auto;padding:clamp(10px,3vw,24px);background:#fff;border:1px solid var(--line);border-radius:20px;box-shadow:0 6px 20px #142b4508;overflow-wrap:anywhere;box-sizing:border-box}
.oxlab [hidden]{display:none!important}
.oxlab .ox-teacher{display:grid;gap:12px;padding-bottom:15px;margin-bottom:16px;border-bottom:1px solid var(--line)}
.oxlab .ox-teacher .ox-panel{gap:14px}
.oxlab .ox-teacher .ox-label{font-size:14px}
.oxlab .ox-teacher button{font-size:14px}
.oxlab .ox-teacher .ox-label :is(input,select){min-width:0;width:100%;text-align:left;font-size:16px;font-weight:450}
.oxlab .ox-teacher button[data-lab=edit]{color:var(--sea);border-color:var(--sea)}
.oxlab *{min-width:0;box-sizing:border-box}
.oxlab h2,.oxlab h3,.oxlab p{margin:0;color:inherit;font:inherit;letter-spacing:normal}
.oxlab h2{font-size:clamp(20px,4vw,25px);font-weight:770;line-height:1.2}
.oxlab h3{font-size:17px;font-weight:720}
.oxlab .ox-note{font-size:14px;color:var(--sub)}
.oxlab .ox-row,.oxlab .ox-flex,.oxlab .ox-header{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.oxlab .ox-row,.oxlab .ox-header{justify-content:space-between}
.oxlab .ox-header{border-bottom:1px solid var(--line);padding-bottom:12px;margin-bottom:16px}
.oxlab .ox-header strong{font-size:14px;color:var(--sea)}
.oxlab .ox-panel,.oxlab .ox-part,.oxlab .ox-body{display:grid;gap:12px}
.oxlab .ox-part{border-top:1px solid var(--line);padding-top:14px}
.oxlab .ox-panel{gap:7px;padding:12px 14px;border:1px solid var(--line);border-radius:14px;background:var(--cloud)}
.oxlab .ox-important{font-weight:750;color:var(--ink);font-size:18px;font-variant-numeric:tabular-nums}
.oxlab button,.oxlab select,.oxlab input{font:inherit;letter-spacing:normal;text-transform:none;color:var(--ink);background:#fff;cursor:pointer;border:1px solid #97aabd;border-radius:10px;padding:8px 12px;min-height:44px;min-width:44px;height:auto;width:auto;margin:0;box-shadow:none;white-space:normal;line-height:1.25;touch-action:manipulation;text-align:center;transition:none}
.oxlab button{font-weight:650}
.oxlab select{font-size:15px;text-align:left;max-width:100%;padding-right:7px;appearance:auto}
.oxlab button:disabled,.oxlab select:disabled{opacity:.55;cursor:default}
.oxlab button:enabled:hover{border-color:var(--sea);box-shadow:inset 0 0 0 1px var(--sea)}
.oxlab :is(input,select,button):focus-visible{outline:3px solid #1c64c2;outline-offset:3px}
.oxlab [tabindex="-1"]:focus{outline:none}
.oxlab button.ox-main,.oxlab button[aria-pressed=true]{color:white;background:var(--sea);border-color:var(--sea)}
.oxlab button[aria-pressed=true]{box-shadow:inset 0 0 0 2px #fff,inset 0 0 0 4px var(--sea)}
.oxlab .ox-main{width:100%;min-height:48px}
.oxlab .ox-scale{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:5px}
.oxlab .ox-scale button{padding:7px 0;min-width:0}
.oxlab .ox-pair{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,165px),1fr));gap:8px}
.oxlab .ox-pair button{width:100%}
.oxlab .ox-base{background:#e8f6f1;border-radius:12px;padding:12px 14px;display:grid;gap:2px}
.oxlab .ox-base strong{font-size:20px;color:#08574c;font-variant-numeric:tabular-nums}
.oxlab .ox-step{font-size:14px;background:#e4ebfa;color:#284987;border-radius:7px;padding:4px 8px;font-weight:660}
.oxlab .ox-observation{display:grid;gap:7px;grid-template-columns:minmax(74px,auto) minmax(52px,1fr) auto;align-items:center;font-size:15px;font-variant-numeric:tabular-nums}
.oxlab .ox-observation svg{width:100%;height:21px;display:block}
.oxlab .ox-observation b{text-align:right;font-size:17px}
.oxlab .ox-observation .ox-measured{color:#065e51;font-weight:750}
.oxlab .ox-label{display:grid;gap:6px;font-weight:650}
.oxlab .ox-label input{width:100%;text-align:left;cursor:text}
.oxlab .ox-status:not(:empty){font-size:15px;background:#fff2d6;color:#633f00;padding:12px;margin-top:12px;border-radius:12px}
.oxlab .ox-status[data-scored]:not(:empty){background:#e8f6f1;color:#07534a;font-size:19px;font-weight:750}
.oxlab .ox-fill{display:grid;grid-template-columns:minmax(80px,145px) minmax(0,1fr);align-items:center;gap:14px}
.oxlab .ox-scale-view{display:block;width:100%;max-width:145px;margin:auto;height:auto}
.oxlab .ox-controller{display:grid;gap:9px}
.oxlab .ox-controller h3{line-height:1.28}
.oxlab .ox-range{display:block;min-width:0;width:100%;accent-color:var(--sea);min-height:44px;padding:0;border:0;background:transparent;appearance:auto}
.oxlab .ox-number{display:grid;grid-template-columns:44px minmax(60px,1fr) 44px;gap:6px;max-width:320px}
.oxlab .ox-number button{font-size:21px;padding:5px}
.oxlab .ox-number input{width:100%;padding:5px;font-weight:700;appearance:textfield;-moz-appearance:textfield;font-variant-numeric:tabular-nums}
.oxlab .ox-number input::-webkit-inner-spin-button,.oxlab .ox-number input::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}
.oxlab .ox-report{display:grid;gap:6px}
.oxlab .ox-report .ox-row{font-size:15px}
.oxlab .ox-report .ox-row b{font-size:17px;font-variant-numeric:tabular-nums}
.oxlab .ox-container{container-type:inline-size}
@container(max-width:325px){.oxlab .ox-fill{gap:7px;grid-template-columns:90px minmax(0,1fr)}.oxlab .ox-number{gap:2px}}
@container(max-width:252px){.oxlab .ox-fill{grid-template-columns:1fr}.oxlab .ox-scale-view{max-width:110px}}
@media(max-width:410px){.oxlab{padding:10px}.oxlab .ox-panel{padding:10px 8px}.oxlab .ox-header{gap:6px}.oxlab .ox-row{gap:5px}.oxlab .ox-scale{gap:4px}.oxlab .ox-flex{gap:5px}.oxlab .ox-flex button{padding:7px}}
`;

const inRange=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max;
const label=s=>typeof s==='string'&&s.trim()&&s.length<=60;
const signed=n=>n>0?'+'+n:String(n).replace('-','−');
const axes=['x','y'];
function delayView(t){
  if(t?.kind!=='delay'||!label(t.station)||!label(t.unit)||!inRange(t.step,1,10000)||!inRange(t.boost,2,10)||
    !Array.isArray(t.range)||t.range.length!==2||t.range[0]!==0||t.range[1]!==40)return false;
  const quantity=(n,limit)=>inRange(n,0,limit*t.step)&&n%t.step===0;
  return quantity(t.calibration?.stop,40)&&quantity(t.calibration?.end,44)&&t.calibration.end>t.calibration.stop&&
    quantity(t.goal,44)&&quantity(t.secondGoal,80);
}
function viewable(t){
  return t&&label(t.measure)&&Array.isArray(t.range)&&t.range.length===2&&t.range[0]===0&&t.range[1]===4&&
    inRange(t.start?.value,30,90)&&Array.isArray(t.models)&&t.models.length===2&&axes.every(k=>
      label(t[k])&&inRange(t.start[k],1,3)&&inRange(t.transfer?.[k],0,4)&&t.models.every(m=>inRange(m?.[k],-4,4)));
}

export async function mountExperiment(root, api){
  const doc=root.ownerDocument;
  function add(parent,tag,text='',cls=''){
    const el=doc.createElement(tag);if(cls)el.className=cls;
    el.textContent=text;parent.appendChild(el);return el;
  }
  const group=(parent,cls)=>add(parent,'div','',cls);
  const note=(parent,text)=>add(parent,'p',text,'ox-note');
  function button(parent,title,action,key,cls=''){
    const b=add(parent,'button',title,cls);
    b.type='button'; b.dataset.lab=key;
    b.addEventListener('click',()=>{if(!busy&&alive())action()});
    return b;
  }
  function focus(el){el.tabIndex=-1;el.focus()}
  function track(parent,value,primary){
    // All three rows use the same public start and the same range.
    const delta=value-task.start.value;
    const accent=primary?'#00695a':'#3856a0';
    function shape(tag,attrs,owner){
      const el=doc.createElementNS('http://www.w3.org/2000/svg',tag);
      for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));
      owner.appendChild(el);return el;
    }
    const svg=shape('svg',{viewBox:'0 0 210 22',preserveAspectRatio:'none','aria-hidden':'true'},parent);
    const x=105+delta*8;
    shape('rect',{x:0,y:8,width:210,height:6,rx:3,fill:'#dce4ec'},svg);
    shape('rect',{x:Math.min(x,105),y:8,width:Math.abs(delta*8),height:6,rx:3,fill:accent},svg);
    shape('path',{d:'M105 1V21',stroke:'#516575','stroke-width':2},svg);
    shape('rect',{x:x-3,y:3,width:6,height:16,rx:3,fill:accent},svg);
  }
  const box=doc.createElement('section');
  box.className='oxlab';box.setAttribute('aria-label','Zwei Modelle im Versuch');
  root.replaceChildren(box);
  const alive=()=>box.parentNode===root;
  add(box,'style',styles);
  const head=group(box,'ox-header');
  add(head,'strong','Modellversuch');
  const nav=group(head,'ox-flex');
  const prev=button(nav,'‹',()=>open((seed+19)%20),'prev');
  prev.setAttribute('aria-label','Vorherige Variante');
  const select=add(nav,'select');
  select.setAttribute('aria-label','Variante wählen');
  for(let i=0;i<20;i++)add(select,'option',(i+1)+' von 20').value=String(i);
  const next=button(nav,'›',()=>open((seed+1)%20),'next');
  next.setAttribute('aria-label','Nächste Variante');
  select.addEventListener('change',()=>{if(!busy&&alive())open(Number(select.value))});
  const teacher=group(box,'ox-teacher');teacher.hidden=true;
  const body=group(box,'ox-body');
  const status=add(box,'div','','ox-status');
  status.setAttribute('role','status');status.setAttribute('aria-live','polite');
  let task=null,seed=0,busy=false,version=0,revision=null;
  function say(message='',scored=false){
    status.textContent=message;
    if(scored)status.dataset.scored='true';else delete status.dataset.scored;
  }
  function lock(value){
    busy=value;
    box.setAttribute('aria-busy',String(value));
    for(const field of box.querySelectorAll('button,select,input')){
      if(value&&!field.disabled){field.dataset.wait='';field.disabled=true}
      if(!value&&field.hasAttribute('data-wait')){field.removeAttribute('data-wait');field.disabled=false}
    }
  }
  async function request(op,actions,accept){
    const stamp=++version;
    lock(true);
    say(({edit:'Aufgabe wird geladen …',save:'Änderung wird geprüft …',undo:'Änderung wird zurückgenommen …',open:'Variante wird geladen …',measure:'Messung läuft …',score:'Antwort wird geprüft …'})[op]);
    try{
      const payload={op,seed,actions};
      if(revision!==null&&['open','measure','score'].includes(op))payload.version=revision;
      const data=await api(payload);
      if(!alive()||stamp!==version)return;
      lock(false);say();
      if(['edit','save','undo'].includes(op)&&typeof data?.error==='string'){
        say(data.error.slice(0,240)||'Die Änderung wurde nicht übernommen.');return;
      }
      if(['measure','score'].includes(op)&&Number.isSafeInteger(data?.version)&&data.version!==revision)throw Error();
      accept(data);
    }catch{
      if(!alive()||stamp!==version)return;
      lock(false);
      if(op==='open'){
        revision=null;body.replaceChildren();
        button(body,'Erneut laden',()=>open(seed),'reload');
        say('Diese Variante konnte nicht geladen werden. Versuche es erneut oder wähle eine andere.');
      }else if(['edit','save','undo'].includes(op)){
        say('Stand nicht bestätigt. Lade die Aufgabe erneut, bevor du Änderungen übernimmst.');
        teacher.querySelectorAll('button').forEach(b=>{b.disabled=true});
        button(teacher,'Stand neu laden',()=>{revision=null;open(seed)},'reloadEdit');
      }else say(op==='measure'?'Die Messung ist noch offen. Du kannst sie erneut anfordern.':'Die Prüfung ist noch offen. Deine Eingaben bleiben erhalten.');
    }
  }
  function teacherView(){
    teacher.replaceChildren();
    teacher.hidden=revision===null;
    nav.hidden=false;body.hidden=false;
    if(teacher.hidden)return;
    const bar=group(teacher,'ox-row');
    note(bar,'Lehrkraft · Fassung '+revision);
    const toggle=button(bar,'Aufgabe ändern',()=>{
      const previous=status.textContent,scored=status.dataset.scored==='true';
      request('edit',[],data=>{
        checkEdit(data);
        editForm(data,()=>say(previous,scored));
      });
    },'edit');
    toggle.setAttribute('aria-expanded','false');
    add(teacher,'div','Schülerprobe · ohne Benotung','ox-note');
  }
  function checkEdit(data){
    if(!Number.isSafeInteger(data?.version)||data.version<0||!data.recipe||
      data.route!==(task.kind==='delay'?'delay':'experiment')||typeof data.canUndo!=='boolean')throw Error();
  }
  function editForm(data,restoreStatus){
    teacher.replaceChildren();
    body.hidden=true;nav.hidden=true;
    const form=group(teacher,'ox-panel');
    const header=group(form,'ox-row');
    const heading=add(header,'h3','Aufgabe ändern');
    button(header,'Schließen',()=>{
      if(data.version!==revision){revision=data.version;open(seed);return}
      teacherView();restoreStatus();teacher.querySelector('button').focus();
    },'cancelEdit');
    note(form,'Lehrkraft · Fassung '+data.version+'. Die Übernahme startet die Probe ohne bisherige Antworten neu.');
    const tabs=group(form,'ox-pair');
    const direct=button(tabs,'Werte ändern',()=>switchTo(false),'directMode');
    const shortcut=button(tabs,'Änderungswunsch',()=>switchTo(true),'wishMode');
    const manual=group(form,'ox-body'),command=group(form,'ox-body');
    function switchTo(wish){
      direct.setAttribute('aria-pressed',String(!wish));shortcut.setAttribute('aria-pressed',String(wish));
      manual.hidden=wish;command.hidden=!wish;say();
    }
    const fields=[];
    function addField(parent,key,caption,options,min,max){
      const wrap=add(parent,'label',caption,'ox-label');
      const el=add(wrap,options?'select':'input');el.dataset.field=key;
      if(options){
        for(const value of options)add(el,'option',String(value)).value=String(value);
      }else if(min!=null){
        el.type='number';el.min=String(min);el.max=String(max);el.step='1';
      }else{
        el.type='text';el.maxLength=key==='station'?30:35;
      }
      el.value=String(data.recipe[key]);el.required=true;el.autocomplete='off';
      fields.push([key,el,typeof data.recipe[key]==='number']);
      return el;
    }
    const delay=data.route==='delay';
    if(delay){
      addField(manual,'station','Name des Spenders');
      const row=group(manual,'ox-pair');
      addField(row,'unit','Einheit',['ml','g']);
      const step=addField(row,'step','Menge pro Schritt',[5,10,20]);
      const row2=group(manual,'ox-pair');
      const lag=addField(row2,'lag','Nachlauf in Schritten',[2,3,4]);
      const boost=addField(row2,'boost','Faktor im zweiten Versuch',[2,3]);
      const explanation=note(manual,'');
      function preview(){
        const amount=Number(step.value)*Number(lag.value);
        explanation.textContent='Zusätzliche Menge nach dem Stopp · zuerst '+amount+' '+row.querySelector('select').value+
          ', dann '+amount*Number(boost.value)+' '+row.querySelector('select').value+'.';
      }
      manual.addEventListener('change',preview);preview();
    }else{
      const names=group(manual,'ox-pair');
      addField(names,'x','Erster Regler');addField(names,'y','Zweiter Regler');
      const row=group(manual,'ox-pair');
      addField(row,'measure','Messgröße mit Einheit');addField(row,'baseline','Startwert (30 bis 90)',null,30,90);
      note(manual,'Änderung pro Stufe von −4 bis +4. Bei einem Regler müssen A und B verschieden sein. Beim anderen müssen beide dieselbe Wirkung ungleich null haben.');
      for(const [k,name] of [['x','Erster Regler'],['y','Zweiter Regler']]){
        const line=group(manual,'ox-pair');
        for(const model of ['A','B'])addField(line,k+model,name+' · Modell '+model,null,-4,4);
      }
    }
    function commit(op,changes){
      request(op,[{version:data.version,...changes}],answer=>{
        checkEdit(answer);
        revision=answer.version;
        open(seed,(op==='undo'?'Änderung zurückgenommen.':'Änderung übernommen.')+' Fassung '+revision+' ist geöffnet.');
      });
    }
    button(manual,'Prüfen und übernehmen',()=>{
      const recipe={};
      for(const [key,field,numeric] of fields){
        if(!field.value.trim()||!field.validity.valid){
          say('Prüfe den markierten Wert. Deine Änderungen wurden noch nicht übernommen.');field.focus();field.reportValidity();return;
        }
        recipe[key]=numeric?Number(field.value):field.value.trim();
      }
      commit('save',{recipe});
    },'save','ox-main');
    note(command,'Feste Regeln ohne KI. Wähle einen der Vorschläge oder gib einen passenden Befehl ein.');
    const wishes=group(command,'ox-flex');
    const wish=add(add(command,'label','Änderungswunsch','ox-label'),'input');
    wish.dataset.lab='wish';wish.type='text';wish.maxLength=90;wish.autocomplete='off';
    const examples=['Mach es einfacher','Andere Zahlen',delay?'Erhöhe den Nachlauf':'Setze den Startwert auf 50'];
    examples.forEach((value,i)=>button(wishes,value,()=>{wish.value=value;wish.focus();say()},'example'+i));
    button(command,'Wunsch prüfen und übernehmen',()=>{
      if(!wish.value.trim()){say('Gib zuerst einen Wunsch ein.');wish.focus();return}
      commit('save',{wish:wish.value.trim()});
    },'applyWish','ox-main');
    if(data.canUndo)button(form,'Letzte Änderung zurücknehmen',()=>commit('undo',{}),'undo');
    switchTo(false);focus(heading);
  }
  async function open(id,notice=''){
    if(!inRange(id,0,19))return;
    seed=id;select.value=String(id);task=null;body.replaceChildren();teacher.hidden=true;teacher.replaceChildren();body.hidden=false;nav.hidden=false;
    await request('open',[],data=>{
      if(!(data?.kind==='delay'?delayView(data):viewable(data)))throw Error();
      if(revision!==null&&data.version!==revision)throw Error();
      revision=Number.isSafeInteger(data.version)&&data.version>=0?data.version:null;
      task=data;setup();teacherView();if(notice)say(notice,true);
    });
  }
  function setup(){
    body.replaceChildren();say();
    box.setAttribute('aria-label',task.kind==='delay'?'Abschaltpunkt und Nachlauf':'Zwei Modelle im Versuch');
    if(task.kind==='delay')return delay();
    add(body,'h2','Welches Modell passt?');
    add(body,'p','Verändere einen Regler so, dass die beiden Modelle unterschiedliche Werte vorhersagen. Miss dann einmal.');
    const start=group(body,'ox-base');
    add(start,'span','Startwert für beide Modelle');
    add(start,'strong',task.measure+' · '+task.start.value);
    note(body,'A und B zeigen die Änderung pro Stufe nach oben. Nach unten kehrt sich das Vorzeichen um.');
    const options={};
    const values={x:task.start.x,y:task.start.y};
    function choose(axis,n){
      for(const k of axes){
        values[k]=axis===k?n:task.start[k];
        options[k].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===values[k])));
      }
      const changed=axes.find(k=>values[k]!==task.start[k]);
      measure.disabled=!changed;
      summary.textContent=changed?task[changed]+' · '+task.start[changed]+' → '+values[changed]:'Wähle eine andere Stufe.';
      say();
    }
    for(const k of axes){
      const area=group(body,'ox-panel'),row=group(area,'ox-row');
      add(row,'h3',task[k]);note(row,'Start '+task.start[k]);
      const deltas=group(area,'ox-flex');
      task.models.forEach((m,i)=>add(deltas,'span','Modell '+(i?'B':'A')+'  '+signed(m[k]),'ox-step'));
      const scale=group(area,'ox-scale');
      scale.setAttribute('role','group');scale.setAttribute('aria-label',task[k]);
      options[k]=Array.from({length:5},(_,i)=>{
        const btn=button(scale,String(i),()=>choose(k,i),k+i);
        btn.setAttribute('aria-label',task[k]+' · Stufe '+i+(i===task.start[k]?' · Start':''));
        return btn;
      });
    }
    note(body,'Wechselst du den Regler, geht der erste auf den Start zurück. In dieser Probe darfst du neu messen.');
    const summary=add(body,'div','','ox-important');summary.setAttribute('aria-live','polite');
    const measure=button(body,'Messen',()=>{
      const action={op:'experiment',...values};
      request('measure',[action],data=>{
        if(!inRange(data?.reading,task.start.value-12,task.start.value+12))throw Error();
        compare(action,data.reading);
      });
    },'measure','ox-main');
    choose('x',task.start.x);
  }
  function amount(n){return n+' '+task.unit}
  // The graph shows the selected stop and the supplied goal only. No forecast or answer is inferred.
  function vessel(host,goal){
    function draw(tag,attrs,parent,text=''){
      const el=doc.createElementNS('http://www.w3.org/2000/svg',tag);
      for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));
      el.textContent=text;parent.appendChild(el);return el;
    }
    const svg=draw('svg',{viewBox:'0 0 146 218',class:'ox-scale-view',role:'img'},host);
    const top=Math.max(44,Math.ceil(goal/task.step));
    const level=n=>196-176*n/(top*task.step);
    draw('rect',{x:49,y:13,width:80,height:184,rx:9,fill:'#ecf5f6'},svg);
    const fill=draw('rect',{x:50,y:196,width:78,height:0,fill:'#93dfcf'},svg);
    draw('path',{d:'M43 12h6v177q0 8 8 8h64q8 0 8-8V12h6',fill:'none',stroke:'#30546b','stroke-width':2.5,'stroke-linecap':'round'},svg);
    for(let i=0;i<=top;i++){
      const y=level(i*task.step),big=i%10===0;
      draw('line',{x1:49,x2:big?62:54,y1:y,y2:y,stroke:'#365d71','stroke-width':big?1.7:0.9},svg);
      if(big)draw('text',{x:42,y:y+4,'text-anchor':'end',fill:'#254153','font-size':String(i*task.step).length>4?10:13},svg,String(i*task.step));
    }
    const y=level(goal);
    draw('path',{d:'M49 '+y+'H134',stroke:'#3856a0','stroke-width':3,'stroke-dasharray':'5 3'},svg);
    draw('path',{d:'M131 '+y+'l10 -6v12z',fill:'#3856a0'},svg);
    const marker=draw('path',{stroke:'#00695a','stroke-width':3.5,'stroke-linecap':'round'},svg);
    return n=>{
      const at=n===null?196:level(n);
      fill.setAttribute('y',String(at));fill.setAttribute('height',String(196-at));
      marker.setAttribute('d',n===null?'':'M63 '+at+'H119');
      svg.setAttribute('aria-label','Ziel '+amount(goal)+(n===null?' · Stopp offen':' · Stopp bei '+amount(n)));
    };
  }
  function quantity(host,key,title,limit,changed,plot){
    const row=group(host,'ox-controller');
    add(row,'h3',title+' in '+task.unit);
    const controls=group(row,'ox-number'),cap=limit*task.step;
    let current=null;
    const less=button(controls,'−',()=>move(-1),key+'Minus');
    const field=add(controls,'input');field.type='number';field.inputMode='numeric';
    field.dataset.lab=key;field.setAttribute('aria-label',title+' in '+task.unit);
    field.min='0';field.max=String(cap);field.step=String(task.step);field.placeholder='?';field.autocomplete='off';
    const more=button(controls,'+',()=>move(1),key+'Plus');
    less.setAttribute('aria-label',title+' um '+amount(task.step)+' verringern');
    more.setAttribute('aria-label',title+' um '+amount(task.step)+' erhöhen');
    const slider=plot?add(row,'input','','ox-range'):null;
    function set(n){
      current=n;
      field.value=n===null?'':String(n);
      refresh();
    }
    function move(delta){set(Math.max(0,Math.min(cap,(current??0)+delta*task.step)))}
    function refresh(){
      const v=field.valueAsNumber;
      current=inRange(v,0,cap)&&v%task.step===0?v:null;
      const invalid=field.validity.badInput||Boolean(field.value&&current===null);
      field.setAttribute('aria-invalid',String(invalid));
      less.disabled=current===0;more.disabled=current===cap;
      if(slider){
        slider.value=String(current??0);slider.setAttribute('aria-valuetext',current===null?'Noch offen':amount(current));
        plot(current);
      }
      changed();
      if(invalid)say('Wähle eine Menge von 0 bis '+amount(cap)+' in Schritten von '+amount(task.step)+'.');
    }
    field.addEventListener('input',refresh);
    if(slider){
      slider.type='range';slider.min='0';slider.max=String(cap);slider.step=String(task.step);slider.value='0';
      slider.setAttribute('aria-label',title+' · Schieberegler');slider.setAttribute('aria-valuetext','Noch offen');
      slider.addEventListener('input',()=>set(Number(slider.value)));plot(null);
    }
    note(row,'0 bis '+amount(cap)+' · Schritte von '+amount(task.step));
    return {get value(){return current},clear:()=>set(null),field};
  }
  function dosing(parent,target){
    const pane=group(parent,'ox-container'),wrap=group(pane,'ox-fill');
    const plot=vessel(wrap,target);
    const settings=group(wrap,'ox-controller');
    add(settings,'strong','Ziel · '+amount(target),'ox-important');
    note(settings,'Die gestrichelte Linie zeigt dein Ziel.');
    return {plot,settings};
  }
  function delay(){
    add(body,'h2',task.station);
    const c=task.calibration,base=group(body,'ox-base');
    add(base,'span','Probelauf');
    add(base,'strong','Stopp bei '+amount(c.stop)+' → am Ende '+amount(c.end));
    add(body,'p','Nach dem Stopp kommt immer dieselbe Menge dazu. Bei welchem Stand musst du stoppen, damit du am Ende genau '+amount(task.goal)+' erreichst?');
    const {plot,settings}=dosing(body,task.goal);
    const stop=quantity(settings,'stop','Dein Stopp',40,()=>{
      if(forecast.value!==null){forecast.clear();say('Du hast den Stopp verändert. Trage deine neue Vorhersage ein.')}
      else update();
    },plot);
    const section=group(body,'ox-part');
    add(section,'p','Wie viel ist nach deinem Stopp am Ende im Behälter?');
    const forecast=quantity(section,'forecast','Deine Vorhersage',44,update);
    const measure=button(body,'Versuch starten',()=>{
      const actions=[{op:'stop',value:stop.value},{op:'forecast',value:forecast.value}];
      request('measure',actions,data=>{
        if(!inRange(data?.reading,0,44*task.step)||data.reading%task.step!==0)throw Error();
        transfer(actions,data.reading);
      });
    },'measure','ox-main');
    function update(){measure.disabled=stop.value===null||forecast.value===null;say()}
    update();
  }
  function transfer(actions,reading){
    body.replaceChildren();
    const h=add(body,'h2',task.station+' · Ergebnis');
    const report=group(body,'ox-panel ox-report');
    for(const [name,value] of [['Dein Stopp',actions[0].value],['Deine Vorhersage',actions[1].value],['Gemessen',reading]]){
      const row=group(report,'ox-row');add(row,'span',name);add(row,'b',amount(value));
    }
    const base=group(body,'ox-base');
    add(base,'strong','Neue Einstellung');
    const ratio=task.boost===2?'doppelt':task.boost===3?'dreimal':task.boost+'-mal';
    add(base,'p','Nach dem Stopp kommt jetzt '+ratio+' so viel dazu wie vorher. Nur diese zusätzliche Menge ändert sich.');
    add(body,'p','Wann stoppst du, damit am Ende genau '+amount(task.secondGoal)+' im Behälter sind?');
    const {plot,settings}=dosing(body,task.secondGoal);
    const cutoff=quantity(settings,'transfer','Neuer Stopp',40,()=>{say();send.disabled=cutoff.value===null},plot);
    const send=button(body,'Antwort prüfen',()=>{
      request('score',[...actions,{op:'transfer',value:cutoff.value}],data=>{
        if(data?.complete!==true||!inRange(data?.points,0,3))throw Error();
        for(const el of body.querySelectorAll('button,input'))el.disabled=true;
        send.remove();say(data.points+' von 3 Punkten',true);
        button(body,'Neu versuchen',()=>{setup();focus(body.querySelector('h2'))},'restart','ox-main').focus();
      });
    },'score','ox-main');
    send.disabled=true;
    cutoff.field.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();send.click()}});
    focus(h);
  }
  function compare(action,reading){
    body.replaceChildren();
    const heading=add(body,'h2','Deine Messung');
    const panel=group(body,'ox-panel');
    add(panel,'strong',task.measure+' · Start '+task.start.value);
    note(panel,axes.map(k=>task[k]+' '+task.start[k]+(task.start[k]===action[k]?'':' → '+action[k])).join('  ·  '));
    const graph=group(panel,'ox-observation');
    graph.setAttribute('role','group');graph.setAttribute('aria-label','Vorhersagen und Messwert');
    const guesses=task.models.map(m=>task.start.value+m.x*(action.x-task.start.x)+m.y*(action.y-task.start.y));
    [...guesses,reading].forEach((n,i)=>{
      const cls=i===2?'ox-measured':'';
      add(graph,'span',['Modell A','Modell B','Messung'][i],cls);track(graph,n,i===2);add(graph,'b',String(n),cls);
    });
    note(panel,'Die Linie in der Mitte zeigt den Startwert. A und B sind die Vorhersagen der Modelle.');
    add(body,'h3','Welches Modell schließt du aus?');
    note(body,'Passen beide Vorhersagen zur Messung? Dann probiere eine andere Einstellung.');
    const choices=group(body,'ox-pair');
    let excluded=null;
    const buttons=['A','B'].map((name,i)=>{
      const btn=button(choices,'Modell '+name+' ausschließen',()=>{
        excluded=i;buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));update();
      },'exclude'+i);
      btn.setAttribute('aria-pressed','false');return btn;
    });
    button(body,'Keines · noch einmal messen',()=>{setup();focus(body.querySelector('h2'))},'back');
    const part=group(body,'ox-part');
    add(part,'h3','Was erwartest du jetzt?');
    add(part,'p','Gehe wieder vom Start aus. Nutze das Modell, das übrig bleibt.');
    for(const k of axes){
      const line=group(part,'ox-row');
      add(line,'strong',task[k]);
      add(line,'span',task.start[k]+' → '+task.transfer[k],'ox-important');
      note(line,'A  '+signed(task.models[0][k])+'   ·   B  '+signed(task.models[1][k])+' pro Stufe');
    }
    const field=add(part,'label','Deine Vorhersage für '+task.measure,'ox-label');
    const input=add(field,'input');
    input.type='text';input.inputMode='numeric';input.maxLength=4;input.autocomplete='off';input.placeholder='Ganze Zahl';
    const send=button(part,'Antwort prüfen',submit,'score','ox-main');
    function valid(){
      const str=input.value.trim();
      return /^-?\d{1,3}$/.test(str)&&inRange(Number(str),-999,999);
    }
    function update(){
      send.disabled=excluded===null||!valid();
      if(input.value&& !valid())say('Gib eine ganze Zahl zwischen −999 und 999 ein.');else say();
    }
    function submit(){
      if(busy||!alive()||send.disabled||excluded===null||!valid())return;
      const actions=[action,{op:'exclude',model:excluded},{op:'predict',value:Number(input.value.trim())}];
      request('score',actions,data=>{
        if(data?.complete!==true||!inRange(data?.points,0,3))throw Error();
        for(const el of body.querySelectorAll('button,input'))el.disabled=true;
        const restart=button(part,'Neu versuchen',()=>{setup();focus(body.querySelector('h2'))},'restart','ox-main');
        send.remove();say(data.points+' von 3 Punkten',true);restart.focus();
      });
    }
    input.addEventListener('input',update);
    input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();submit()}});
    update();focus(heading);
  }
  await open(0);
  return {destroy(){version++;if(alive())box.remove()}};
}
