// The host supplies a private save callback. No key, marks or automatic feasibility hints.
export function mount(root, task, save, restored) {
  const doc=root.ownerDocument;
  const {version,prices,limits,loads}=task;
  let state=structuredClone(restored ?? {version,mask:0,flow:Array(6).fill(null)});
  if (state.version!==version || !Number.isInteger(state.mask) || state.mask<0 || state.mask>63 ||
      !Array.isArray(state.flow) || state.flow.length!==6 ||
      !Array.from(state.flow).every(v=>v===null || (Number.isInteger(v)&&v>=0&&v<=10)))
    throw new RangeError('Prüfe die gespeicherte Fassung.');
  const undo=[];
  const names=['A','B','C'];
  const add=(parent,tag,text='')=>{
    const el=doc.createElement(tag);
    el.textContent=text;
    parent.append(el);
    return el;
  };
  root.replaceChildren();
  add(root,'h2','Wasser für zwei Tage');
  add(root,'p','Plane zuerst den Ausbau. Verteile dann für jeden Tag genau die bestellte Menge. Auf jedem Weg fließt das Wasser durch beide Rohre. Pro Rohr gilt die angezeigte Höchstmenge in Litern pro Minute.');
  add(root,'p','Tippe auf ein Rohr, um seine Grenze um 3 zu erhöhen. Erneut tippen macht den Ausbau rückgängig. Finde den billigsten Ausbau für beide Tage zusammen.');
  const controls=[];
  const fields=[];
  const style='min-width:48px;min-height:48px;font:inherit;white-space:normal;';
  for (const [j,name] of names.entries()) {
    const row=add(root,'div');
    row.style.cssText='display:grid;grid-template-columns:1.5em 1fr 1.4em 1fr;align-items:center;margin:6px 0;text-align:center';
    add(row,'strong',name);
    for(const i of [2*j,2*j+1]){
      if(i%2) add(row,'span','→');
      const b=add(row,'button');
      b.type='button';
      b.style.cssText=style;
      b.onclick=()=>change({...state,mask:state.mask^(1<<i)});
      controls.push(b);
    }
  }
  const total=add(root,'p');
  total.setAttribute('aria-live','polite');
  add(root,'p','Trage für jeden Weg die Menge ein. Bei Sperre gilt 0.');
  loads.forEach(([closed,amount],day)=>{
    const group=add(root,'fieldset');
    group.style.cssText='display:flex;flex-wrap:wrap;gap:8px;min-width:0;margin:8px 0';
    add(group,'legend','Tag '+(day+1)+' · '+amount+' l/min · '+(closed<0?'alle offen':names[closed]+' gesperrt'));
    names.forEach((name,j)=>{
      const label=add(group,'label',name+' ');
      const field=add(label,'select');
      field.style.cssText=style;
      for(let x=-1;x<=10;x++) add(field,'option',x<0?'–':String(x)).value=x<0?'':String(x);
      field.onchange=()=>{
        const flow=state.flow.slice();
        flow[day*3+j]=field.value===''?null:Number(field.value);
        change({...state,flow});
      };
      fields.push(field);
    });
  });
  const back=add(root,'button','Rückgängig');
  back.type='button';
  back.style.cssText=style;
  back.onclick=()=>{if(undo.length) change(undo.at(-1),true)};
  const alert=add(root,'p');
  alert.setAttribute('role','alert');
  function change(next,revert=false) {
    try {
      save(structuredClone(next));
      if(revert) undo.pop();
      else {
        undo.push(state);
        if(undo.length>100) undo.shift();
      }
      state=next;
      alert.textContent='';
    } catch {alert.textContent='Speichern fehlgeschlagen. Versuche es noch einmal.'}
    draw();
  }
  function draw() {
    let cost=0;
    controls.forEach((b,i)=>{
      const on=(state.mask>>i)&1;
      cost+=on*prices[i];
      b.textContent=(on?limits[i]+' + 3 = ':'')+(limits[i]+3*on)+' l/min · '+prices[i]+' €';
      b.setAttribute('aria-label',names[i>>1]+' Rohr '+(i%2+1)+', '+b.textContent);
      b.setAttribute('aria-pressed',String(Boolean(on)));
    });
    fields.forEach((f,i)=>f.value=state.flow[i]??'');
    total.textContent='Ausbau für beide Tage: '+cost+' €';
    back.disabled=!undo.length;
  }
  draw();
}
