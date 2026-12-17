// Scoped PDF test room. No remote storage, grading or assignment.
import {buildFieldPlan,saveAnswers,restoreAnswers,progress} from './fields.mjs';

export function openSheetRoom({doc=document,root=doc.body,sheet,solution,marks=[],css,onExit=()=>{},adapter=null,active=()=>true}) {
 const host=doc.createElement('div');host.dataset.telemetryPrivate='';
 const sr=host.attachShadow({mode:'closed'});
 const make=(tag,label,style)=>{const n=doc.createElement(tag);if(label!=null)n.textContent=label;if(style)n.className=style;return n};
 const btn=(s,fn,cl)=>{const b=make('button',s,cl);b.type='button';b.onclick=e=>{if(closed||!active()){leave(true);return}fn(e)};return b};
 const pop=make('dialog');pop.setAttribute('aria-label','Lokaler Probelauf');
 sr.append(make('style',css),pop);
 let plan=buildFieldPlan(sheet,{optionalIds:adapter?.optionalIds||[]});
 if(!plan.groups.length||!plan.total)throw Error('Keine Antwortfelder erkannt. Prüfe, ob die Aufgaben auf dem Blatt umrahmt sind.');
 let readEpoch=0,values={},index=0,mode='teacher',sp=0,dirty=false,closed=false;
 const points=plan.groups.map(g=>marks.find(m=>m.page===g.page&&m.task===g.task)?.points??null);
 const total=()=>points.every(n=>n>0)?points.reduce((a,b)=>a+b,0):null;
 const fmt=n=>n==null?'offen':String(n).replace('.',',');
 const sameRubric=()=>adapter&&adapter.accepts(points);
 const onUnload=e=>{if(dirty){e.preventDefault();e.returnValue=''}};
 const win=doc.defaultView;
 function leave(force=false){
  if(closed||(!force&&dirty&&!win.confirm('Der aktuelle Stand ist noch nicht gesichert. Probelauf trotzdem schließen?')))return;
  closed=true;win.removeEventListener('beforeunload',onUnload);
  win.clearInterval(guard);pop.close();host.remove();values={};onExit();
 }
 const guard=win.setInterval(()=>{if(!host.isConnected||!active())leave(true)},600);
 pop.oncancel=e=>{e.preventDefault();leave()};
 const head=make('header'),brand=make('div',null,'brand'),tools=make('div',null,'links'),wrap=make('div',null,'wrap');
 brand.append(make('span','✓','logo'),make('span','GradeCrew'),make('span','Lokaler Test','tag'));
 head.append(brand,tools);pop.append(head,wrap);root.append(host);
 const status=make('p','','');status.id='status';status.setAttribute('role','status');
 const info=t=>{status.textContent=t};
 const stateInput=make('input');stateInput.hidden=true;stateInput.type='file';stateInput.accept='.json';
 pop.append(stateInput);
 function download(name,contents,type){
  if(!active()||closed)return;const a=make('a'),url=URL.createObjectURL(new Blob([contents],{type}));a.href=url;a.download=name;
  pop.append(a);a.click();a.remove();win.setTimeout(()=>URL.revokeObjectURL(url),20000);
 }
 function save(){
  const data={...saveAnswers(plan,values),points,optionalIds:plan.fields.filter(f=>f.optional).map(f=>f.id),index};
  download('GradeCrew-Probestand.json',JSON.stringify(data),'application/json');dirty=false;
  info('Stand als Datei gesichert. Zum Fortsetzen dieselbe Probe öffnen und „Laden“ wählen.');
 }
 stateInput.onchange=async()=>{
  const epoch=++readEpoch;const f=stateInput.files[0];stateInput.value='';if(!f)return;
  try{
   if(f.size>8*1024*1024)throw Error('Datei ist zu groß.');
   const v=JSON.parse(await f.text());
   if(epoch!==readEpoch||closed||!active())return;
   if(!Array.isArray(v.optionalIds)||!Array.isArray(v.points)||v.points.length!==points.length||
    !v.points.every(x=>x===null||Number.isFinite(x)&&x>0&&x<=1000&&Number.isInteger(2*x)))throw Error();
   const fresh=buildFieldPlan(sheet,{optionalIds:v.optionalIds});
   const restored=restoreAnswers(fresh,v);
   if(dirty&&!win.confirm('Bisherige Eingaben durch den gesicherten Stand ersetzen?'))return;
   values=restored;plan=fresh;points.splice(0,points.length,...v.points);
   index=Number.isInteger(v.index)&&plan.groups[v.index]?v.index:0;dirty=false;mode='student';draw();info('Stand geladen.');
  }catch{if(epoch!==readEpoch||closed||!active())return;info('Unpassender Speicherstand. Deine bisherigen Eingaben bleiben erhalten.')}
 };
 const switchTo=m=>{mode=m;draw()};
 const move=i=>{index=i;draw()};
 function draw(){
  if(!active()||closed)return;
  const teacher=mode==='teacher',key=mode==='key',end=mode==='finish';
  tools.replaceChildren(btn('Laden',()=>stateInput.click()),btn('Sichern',save),btn('Schließen',()=>leave()));
  const top=make('div',null,'bar'),intro=make('div'),action=make('div',null,'links');
  const label=make('h1',teacher?'Import prüfen':key?'Musterlösung':end?'Testabgabe':'Schülervorschau');
  const summary=make('p',null,'pale');
  const updateSummary=()=>summary.textContent=plan.groups.length+' Aufgaben · '+plan.total+' Felder · '+(total()==null?'Punkte offen':fmt(total())+' Punkte')+' · '+sheet.pages.length+' Seiten';
  updateSummary();intro.append(label,summary);top.append(intro,action);wrap.replaceChildren(top);
  info('');
  if(teacher){
   if(solution?.pages?.length)action.append(btn('Lösung ansehen',()=>switchTo('key')));
   action.append(btn('Probe ausprobieren →',()=>switchTo('student'),'main'));
  }else if(key)action.append(btn('Zurück zur Probe',()=>switchTo('teacher'),'main'));
  else if(end)action.append(btn('Weiter bearbeiten',()=>switchTo('student')));
  else action.append(btn('Zum Import',()=>switchTo('teacher')),btn('Testabgabe',()=>switchTo('finish'),'main'));
  if(key){
   const area=make('article',null,'finish'),row=make('div',null,'row'),prev=btn('Zurück',()=>{sp--;draw()}),next=btn('Weiter',()=>{sp++;draw()});
   prev.disabled=sp===0;next.disabled=sp===solution.pages.length-1;
   row.append(prev,make('strong','Lösungsseite '+(sp+1)+' von '+solution.pages.length),next);
   const img=make('img');img.src=solution.pages[sp].image;img.alt='Lösungsblatt '+(sp+1);area.append(row,img);wrap.append(area,status);pop.scrollTop=0;return;
  }
  if(end){
   const area=make('article',null,'finish'),state=progress(plan,values);
   area.append(make('h2',state.filled+' von '+state.required+' Antwortfeldern ausgefüllt'),
    make('p',state.missing.length?'Auch eine unvollständige Probe lässt sich als Test abgeben.':'Alle regulären Felder sind ausgefüllt.'),
    make('p','Deine Eingaben bleiben lokal. Es entsteht keine Abgabe im Schulkonto.','pale'));
   if(state.missing.length)area.append(btn('Zur ersten Lücke',()=>{mode='student';move(plan.groups.findIndex(g=>g.fields.some(f=>f.id===state.missing[0])));sr.getElementById(state.missing[0])?.focus()}));
   const links=make('div',null,'links');links.style.marginTop='18px';
   links.append(btn('Antworten sichern',save));
   if(sameRubric()){
    links.append(btn('Korrekturbogen erstellen',()=>{
     const result=adapter.review(plan,values);
     download('GradeCrew-Testkorrektur.html',result,'text/html;charset=utf-8');
     info('Öffne GradeCrew-Testkorrektur.html in deinem Downloadordner. Die Datei enthält deine Antworten und den privaten Bewertungsbogen.');
    },'main'));
    area.append(make('p','Für dieses Dateipaar liegt ein vorab geprüftes Raster mit '+adapter.criteria+' Kriterien vor. Der Bogen enthält deine Eingaben und Vorschläge für Zahlenwerte. Die Lehrkraft bewertet die Rechenwege. Keine Wilma-Anfrage.','pale'));
   }else if(adapter)area.append(make('p','Die Punkte weichen vom geprüften Raster ab. Bitte vor der Korrektur abgleichen.','warn'));
   area.append(links,status);wrap.append(area);pop.scrollTop=0;return;
  }
  if(plan.issues.length)wrap.append(make('div',plan.issues.join(' '),'warn'));
  const shell=make('div',null,'shell'),aside=make('aside'),nav=make('nav'),metric=make('div',null,'metric'),counter=make('div'),meter=make('progress'),area=make('article');
  nav.setAttribute('aria-label','Aufgaben');metric.append(counter,meter);
  aside.append(make('h2','Aufgaben'),nav,metric);
  shell.append(aside,area);wrap.append(shell);
  const items=plan.groups.map((g,i)=>{
   const b=btn('',()=>move(i)),badge=make('span',String(g.task),'badge'),sub=make('small',g.fields.length+' Felder'),num=make('span',fmt(points[i])+' P');
   b.append(badge,sub,num);b.setAttribute('aria-label','Aufgabe '+g.task);b.setAttribute('aria-current',String(i===index));nav.append(b);return {b,badge,sub,num};
  });
  const update=()=>{
   const state=progress(plan,values);
   meter.max=Math.max(1,state.required);meter.value=state.filled;counter.textContent=state.filled+' / '+state.required+' ausgefüllt';
   plan.groups.forEach((g,i)=>{
    const reg=g.fields.filter(f=>!f.optional),filled=reg.filter(f=>values[f.id]?.trim()).length;
    items[i].badge.className='badge'+(reg.length&&filled===reg.length?' ok':'');
    if(!teacher)items[i].sub.textContent=filled+' / '+reg.length;
   });
  };
  update();
  const g=plan.groups[index],page=sheet.pages.find(p=>p.page===g.page),box=page.tasks.find(t=>t.task===g.task);
  const row=make('div',null,'row');row.append(make('h2','Aufgabe '+g.task),make('span','Seite '+g.page+' · '+g.fields.length+' Felder','sub'));
  const sc=make('div',null,'scroll'),surface=make('div',null,'sheet'),img=make('img');
  const pc=x=>100*x+'%';
  surface.style.aspectRatio=box.w+' / '+box.h;
  img.alt='Originalausschnitt der Aufgabe '+g.task;img.src=page.image;
  Object.assign(img.style,{width:pc(page.width/box.w),top:pc(-box.y/box.h),left:pc(-box.x/box.w)});
  surface.append(img);sc.append(surface);area.append(row,sc);
  g.fields.forEach((f,j)=>{
   const inp=make(f.kind);inp.id=f.id;inp.value=values[f.id]||'';inp.autocomplete='off';inp.spellcheck=false;inp.maxLength=20000;
   inp.setAttribute('aria-label',f.label+(f.optional?' · freiwillig':''));inp.title=inp.getAttribute('aria-label');
   Object.assign(inp.style,{left:pc((f.x-box.x+2)/box.w),top:pc((f.y-box.y+2)/box.h),width:pc((f.w-4)/box.w),height:pc((f.h-4)/box.h)});
   inp.classList.toggle('opt',f.optional);inp.classList.toggle('done',!!inp.value.trim());
   inp.oninput=()=>{dirty=true;values[f.id]=inp.value;inp.classList.toggle('done',!!inp.value.trim());update()};
   surface.append(inp);
  });
  if(teacher){
   const ctrl=make('div',null,'controls'),line=make('div',null,'row'),lab=make('label','Punkte '),input=make('input');
   input.type='number';input.min='0.5';input.max='1000';input.step='0.5';input.value=points[index]??'';input.placeholder='?';
   input.oninput=()=>{dirty=true;points[index]=input.validity.valid&&input.value?input.valueAsNumber:null;items[index].num.textContent=fmt(points[index])+' P';updateSummary()};
   lab.append(input);
   const seen=marks.find(m=>m.page===g.page&&m.task===g.task);
   line.append(lab,make('small',seen?.points?'Erkannt · '+seen.text+' P · Bitte abgleichen':'Punkte bitte am Original prüfen'));
   line.style.marginBottom='0';ctrl.append(line);
   const det=make('details');det.append(make('summary','Freiwillige Felder festlegen'));
   g.fields.forEach(f=>{
    const l=make('label',null,'choice'),c=make('input');c.type='checkbox';c.checked=f.optional;
    c.onchange=()=>{dirty=true;const ids=new Set(plan.fields.filter(u=>u.optional).map(u=>u.id));if(c.checked)ids.add(f.id);else ids.delete(f.id);plan=buildFieldPlan(sheet,{optionalIds:[...ids]});const el=sr.getElementById(f.id);el.classList.toggle('opt',c.checked);el.title=f.label+(c.checked?' · freiwillig':'');el.setAttribute('aria-label',el.title);foot.querySelector('small').textContent=plan.groups[index].fields.some(u=>u.optional)?'Gestrichelt = freiwillig':'Direkt ins Blatt schreiben';update()};
    l.append(c,doc.createTextNode(' '+f.label));det.append(l);
   });
   ctrl.append(det);area.append(ctrl);
  }
  const foot=make('div',null,'foot'),back=btn('← Zurück',()=>move(index-1)),last=index===plan.groups.length-1;back.disabled=index===0;
  foot.append(back,make('small',g.fields.some(f=>f.optional)?'Gestrichelt = freiwillig':'Direkt ins Blatt schreiben'),btn(last?(teacher?'Vorschau starten':'Testabgabe'):'Weiter →',()=>{if(!last)move(index+1);else if(teacher){index=0;switchTo('student')}else switchTo('finish')},'main'));
  area.append(foot,status);
  if(teacher)area.append(make('p','Lokale Vorschau · Eingaben werden beim Wechsel übernommen. Bitte vor dem Schließen sichern.','sub'));
  pop.scrollTop=0;nav.scrollLeft=Math.max(0,items[index].b.offsetLeft-nav.offsetLeft-nav.clientWidth/2);
 }
 try{draw();pop.showModal();win.addEventListener('beforeunload',onUnload)}catch(e){leave(true);throw e}
 return {close:()=>leave(true)};
}
