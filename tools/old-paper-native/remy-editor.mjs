import {remyPaperTypes,remySourceReady,remyQuestion,remyGapRows,remyGapPreview,paperFieldNames,paperPrompt,paperRegion} from './remy-format.mjs';
import {hasWorkingNote} from './answer-fields.mjs';
import {publicLayerCard} from './paper-flow.mjs';

// Undo belongs to one open editor only. The original, its media and its
// teacher-only answers do not become properties of a converted question.
const paperUndo=new WeakMap();
function remyDom(doc){
  const make=(tag,copy,cls)=>{
    const node=doc.createElement(tag);
    if(copy)node.textContent=copy;
    if(cls)node.className=cls;
    return node;
  };
  const button=(label,fn,primary=false)=>{
    const b=make('button',label,'button '+(primary?'primary':'secondary'));
    b.type='button';b.onclick=fn;return b;
  };
  const select=(title,rows)=>{
    const el=make('select');el.setAttribute('aria-label',title);
    for(const [value,name] of rows){
      const o=make('option',name);o.value=value;el.append(o);
    }
    return el;
  };
  const group=(title,control)=>{
    const label=make('label',title);
    label.append(control);return label;
  };
  return {make,button,select,group};
}
function openPaperWindow({card,q,current},title){
  const d=card.ownerDocument,{make,button}=remyDom(d);
  const before=JSON.stringify(q);
  const el=make('dialog',null,'gcp-format');el.dataset.telemetryPrivate='';
  const head=make('div',null,'gcp-head'),body=make('div',null,'gcp-body'),foot=make('div',null,'gcp-foot');
  el.setAttribute('aria-label',title);
  head.append(make('strong',title),make('span','Aufgabe '+q.position+' · '+String(q.points).replace('.',',')+' '+(q.points===1?'Punkt':'Punkte')));
  const error=make('div',null,'gcp-alert');error.setAttribute('role','alert');
  const stop=()=>{if(el.open)el.close();el.remove();};
  foot.append(error,button('Abbrechen',stop));
  el.append(head,body,foot);d.body.append(el);
  const observer=new d.defaultView.MutationObserver(()=>{if(!card.isConnected||!current())stop();});
  observer.observe(d.body,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','class']});
  el.addEventListener('close',()=>{observer.disconnect();el.remove();},{once:true});
  const valid=()=>{if(!current()||!card.isConnected||!el.open||JSON.stringify(q)!==before){stop();return false;}return true;};
  return {el,body,foot,error,stop,valid};
}

export function mountPaperChoice(options) {
  const {card,q,current,commit}=options,prior=paperUndo.get(q);
  if(!prior&&!remySourceReady(q))return false;
  const {make,button}=remyDom(card.ownerDocument);
  const row=make('div',null,'gcp-convert');row.dataset.telemetryPrivate='';
  if(prior){
    row.append(make('span','Remy-Aufgabe · bis zum Schließen des Editors rückgängig zu machen.'),
      button('Zurück zum Original',()=>{
        if(!current())return;
        const win=openPaperWindow(options,'Original wiederherstellen?');
        win.el.classList.add('gcp-confirm');
        win.body.append(make('p','Die ursprünglichen Felder, das Bild und die damalige Bewertung ersetzen deine Änderungen an dieser Aufgabe.'));
        win.foot.append(button('Original wiederherstellen',()=>{
          if(!win.valid()||paperUndo.get(q)!==prior)return;
          if(commit(prior)!==false){paperUndo.delete(q);win.stop();}
        },true));
        win.el.showModal();
      }));
  }else{
    const n=paperFieldNames(q).length;
    row.append(make('span','Original · '+n+(n===1?' Antwortfeld':' Antwortfelder')+
      (hasWorkingNote(q)?' + 1 freiwillige Nebenrechnung':'')),
      button('Als Remy-Aufgabe bearbeiten',()=>openPaperChoice(options,'multi')));
  }
  card.querySelector('.questionGrid').after(row);
  return true;
}

export function openPaperChoice(options,initial){
  const {card,q,current,commit}=options;
  if(!current()||!card.isConnected||!remySourceReady(q)||!remyPaperTypes.some(([id])=>id===initial))return false;
  const doc=card.ownerDocument,{make,button,select,group}=remyDom(doc);
  const win=openPaperWindow(options,'Als Remy-Aufgabe bearbeiten');
  const {el,body,foot,error,stop,valid}=win;
  const left=make('div',null,'gcp-source'),right=make('div',null,'gcp-edit');
  const pic=make('img');pic.alt='Bisherige Aufgabe';pic.src=q.imageDataUrl;
  const frame=make('div',null,'gcp-picture');frame.append(pic);
  const layer=publicLayerCard(q);
  const parts=(layer?.parts||[]).filter(p=>p.kind==='image'&&p.w>=20&&p.h>=20);
  const media=select('Bild für die Klasse',[['original','Ganze Aufgabe als Abbildung'],
    ['area','Eigener Bildausschnitt'],...parts.map((p,i)=>['part'+i,'Nur Abbildung '+(i+1)]),['none','Ohne Bild']]);
  const thumb=make('img');thumb.alt='Gewählter Bildausschnitt';thumb.hidden=true;
  const warning=make('p');
  const box=make('div',null,'gcp-box'),tools=make('div',null,'gcp-crop-tools');
  const sizes=make('div',null,'gcp-edges');
  const fields=['Links','Oben','Rechts','Unten'].map(label=>{
    const input=make('input');
    input.type='number';input.inputMode='numeric';input.min='0';input.max='99';input.step='1';input.value='0';
    input.setAttribute('aria-label',label+' abschneiden in Prozent');
    input.oninput=mediaChanged;sizes.append(group(label+' %',input));return input;
  });
  tools.append(make('p','Ziehe auf dem Original einen Rahmen. Oder gib an, wie viel du an jeder Seite abschneiden möchtest.'),
    sizes,button('Ausschnitt zurücksetzen',()=>{setEdges([0,0,0,0]);mediaChanged();}));
  frame.append(box);
  const readEdges=()=>fields.map(f=>f.valueAsNumber);
  const setEdges=values=>fields.forEach((f,i)=>{f.value=String(values[i]);});
  const pointer=e=>{
    const r=pic.getBoundingClientRect();
    const pct=v=>Math.min(100,Math.max(0,Math.round(v*100)));
    return [pct((e.clientX-r.left)/r.width),pct((e.clientY-r.top)/r.height)];
  };
  const extend=e=>{
    const [x,y]=pointer(e),[a,b]=drag.start;
    return [Math.min(x,a),Math.min(y,b),100-Math.max(x,a),100-Math.max(y,b)];
  };
  const showBounds=([l,t,r,b])=>{box.hidden=false;box.style.inset=t+'% '+r+'% '+b+'% '+l+'%';};
  let cropped='',drag=null;
  frame.onpointerdown=e=>{
    if(media.value!=='area'||!pic.naturalWidth||drag||e.button!==0||!e.isPrimary)return;
    e.preventDefault();frame.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,start:pointer(e)};
  };
  frame.onpointermove=e=>{if(drag?.id===e.pointerId)showBounds(extend(e));};
  frame.onpointerup=e=>{
    if(drag?.id!==e.pointerId)return;
    const edges=extend(e);drag=null;
    if(paperRegion(pic.naturalWidth,pic.naturalHeight,edges))setEdges(edges);
    mediaChanged();
  };
  frame.onpointercancel=frame.onlostpointercapture=e=>{
    if(drag?.id===e.pointerId){drag=null;mediaChanged();}
  };
  function mediaChanged(){
    error.textContent='';cropped='';thumb.hidden=true;box.hidden=true;
    const manual=media.value==='area';
    tools.hidden=!manual;frame.classList.toggle('gcp-cropping',manual);
    if(media.value==='none'){warning.textContent='Nur der neue Text und die neuen Antworten sind in der Schüleransicht sichtbar.';return;}
    if(media.value==='original'){
      warning.textContent='Die gedruckten Felder sind Teil des Bildes. Die Klasse antwortet darunter im neuen Format.';return;
    }
    if(!pic.naturalWidth||!pic.naturalHeight||
      !manual&&(pic.naturalWidth!==layer?.crop.width||pic.naturalHeight!==layer?.crop.height)){
      warning.textContent='Warte, bis das Original geladen ist.';return;
    }
    const p=manual?paperRegion(pic.naturalWidth,pic.naturalHeight,readEdges()):parts[Number(media.value.slice(4))];
    if(!p){warning.textContent='Der Ausschnitt ist zu klein. Vergrößere den Rahmen oder prüfe die Ränder.';return;}
    if(manual)showBounds(readEdges());
    const canvas=make('canvas');canvas.width=p.w;canvas.height=p.h;
    const ctx=canvas.getContext('2d');
    if(!ctx){warning.textContent='Der Browser kann dieses Bild nicht zuschneiden.';return;}
    ctx.fillStyle='white';ctx.fillRect(0,0,p.w,p.h);
    ctx.drawImage(pic,p.x,p.y,p.w,p.h,0,0,p.w,p.h);
    cropped=canvas.toDataURL('image/jpeg',.94);
    if(cropped.length>750000)cropped=canvas.toDataURL('image/jpeg',.82);
    canvas.width=canvas.height=0;
    thumb.src=cropped;thumb.hidden=false;
    warning.textContent='Prüfe, ob der Ausschnitt alle nötigen Angaben enthält.';
  }
  pic.onload=mediaChanged;media.onchange=mediaChanged;mediaChanged();
  left.append(make('strong','Original'),frame,group('Bild für die Klasse',media),tools,thumb,warning,
    make('p','Alte Antwortfelder und Lösungen werden im Entwurf ersetzt. Du kannst bis zum Schließen des Editors zum Original zurückkehren. Es startet kein KI-Auftrag.'));
  const format=select('Antwortformat',remyPaperTypes);format.value=initial;
  const prompt=make('textarea');prompt.rows=4;prompt.maxLength=2000;
  prompt.placeholder='Schreibe hier die Aufgabe für deine Klasse.';
  const edit=make('div',null,'gcp-details');
  right.append(group('Antwortformat',format),group('Arbeitsauftrag',prompt),edit);
  body.append(left,right);
  const versions=new Map(),initialText=paperPrompt(q);
  let draft;
  function reset(){
    if(draft)draft.text=prompt.value;
    const type=format.value;
    if(!versions.has(type))versions.set(type,{type,text:initialText,options:[{text:'',correct:false},{text:'',correct:false}]});
    draft=versions.get(type);
    prompt.value=draft.text;prompt.oninput=null;
    error.textContent='';edit.replaceChildren();
    if(['multi','single','dropdown'].includes(type)){
      const many=type==='multi',choices=make('div',null,'gcp-options');
      const add=button('Antwort hinzufügen',()=>{
        if(draft.options.length>=20)return;
        draft.options.push({text:'',correct:false});draw();
        choices.lastElementChild.querySelector('input[type=text]').focus();
      });
      const draw=()=>{
        choices.replaceChildren();add.disabled=draft.options.length>=20;
        draft.options.forEach((value,i)=>{
          const name='Antwort '+(i+1);
          const row=make('div',null,'gcp-option'),yes=make('input'),input=make('input');
          yes.type=many?'checkbox':'radio';yes.name='gcp-correct';
          yes.setAttribute('aria-label',name+' richtig');yes.checked=value.correct;
          yes.onchange=()=>{
            if(!many)draft.options.forEach(o=>{o.correct=false;});
            value.correct=yes.checked;
          };
          input.type='text';input.maxLength=1000;input.setAttribute('aria-label',name);
          input.placeholder=name;input.value=value.text;input.oninput=()=>{value.text=input.value;};
          const remove=button('×',()=>{
            if(draft.options.length<=2)return;
            draft.options.splice(i,1);draw();
            (choices.children[i]||choices.lastElementChild).querySelector('input[type=text]').focus();
          });
          remove.disabled=draft.options.length===2;remove.setAttribute('aria-label',name+' entfernen');
          const hit=make('label');hit.append(yes);row.append(hit,input,remove);choices.append(row);
        });
      };
      draw();
      edit.append(make('p',many?'Markiere alle richtigen Antworten.':'Markiere genau eine richtige Antwort.'),choices,add);
    }else if(type==='gapfill'){
      const preview=make('div',null,'gcp-preview');
      const show=()=>{preview.textContent=remyGapPreview(prompt.value);};
      const mark=button('Lücke markieren',()=>{
        const a=prompt.selectionStart,b=prompt.selectionEnd,value=prompt.value.slice(a,b);
        if(/[[\]\n]/u.test(value)||prompt.value.length+3>prompt.maxLength){
          error.textContent='Markiere ein Wort oder eine Zahl ohne Klammern.';return;
        }
        prompt.setRangeText('['+(value||' ')+']',a,b,'end');
        prompt.focus();prompt.setSelectionRange(a+1,a+1+(value||' ').length);show();
      });
      const names=paperFieldNames(q),actions=make('div',null,'gcp-tools');actions.append(mark);
      if(names.length){
        const insert=button(names.length+(names.length===1?' Feld als Lücke':' Felder als Lücken'),()=>{
          const values=remyGapRows(names),start=prompt.value.trimEnd();
          const next=(start?start+'\n':'')+values;
          if(next.length>prompt.maxLength){error.textContent='Kürze den Arbeitsauftrag, damit alle Lücken Platz haben.';return;}
          prompt.value=next;insert.disabled=true;prompt.focus();
          const at=next.indexOf('[ ]',start.length)+1;prompt.setSelectionRange(at,at+1);show();
        });
        actions.append(insert);
      }
      edit.append(actions,make('p','Markiere Wörter im Text oder setze für jedes Feld eine Lösung in eckige Klammern. Alternativen gehen mit [vier|4].'),
        make('strong','Text für die Klasse'),preview);
      prompt.oninput=show;show();
    }else if(type==='number'){
      const fields=make('div',null,'gcp-number');
      for(const [key,name] of [['numericAnswer','Richtiges Ergebnis'],['unit','Einheit'],['tolerance','Toleranz']]){
        const input=make('input');input.type='text';input.maxLength=60;
        if(key!=='unit')input.inputMode='decimal';
        input.setAttribute('aria-label',name);input.value=draft[key]??(key==='tolerance'?'0':'');
        input.oninput=()=>{draft[key]=input.value;};
        fields.append(group(name,input));
      }
      edit.append(fields);
    }else if(type==='truefalse'){
      const pick=select('Lösung',[['','Bitte wählen'],['yes','Richtig'],['no','Falsch']]);
      if(typeof draft.correctBoolean==='boolean')pick.value=draft.correctBoolean?'yes':'no';
      pick.onchange=()=>{draft.correctBoolean=pick.value?pick.value==='yes':undefined;};edit.append(group('Lösung',pick));
    }else edit.append(make('p','Die Klasse schreibt in ein freies Textfeld. Du bewertest die Antwort selbst.'));
  }
  format.onchange=reset;reset();
  el.addEventListener('input',()=>{error.textContent='';});
  foot.append(button('Aufgabe übernehmen',()=>{
    if(!valid())return;
    let next;
    try{
      if(drag)throw Error('Beende zuerst die Auswahl im Bild.');
      const useCrop=media.value==='area'||media.value.startsWith('part');
      next=remyQuestion(q,{...draft,text:prompt.value,media:useCrop?'crop':media.value,crop:cropped});
    }catch(e){error.textContent=e.message;return;}
    if(!valid())return;
    paperUndo.set(next,q);
    if(commit(next)===false){paperUndo.delete(next);stop();return;}
    stop();
  },true));
  el.showModal();
  return true;
}
