import {createReview,layoutPoint,validPaperPoints} from './review-model.mjs';
import {paperFieldLimit} from './answer-fields.mjs';
import {downloadPaperForm} from './review-export.mjs';

// One controller for the regular teacher dialog and the private offline copy.
// Coordinates never depend on the display zoom or the viewport.
export function mountReview(host,{sheet,scores=[],title='Original prüfen',commit=null,finish=null,
  openFile=null,saveCopy=null,saveStudent=null,student=false,notice='',jump=null}={}){
  const doc=host.ownerDocument,model=createReview(sheet,scores);
  const el=(name,cls,value)=>{
    const node=doc.createElement(name);
    if(cls)node.className='gcr-'+cls;
    if(value)node.textContent=value;
    return node;
  };
  const button=(text,handler,cls='button')=>{
    const b=el('button',cls,text);b.type='button';b.addEventListener('click',handler);return b;
  };
  const select=(label,fn)=>{
    const box=el('select','select');box.setAttribute('aria-label',label);
    box.onchange=()=>fn(box.value);return box;
  };
  const option=(parent,label,value)=>{
    const o=el('option',null,label);o.value=String(value);parent.append(o);
  };
  const root=el('div','review');
  root.dataset.telemetryPrivate='';root.setAttribute('aria-label',title);
  const head=el('div','head'),total=el('div','total');
  const name=el('div','name'),headActions=el('div','head-actions');
  name.append(el('strong',null,title),total);
  if(openFile)headActions.append(button('Andere Probe öffnen',openFile));
  if(finish)headActions.append(button('Zurück',finish));
  if(student)headActions.append(button('Drucken',()=>doc.defaultView.print()));
  head.append(name,headActions);
  const toolbar=el('div','toolbar'),nav=el('div','nav'),tabs=el('div','tabs');
  const viewport=el('div','scroll'),paper=el('div','paper'),img=el('img');
  img.alt='';img.draggable=false;
  const previous=button('‹',()=>go(index-1),'icon'),next=button('›',()=>go(index+1),'icon');
  previous.setAttribute('aria-label','Vorherige Seite');next.setAttribute('aria-label','Nächste Seite');
  const pages=select('Seite',n=>go(Number(n))),zoom=select('Vergrößerung',()=>size());
  sheet.pages.forEach((p,i)=>option(pages,'Seite '+p.page+' von '+sheet.pages.length,i));
  for(const [text,value] of [['Einpassen',1],['125 %',1.25],['150 %',1.5],['200 %',2],['250 %',2.5]])option(zoom,text,value);
  nav.append(previous,pages,next,zoom);
  const modeButtons=new Map();
  for(const [key,caption] of [['edit','Felder'],['try','Ausprobieren'],['clean','Original']]){
    const b=button(caption,()=>switchMode(key),'tab');modeButtons.set(key,b);tabs.append(b);
  }
  toolbar.append(nav);if(!student)toolbar.append(tabs);
  const body=el('div','body'),side=el('div','side'),panel=el('div','panel');
  const summary=el('div','summary'),tools=el('div','tools'),footer=el('div','footer');
  const changeTools=el('div','row'),add=button('+ Feld',()=>choose('place')),split=button('Aufgabe teilen',()=>choose('cut'));
  const undo=button('Rückgängig',()=>mutate(()=>model.undo(),'Zurückgenommen.'));
  const redo=button('Wiederholen',()=>mutate(()=>model.redo(),'Wiederhergestellt.'));
  const selected=el('div','selected'),fieldText=el('div','field-text');
  const remove=button('Feld löschen',()=>deleteBox(),'remove');
  selected.append(fieldText,remove);
  const more=el('details','more');more.append(el('summary',null,'Aufgaben anpassen'));
  const mergeList=el('div','merge');
  const whole=button('Ganze Seite als Aufgabe',()=>mutate(()=>model.whole(index),'Die gesamte Seite ist eine Aufgabe. Punkte bitte prüfen.'));
  const reset=button('Erkennung wiederherstellen',()=>mutate(()=>model.reset(),'Ursprüngliche Felder und Punkte wiederhergestellt.'));
  more.append(mergeList,whole,reset);
  const keys=el('details','keys');
  keys.append(el('summary',null,'Tastaturbefehle'),el('div','hint','Wähle ein Feld mit Tab. Pfeiltasten verschieben es, mit Umschalt änderst du die Größe. Halte Alt für einzelne Bildpunkte. Entf löscht das Feld, Esc beendet das Werkzeug.'));
  const actions=el('div','row');actions.append(add,split);
  changeTools.append(undo,redo);tools.append(actions,selected,changeTools,more);
  const status=el('div','status');status.setAttribute('role','status');status.hidden=true;
  const instruction=el('div','hint'),scoreboard=el('div','scores');
  const consent=el('label','consent'),confirm=el('input');confirm.type='checkbox';
  consent.append(confirm,doc.createTextNode('Aufgaben, Bilder, Felder und Punkte stimmen.'));
  const submit=button('Im Editor öffnen',submitToEditor,'primary');
  if(commit)footer.append(consent,submit);
  if(saveCopy)footer.append(button('Arbeitskopie sichern',()=>saveCopy(model.read(),model.scores()),'primary'));
  const exportPDF=button('Ausfüllbare PDF speichern',savePDF);
  if(saveCopy)footer.append(exportPDF);
  else if(commit)more.append(exportPDF);
  if(saveStudent)footer.append(button('Schülerblatt speichern',()=>saveStudent(model.read(),model.scores())));
  const clear=button('Eingaben leeren',()=>{answers.clear();paint();message('Alle Testeingaben wurden geleert.');});
  panel.append(summary,tools,instruction,clear,scoreboard,keys);
  if(notice)panel.append(el('div','notice',notice));
  side.append(panel,status,footer);
  viewport.tabIndex=0;viewport.setAttribute('aria-label','Originalblatt');
  viewport.append(paper);body.append(viewport);if(!student)body.append(side);
  root.append(head,toolbar,body);host.append(root);
  let index=0,mode=student?'try':'edit',tool='',id='',layout=model.read(),drag=null,busy=false;
  const answers=new Map();
  let active=layout.pages[index];
  const msg={
    edit:'Ziehe ein Feld zum Verschieben. Am Griff unten rechts änderst du die Größe.',
    place:'Ziehe ein Rechteck an der Antwortstelle auf oder tippe einmal auf die freie Fläche.',
    cut:'Tippe auf die freie Zeile zwischen zwei Aufgaben. Trage danach die Punkte der beiden Teile ein.',
    clean:'Das unveränderte Aufgabenblatt ohne Markierungen.',
    try:'Teste die Felder wie deine Klasse. Testeingaben bleiben im Browser und werden nicht übernommen.'
  };
  function message(text,error=false){
    status.textContent=text;status.dataset.error=String(error);status.hidden=!text;
  }
  async function savePDF(){
    if(busy)return;
    const active=()=>root.isConnected&&(!commit||host.open);
    busy=true;root.inert=true;exportPDF.textContent='PDF wird erstellt …';
    try{
      await downloadPaperForm(doc,model.read(),active);
      if(active())message('Leere PDF vorbereitet. Prüfe die Datei vor der Weitergabe.');
    }catch(e){
      if(active())message(e.message?.startsWith('Bitte ')?e.message:'Die PDF konnte nicht erstellt werden. Prüfe die Felder und die Dateigröße.',true);
    }finally{
      busy=false;root.inert=false;exportPDF.textContent='Ausfüllbare PDF speichern';
      if(active())exportPDF.focus({preventScroll:true});
    }
  }
  function size(){
    const available=Math.max(200,viewport.clientWidth-2*parseFloat(doc.defaultView.getComputedStyle(viewport).paddingLeft||'0'));
    paper.style.width=Math.floor(Math.min(990,available)*Number(zoom.value))+'px';
    paper.style.aspectRatio=active.width+' / '+active.height;
  }
  const resize=doc.defaultView.ResizeObserver?new doc.defaultView.ResizeObserver(size):null;
  resize?.observe(viewport);
  function go(i){
    if(busy||i<0||i>=layout.pages.length)return;
    index=i;id=tool='';drag=null;message('');paint();viewport.scrollTop=viewport.scrollLeft=0;
  }
  function switchMode(value){
    mode=value;tool=id='';drag=null;paint();message('');
  }
  function choose(key){
    tool=tool===key?'':key;id='';paint();message('');
    if(tool)viewport.focus({preventScroll:true});
  }
  function mutate(fn,text='',focusId=''){
    if(busy)return false;
    try{
      fn();confirm.checked=false;layout=model.read();id=focusId;tool='';paint();message(text);
      if(id)paper.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
      return true;
    }catch(error){message(error.message,true);return false;}
  }
  function deleteBox(){
    if(!id)return;
    const removed=id;
    if(mutate(()=>model.remove(index,removed),'Feld entfernt.')){answers.delete(removed);undo.focus({preventScroll:true});}
  }
  function position(n,f){
    for(const [key,value] of Object.entries({left:f.x/active.width,top:f.y/active.height,
      width:f.w/active.width,height:f.h/active.height}))n.style[key]=value*100+'%';
  }
  function totals(){
    const all=layout.pages.flatMap(p=>p.tasks),n=layout.pages.reduce((s,p)=>s+p.fields.length,0);
    const sum=model.total();
    total.textContent=all.length+(all.length===1?' Aufgabe':' Aufgaben')+'  ·  '+n+(n===1?' Feld':' Felder')+
      (sum?'  ·  '+String(sum).replace('.',',')+(sum===1?' Punkt':' Punkte'):'');
    undo.disabled=!model.canUndo;redo.disabled=!model.canRedo;
  }
  function mark(value){
    id=value;
    for(const n of paper.querySelectorAll('[data-box]'))n.setAttribute('aria-pressed',String(n.dataset.box===id));
    const f=active.fields.find(v=>v.id===id);
    selected.hidden=!f;
    if(f)fieldText.textContent=f.label;
  }
  function showScores(){
    scoreboard.replaceChildren(el('strong',null,'Punkte auf dieser Seite'));
    mergeList.replaceChildren();
    for(const [i,t] of active.tasks.entries()){
      const n=active.fields.filter(f=>f.task===t.task).length;
      const row=el('div','task-row');
      const locate=button('Aufgabe '+t.task,()=>{
        viewport.scrollTop=Math.max(0,t.y/active.height*paper.clientHeight-20);
        viewport.scrollLeft=0;mark('');message('Aufgabe '+t.task+' im Original.');
        const part=paper.querySelector('[data-part="'+t.task+'"]');
        if(part){part.classList.add('gcr-found');setTimeout(()=>part.classList.remove('gcr-found'),1400);}
      },'locate');
      const sub=el('span',null,n>paperFieldLimit?'Bitte teilen':n===0?'Freie Antwort':n+(n===1?' Feld':' Felder'));
      if(n===0||n>paperFieldLimit)sub.className='gcr-check';
      locate.append(sub);
      const points=el('input','points');points.type='number';points.min='.5';points.max='100';points.step='.5';
      points.setAttribute('aria-label','Punkte für Aufgabe '+t.task);
      points.value=model.scores()[t.task-1]??'';points.placeholder='–';
      points.oninput=()=>{
        confirm.checked=false;
        const v=points.valueAsNumber,ok=validPaperPoints(v);
        model.score(t.task,ok?v:null);points.setAttribute('aria-invalid',String(!ok));
        message(ok?'':'Bitte 0,5 bis 100 Punkte in halben Schritten eintragen.',!ok);totals();
      };
      row.append(locate,points);scoreboard.append(row);
      if(i+1<active.tasks.length)mergeList.append(button('Aufgaben '+t.task+' und '+active.tasks[i+1].task+' verbinden',
        ()=>mutate(()=>model.merge(index,t.task),'Aufgaben verbunden. Prüfe den neuen Punktwert.')));
    }
  }
  function paint(){
    active=layout.pages[index];
    pages.value=String(index);previous.disabled=index===0;next.disabled=index===layout.pages.length-1;
    root.dataset.mode=mode;root.dataset.tool=tool;
    if(img.getAttribute('src')!==active.image){img.src=active.image;img.alt='Aufgabenblatt, Seite '+active.page;}
    paper.replaceChildren(img);
    for(const [key,b] of modeButtons)b.setAttribute('aria-pressed',String(mode===key));
    for(const [key,b] of [['place',add],['cut',split]])b.setAttribute('aria-pressed',String(tool===key));
    tools.hidden=keys.hidden=mode!=='edit';clear.hidden=mode!=='try';scoreboard.hidden=mode!=='edit';
    summary.textContent=mode==='edit'?'Antwortfelder':mode==='try'?'Schüleransicht':'Vorlage';
    instruction.textContent=msg[tool||mode];
    if(mode==='edit')for(const t of active.tasks){
      const area=el('div','area');area.dataset.part=String(t.task);position(area,t);paper.append(area);
    }
    if(mode!=='clean')for(const f of active.fields){
      const n=el(mode==='edit'?'button':'textarea',mode==='edit'?'box':'answer');
      position(n,f);n.setAttribute('aria-label',f.label);
      if(mode==='edit'){
        n.type='button';n.dataset.box=f.id;n.title=f.label;
        n.setAttribute('aria-keyshortcuts','Delete ArrowUp ArrowDown ArrowLeft ArrowRight');
        n.append(el('span','handle'));
        n.onfocus=()=>{if(!tool)mark(f.id);};
        n.onclick=()=>{if(!tool&&n.isConnected)mark(f.id);};
        n.onkeydown=e=>{
          if(tool)return;
          if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();mark(f.id);deleteBox();return;}
          if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return;
          e.preventDefault();
          const d=Math.round((e.altKey?1:Math.max(1,active.width/620))*(e.key==='ArrowLeft'||e.key==='ArrowUp'?-1:1));
          const vertical=e.key==='ArrowUp'||e.key==='ArrowDown',key=e.shiftKey?(vertical?'h':'w'):(vertical?'y':'x');
          mutate(()=>model.edit(index,f.id,{...f,[key]:f[key]+d}),'',f.id);
        };
      }else{
        n.rows=1;n.maxLength=20000;n.autocomplete='off';n.value=answers.get(f.id)||'';
        n.style.setProperty('--gcr-line-fit','max(5px,calc('+85*f.h/active.width+'cqw - 2px))');
        n.oninput=()=>answers.set(f.id,n.value);
      }
      paper.append(n);
    }
    showScores();mark(id);totals();size();
    if(jump)jump({page:active.page,mode});
  }
  const point=e=>layoutPoint(active,paper.getBoundingClientRect(),e.clientX,e.clientY);
  paper.onpointerdown=e=>{
    if(mode!=='edit'||busy||drag||e.button!==0||!e.isPrimary)return;
    const hit=e.target.closest('[data-box]');
    if(!hit&&!tool){mark('');return;}
    const source=tool?null:active.fields.find(f=>f.id===hit.dataset.box);
    const type=tool||(e.target.closest('.gcr-handle')?'resize':'move');
    const start=point(e);
    e.preventDefault();
    if(source){mark(source.id);hit.focus({preventScroll:true});}
    let preview=source?hit:el('div','ghost');
    if(!source)paper.append(preview);
    drag={source,start,type,preview,pointerId:e.pointerId};
    paper.setPointerCapture(e.pointerId);
  };
  function proposal(e){
    const {source:f,start,type}=drag,now=point(e),dx=now.x-start.x,dy=now.y-start.y;
    if(type==='cut')return {x:0,y:now.y,w:active.width,h:3};
    if(type==='resize')return {x:f.x,y:f.y,w:f.w+dx,h:f.h+dy};
    if(type==='move')return {x:f.x+dx,y:f.y+dy,w:f.w,h:f.h};
    if(Math.hypot(dx,dy)<active.width*.008){
      const t=active.tasks.find(t=>start.x>=t.x&&start.x<t.x+t.w&&start.y>=t.y&&start.y<t.y+t.h);
      const w=Math.min(t?.w||active.width,Math.round(active.width*.24)),h=Math.round(active.width*.034);
      const x=Math.max(t?.x||0,Math.min((t?t.x+t.w:active.width)-w,start.x-Math.floor(w/2)));
      const y=Math.max(t?.y||0,Math.min((t?t.y+t.h:active.height)-h,start.y-Math.floor(h/2)));
      return {x,y,w,h};
    }
    return {x:Math.min(start.x,now.x),y:Math.min(start.y,now.y),w:Math.abs(dx),h:Math.abs(dy)};
  }
  paper.onpointermove=e=>{if(drag?.pointerId===e.pointerId)position(drag.preview,proposal(e));};
  paper.onpointerup=e=>{
    if(drag?.pointerId!==e.pointerId)return;
    const {source,type}=drag,box=proposal(e);
    drag=null;
    if(type==='move'&&box.x===source.x&&box.y===source.y)return;
    const ok=mutate(()=>{
      if(type==='cut')model.split(index,box.y);
      else if(type==='place')model.add(index,box);
      else model.edit(index,source.id,box);
    },type==='cut'?'Aufgabe getrennt. Bitte Punkte eintragen.':type==='place'?'Feld hinzugefügt.':'Feld angepasst.',source?.id||'');
    if(!ok)paint();
  };
  paper.onpointercancel=paper.onlostpointercapture=e=>{if(drag?.pointerId===e.pointerId){drag=null;paint();}};
  root.onkeydown=e=>{
    if(e.key==='Escape'&&(tool||drag)){
      e.preventDefault();e.stopPropagation();drag=null;tool='';paint();
    }
    if(mode==='edit'&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&e.target.tagName!=='INPUT'){
      e.preventDefault();(e.shiftKey?redo:undo).click();
    }
  };
  async function submitToEditor(){
    if(busy||!commit)return;
    const points=model.scores();
    for(const [i,p] of layout.pages.entries()){
      const invalid=p.tasks.find(t=>!validPaperPoints(points[t.task-1])||p.fields.filter(f=>f.task===t.task).length>paperFieldLimit);
      if(!invalid)continue;
      switchMode('edit');go(i);
      if(!validPaperPoints(points[invalid.task-1])){
        message('Trage die Punkte für Aufgabe '+invalid.task+' ein.',true);
        scoreboard.querySelectorAll('input')[p.tasks.indexOf(invalid)]?.focus();
      }else message('Teile Aufgabe '+invalid.task+' in Abschnitte mit höchstens '+paperFieldLimit+' Feldern.',true);
      return;
    }
    if(!confirm.checked){message('Bestätige bitte die Prüfung am Original.',true);confirm.focus();return;}
    busy=true;body.inert=true;head.inert=true;toolbar.inert=true;submit.textContent='Entwurf wird vorbereitet …';
    try{await commit(model.read(),points);}
    catch(e){message(e.message||'Die Übernahme wurde gestoppt.',true);}
    finally{busy=false;body.inert=head.inert=toolbar.inert=false;submit.textContent='Im Editor öffnen';}
  }
  paint();
  return {model,refresh:size,suggest(values){
    if(model.canUndo||model.canRedo||busy||confirm.checked||scoreboard.contains(doc.activeElement))return;
    if(!values.some(validPaperPoints))return;
    values.forEach((v,i)=>{if(validPaperPoints(v))model.score(i+1,v);});showScores();totals();
  },dispose(){resize?.disconnect();drag=null;answers.clear();root.remove();img.removeAttribute('src');}};
}
