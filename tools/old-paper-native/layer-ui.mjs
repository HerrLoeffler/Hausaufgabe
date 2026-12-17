import {recoverTable} from './table-recovery.mjs';
import {recognizeLayers,currentLayerCard,restoreLayerCard,applyLayerChange,layeredDraft,layerPlan} from './paper-flow.mjs';
import {originalCrops} from './original-crops.mjs';
import {mountPartEditor} from './parts-editor.mjs';
import {isOriginalImage} from './original-view.mjs';
import {proposeOskar,coversTableCells} from './oskar-auto.mjs';

function layerNode(doc,tag,copy,cls){
  const n=doc.createElement(tag);if(copy)n.textContent=copy;if(cls)n.className=cls;return n;
}
function layerButton(doc,label,run){
  const b=layerNode(doc,'button',label,'button secondary');
  b.type='button';b.addEventListener('click',run);return b;
}
export function mountLayerEditor(host,q,current,changed){
  if(q.type!=='text'||!q.manualReview)return;
  const session=currentLayerCard(q);
  if(!session&&!isOriginalImage(q))return;
  const doc=host.ownerDocument;
  const target=layerNode(doc,'div');target.dataset.telemetryPrivate='';host.append(target);
  const alive=()=>target.isConnected&&current();
  const attach=row=>{
    target.replaceChildren();
    if(!row)return target.append(layerNode(doc,'small','Keine einzelnen Bereiche sicher erkannt. Das Aufgabenbild bleibt erhalten.'));
    if(row.base.acceptedAnswers?.length)target.append(layerNode(doc,'small','Änderungen an Text oder Bild entfernen die bisherige Musterlösung dieser Aufgabe. Bitte anschließend neu prüfen.'));
    mountPartEditor(target,{...row,current:alive,commit:async update=>{
      if(!alive()||!await applyLayerChange(q,row,update,alive))return false;
      changed();return true;
    }});
  };
  if(session)attach(session);
  else{
    const open=layerButton(doc,'Text und Bilder erkennen',async()=>{
      if(!alive())return;
      open.disabled=true;open.textContent='Bereiche werden erkannt …';
      try{
        const row=await restoreLayerCard(q);
        if(alive())attach(row);
      }catch{if(alive())attach(null);}
    });
    target.append(open);
  }
}

// The neutral request, acknowledgement and answer template remain inside
// this import. No file, exercise text or score is included in the laboratory call.
export async function offerAutomaticModel({host,bridge,current,idea,accept,authorize=null,requiredCells=0}){
  if(!bridge?.oskar||!idea||!current())return;
  const doc=host.ownerDocument;
  const headline=layerNode(doc,'strong','Oskar · '+idea.title);
  const status=layerNode(doc,'p','Die Formatprüfung läuft. Das Original bleibt erhalten.');
  host.append(headline,status);
  const usable=()=>Boolean(current()&&host.isConnected);
  try{
    const result=await proposeOskar({current:usable,wish:idea.wish,call:bridge.oskar,convert:bridge.convert});
    if(!usable())return;
    if(!result.confirm){status.textContent=result.message;return;}
    status.textContent=idea.wish+' '+result.message;
    const start=async()=>{
      if(!usable()||run.disabled)return;
      run.disabled=true;status.textContent='Oskar entwickelt und prüft das alternative Format …';
      const answer=await result.confirm();
      if(!usable())return;
      run.remove();
      if(answer.status!=='ready'){status.textContent=answer.message;return;}
      if(requiredCells>0&&!coversTableCells(answer.question,requiredCells)){
        status.textContent='Der Vorschlag enthält keine passende Tabelle mit '+requiredCells+' Eingaben. Das Original bleibt erhalten.';
        return;
      }
      status.textContent='Modellvorschlag · '+answer.title+'. Die Beispielinhalte sind neu. Das Original bleibt in deiner Vorlage.';
      const use=layerButton(doc,'Als Variante einsetzen',()=>{
        if(!usable())return;
        const chosen=use.getAttribute('aria-pressed')!=='true';
        accept(chosen?answer.question:null);
        use.setAttribute('aria-pressed',String(chosen));
        use.textContent=chosen?'Zum Original zurück':'Als Variante einsetzen';
      });
      host.append(layerNode(doc,'p',answer.question.text),use);
    };
    const run=layerButton(doc,'KI-Auftrag bestätigen',start);
    if(typeof authorize==='function'&&await authorize({limitMicros:result.limitMicros,wish:idea.wish})===true){
      if(usable())await start();
    }else if(usable())host.append(run);
  }catch{if(usable())status.textContent='Das Aufgabenlabor ist gerade nicht erreichbar. Die lokale Fassung bleibt verfügbar.';}
}

