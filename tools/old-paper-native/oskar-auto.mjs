// Accept only the five neutral form requests. Never send text from an uploaded paper.
const oskarImportWishes = [
  "Erstelle ein Tabellenmodell mit festen Vorgaben und leeren Eingabezellen. Jede Eingabe braucht eine Zeilen- und Spaltenbezeichnung. Prüfe jede Zelle einzeln und zeige der Klasse keine Lösungen.",
  "Entwirf eine Aufgabe mit mehreren Teilantworten und getrennt einstellbaren Gewichten in halben Punkten. Prüfe die Summe der Teilpunkte und zähle die Hauptanweisung nicht doppelt.",
  "Entwirf ein Diagramm mit neutral markierten Stellen, die Lernende selbst beschriften. Jede Stelle soll auch per Tastatur erreichbar sein. Halte die gesuchten Begriffe in der Schüleransicht verborgen.",
  "Erstelle ein Modell für eine Sachaufgabe mit getrennten leeren Feldern für Gegebenes, Gesuchtes, Rechenweg und Antwort. Die Lehrkraft beurteilt die Zwischenschritte.",
  "Entwirf ein Modell mit einer gemeinsamen Hauptanweisung und eigenen Eingabefeldern für jede Teilfrage. Die Zuordnung soll auf kleinen Bildschirmen und mit Tastatur verständlich bleiben."
];
const oskarImportFields = {
  visual:['visualTask'], ordering:['items','acceptedOrders'], matching:['pairs'],
  markwords:['passage','targetWords','markGroups'], multi:['options']
};
function oskarOffer(row) {
  const grant=row?.once;
  const until=typeof grant?.until==='string'?Date.parse(grant.until):grant?.until;
  if(row?.enabled!==true||row.wishReady!==true||row.inFlight!==false||
     !['idle','failed','review','approved','discarded','development','returned'].includes(row.status)||
     row.reservedMicros!==0||![450000,2000000].includes(row.limitMicros)||
     typeof row.stepToken!=='string'||!row.stepToken||grant?.op!=='wish'||grant.modelId!==null||
     typeof grant.id!=='string'||!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(grant.id)||
     ![450000,2000000].includes(grant.limitMicros)||!Number.isSafeInteger(until)||
     until>Date.UTC(9999,11,31)||until<=Date.now())return null;
  return {id:grant.id,stepToken:row.stepToken,limitMicros:grant.limitMicros,until};
}

// Only a copy of an editable idea, as in the Studio gallery. Never select,
// approve or discard a laboratory run on behalf of the teacher.
export async function proposeOskar({call,current,wish,convert,authorize}) {
  const unavailable={status:'unavailable',message:'Für diesen Modellwunsch ist kein neuer Auftrag freigeschaltet.'};
  const pending={status:'pending',message:'Der Auftrag ist noch offen. Bitte prüfe den Stand vor einem weiteren Start.'};
  const failed={status:'failed',message:'Oskar konnte keinen passenden, bearbeitbaren Entwurf liefern.'};
  if(!oskarImportWishes.includes(wish)||[call,current,convert].some(fn=>typeof fn!=='function'))return unavailable;
  const live=()=>{try{return current()===true}catch{return false}};
  const request=async(op,params={})=>{
    if(!live())throw Error();
    const row=await call({action:'generateRecipe',workshop:1,op,...params});
    if(!live())throw Error();
    return row;
  };
  let used=false,offer;
  async function confirm(){
    if(used||!live())return unavailable;
    used=true;
    let sent=false;
    try{
      const latest=oskarOffer(await request('status'));
      if(!latest||Object.keys(offer).some(k=>offer[k]!==latest[k]))return unavailable;
      const {id,stepToken,limitMicros,until}=offer;
      sent=true;
      let row=await request('wish',{id,stepToken,confirm:true,wish});
      let stepped=false,polls=0;
      for(;;){
        if(!live()||row?.id!==id||row.wish!==wish||row.batchId||row.ziel||row.recheck||
           row.limitMicros!==limitMicros||!Number.isSafeInteger(row.spentMicros)||
           row.spentMicros<0||row.spentMicros>limitMicros)return pending;
        if(['development','failed','discarded'].includes(row.status))return failed;
        if(row.inFlight===true&&row.status==='running'&&polls++<2){
          await new Promise(resolve=>setTimeout(resolve,500));
          row=await request('receipt',{id});
          continue;
        }
        if(row.inFlight!==false||row.reservedMicros!==0||row.gate?.kind!=='wish'||
           row.gate.canContinue!==true||row.phase!=='wish'||row.enabled!==true||
           typeof row.stepToken!=='string'||!row.stepToken||row.stepToken===stepToken)return pending;
        if(row.status==='choose')break;
        if(stepped||row.status!=='running'||row.spentMicros!==0||
           row.calls?.length!==0||Date.now()>=until)return pending;
        stepped=true;
        row=await request('step',{id,stepToken:row.stepToken});
      }
      if(!Array.isArray(row.options)||row.options.length!==8)return failed;
      const preference=['balance','filter','grid','order','match'][oskarImportWishes.indexOf(wish)];
      const ideas=[...row.options].sort((a,b)=>Number(b?.family===preference)-Number(a?.family===preference));
      for(const dto of ideas){
        if(!live())return unavailable;
        if(!['grid','tiles','line','balance','order','match','words','filter'].includes(dto?.family))continue;
        let result;
        try{result=await convert(dto)}catch{continue}
        if(!live())return unavailable;
        const q=result?.question;
        if(result?.editorGap||typeof result?.title!=='string'||!result.title.trim()||
           !q||!Object.hasOwn(oskarImportFields,q.type)||typeof q.text!=='string'||!q.text.trim()||
           !Number.isFinite(q.points)||q.points<=0)continue;
        const fields=['type','text','points',...oskarImportFields[q.type]];
        if(fields.some(k=>!Object.hasOwn(q,k))||Object.keys(q).some(k=>!fields.includes(k)))continue;
        return {status:'ready',title:result.title,question:q};
      }
      return failed;
    }catch{return sent?pending:unavailable}
  }
  try{
    offer=oskarOffer(await request('status'));
    if(!offer)return unavailable;
    const {limitMicros}=offer;
    if(typeof authorize==='function'){
      if(await authorize({limitMicros,wish})!==true)return unavailable;
      return confirm();
    }
    const price=(limitMicros/1000000).toLocaleString('de-DE',{minimumFractionDigits:2});
    return {status:'pending',limitMicros,confirm,message:'Oskar erhält nur den allgemeinen Modellwunsch. Für den Auftrag sind höchstens '+price+' USD freigegeben. Jetzt starten?'};
  }catch{return unavailable}
}

// A two-input balance exercise cannot replace a table with six blanks.
export function coversTableCells(question,count){
  if(question?.type!=='visual'||!Number.isSafeInteger(count)||count<=0)return false;
  try{
    const task=JSON.parse(question.visualTask);
    if(task.format!=='table'||!Array.isArray(task.spec.rows))return false;
    const wanted=task.spec.rows.flat().filter(c=>c.input===true).map(c=>c.id);
    const got=task.solution.cells.map(c=>c.id);
    return wanted.length===count&&got.length===count&&new Set(wanted).size===count&&
      wanted.every(id=>typeof id==='string'&&id&&got.includes(id));
  }catch{return false;}
}
