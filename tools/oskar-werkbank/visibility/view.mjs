// Public HTML and SVG only. The host returns a persisted public snapshot.
export function mount(root,initial,submit) {
  const doc=root.ownerDocument;
  const labels=['A','B','C','D'];
  const light=['hell','dunkel'];
  const style='min-width:48px;min-height:48px;font:inherit;max-width:100%;margin:2px;';
  let view=initial,busy=false;
  function add(parent,tag,text=''){
    const el=doc.createElement(tag);
    el.textContent=text;
    parent.append(el);
    return el;
  }
  function diagram(parent,t,a){
    // True scale in both axes. No trial rays, calculated shadows or active lamp.
    const element=(parent,name,attrs)=>{
      const el=doc.createElementNS('http://www.w3.org/2000/svg',name);
      for(const [k,v] of Object.entries(attrs)) el.setAttribute(k,String(v));
      parent.append(el);
      return el;
    };
    const low=Math.min(t.min,...t.lamps,t.sensor)-2;
    const high=Math.max(t.max+t.width,...t.lamps,t.sensor)+2;
    const h=(high-low)*5+36, y=n=>12+(high-n)*5;
    const svg=element(parent,'svg',{viewBox:'0 0 360 '+h,width:'100%','aria-hidden':'true'});
    svg.style.cssText='max-width:540px;display:block;background:#f4f7fb';
    const line=(x,u,v,color,w)=>element(svg,'line',{x1:x,x2:x,y1:y(u),y2:y(v),stroke:color,'stroke-width':w});
    const note=(x,top,text)=>{element(svg,'text',{x,y:top,fill:'#193852','font-size':12,'text-anchor':'middle'}).textContent=text};
    for(let n=low;n<=high;n+=2)
      element(svg,'line',{x1:30,x2:330,y1:y(n),y2:y(n),stroke:'#d6e0e9'});
    t.lamps.forEach((v,i)=>{
      element(svg,'circle',{cx:30,cy:y(v),r:3,fill:'#193852'});
      note(i%2?44:16,y(v)+4,labels[i]);
    });
    line(330,low,high,'#193852',2);
    element(svg,'circle',{cx:330,cy:y(t.sensor),r:5,fill:'#193852'});
    note(298,y(t.sensor)-6,'Sensor');
    line(180,t.min,t.max+t.width,'#bccad7',2);
    a.bottom.forEach((b,i)=>{
      if(b===null) return;
      line(180,b,b+t.width,'#185c77',4);
      note(i?196:164,y(b+t.width/2)+4,String(i+1));
    });
    for(const [x,text] of [[30,'0 cm'],[180,'30 cm'],[330,'60 cm']]) note(x,h-6,text);
  }
  function draw(focusIndex=-1,error='') {
    root.replaceChildren();
    const {task:t,answer:a,revision,canUndo}=view;
    const controls=[];
    const done=a.measurement!==null;
    const act=async(action,focus)=>{
      if(busy || revision!==view.revision) return;
      busy=true;
      for(const el of controls) el.disabled=true;
      try{
        view=await submit(revision,action);
        draw(focus);
      }catch(e){
        draw(focus,e instanceof RangeError?e.message:'Speicherstand unklar. Öffne den Versuch erneut.');
      }finally{busy=false}
    };
    function button(text,op){
      const b=add(root,'button',text);
      b.type='button';
      b.style.cssText=style;
      b.onclick=()=>act({op},-1);
      controls.push(b);
      return b;
    }
    function select(parent,name,items,value,op,index){
      const label=add(parent,'label',name+' ');
      const el=add(label,'select');
      const pos=controls.length;
      controls.push(el);
      el.style.cssText=style;
      add(el,'option','–').value='';
      for(const [val,title] of items) add(el,'option',title).value=String(val);
      el.value=value===null?'':String(value);
      el.onchange=()=>el.value===''?draw(pos):act({op,index,value:Number(el.value)},pos);
    }
    const numbers=(start,end)=>Array.from({length:end-start+1},(_,i)=>[i+start,String(i+start)]);
    const title=add(root,'h2',done?'Welche Lampe leuchtet?':'Ein Licht, zwei Messungen');
    title.tabIndex=-1;
    add(root,'p','Nur eine Punktlampe leuchtet. Licht läuft gerade. Der Sensor ist dunkel, wenn die Blende den Strahl blockiert.');
    add(root,'p','Höhen in cm · '+t.lamps.map((v,i)=>labels[i]+' '+v).join(' · ')+' · Sensor '+t.sensor);
    add(root,'p','Die Wand steht 60 cm von den Lampen entfernt. Die '+t.width+' cm hohe Blende steht genau auf halbem Weg.');
    diagram(root,t,a);
    if(!done) add(root,'p','Wähle zwei Höhen für die Unterkante. Plane so, dass jede Lampe ein anderes Paar aus hell und dunkel ergibt. Trage deine Vorhersagen ein.');
    for(let i=0;i<2;i++){
      const group=add(root,'fieldset');
      group.style.cssText='min-width:0;margin:6px 0;padding:8px';
      add(group,'legend','Messung '+(i+1));
      if(!done) select(group,'Unterkante in cm',numbers(t.min,t.max),a.bottom[i],'set',i);
      else add(group,'p','Unterkante '+a.bottom[i]+' cm · Sensor war '+light[a.measurement[i]]);
      if(a.bottom[i]!==null){
        const row=add(group,'div');
        row.style.cssText='display:flex;flex-wrap:wrap;gap:4px';
        labels.forEach((l,j)=>{
          if(done) add(row,'span',l+' '+light[a.forecast[i][j]]);
          else select(row,l,light.entries(),a.forecast[i][j],'predict',i*4+j);
        });
      }
    }
    if(!done){
      add(root,'p','Beim Messen werden beide Pläne und Vorhersagen festgehalten. Danach kannst du nur deine Auswertung ändern.');
      button('Beide Messungen ausführen','measure');
    }else{
      select(root,'Welche Lampe passt zu beiden Messwerten?',labels.entries(),a.lamp,'lamp',0);
      if(a.lamp!==null){
        add(root,'p','Jetzt steht die Blende nur noch 20 cm von der Lampe entfernt. Ihre Unterkante bleibt wie bei Messung 2 auf '+a.bottom[1]+' cm. Wo beginnt und endet der Schatten an der Wand?');
        const row=add(root,'div');
        for(const [i,name] of ['Unten in cm','Oben in cm'].entries())
          select(row,name,numbers(0,99),a.edges[i],'edge',i);
      }
    }
    button('Rückgängig','undo').disabled=!canUndo;
    const notice=add(root,'p',error);
    notice.setAttribute('role','alert');
    if(focusIndex>=0) controls[focusIndex]?.focus();
    else if(revision>0) title.focus();
  }
  draw();
}
