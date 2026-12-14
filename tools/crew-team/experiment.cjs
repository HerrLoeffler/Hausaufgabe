'use strict';
const {createHmac}=require('node:crypto');
const {digest,int}=require('../../ai-gateway/lib/routing-policy.js');
const {stage,build}=require('./roles.cjs');
const {approve,configured,perform}=require('./runtime.cjs');
const cases=Object.freeze([
 ['M1','Mathematik','Ein Rucksack kostet 80 €. Erst 20 % Rabatt, dann 10 % auf den reduzierten Preis. Prüfe die Behauptung, zusammen seien das 30 %.','NT · Zwei Filter halten nacheinander je die Hälfte des jeweils eintreffenden Staubs zurück.'],
 ['M2','Mathematik','Schulweg per Rad. In A fahren 12 von 20, in B 15 von 30. Stelle die größere Anzahl und den größeren Anteil gegenüber.','GPG · Zwei Stadtteile vergleichen ihre Wahlbeteiligung bei unterschiedlicher Einwohnerzahl.'],
 ['M3','Mathematik','Im Laden kosten Äpfel 3,60 € pro Kilogramm. Beim Hof kosten 750 g 2,55 €. Entwickle eine begründete Kaufentscheidung.','NT · Vergleiche zwei Lampen anhand von Helligkeit und Leistung.'],
 ['M4','Mathematik','Eine Jacke kostet nach 25 % Rabatt 54 €. Untersuche den Rechenweg 54 € mal 1,25 für den ursprünglichen Preis.','Geografie · Rekonstruiere die frühere Einwohnerzahl aus dem heutigen Wert und dem prozentualen Zuwachs.'],
 ['D1','Deutsch','„Ich habe überhaupt keine Angst“, sagte Ela. Zum dritten Mal prüfte sie den Türriegel. Verbinde Behauptung und Verhalten.','GPG · Prüfe eine Aussage des Bürgermeisters anhand eines abweichenden Sitzungsprotokolls.'],
 ['D2','Deutsch','A sagt „Der Bus kam um acht.“ B sagt „Ich war um acht an der Haltestelle und sah nur Rücklichter.“ Unterscheide Beobachtung und Schlussfolgerung.','NT · Trenne Messwerte einer Temperaturkurve von Vermutungen über die Heizungssteuerung.'],
 ['D3','Deutsch','Schülerzeitung „Die Pause fällt ins Wasser.“ Aushang „Bei Regen findet die Pause in der Aula statt.“ Vergleiche Wortwahl und Absicht.','Kunst · Vergleiche die Wirkung zweier Bildausschnitte desselben Fotos.'],
 ['D4','Deutsch','„Erst als die Schulglocke läutete, bemerkte Karim, dass der Brief fehlte. Morgens hatte er ihn eingepackt.“ Trenne Erzählfolge und Ereignisfolge.','Geschichte · Unterscheide die Reihenfolge der Archivfunde vom Zeitpunkt der Ereignisse.'],
 ['G1','GPG','Ratsbeschluss „Am Platz entfallen zehn Parkplätze.“ Händler „Kein Kunde kann mehr parken.“ Lageplan „Parkhaus in 180 m.“ Belege und Grenzen bestimmen.','Deutsch · In einem Leserbrief Tatsachen, Bewertungen und Übertreibungen unterscheiden.'],
 ['G2','GPG','Zwei Schulwege. Nord 800 m mit zwei Straßenquerungen, Süd 1050 m mit Unterführung. Berücksichtige zwei Interessen und begründe die Wahl.','Mathematik · Vergleiche Tarife nach Grundpreis und Verbrauch für zwei Haushalte.'],
 ['G3','GPG','Stadtrat 24 Sitze. Gruppen A 10, B 8, C 6. Für einen Beschluss sind mindestens 13 Stimmen nötig. Untersuche mögliche Zweierbündnisse.','Technik · Wähle Materialkombinationen bei fester Höchstlast und Mindestlänge.'],
 ['G4','GPG','Fiktive Gemeinde. 2000 leben 5000 Menschen auf 10 km², 2025 nach Eingemeindung 7500 Menschen auf 20 km². Prüfe die Aussage „Es wurde enger.“','Biologie · Vergleiche die Pflanzendichte in zwei unterschiedlich großen Probeflächen.']
].map(([id,subject,material,holdout])=>Object.freeze({id,subject,material,holdout})));
const fields=['method','student','solution','points','counter'];
const check=(x,msg)=>{if(!x)throw Error('TRIAL_'+msg)};
const ctx=Object.freeze({project:stage,role:'oskar',op:'experiment'});
function prepare(id,mode){
 const c=cases.find(x=>x.id===id);
 check(c&&['single','team'].includes(mode),'ID');
 const req={input:[
  {role:'system',content:'Entwirf eine faire kurze Probeaufgabe für die 7. Klasse. Beschreibe eine übertragbare Lernhandlung, den genauen Schülerauftrag, die Lösung mit Begründung, faire Teilpunkte und ein Gegenbeispiel zur Methode. Alle fünf Felder auf Deutsch. Keine Lösungshilfe im Schülerauftrag. Kein Verweis auf Beteiligte, Modelle oder Arbeitsweise.'},
  {role:'user',content:JSON.stringify({fach:c.subject,material:c.material})}],
  text:{format:{type:'json_schema',name:'gc_transfer_trial',strict:true,schema:{type:'object',additionalProperties:false,required:fields,
   properties:Object.fromEntries(fields.map(k=>[k,{type:'string',minLength:5,maxLength:1000}]))}}}};
 return {ctx,req,spec:build(ctx,req,mode)};
}
const valid=data=>data&&Object.keys(data).length===fields.length&&fields.every(k=>typeof data[k]==='string'&&data[k].trim().length>=5&&data[k].length<=1000);
async function trial(id,mode,{uid,client,db,store,signal,policy,env=process.env}){
 check(env.GCLOUD_PROJECT===stage&&(!db?.projectId||db.projectId===stage),'STAGE');
 const {req,spec}=prepare(id,mode);
 const scope={ctx,uid,req,mode};
 const plan=policy?approve({...scope,policy}):configured(scope,env);
 check(plan,'NOT_APPROVED');
 let receipt;
 const price=plan.route.price;
 const terms=digest([plan.profile.actorHash,plan.amount,plan.profile.deadlineMs,spec.body.model,spec.body.max_output_tokens,
   price.currency,price.input,price.output,price.cacheRead,price.cacheWrite]);
 const row={id,mode,scope:spec.scope,terms};
 try{
  const result=await perform(plan,{client,db,store,signal,onSettled:value=>{receipt=value}});
  const ok=valid(result.data);
  return {...row,state:ok?'received':'rejected',data:ok?result.data:null,delegated:result.team.delegated,costMicros:result.costMicros,ms:receipt.durationMs};
 }catch(e){
  if(!receipt)throw e; // No new row for a duplicate, unpaid denial or incomplete settlement.
  return {...row,state:receipt.actualMicros===null?'unknown':'rejected',data:null,delegated:false,costMicros:receipt.actualMicros,ms:receipt.durationMs};
 }
}
function packets(rows,key){
 check(Buffer.isBuffer(key)&&key.length>=32,'KEY');
 check(rows.length===2*cases.length,'INCOMPLETE');
 return cases.flatMap(c=>['single','team'].map(mode=>{
   const matches=rows.filter(r=>r.id===c.id&&r.mode===mode);
   const r=matches[0];
   check(matches.length===1&&r.scope===prepare(c.id,mode).spec.scope&&typeof r.delegated==='boolean'&&int(r.ms),'BINDING');
   check(/^[0-9a-f]{64}$/.test(r.terms)&&rows.find(x=>x.id===c.id&&x.mode!==mode)?.terms===r.terms,'TERMS');
   check(mode==='team'||!r.delegated,'MODE');
   check((r.state==='received'&&valid(r.data)&&int(r.costMicros))||(r.state==='rejected'&&r.data===null&&int(r.costMicros))||
    (r.state==='unknown'&&r.costMicros===null&&r.data===null),'RESULT');
   const mac=value=>createHmac('sha256',key).update(JSON.stringify(value)).digest('hex');
   // The reviewer gets only the public half. Neither slot prefix nor order reveals the mode.
   const publicPart=r.state==='received'?{id:mac(['slot',r.scope]).slice(0,16),revision:mac([r.scope,r.data,c.holdout]),
    subject:c.subject,material:c.material,holdout:c.holdout,data:Object.fromEntries(fields.map(k=>[k,r.data[k]]))}:null;
   return {privatePart:r,publicPart};
 })).sort((a,b)=>(a.publicPart?.id||'').localeCompare(b.publicPart?.id||''));
}
function blind(rows,key){return packets(rows,key).map(p=>p.publicPart).filter(Boolean)}
function report(rows,marks,key){
 const pairs=packets(rows,key),passed=new Map(),output={release:false,completedPairs:0};
 check(marks.length===pairs.filter(r=>r.publicPart).length,'MISSING_REVIEW');
 for(const mode of ['single','team']){
  const seen=new Set(),a=output[mode]={attempts:0,accepted:0,critical:0,failed:0,undelegated:0,duplicates:0,knownCostMicros:0,unknownCost:0,ms:0,minutes:0};
  for(const {publicPart:p,privatePart:r} of pairs.filter(v=>v.privatePart.mode===mode)){
   a.attempts++;a.ms+=r.ms;
   if(r.costMicros===null)a.unknownCost++;else a.knownCostMicros+=r.costMicros;
   if(!p){a.failed++;continue}
   const reviews=marks.filter(m=>m.id===p.id&&m.revision===p.revision),m=reviews[0];
   const criteria=['correct','independent','fair','novel','transfer'];
   check(reviews.length===1&&[...criteria,'critical'].every(k=>typeof m[k]==='boolean')&&Number.isFinite(m.minutes)&&m.minutes>=0&&m.minutes<=600,'REVIEW');
   a.minutes+=m.minutes;
   if(m.critical)a.critical++;
   if(mode==='team'&&!r.delegated){a.undelegated++;continue}
   passed.set(r.id,(passed.get(r.id)||0)+1);
   if(m.critical||!criteria.every(k=>m[k]))continue;
   const fingerprint=digest([r.data.method,r.data.student].map(s=>s.toLowerCase().replace(/\s+/g,' ').trim()));
   if(seen.has(fingerprint)){a.duplicates++;continue}
   seen.add(fingerprint);a.accepted++;
  }
  a.costPerAcceptedMicros=a.unknownCost||!a.accepted?null:Math.ceil(a.knownCostMicros/a.accepted);
 }
 output.completedPairs=[...passed.values()].filter(n=>n===2).length;
 return output;
}
module.exports={cases,prepare,blind,report,trial};
