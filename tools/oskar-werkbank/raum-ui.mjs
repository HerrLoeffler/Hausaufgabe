// Public players only. Never import the server-side model or its examples here.
const ink='#16323c', teal='#09675e', grey='#a6bab9', amber='#b95117';
function node(tag,parent,text='',props={}) {
  const item=document.createElement(tag);
  item.textContent=text;
  Object.assign(item,props);
  parent.append(item);
  return item;
}
function vector(tag,parent,attrs={}) {
  const item=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const [k,v] of Object.entries(attrs)) item.setAttribute(k,v);
  parent.append(item);
  return item;
}
function setText(el,txt){ el.textContent=txt; }
function button(root,txt,fn){
  const b=node('button',root,txt,{type:'button'});
  b.addEventListener('click',fn);
  return b;
}
function host(root) {
  root.replaceChildren();
  const r=node('div',root,'',{className:'gc-raum'});
  node('style',r,[
    '.gc-raum{color:'+ink+';display:grid;gap:14px;min-width:0;line-height:1.45;overflow-wrap:anywhere}',
    '.gc-raum *{box-sizing:border-box;min-width:0}',
    '.gc-raum .gc-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}',
    '.gc-raum .gc-group{display:grid;gap:8px;align-content:start;padding:12px;background:#f3f8f8;border-radius:12px}',
    '.gc-raum .gc-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(204px,100%),1fr));gap:12px}',
    '.gc-raum .gc-row button,.gc-raum .gc-group button{padding:9px 13px;border:1px solid #92adaf;border-radius:10px;background:white;color:'+teal+';min-height:44px;font:inherit;font-weight:600;cursor:pointer;line-height:1.35;white-space:normal;height:auto;width:auto}',
    '.gc-raum button[aria-pressed=true]{background:'+teal+';color:white}',
    '.gc-raum button[aria-pressed=true]:before{content:"✓ "}',
    '.gc-raum button:disabled{opacity:.55;cursor:default}',
    '.gc-raum label{display:grid;gap:4px;font-weight:600;max-width:100%}',
    '.gc-raum input{font:inherit;color:'+ink+';font-size:max(16px,1em);width:100%;height:44px;border:1px solid #799496;background:white;padding:7px;border-radius:8px;margin:0}',
    '.gc-raum input[type=range]{accent-color:'+teal+';height:44px;cursor:pointer;background:transparent;padding:0;border:none}',
    '.gc-raum input[type=number]{max-width:8em}',
    '.gc-raum :focus-visible{outline:3px solid #a04312;outline-offset:3px}',
    '.gc-raum svg{display:block;width:100%;height:auto;margin:auto;user-select:none}',
    '.gc-raum output{font-variant-numeric:tabular-nums;font-weight:650;color:'+teal+';background:none;padding:0}'
  ].join(''));
  return r;
}
const row=r=>node('div',r,'',{className:'gc-row'});
const group=r=>node('div',r,'',{className:'gc-group'});
const grid=r=>node('div',r,'',{className:'gc-grid'});
const limit=(v,min,max)=>Math.min(max,Math.max(min,v));
function input(parent,txt,type,value,min,max,handle) {
  const lab=node('label',parent,txt);
  const el=node('input',lab,'',{type,value:value??''});
  if(type!=='text')Object.assign(el,{min,max,step:1});
  else el.maxLength=64;
  el.addEventListener('input',()=>handle(type==='text'?el.value:el.value===''?null:Number(el.value)));
  return el;
}
function figure(parent,size,label,max) {
  const el=vector('svg',parent,{viewBox:'0 0 '+size,role:'img','aria-label':label});
  el.style.maxWidth=max+'px';
  return el;
}

