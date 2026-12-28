'use strict';
// A stop command changes the simulated result. No points depend on reaction speed.
function check(ok,msg){if(!ok)throw Error(msg)}
const fields=(o,keys)=>o&&Object.getPrototypeOf(o)===Object.prototype&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
function validate(r){
 check(fields(r,['station','unit','step','lag','boost'])&&typeof r.station==='string'&&
  /^[\p{L}][\p{L} ]{1,28}[\p{L}]$/u.test(r.station)&&!r.station.includes('  '),'Station mit 3 bis 30 Buchstaben und Leerzeichen benennen.');
 check(['ml','g'].includes(r.unit)&&[5,10,20].includes(r.step)&&[2,3,4].includes(r.lag)&&[2,3].includes(r.boost),
 'Einheit ml oder g, Schritte 5, 10 oder 20, Nachlauf 2–4 Schritte und Faktor 2 oder 3 wählen.');
}
function make(recipe,seed){
 validate(recipe);
 check(Number.isInteger(seed)&&seed>=0&&seed<20,'Unbekannte Versuchsfassung.');
 const {station,unit,step,lag,boost}=recipe;
 const i=seed%5,j=Math.floor(seed/5);
 const stop=(12+i)*step,goal=(25+j+2*i)*step;
 let next=36-2*i-j;
 // Never reward reusing the first stop unchanged.
 if(next===goal/step||next-boost*lag===goal/step-lag)next=goal/step-1;
 return {kind:'delay',station,unit,step,calibration:{stop,end:stop+lag*step},goal,secondGoal:next*step,boost,range:[0,40],
  prompt:'Nach dem Stopp läuft immer die gleiche Menge nach. Schau dir die Probefüllung an. Stelle den Stopp für die Zielmenge ein und sage den Endstand voraus. Prüfe danach, was sich bei stärkerem Nachlauf ändert.'};
}
function run(recipe,seed,actions){
 const {step,boost,goal,secondGoal}=make(recipe,seed);
 check(Array.isArray(actions)&&actions.length<=3,'Drei Eingaben sind möglich.');
 const expected=['stop','forecast','transfer'];
 for(const [i,a] of actions.entries()){
  check(fields(a,['op','value'])&&a.op===expected[i]&&Number.isInteger(a.value)&&a.value>=0&&a.value%step===0&&
   a.value<=(i===1?44:40)*step,'Stopp, Vorhersage und neuer Stopp in gültigen Schritten eingeben.');
 }
 const [stop,forecast,transfer]=actions,extra=recipe.lag*step;
 const reading=forecast?stop.value+extra:null;
 const complete=actions.length===3;
 const points=complete?Number(reading===goal)+Number(forecast.value===reading)+Number(transfer.value+boost*extra===secondGoal):null;
 return {reading,complete,points};
}
function inspect(recipe){
 const problems=new Set(),variants=new Set();
 let passed=0;
 try{validate(recipe)}catch(e){return {passed,total:20,problems:[e.message]}}
 for(let seed=0;seed<20;seed++){
  try{
   const a=make(recipe,seed),{calibration:c,goal,secondGoal,boost,step}=a;
   const fingerprint=JSON.stringify(a);
   check(!variants.has(fingerprint),'Doppelte Füllung.');variants.add(fingerprint);
   const more=c.end-c.stop;
   const stop={op:'stop',value:goal-more},forecast={op:'forecast',value:goal},transfer={op:'transfer',value:secondGoal-more*boost};
   check(stop.value!==transfer.value&&goal!==secondGoal,'Erste Eingabe löst auch den Transfer.');
   const play=(...actions)=>run(recipe,seed,actions);
   check(play(stop).reading===null&&play(stop,forecast).points===null,'Vorhersage wird verraten.');
   check(play(stop,forecast).reading===goal&&play(stop,forecast,transfer).points===3,'Richtige Füllung abgelehnt.');
   const late={...stop,value:goal};
   check(play(late,forecast,transfer).points===1&&play(late,{...forecast,value:goal+more},transfer).points===2,
    'Fehlerhafte Bedienung und korrekte Prognose werden verwechselt.');
   check(play(stop,forecast,{...transfer,value:secondGoal-more}).points===2&&
    play(late,{...forecast,value:goal-step},{...transfer,value:secondGoal}).points===0,'Falscher Nachlauf nicht erkannt.');
   passed++;
  }catch(e){problems.add(e.message)}
 }
 return {passed,total:20,problems:[...problems]};
}
module.exports={make,run,inspect};
