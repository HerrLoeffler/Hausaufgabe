// Private Staging-Vorschau. Die zwei öffentlichen Modellvorhersagen sind Rechenhilfen.
// Der Server liefert die Beobachtung und die Punkte. Keine Lösung im Browser.
// Nur Übung. Für benotete Abgaben vor dem ersten Messwert den Versuch und
// Vorhersagen verbindlich an die Abgabe binden. Hier ist erneutes Messen erlaubt.
const styles = `
.oxlab{--ink:#172a48;--sub:#43586e;--line:#cbd9df;--sea:#00695a;--cloud:#f2f6fa;--indigo:#3856a0;color:var(--ink);font:400 16px/1.45 system-ui,sans-serif;max-width:740px;margin:12px auto;padding:clamp(10px,3vw,24px);background:#fff;border:1px solid var(--line);border-radius:20px;box-shadow:0 6px 20px #142b4508;overflow-wrap:anywhere;box-sizing:border-box}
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
@media(max-width:410px){.oxlab{padding:10px}.oxlab .ox-panel{padding:10px 8px}.oxlab .ox-header{gap:6px}.oxlab .ox-row{gap:5px}.oxlab .ox-scale{gap:4px}.oxlab .ox-flex{gap:5px}.oxlab .ox-flex button{padding:7px}}
`;

const inRange=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max;
const label=s=>typeof s==='string'&&s.trim()&&s.length<=60;
const signed=n=>n>0?'+'+n:String(n).replace('-','−');
const axes=['x','y'];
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
  const body=group(box,'ox-body');
  const status=add(box,'div','','ox-status');
  status.setAttribute('role','status');status.setAttribute('aria-live','polite');
  let task=null,seed=0,busy=false,version=0;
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
    say(({open:'Variante wird geladen …',measure:'Messung läuft …',score:'Antwort wird geprüft …'})[op]);
    try{
      const data=await api({op,seed,actions});
      if(!alive()||stamp!==version)return;
      lock(false);say();accept(data);
    }catch{
      if(!alive()||stamp!==version)return;
      lock(false);
      if(op==='open'){
        body.replaceChildren();
        button(body,'Erneut laden',()=>open(seed),'reload');
        say('Diese Variante konnte nicht geladen werden. Versuche es erneut oder wähle eine andere.');
      }else say(op==='measure'?'Die Messung ist noch offen. Du kannst sie erneut anfordern.':'Die Prüfung ist noch offen. Deine Eingaben bleiben erhalten.');
    }
  }
  async function open(id){
    if(!inRange(id,0,19))return;
    seed=id;select.value=String(id);task=null;body.replaceChildren();
    await request('open',[],data=>{
      if(!viewable(data))throw Error();
      task=data;setup();
    });
  }
  function setup(){
    body.replaceChildren();say();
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
