// Local teacher panel only. The host validates the draft and persists it before
// returning {task, options}. Keep the grader and author commands out of the student view.
export function mountOrders(root, initial, commit) {
  const doc=root.ownerDocument;
  let current=structuredClone(initial);
  const history=[];
  function append(tag,text,parent=root) {
    const n=doc.createElement(tag);
    n.textContent=text;
    parent.append(n);
    return n;
  }
  function button(label,action){
    const b=append('button',label);
    b.type='button';
    b.style.cssText='font:inherit;min-height:48px;min-width:48px;margin:4px';
    b.onclick=action;
    return b;
  }
  root.replaceChildren();
  append('h3','Bestellungen ändern');
  const inputs=[1,2].map(day=>{
    const row=append('div','');
    const label=append('label','Tag '+day+' · ',row);
    const closure=append('span','',label);
    const input=append('input','',label);
    input.inputMode='numeric';
    input.style.cssText='font:inherit;min-height:48px;width:4em';
    append('span',' l/min',label);
    return {closure,input};
  });
  const apply=button('Übernehmen',()=>update(current.task.loads.map(([c],i)=>{
    const value=inputs[i].input.value.trim();
    return [c,/^[1-9][0-9]?$/.test(value)?Number(value):NaN];
  })));
  const other=button('Andere Zahlen',()=>{
    if(!current.options.length) {
      status.textContent='Mit diesen Sperren gibt es keine weitere passende Kombination. Welche Sperre soll sich ändern?';
      return;
    }
    const previous=new Set(history.map(o=>JSON.stringify(o)));
    const choice=current.options.find(o=>!previous.has(JSON.stringify(o))) ?? current.options[0];
    return update(choice);
  });
  const back=button('Rückgängig',()=>{if(history.length) return update(history.at(-1),true)});
  const status=append('p','');
  status.setAttribute('role','status');
  function show(){
    current.task.loads.forEach(([closed,value],i)=>{
      inputs[i].closure.textContent=closed===-1?'alle offen · ':'ABC'[closed]+' gesperrt · ';
      inputs[i].input.value=String(value);
    });
    back.disabled=!history.length;
  }
  let busy=false;
  async function update(loads,undo=false){
    if(busy) return;
    busy=true;
    const fields=[apply,other,back,...inputs.map(x=>x.input)];
    for(const field of fields) field.disabled=true;
    try {
      const result=await commit(current.task.version,structuredClone(loads));
      if(undo) history.pop();
      else history.push(current.task.loads);
      current=structuredClone(result);
      status.textContent=undo?'Vorherige Bestellung wiederhergestellt.':'Bestellungen gespeichert.';
    } catch(error) {
      status.textContent=error instanceof RangeError?error.message:'Speichern fehlgeschlagen. Die letzte Version bleibt erhalten.';
    } finally {
      busy=false;
      for(const field of fields) field.disabled=false;
      show();
    }
  }
  show();
}