function weg(root,d,change,initial) {
  const r=host(root), wrapper=grid(r);
  const plane=figure(wrapper,'304 304','Koordinatenfeld. Nach rechts steigt x, nach oben steigt y.',340);
  plane.style.touchAction='none';
  const X=x=>28+x*32,Y=y=>274-y*32;
  for(let i=0;i<9;i++){
    vector('path',plane,{d:'M'+X(i)+' 18V274M28 '+Y(i)+'H284',stroke:grey,fill:'none'});
    for(const [x,y] of [[X(i),294],[12,Y(i)+4]]) setText(vector('text',plane,{x,y,'text-anchor':'middle',fill:ink,'font-size':12}),String(i));
  }
  const route=vector('polyline',plane,{fill:'none','stroke-width':5,stroke:teal,'stroke-linejoin':'round'});
  for(const [label,[x,y],color] of [['A',d.start,ink],['B',d.target,amber]]){
    vector('circle',plane,{cx:X(x),cy:Y(y),r:12,fill:color});
    setText(vector('text',plane,{x:X(x),y:Y(y)+5,'text-anchor':'middle',fill:'white','font-size':14}),label);
  }
  const marker=vector('circle',plane,{r:15,fill:'none',stroke:teal,'stroke-width':3});
  const controls=group(wrapper);
  node('strong',controls,'x nach rechts · y nach oben');
  const status=node('output',controls);
  const arrows=row(controls);
  let steps=Array.isArray(initial)?structuredClone(initial):[];
  let pos, origin;
  const axis=([x])=>x===0?1:0;
  function paint(emit=true) {
    pos=[...d.start];
    const points=[[X(pos[0]),Y(pos[1])]];
    for(const [dx,dy] of steps){pos[0]+=dx;pos[1]+=dy;points.push([X(pos[0]),Y(pos[1])]);}
    route.setAttribute('points',points.map(p=>p.join(',')).join(' '));
    marker.setAttribute('cx',X(pos[0]));marker.setAttribute('cy',Y(pos[1]));
    status.textContent='Position ('+pos.join(' | ')+') · '+steps.length+' von 2 Teilwegen';
    undo.disabled=!steps.length;
    arrows.querySelectorAll('button').forEach((btn,i)=>{
      const ax=i<2?0:1;
      btn.disabled=(steps.length===2&&ax!==axis(steps[1]))||pos[ax]===(i%2?8:0);
    });
    if(emit)change(structuredClone(steps));
  }
  function move(ax,amount) {
    const delta=limit(pos[ax]+amount,0,8)-pos[ax];
    if(!delta)return;
    const previous=steps.at(-1);
    if(previous&&axis(previous)===ax) {
      previous[ax]+=delta;
      if(!previous[ax])steps.pop();
    } else if(steps.length<2) steps.push(ax?[0,delta]:[delta,0]);
    else return;
    paint();
  }
  ['←','→','↓','↑'].forEach((t,i)=>{
    const b=button(arrows,t,()=>move(i<2?0:1,i%2?1:-1));
    b.setAttribute('aria-label','Ein Feld nach '+['links','rechts','unten','oben'][i]);
    b.style.minWidth='44px';
  });
  const undo=button(row(controls),'Letzten Teilweg löschen',()=>{steps.pop();paint()});
  plane.setAttribute('tabindex','0');
  plane.setAttribute('aria-keyshortcuts','ArrowLeft ArrowRight ArrowDown ArrowUp');
  plane.addEventListener('keydown',e=>{
    const i=['ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].indexOf(e.key);
    if(i===-1)return;
    e.preventDefault();
    move(i<2?0:1,i%2?1:-1);
  });
  plane.addEventListener('pointerdown',e=>{
    if(!e.isPrimary)return;
    plane.setPointerCapture(e.pointerId);
    origin=[e.clientX,e.clientY];
  });
  plane.addEventListener('pointercancel',()=>{origin=null});
  plane.addEventListener('pointerup',e=>{
    if(!origin||!e.isPrimary)return;
    const dx=e.clientX-origin[0],dy=origin[1]-e.clientY;
    origin=null;
    const ax=Math.abs(dx)>=Math.abs(dy)?0:1;
    move(ax,Math.round((ax?dy:dx)*304/(32*plane.getBoundingClientRect().width)));
  });
  paint(false);
}

function schnitt(root,d,change,initial){
  const r=host(root), values=Array.isArray(initial)?initial.slice():[0,0];
  ['A','B'].forEach((name,i)=>{
    const g=group(r), title=node('output',g);
    const strip=figure(g,'404 44','Streifen '+name+' mit 20 Feldern',560);
    const cells=Array.from({length:20},(_,k)=>vector('rect',strip,{x:k*20+3,y:3,width:18,height:38,rx:2,stroke:grey}));
    const cut=vector('path',strip,{d:'M2 0V44',stroke:ink,'stroke-width':3});
    function render(n){
      values[i]=n;
      title.textContent='Streifen '+name+' · '+n+' Felder links · '+(20-n)+' rechts';
      cut.setAttribute('transform','translate('+(20*n)+' 0)');
      cells.forEach((rect,k)=>rect.setAttribute('fill',k<n?(i?amber:teal):'white'));
    }
    input(g,'Schnittkante '+name,'range',values[i],0,20,n=>{render(n);change(values.slice())});
    render(values[i]);
  });
}

function bezug(root,d,change,initial){
  const r=host(root), a={num:0,den:4,count:null,...initial};
  const cards=grid(r),left=group(cards),right=group(cards);
  node('strong',left,'Mein Bruch');
  const visual=figure(left,'240 40','Bruchstreifen',400);
  const indicator=node('output',left);
  function paint(){
    indicator.textContent=a.num+' von '+a.den+' gleich großen Teilen';
    visual.replaceChildren();
    for(let i=0;i<a.den;i++)vector('rect',visual,{x:240*i/a.den+1,y:2,width:240/a.den-2,height:36,rx:2,fill:i<a.num?teal:'white',stroke:grey});
  }
  const den=input(left,'Teile insgesamt','range',a.den,1,16,n=>{
    a.den=n; a.num=Math.min(a.num,n);num.max=n;num.value=a.num;paint();change({...a});
  });
  const num=input(left,'Farbige Teile','range',a.num,0,den.value,n=>{a.num=n;paint();change({...a})});
  node('strong',right,'Zweite Gruppe · '+d.group+' Kinder');
  const groupView=figure(right,'240 120','Kinder der zweiten Gruppe',280);
  function paintGroup(){
    groupView.replaceChildren();
    for(let i=0;i<d.group;i++)vector('circle',groupView,{cx:8+16*(i%15),cy:10+18*Math.floor(i/15),r:6,fill:i<a.count?teal:'white',stroke:grey});
  }
  input(right,'Davon mit dem Rad','number',a.count,0,d.group,n=>{a.count=n;paintGroup();change({...a})});
  paint();paintGroup();
}

function uhr(root,d,change,initial) {
  const r=host(root), wrapper=grid(r);
  const a={dial:null,h:null,m:null,...initial};
  const face=figure(wrapper,'240 240','Ankunftsuhr mit gekoppelten Zeigern',275);
  face.style.touchAction='none';
  vector('circle',face,{cx:120,cy:120,r:116,fill:'#f3f8f8',stroke:grey,'stroke-width':2});
  for(let i=0;i<60;i++){
    const angle=Math.PI*i/30, major=i%5===0;
    const x=n=>120+Math.sin(angle)*n,y=n=>120-Math.cos(angle)*n;
    vector('line',face,{x1:x(major?98:105),y1:y(major?98:105),x2:x(110),y2:y(110),stroke:major?ink:grey,'stroke-width':major?2:1});
    if(major)setText(vector('text',face,{x:x(84),y:y(84)+5,fill:ink,'text-anchor':'middle','font-size':16}),i/5||12);
  }
  const short=vector('line',face,{x1:120,y1:120,x2:120,y2:63,stroke:ink,'stroke-width':8,'stroke-linecap':'round'});
  const long=vector('line',face,{x1:120,y1:120,x2:120,y2:39,stroke:teal,'stroke-width':5,'stroke-linecap':'round'});
  vector('circle',face,{cx:120,cy:120,r:5,fill:ink});
  const g=group(wrapper);
  const output=node('output',g);
  function paint() {
    const m=a.dial??0;
    short.setAttribute('transform','rotate('+(m/2)+' 120 120)');
    long.setAttribute('transform','rotate('+(m*6)+' 120 120)');
    output.textContent=a.dial===null?'Ankunft noch offen':'Ankunft · '+(Math.floor(m/60)||12)+' Uhr '+String(m%60).padStart(2,'0');
  }
  const update=delta=>{a.dial=((a.dial??0)+delta+720)%720;paint();change({...a})};
  node('span',g,'Ziehe den langen Zeiger oder nutze die Tasten.');
  const hrs=row(g),mins=row(g);
  button(hrs,'− 1 Std.',()=>update(-60));
  button(hrs,'+ 1 Std.',()=>update(60));
  button(mins,'− 5 Min.',()=>update(-5));
  button(mins,'+ 5 Min.',()=>update(5));
  button(row(g),'Auf 12 Uhr stellen',()=>{a.dial=0;update(0)});
  let active=null;
  function drag(e,start=false){
    if(e.pointerId!==active)return;
    const b=face.getBoundingClientRect(),dx=e.clientX-b.left-b.width/2,dy=e.clientY-b.top-b.height/2;
    if(Math.hypot(dx,dy)<b.width/6)return;
    const target=Math.round(Math.atan2(dx,-dy)*6/Math.PI)*5;
    const minute=(a.dial??0)%60;
    const diff=start?(target+60)%60-minute:(target-minute+90)%60-30;
    if(diff||a.dial===null)update(diff);
  }
  face.addEventListener('pointerdown',e=>{if(e.isPrimary){active=e.pointerId;face.setPointerCapture(active);drag(e,true)}});
  face.addEventListener('pointermove',drag);
  face.addEventListener('lostpointercapture',()=>{active=null});
  node('strong',r,'Fahrzeit');
  const duration=row(r);
  input(duration,'Stunden','number',a.h,0,1,v=>{a.h=v;change({...a})});
  input(duration,'Minuten','number',a.m,0,119,v=>{a.m=v;change({...a})});
  paint();
}

function reise(root,d,change,initial){
  const r=host(root), a={text:'',clue:null,...initial};
  input(r,'Meine Übersetzung für „'+d.word+'“','text',a.text,0,0,v=>{a.text=v;change({...a})});
  const box=group(r);
  node('strong',box,'Welcher Satz hilft dir am meisten?');
  const controls=d.sentences.map((s,i)=>{
    const b=button(box,s,()=>{
      a.clue=a.clue===i?null:i;
      paint();change({...a});
    });
    b.lang='en';
    b.style.textAlign='left';
    return b;
  });
  const result=node('output',box);
  function paint(){
    controls.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===a.clue)));
    result.textContent=a.clue===null?'Noch kein Beleg gewählt':'Beleg '+(a.clue+1)+' gewählt';
  }
  paint();
}
export const mounts={weg,schnitt,bezug,uhr,reise};