// Each import owns its controller. No File, page data or recognition result
// enters the Remy request or the markup of an individual student question.
export function mountPaperFlow({host,bridge,file,sheet,current,ideas,open,readScores,reviewed=()=>null,readLayers=recognizeLayers,cut=originalCrops,authorize=null}){
  const doc=host.ownerDocument,ctl=new AbortController(),signal=ctl.signal;
  const live=()=>!signal.aborted&&current()&&host.isConnected;
  const panel=layerNode(doc,'section',null,'gc-paper-flow');
  panel.dataset.telemetryPrivate='';
  const heading=layerNode(doc,'strong','Aufgabenblatt');
  const nav=layerNode(doc,'div',null,'gc-paper-nav');
  const page=layerNode(doc,'img');page.alt='Originalseite';page.decoding='async';
  const frame=layerNode(doc,'div',null,'gc-paper-frame');
  const info=layerNode(doc,'p','Text, Bilder und Eingabefelder werden erkannt …');
  const mode=layerButton(doc,'Original zeigen',()=>{original=!original;draw();});
  const select=layerNode(doc,'select');select.setAttribute('aria-label','Seite im Original');
  sheet.pages.forEach((p,i)=>{
    const option=layerNode(doc,'option','Seite '+p.page+' von '+sheet.pages.length);option.value=String(i);select.append(option);
  });
  const canvas=layerNode(doc,'div',null,'gc-paper-page');
  frame.append(canvas);nav.append(heading,select,mode);panel.append(nav,frame,info);host.append(panel);
  let index=0,original=false,elements=null;
  function draw(){
    const p=sheet.pages[index];page.src=p.image;page.alt='Originalseite '+p.page;
    mode.textContent=original?'Bereiche zeigen':'Original zeigen';
    canvas.replaceChildren(page);
    if(original)return;
    const areas=[...p.fields,...(elements?.pages[index]?.items||[])].slice(0,600);
    for(const f of areas){
      const type=f.kind==='image'?'Bild':f.kind==='text'?'Text':'Antwortfeld';
      const box=layerNode(doc,'span');box.title=type;box.dataset.part=type;
      for(const [key,n] of Object.entries({left:f.x/p.width,top:f.y/p.height,width:f.w/p.width,height:f.h/p.height}))box.style[key]=n*100+'%';
      canvas.append(box);
    }
  }
  select.onchange=()=>{index=select.selectedIndex;draw();};draw();
  const extracted=readLayers(file,sheet,signal).catch(()=>null);
  const ready=(async()=>{
    elements=await extracted;
    if(!live()||!elements)return;
    draw();
    const counts=elements.pages.flatMap(p=>p.items);
    const n=counts.filter(p=>p.kind==='image').length;
    info.textContent=(counts.length-n)+' Textbereiche · '+n+' Bilder · '+sheet.pages.reduce((s,p)=>s+p.fields.length,0)+' mögliche Eingabefelder. Erkennung bitte prüfen.';
    if(!bridge?.layered)return;
    const crops=await cut(sheet,{flexible:true});
    if(!live()||!crops.length)return;
    const rows=layerPlan(crops,[]);
    const controls=layerNode(doc,'details');
    controls.append(layerNode(doc,'summary','Als bearbeitbare Aufgaben übernehmen'));
    const notice=layerNode(doc,'p','Bitte die Punkte vergleichen. Nur sicher erkannte Tabellen werden automatisch bewertet. Offene Antworten bitte prüfen. Das Lösungsblatt wird nicht übernommen.');
    const list=layerNode(doc,'div',null,'gc-paper-scores');
    const boxes=rows.map((r,i)=>{
      const label=layerNode(doc,'label');
      const field=layerNode(doc,'input');field.type='number';field.min='0.5';field.max='100';field.step='0.5';
      field.placeholder='Punkte';field.setAttribute('aria-label','Punkte für Aufgabe '+(i+1));
      field.oninput=()=>{field.dataset.changed='1';};
      const count=r.mode==='complex'?'mehr als 12 Felder · Sammelantwort prüfen':r.mode==='free'?'freie Antwort':r.fields+' Eingabe'+(r.fields===1?'':'n');
      label.append(layerNode(doc,'span',(i+1)+'. Seite '+r.page+' · '+count),field);list.append(label);return field;
    });
    const check=layerNode(doc,'input');check.type='checkbox';
    const consent=layerNode(doc,'label');consent.append(check,doc.createTextNode(' Die Ausschnitte sind vollständig und die Punkte stimmen.'));
    const message=layerNode(doc,'p');message.setAttribute('role','status');
    let alternative=null;
    const blocked=rows.find(r=>r.format);
    const draft=layerButton(doc,'Im GradeCrew-Editor öffnen',async()=>{
      if(!live()||draft.disabled)return;
      const points=boxes.map(b=>Number(b.value));
      const bad=points.findIndex(n=>!Number.isInteger(2*n)||n<0.5||n>100);
      if(bad!==-1){message.textContent='Bitte die Punkte für Aufgabe '+(bad+1)+' prüfen.';boxes[bad].focus();return;}
      if(!check.checked){message.textContent='Bitte zuerst Ausschnitte und Punkte bestätigen.';check.focus();return;}
      draft.disabled=true;
      const selected=alternative;
      try{
        await open(async(makeId,valid)=>{
          const copy=await layeredDraft({sheet,crops,elements,points,makeId,signal,current:()=>valid()&&live()});
          for(const row of rows){
            if(row.mode!=='table'||(selected&&row===blocked))continue;
            const table=await recoverTable(copy.questions[row.i]).catch(()=>null);
            if(!live()||!valid())throw Error('Auswahl geändert');
            if(table)copy.questions[row.i]=table;
          }
          if(selected&&blocked){
            const row=copy.questions[blocked.i];
            // Use an explicit replacement, never append a second scored copy.
            copy.questions[blocked.i]={...structuredClone(selected),id:row.id,position:row.position,points:row.points};
          }
          return copy;
        });
      }catch{if(live())message.textContent='Die Übernahme wurde gestoppt. Bitte Dateiauswahl und Berechtigung prüfen.';}
      finally{draft.disabled=false;}
    });
    list.addEventListener('input',()=>{check.checked=false;});
    controls.append(notice,list,consent,draft,message);
    if(blocked){
      const model=layerNode(doc,'section',null,'gc-paper-model');
      model.append(layerNode(doc,'p','Aufgabe '+(blocked.i+1)+' · Das Format lässt sich nicht vollständig zuordnen. Eine freie Antwort ist vorbereitet.'));
      panel.append(model);
      void offerAutomaticModel({host:model,bridge,current:live,authorize,requiredCells:blocked.format==='table'?blocked.fields:0,idea:ideas.find(v=>v.format===blocked.format),
        accept:value=>{alternative=value;check.checked=false;notice.textContent=value?
          'Aufgabe '+(blocked.i+1)+' wird durch den neuen Modellvorschlag ersetzt. Die Punkte bleiben erhalten. Bitte die neue Lösung prüfen.':
          'Das Original wird mit offenen Antworten zur manuellen Korrektur übernommen.';}});
    }
    panel.append(controls);
    const checked=reviewed(crops);
    if(checked){
      boxes.forEach((field,i)=>{field.value=String(checked[i]);});
      notice.textContent='29 Punkte aus dem geprüften Dateipaar. Die drei Punkte für Aufgabe 8 stammen aus der Lösung. Bei geprüften Tabellen zählt jede richtige Zelle ½ Punkt. Offene Antworten bitte prüfen.';
      return;
    }
    let marks=[];
    try{marks=await readScores(sheet,{signal});}catch{}
    if(!live())return;
    const scored=layerPlan(crops,marks);
    if(check.checked||draft.disabled)return;
    boxes.forEach((field,i)=>{if(!field.dataset.changed&&scored[i].points)field.value=String(scored[i].points);});
  })().catch(()=>{if(live())info.textContent='Das Original ist verfügbar. Nicht alle Bereiche konnten sicher zugeordnet werden.';});
  return {ready,extracted,dispose(){ctl.abort();panel.remove();page.removeAttribute('src');}};
}
