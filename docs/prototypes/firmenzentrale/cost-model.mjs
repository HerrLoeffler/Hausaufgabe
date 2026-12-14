export const providers={'google-cloud':'Google Cloud','openai-api':'OpenAI-API',other:'Anderer Bereich'};
export const costStates={overrun:'Dokumentierte Grenze überschritten',reservation_overrun:'Rahmen durch Vormerkung überschritten',exhausted:'Dokumentierter Rahmen ausgeschöpft',zero:'Nullbetrag dokumentiert',pending:'Beleg ausstehend · Rest unklar',unknown:'Rest unklar',reserved:'Reservierung vermerkt',documented:'Stand dokumentiert'};
export const amountText=(minor,currency)=>minor===null||minor===undefined?'Unbekannt':(minor/100).toLocaleString('de-DE',{minimumFractionDigits:2,maximumFractionDigits:2})+' '+currency;
export const amountInput=minor=>minor===null||minor===undefined?'':(minor/100).toFixed(2);
export function costAccount(entry){
 const approval=entry.approval?.minor??null,incurred=entry.incurred?.minor??null,reserved=entry.reservation?.minor??null;
 const difference=approval!==null&&incurred!==null?approval-incurred:null;
 const documentedAfter=difference!==null&&reserved!==null?difference-reserved:null;
 const afterReservationMinor=entry.awaitingEvidence?null:documentedAfter;
 const overrunMinor=difference!==null&&difference<0?-difference:0;
 let state=overrunMinor?'overrun':documentedAfter!==null&&documentedAfter<0?'reservation_overrun':difference===0&&approval>0?'exhausted':entry.awaitingEvidence?'pending':afterReservationMinor===null?'unknown':approval===0&&incurred===0&&reserved===0?'zero':difference===0?'exhausted':reserved>0?'reserved':'documented';
 return {entry,providerLabel:entry.providerLabel||providers[entry.provider]||entry.provider,currency:entry.currency,incurredMinor:incurred,afterReservationMinor,overrunMinor,state,stateLabel:costStates[state]+(entry.awaitingEvidence&&state!=='pending'?' · Beleg ausstehend':''),attention:['overrun','reservation_overrun','pending','unknown','exhausted'].includes(state),externallyEffective:false};
}
export function costOverview(task){
 const all=(task.costAccounts||[]).map(costAccount),current=all.filter(x=>!x.entry.historical),historical=all.filter(x=>x.entry.historical),old=task.daily?.cost;
 const legacy=old&&old.status!=='unknown'?{...old,minor:old.status==='recorded'&&typeof old.amount==='number'&&Number.isFinite(old.amount)?Math.round(old.amount*100):null,currency:old.currency||'EUR'}:null;
 let dayLabel='Kosten unbekannt';
 if(current.length===1)dayLabel=current[0].providerLabel+' · '+current[0].currency+': '+current[0].stateLabel;
 else if(current.length>1){const currencies=[...new Set(current.map(x=>x.currency))].join('/');dayLabel=current.length+' Kostenbereiche getrennt ('+currencies+')';if(current.some(x=>['overrun','reservation_overrun'].includes(x.state)))dayLabel+=' · Grenze überschritten';else if(current.some(x=>x.state==='pending'))dayLabel+=' · Beleg offen';else if(current.some(x=>x.state==='unknown'))dayLabel+=' · Rest unklar';}
 else if(historical.length)dayLabel='Nur historische Kostenmeldungen';
 else if(legacy)dayLabel=legacy.status==='no_costs'?'Historisch als kostenfrei gemeldet':'Historisch '+amountText(legacy.minor,legacy.currency)+' gemeldet';
 return {current,historical,legacy,dayLabel,attention:current.some(x=>x.attention)};
}
