import {remyControls,paintNativeFields,previewNativeCard} from './native-fields.mjs';
import {nativeTypes,nativeDraft,nativeEditorReady,nativeFromSaved,compileNativeCard,nativeStatus,asNativeType} from './native-tasks.mjs';
import {printDocument,readPrivatePrint,readNativeSet,readPrintedGrades,suggestScanGrades,scanKeyOffer,acceptScanKey} from './native-reading.mjs';
import {nativePriceSet} from './native-price.mjs';
import {suggestNativeDrawings} from './native-vision.mjs';

const nativeTypeName=t=>nativeTypes.find(([value])=>value===t)?.[1]||'Aufgabe';
const taskDecimal=n=>String(n).replace('.',',');
function nativeDialog({doc,model,sheet,keyPages,current,commit,single=false,position=1,onExit=()=>{}}){
  const {node,button,input,field,select,check}=remyControls(doc),cache=new Map();
  const tasks=model.tasks;
  const dialog=node('dialog','','rnDialog'+(single?' rnSingle':''));
  dialog.dataset.telemetryPrivate='';dialog.dataset.pane='edit';
  dialog.setAttribute('aria-label',single?'Aufgabe gestalten':'Als Remy-Aufgaben aufbauen');
  const top=node('header','','rnHead'),brand=node('div','','rnBrand');
  const title=node('strong',single?'Aufgabe '+position+' gestalten':'Als Remy-Aufgaben aufbauen');
  const badge=node('span','','rnTotal');
  brand.append(title,badge);top.append(brand);
  let index=0,mode='preview',busy=false,removed=null,stopped=false,changed=false;
  const content=node('div','','rnBody'),left=node('nav','','rnNav'),space=node('div','','rnWorkspace'),
    form=node('section','','rnEdit'),right=node('section','','rnRight'),nav=node('div','','rnList'),
    message=node('div','','rnAlert'),foot=node('footer','','rnFoot');
  message.setAttribute('role','alert');left.setAttribute('aria-label','Aufgaben in dieser Probe');
  const changes=node('div','','rnEditFields'),info=node('div','','rnTaskTitle'),tabs=node('div','','rnTabs'),
    preview=node('div','','rnPreview'),mobile=node('div','','rnMobile');
  const safe=()=>!stopped&&dialog.open&&dialog.isConnected&&current();
  const item=()=>tasks[index];
  const okay=check('Aufgaben und Lösungen geprüft',false,()=>statusOnly());
  const consent=okay.querySelector('input');
  const submit=button(single?'Aufgabe übernehmen':'Im Editor öffnen',accept,'primary');
  const cancel=button('Abbrechen',()=>{
    if(!busy&&!changed)stop();
    else if(!busy)askDiscard();
  });
  const discard=node('div','','rnDiscard');
  discard.hidden=true;
  const stay=button('Weiter bearbeiten',()=>{discard.hidden=true;cancel.focus();});
  const drop=button('Änderungen verwerfen',()=>stop());
  discard.append(node('span','Änderungen an dieser Arbeitskopie verwerfen?'),stay,drop);
  function askDiscard(){discard.hidden=false;stay.focus();}
  const meta=node('details','','rnFold rnMeta');
  const details=node('div','','rnMetaFields');
  meta.append(node('summary','Probendaten ändern'),details);
  for(const [prop,label,max] of [['title','Titel',140],['subject','Fach',65],['grade','Klasse',32]]){
    const c=input(label,model[prop],v=>{model[prop]=v;didChange(false);},{max});
    details.append(field(label,c));
  }
  let scale=null;
  if(!single&&model.grades){
    const summary=node('p','Noten 1 bis 6 ab '+model.grades.bounds.map(([,lo])=>taskDecimal(lo)).join(' · ')+' Punkten.');
    scale=check(model.gradeOffer?'Geprüfte Bereiche übernehmen':'Notentabelle aus der Probe',model.useGrades,v=>{model.useGrades=v;didChange(false);});
    if(model.gradeOffer)details.append(node('p','Die Notenziffern waren nicht lesbar. Prüfe die Reihenfolge. Ohne Haken gilt der Standardschlüssel.'));
    details.append(scale,summary);
  }
  const shortName=(t,i)=>String(i+1)+' · '+nativeTypeName(t.type);
  const pager=node('div','','rnPager');
  const goBack=button('‹',()=>go(index-1)),forward=button('›',()=>go(index+1));
  goBack.setAttribute('aria-label','Vorherige Aufgabe');forward.setAttribute('aria-label','Nächste Aufgabe');
  const count=node('span');
  const move=(by)=>{
    const dest=index+by;if(dest<0||dest>=tasks.length)return;
    const entry=tasks.splice(index,1)[0];tasks.splice(dest,0,entry);didChange(false);go(dest);
  };
  const duplicate=button('Kopie',()=>{
    if(tasks.length>=100)return;
    tasks.splice(index+1,0,structuredClone(item()));didChange(false);go(index+1);
  });
  duplicate.setAttribute('aria-label','Aufgabe duplizieren');
  const remove=button('Entfernen',()=>{
    if(tasks.length===1)return;
    removed={at:index,item:tasks.splice(index,1)[0]};
    index=Math.min(index,tasks.length-1);didChange(false);go(index);
  });
  remove.setAttribute('aria-label','Aufgabe entfernen');
  const undo=button('Aufgabe zurückholen',()=>{
    if(!removed||tasks.length>=100)return;
    const at=Math.min(removed.at,tasks.length);tasks.splice(at,0,removed.item);removed=null;didChange(false);go(at);
  });
  const earlier=button('↑',()=>move(-1)),later=button('↓',()=>move(1));
  earlier.setAttribute('aria-label','Eine Position nach oben');later.setAttribute('aria-label','Eine Position nach unten');
  const add=button('Aufgabe ergänzen',()=>{
    if(tasks.length>=100)return;
    tasks.push({type:'text',text:'',points:1,fields:[],keys:[],colour:'teal'});didChange(false);go(tasks.length-1);
  });
  const compact=node('div','','rnCompact'),jump=node('div');
  const miniAdd=button('+',()=>add.click());miniAdd.setAttribute('aria-label','Neue Aufgabe');
  function choosePane(pane){
    dialog.dataset.pane=pane;
    editButton.setAttribute('aria-pressed',String(pane==='edit'));
    viewButton.setAttribute('aria-pressed',String(pane==='view'));
  }
  const editButton=button('Bearbeiten',()=>choosePane('edit')),viewButton=button('Ansicht',()=>choosePane('view'));
  mobile.append(editButton,viewButton);choosePane('edit');
  const context=node('p','','rnDescription');context.textContent=model.title||'';
  if(!single){
    pager.append(goBack,count,forward);
    top.append(pager);
    const head=node('span','Probe','rnOverline');
    if(model.grades)meta.querySelector('summary').textContent=model.gradeOffer?'Notenschlüssel prüfen':'Daten und Notenschlüssel';
    left.append(head,context,meta,nav,add);
    const actions=node('div','','rnActions');
    actions.append(earlier,later,duplicate,remove,undo);info.append(actions);
    compact.append(jump,miniAdd);
    if(model.warnings?.length){
      const hints=node('details','','rnFold rnCaution');
      hints.append(node('summary','Hinweise zum Einlesen'));
      for(const s of model.warnings)hints.append(node('p',s));
      left.insertBefore(hints,nav);
      if(!model.fromScan&&!model.tasks.some(t=>t.scanned))hints.open=true;
    }
  }
  const controls=node('div','','rnTopline');
  const banner=node('div','','rnFlag');
  const indicators=node('span','','rnOverline');
  const reviewKey=button('Kurzlösung prüfen',()=>{
    if(!safe()||busy||!scanKeyOffer(item()))return;
    mode='solution';drawRight();choosePane('view');right.scrollTop=0;
    preview.querySelector('button')?.focus({preventScroll:true});
  });
  controls.append(indicators,info);form.append(controls,banner,reviewKey,changes);
  const sheets=node('div','','rnStack');
  const drawRight=()=>{
    tabs.replaceChildren();
    const card=item(),offer=scanKeyOffer(card);
    const page=sheet?.pages.find(p=>p.page===card.page),answer=keyPages?.find(p=>p.page===(card.solutionPage??offer?.page));
    if(mode==='sheet'&&!page||mode==='solution'&&!answer)mode='preview';
    const tab=(v,title)=>{
      const b=button(title,()=>{mode=v;drawRight();});
      b.setAttribute('aria-pressed',String(mode===v));tabs.append(b);
    };
    tab('preview','Schüleransicht');
    if(page)tab('sheet','Vorlage');
    if(answer)tab('solution','Lösungsblatt');
    preview.replaceChildren();sheets.replaceChildren();
    if(mode==='preview'){
      previewNativeCard(card,preview,(single?position-1:index),cache);
      sheets.append(node('small','Zum Ausprobieren. Diese Antworten werden nicht gespeichert.'));
    }else{
      const paper=mode==='solution'?answer:page;
      const image=node('img','','rnPaper');
      image.src=paper.image;image.alt=mode==='solution'?'Privates Lösungsblatt':'Originale Aufgabenseite';
      const box=node('div','','rnSheetBox');
      const zoom=button('Vergrößern',()=>{
        const active=box.classList.toggle('is-zoom');zoom.textContent=active?'Einpassen':'Vergrößern';
      });
      const line=node('div','','rnLine');line.append(node('strong','Seite '+paper.page+' · nur für dich'),zoom);
      if(mode==='solution'&&offer){
        const privateKey=node('div','','rnPrivate');
        privateKey.append(node('small','Kurzlösung '+card.origin+' · nur für dich'),node('p',offer.text,'rnTranscript'));
        if(offer.ready){
          const take=button('Lösung für Aufgabe '+(index+1)+' einsetzen',()=>{
            if(!safe()||busy||item()!==card||mode!=='solution'||!take.isConnected||!acceptScanKey(card))return;
            mode='preview';didChange(false);go(index);
            changes.querySelector('select')?.focus({preventScroll:true});
          },'primary');
          privateKey.append(node('p','Vergleiche die Lösung mit dem Scan. Nur diese Aufgabe ändert sich.'),take);
        }else privateKey.append(node('p',offer.changed?'Deine Änderungen bleiben erhalten. Trage die Lösung selbst ein.':
          'Die Antwort lässt sich nicht sicher einsetzen. Trage sie selbst ein.'));
        preview.append(privateKey);
      }
      box.append(image);preview.append(line,box);
      if(mode==='solution'&&card.printedKey)sheets.append(node('p',card.printedKey,'rnTranscript'));
    }
  };
  function statusOnly(){
    const total=tasks.reduce((n,t)=>n+(Number(String(t.points).replace(',','.'))||0),0);
    const incomplete=tasks.filter(t=>!nativeStatus(t).ok).length;
    badge.textContent=single?nativeTypeName(item().type):tasks.length+' Aufgaben · '+taskDecimal(Math.round(total*100)/100)+' P'+
      (incomplete?' · '+incomplete+' unvollständig':model.total&&model.total!==total?' · Vorlage '+taskDecimal(model.total)+' P':'');
    context.textContent=model.title;
    if(scale){
      const active=total===model.grades.max;
      const box=scale.querySelector('input');box.disabled=!active;
      box.checked=!!(model.useGrades&&active);
      const label=active?(model.gradeOffer?'Geprüfte Bereiche übernehmen':'Notentabelle aus der Probe'):'Punktsumme geändert · Standardschlüssel';
      scale.querySelector('span').textContent=label;box.setAttribute('aria-label',label);
    }
    const state=nativeStatus(item());
    const warn=state.ok?item().caution:state.label;
    banner.textContent=warn?(warn==='Lösung abgleichen'?'Endwert im Scan unklar. Vergleiche die Lösung mit dem Lösungsblatt.':warn):'';
    if(warn==='Scan prüfen')banner.textContent='Scan prüfen · Vergleiche Zahlen, Zeichen und Text mit der Vorlage.';
    if(model.gradeOffer&&index===0&&!model.useGrades&&total===model.grades.max)
      banner.textContent+=(banner.textContent?' · ':'')+'Notenschlüssel prüfen. Aktuell gilt der Standardschlüssel.';
    banner.hidden=!banner.textContent;
    reviewKey.hidden=!scanKeyOffer(item());
    reviewKey.disabled=busy;
    banner.classList.toggle('rnInvalid',!state.ok);
    submit.disabled=busy||!single&&!consent.checked;
    cancel.disabled=busy;
    if(single)return;
    const t=nav.children[index];
    if(t)updateItem(t,item(),index,state);
  }
  function didChange(redrawPreview=true){
    if(!safe()||busy)return;
    changed=true;consent.checked=false;message.textContent='';statusOnly();
    if(redrawPreview&&(mode==='preview'||mode==='solution'&&scanKeyOffer(item())))drawRight();
  }
  function updateItem(button,task,i,state=nativeStatus(task)){
    const short=task.text.split('\n')[0].trim();
    button.replaceChildren(node('span',String(i+1),'rnIndex'));
    const layout=node('span','','rnNavText');
    layout.append(node('strong',nativeTypeName(task.type)),node('span',short||'Ohne Titel'));
    button.append(layout);button.classList.toggle('is-alert',state.check);
    if(state.check)button.append(node('span','!','rnWarn'));
    button.setAttribute('aria-current',String(i===index));
    button.setAttribute('aria-label',shortName(task,i)+(state.ok?'':' · unvollständig'));
  }
  function drawNav(){
    if(single)return;
    nav.replaceChildren();
    tasks.forEach((v,i)=>{const b=button('',()=>go(i));updateItem(b,v,i);nav.append(b);});
    jump.replaceChildren(select('Aufgabe auswählen',tasks.map((v,i)=>[String(i),shortName(v,i)]),String(index),s=>go(Number(s))));
    count.textContent=(index+1)+' / '+tasks.length;
    earlier.disabled=goBack.disabled=index===0;later.disabled=forward.disabled=index===tasks.length-1;
    add.disabled=miniAdd.disabled=duplicate.disabled=tasks.length>=100;
    remove.disabled=tasks.length===1;undo.hidden=!removed||tasks.length>=100;
    const b=nav.children[index];
    if(b&&dialog.open){
      const y=b.getBoundingClientRect(),r=left.getBoundingClientRect();
      if(y.bottom>r.bottom||y.top<r.top)b.scrollIntoView({block:'nearest'});
    }
  }
  const variants=new WeakMap();
  function drawFields(){
    const task=item();
    paintNativeFields(changes,task,{change:didChange,redraw:drawFields,switchType:next=>{
      const versions=variants.get(task)||new Map();
      versions.set(task.type,task);
      const prior=versions.get(next.type);
      const entry=prior?{...prior,points:task.points,motif:task.motif,colour:task.colour,neutral:task.neutral,keep:task.keep}:next;
      tasks[index]=entry;versions.set(entry.type,entry);variants.set(entry,versions);
      didChange(false);drawFields();drawNav();drawRight();form.scrollTop=0;
    }});
  }
  function go(i){
    if(i<0||i>=tasks.length||busy)return;
    index=i;message.textContent='';indicators.textContent=single?'Aufgabe bearbeiten':'Aufgabe '+(i+1);
    drawNav();drawFields();statusOnly();drawRight();choosePane('edit');form.scrollTop=0;right.scrollTop=0;
  }
  const observer=new doc.defaultView.MutationObserver(()=>{if(!current()||!dialog.isConnected)stop();});
  function stop(){
    if(stopped)return;
    stopped=true;observer.disconnect();cache.clear();
    if(dialog.open)dialog.close();dialog.remove();onExit();
  }
  async function accept(){
    if(!safe()||busy||!single&&!consent.checked)return;
    const at=tasks.findIndex(t=>!nativeStatus(t).ok);
    if(at>=0){go(at);message.textContent='Aufgabe '+(at+1)+' prüfen.';return;}
    if(!single&&!model.title.trim()){meta.open=true;meta.querySelector('input').focus();message.textContent='Gib der Probe einen Titel.';return;}
    busy=true;statusOnly();content.inert=top.inert=true;okay.inert=true;
    try{
      const done=await commit(model,()=>safe()&&busy);
      if(done===false)throw Error('Aufgabe nicht übernommen. Bitte die Angaben prüfen.');
      stop();
    }catch(error){
      if(safe())message.textContent=/^(Bitte |Prüfe |Die Zeichnung|Gib |Kürze |Aufgabe |Test konnte|Zu viele)/u.test(error?.message)?
        error.message:'Übernahme nicht möglich. Prüfe Zugang, Dateiauswahl und Angaben.';
    }finally{
      busy=false;content.inert=top.inert=okay.inert=false;
      if(safe())statusOnly();
    }
  }
  dialog.oncancel=e=>{e.preventDefault();if(!busy){if(changed)askDiscard();else stop();}};
  dialog.addEventListener('close',stop,{once:true});
  if(!single)content.append(left);
  space.append(form,right);
  right.append(tabs,preview,sheets);content.append(space);
  foot.append(message);
  if(!single)foot.append(okay);
  const buttons=node('div','','rnButtons');buttons.append(cancel,submit);foot.append(buttons);
  dialog.append(top);
  if(!single)dialog.append(compact);
  dialog.append(mobile,content,foot,discard);
  doc.body.append(dialog);go(0);
  dialog.showModal();
  observer.observe(doc.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class','hidden']});
  return {dispose:stop};
}

export function offerNativePaper({host,sheet,extracted,pair,key,worksheets,current,open}){
  const doc=host.ownerDocument,{node,button}=remyControls(doc);
  const container=node('section','','rnOffer');container.dataset.telemetryPrivate='';
  const desc=node('p','Wandle Aufgaben in Auswahl, Lücken, Rechenfelder oder Tabellen um. Vergleiche sie mit dem PDF und bearbeite jede einzeln.');
  const info=node('small','Lokale Prüfung · eigene Zeichnungen · kein KI-Auftrag');
  const message=node('p','','rnStatus');message.setAttribute('role','status');
  let load=null,editor=null;
  const begin=button('Als Remy-Aufgaben aufbauen',async()=>{
    if(!current()||load||editor)return;
    const token=load=new AbortController(),signal=token.signal;
    const live=()=>current()&&token===load&&!signal.aborted&&container.isConnected;
    const set=s=>{if(live())message.textContent=s;};
    begin.disabled=true;
    try{
      set('Aufgaben und Zahlen auf diesem Gerät lesen …');
      const elements=await extracted;
      if(!live())return;
      if(!elements)throw Error('Das Aufgabenblatt ist nicht lesbar.');
      const publicDoc=printDocument(sheet.pages,elements);
      let privateDoc=null,noKey=false;
      if(key){
        set('Privates Lösungsblatt prüfen …');
        try{privateDoc=await readPrivatePrint(key,signal,worksheets);}
        catch{signal.throwIfAborted();noKey=true;}
      }
      if(!live())return;
      const original=(pair||!key)&&await nativePriceSet(pair,sheet,printDocument(sheet.pages,elements,false),privateDoc,!key);
      const model=original||readNativeSet(publicDoc,privateDoc);
      model.fromScan=publicDoc.scanned||privateDoc?.scanned;
      model.grades=readPrintedGrades(publicDoc);
      const points=model.tasks.reduce((n,t)=>n+Number(t.points),0);
      model.useGrades=!!model.grades&&model.grades.max===points;
      if(!model.grades&&!original){
        const suggestion=suggestScanGrades(publicDoc);
        if(suggestion&&suggestion.max===points&&model.total===points){
          model.grades=suggestion;model.gradeOffer=true;
        }else if(publicDoc.scanned)model.warnings.push('Keine eindeutige Notentabelle. Prüfe den Notenschlüssel im Editor.');
      }
      if(noKey)model.warnings.push('Lösungsblatt nicht lesbar. Richtigkeit einzeln prüfen.');
      if(!live())return;
      set('Passende Zeichnungen vorbereiten …');
      await suggestNativeDrawings(sheet,model.tasks,signal);
      if(!live())return;
      set('');
      editor=nativeDialog({doc,model,sheet,keyPages:privateDoc?.sourcePages,current:live,
        commit:async(data,valid)=>{
          await open(async(makeId,active)=>nativeDraft(data,makeId,doc,()=>active()&&valid()));
        },onExit:()=>{editor=null;if(load===token){load=null;begin.disabled=false;if(begin.isConnected)begin.focus();}}});
    }catch(error){
      if(live())set(/^(Diese|Die Zahlen|Keine nummerierten|Das Aufgabenblatt|Seite |Zu viele)/u.test(error?.message)?
        error.message:'Prüfe, ob das PDF nummerierte Aufgaben mit lesbarem Text enthält.');
    }finally{
      if(!editor&&load===token){load=null;begin.disabled=false;}
    }
  },'primary');
  container.append(node('strong','In Remy bearbeiten'),desc,begin,info,message);
  host.prepend(container);
  return {dispose(){load?.abort();load=null;editor?.dispose();editor=null;container.remove();}};
}

export function editNativeQuestion({q,card,current,commit},nextType){
  if(!current()||!nativeEditorReady(q))return false;
  const doc=card.ownerDocument,before=JSON.stringify(q);
  const original=nativeFromSaved(q,doc);
  const task=nextType?asNativeType(original,nextType):original;
  const live=()=>card.isConnected&&current()&&JSON.stringify(q)===before;
  nativeDialog({doc,model:{title:'',subject:'',grade:'',tasks:[task]},current:live,single:true,position:q.position,
    commit:({tasks},valid)=>{
      if(!valid())return false;
      const next=compileNativeCard(tasks[0],q.id,q.position,doc);
      return valid()&&commit(next);
    }});
  return true;
}
export function attachNativeControl(options){
  const {q,card}=options;
  if(!nativeEditorReady(q))return false;
  const {node,button}=remyControls(card.ownerDocument);
  const row=node('div','','rnInline');row.dataset.telemetryPrivate='';
  const orig=card.querySelector('.gcp-convert');
  const edit=button(orig?'Ohne Original neu gestalten':'Aufgabe gestalten',()=>editNativeQuestion(options));
  if(orig)orig.append(edit);
  else{
    row.append(edit,node('small','Format, Felder, Motiv und Bewertung bearbeiten'));
    card.querySelector('.questionGrid').after(row);
  }
  return true;
}
