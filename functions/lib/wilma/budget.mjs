import {readFileSync} from 'node:fs';
const overhead=Buffer.byteLength(readFileSync(new URL('./system.json',import.meta.url)))+Buffer.byteLength(readFileSync(new URL('./schema.json',import.meta.url)))+8192;
export const MONTHLY_MICROS=20000000;
export const LEGACY_HOLD_MICROS=1250000;
// Live retains its separate seven-request pilot; reserve its complete possible
// cost here instead of silently giving Stage an additional EUR20 allowance.
export const LIVE_PILOT_ALLOWANCE_MICROS=7*LEGACY_HOLD_MICROS;
export const PRICING_VERSION='luna-eur-ceiling-20261029';
export const MODEL='gpt-5.6-luna';
export function monthKey(now){return new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit'}).format(now);}
const integer=v=>Number.isSafeInteger(v)&&v>=0;
export function quoteReview(task,model,now){
 if(model!==MODEL||!Number.isFinite(now)||now<Date.parse('2026-10-29')||now>=Date.parse('2027-01-27'))throw Error('Wilma-Kostentarif muss geprüft werden. Manuell bewerten.');
 const inputBound=Buffer.byteLength(JSON.stringify(task))+overhead+(task.mediaContext?.image?8192:0);
 if(inputBound>200000)throw Error('Wilma-Anfrage zu groß für die Kostenfreigabe.');
 return {version:PRICING_VERSION,month:monthKey(now),inputBound,outputBound:4500,maxMicros:inputBound+4500*6};
}
function validBalance(ledger,limitMicros=MONTHLY_MICROS){if(!integer(limitMicros)||limitMicros<1||limitMicros>MONTHLY_MICROS)throw Error('Wilma-Kostenrahmen unklar.');if(!ledger||!integer(ledger.spentMicros)||!integer(ledger.reservedMicros)||ledger.spentMicros+ledger.reservedMicros>limitMicros)throw Error('Wilma-Kostenstand unklar. Manuell bewerten.');}
export function reserveBalance(ledger,quote,limitMicros=MONTHLY_MICROS){validBalance(ledger,limitMicros);if(!integer(quote.maxMicros)||ledger.spentMicros+ledger.reservedMicros+quote.maxMicros>limitMicros)throw Object.assign(Error('Wilmas Monatslimit ist erreicht. Fundus und manuelles Bewerten bleiben verfügbar.'),{httpStatus:429});return {...ledger,reservedMicros:ledger.reservedMicros+quote.maxMicros};}
export function settleBalance(ledger,quote,usage){
 validBalance(ledger);
 if(!usage||!integer(usage.input_tokens)||!integer(usage.output_tokens)||usage.input_tokens>quote.inputBound||usage.output_tokens>quote.outputBound||ledger.reservedMicros<quote.maxMicros)throw Error('Wilma-Verbrauch unklar; Kostenreservierung bleibt bestehen.');
 return {...ledger,reservedMicros:ledger.reservedMicros-quote.maxMicros,spentMicros:ledger.spentMicros+usage.input_tokens+usage.output_tokens*6};
}

// Seven Stage calls predate the monetary policy. Freeze that baseline instead
// of recharging the cumulative request counter on later deployments.
export function normalizeLegacyAllowance(ledger,month){
 const target=LIVE_PILOT_ALLOWANCE_MICROS+(month==='2026-10'?7*LEGACY_HOLD_MICROS:0);
 if(!ledger)return {spentMicros:target,reservedMicros:0,legacyAllowanceMicros:target};
 validBalance(ledger);
 if(ledger.legacyAllowanceMicros!==undefined){
  if(ledger.legacyAllowanceMicros!==target||ledger.spentMicros<target)throw Error('Wilma-Altreserve unklar. Manuell bewerten.');
  return ledger;
 }
 const previousAllowance=month==='2026-10'?3500000:1750000;
 if(ledger.spentMicros<previousAllowance)throw Error('Wilma-Altreserve unklar. Manuell bewerten.');
 const next={...ledger,spentMicros:ledger.spentMicros+target-previousAllowance,legacyAllowanceMicros:target};
 if(next.spentMicros+next.reservedMicros>MONTHLY_MICROS)throw Object.assign(Error('Wilmas Monatslimit ist erreicht. Fundus und manuelles Bewerten bleiben verfügbar.'),{httpStatus:429});
 return next;
}

// Stage already withholds this complete Live share in every month. Its actual
// Stage spend is at most EUR11.25; Live can use at most EUR8.75. Sum <= EUR20.
export const LIVE_MONTHLY_MICROS=LIVE_PILOT_ALLOWANCE_MICROS;
export function normalizeLiveAllowance(ledger,month,counter){
 const started=counter?.started??0;
 if(!integer(started))throw Error('Wilma-Kostenstand unklar. Manuell bewerten.');
 if(!ledger){
  if(month==='2026-10'&&started>7)throw Error('Wilma-Kostenstand unklar. Manuell bewerten.');
  return {spentMicros:month==='2026-10'?started*LEGACY_HOLD_MICROS:0,reservedMicros:0,accountedRequests:started};
 }
 validBalance(ledger,LIVE_MONTHLY_MICROS);
 if(ledger.accountedRequests!==started)throw Error('Wilma-Kostenstand unklar. Manuell bewerten.');
 return ledger;
}
