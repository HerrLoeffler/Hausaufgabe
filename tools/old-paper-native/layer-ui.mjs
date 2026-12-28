import {mountReview} from './review-ui.mjs';
import {paperFieldLimit} from './answer-fields.mjs';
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
  const review=layerNode(doc,'dialog',null,'gcr-dialog');review.setAttribute('aria-label','Aufgabenblatt prüfen');
  review.dataset.telemetryPrivate='';
  const descriptors=sheet.pages.flatMap(p=>p.tasks.map(t=>({id:String(t.task),page:p.page,
    fields:p.fields.filter(f=>f.task===t.task)})));
  const verified=reviewed(descriptors);
  const title=layerNode(doc,'strong','Mit Originalbildern übernehmen');
  const info=layerNode(doc,'p','Für Vorlagen, deren Abbildungen du weiterverwenden darfst. Die Klasse sieht das gedruckte Blatt mit Eingabefeldern.');
  const result=layerNode(doc,'p');result.setAttribute('role','status');
  const btn=layerButton(doc,'Original prüfen und bearbeiten',()=>show());
  btn.className='button secondary';
  panel.append(title,info,btn,result);
  host.prepend(panel);
  const extracted=readLayers(file,sheet,signal).catch(()=>null);
  let editor=null,scores=verified||[],alternative=null,busy=false;
  const blocked=layerPlan(descriptors,[]).find(r=>r.format);
  const fallback={pages:sheet.pages.map(p=>({page:p.page,items:[]}))};
  const ready=(async()=>{
    if(verified)return;
    try{
      const marks=await readScores(sheet,{signal});
      if(!live())return;
      scores=layerPlan(descriptors,marks).map(r=>r.points);
      editor?.suggest(scores);
    }catch{ /* The original is usable even if local OCR cannot be loaded. */ }
  })();
  if(blocked){
    const modelHost=layerNode(doc,'section',null,'gc-paper-model');
    modelHost.append(layerNode(doc,'p','Aufgabe '+(blocked.i+1)+(blocked.fields>paperFieldLimit?
      ' hat viele Felder. Teile sie im Original in Abschnitte.':' hat kein erkanntes Feld. Ergänze es im Original oder lass die Antwort frei.')));
    panel.append(modelHost);
    const offer=()=>offerAutomaticModel({host:modelHost,bridge,current:live,authorize,requiredCells:blocked.format==='table'?blocked.fields:0,
      idea:ideas?.find(v=>v.format===blocked.format),accept:value=>{
        alternative=value;
        // Switching to an explicit replacement requires renewed confirmation.
        if(editor)editor.dispose();
        editor=null;
        info.textContent=value?'Aufgabe '+(blocked.i+1)+' wird durch den bestätigten Vorschlag ersetzt. Prüfe diesen im Editor.':
          'Das unveränderte Aufgabenbild bleibt erhalten.';
      }});
    if(authorize)void offer();
    else if(bridge?.oskar){
      const choice=layerButton(doc,'Format mit Oskar prüfen',()=>{
        if(!live()||!choice.isConnected)return;
        choice.remove();void offer();
      });
      modelHost.append(choice);
    }
  }
  async function commit(layout,points){
    if(!live()||busy||!review.open)throw Error('Bitte die Dateiauswahl erneut prüfen.');
    const valid=()=>live()&&review.open;
    busy=true;
    try{
      await open(async(makeId,current)=>{
        const guarded=()=>current()&&valid();
        if(!guarded())throw Error('Auswahl geändert.');
        const crops=await cut(layout,{flexible:true,wholeTasks:true});
        if(!guarded())throw Error('Auswahl geändert.');
        const elements=await extracted||fallback;
        const copy=await layeredDraft({sheet:layout,crops,elements,points,makeId,signal,current:guarded});
        for(const row of layerPlan(crops,[])){
          if(row.mode!=='table'||(alternative&&row.i===blocked.i))continue;
          const table=await recoverTable(copy.questions[row.i]).catch(()=>null);
          if(!guarded())throw Error('Auswahl geändert.');
          if(table)copy.questions[row.i]=table;
        }
        if(alternative&&blocked){
          const same=layout.pages.every((p,i)=>JSON.stringify(p.tasks)===JSON.stringify(sheet.pages[i].tasks)&&
            p.fields.length===sheet.pages[i].fields.length&&p.fields.every((f,j)=>['x','y','w','h','task'].every(k=>f[k]===sheet.pages[i].fields[j][k])));
          if(!same)throw Error('Bitte vor einer Änderung am Original den Modellvorschlag zurücknehmen.');
          const q=copy.questions[blocked.i];
          copy.questions[blocked.i]={...structuredClone(alternative),id:q.id,position:q.position,points:q.points};
        }
        return copy;
      });
    }catch(e){
      if(!live())return;
      if(/^(Bitte |Aufgabe |Das Originalblatt|Für diese Aufgabe)/.test(e.message))throw e;
      throw Error('Übernahme gestoppt. Prüfe die Dateiauswahl, Berechtigung und Punkte.');
    }finally{busy=false;}
  }
  function finish(){if(!busy){review.close();btn.focus();}}
  review.oncancel=e=>{if(busy)e.preventDefault();};
  function show(){
    if(!live()||busy)return;
    if(!review.isConnected)doc.body.append(review);
    review.showModal();
    if(!editor)editor=mountReview(review,{sheet,scores,commit,finish,notice:alternative?info.textContent:
      verified?'Die 29 Punkte stammen aus dem geprüften Dateipaar. Aufgabe 8 wurde anhand des Lösungsblatts ergänzt.':
      'Übernimm nur die Aufgabenblätter. Kontrolliere die Punkte und ergänze die Lösungen im Editor.'});
    editor.refresh();
  }
  return {ready,extracted,dispose(){
    ctl.abort();editor?.dispose();editor=null;
    if(review.open)review.close();
    review.remove();panel.remove();
  }};
}
