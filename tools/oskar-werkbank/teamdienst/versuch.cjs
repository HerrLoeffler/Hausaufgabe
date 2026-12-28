'use strict';
// A server-side interpreter for a small, deliberately non-executable recipe.
// The labels and the slopes are author data. The truth, grade and probes are private.
const check=(value,reason)=>{if(!value)throw Error(reason)};
const fields=(o,keys)=>o&&Object.getPrototypeOf(o)===Object.prototype&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const number=(n,l,h)=>Number.isInteger(n)&&n>=l&&n<=h;
const names=['x','y','measure'],slopes=['xA','yA','xB','yB'];
const point=n=>number(n,0,4);
function validate(r){
 check(fields(r,[...names,'baseline',...slopes]),'Genau zwei Stellgrößen, eine Messgröße, Ausgangswert und vier Wirkungen angeben.');
 const labels=names.map(k=>r[k]);
 check(labels.every(x=>typeof x==='string'&&/^[\p{L}][\p{L}\p{N} ()²³°%/-]{1,34}$/u.test(x)&&x.trim()===x)&&
   new Set(labels.map(x=>x.toLowerCase().replace(/[^\p{L}]/gu,''))).size===3,'Drei unterscheidbare, kurze Größen angeben.');
 check(number(r.baseline,30,90)&&slopes.every(k=>number(r[k],-4,4)),'Messwert 30 bis 90, Wirkungen in ganzen Schritten von −4 bis 4.');
 check((r.xA===r.xB)!==(r.yA===r.yB),'Beide Erklärungen müssen bei genau einer Stellgröße unterschiedliche Vorhersagen liefern.');
 check((r.xA===r.xB?r.xA:r.yA)!==0,'Die gemeinsame Stellgröße braucht eine messbare Wirkung.');
}
const state=(r,seed)=>{
 validate(r);
 check(number(seed,0,19),'Unbekannte Versuchsfassung.');
 const start={x:1+seed%3,y:1+Math.floor(seed/3)%3,value:r.baseline};
 const options=[0,1,2,3,4];
 const transfer={x:options.filter(x=>x!==start.x)[Math.floor(seed/3)%4],y:options.filter(y=>y!==start.y)[seed%4]};
 // No case number, answer or private coefficients go into learner data.
 const truth=Number([1,3,4,8,10,11,13,16,17,19].includes(seed));
 return {start,transfer,truth,models:[{x:r.xA,y:r.yA},{x:r.xB,y:r.yB}]};
};
const read=(s,model,xy)=>s.start.value+s.models[model].x*(xy.x-s.start.x)+s.models[model].y*(xy.y-s.start.y);
function make(recipe,seed){
 const {start,transfer,models}=state(recipe,seed);
 const {x,y,measure}=recipe;
 return {start,x,y,measure,models,transfer,range:[0,4],prompt:
   'Zwei Erklärungen passen zum Start. Die Zahlen bei A und B zeigen, wie sich der Messwert pro Schritt nach oben verändert. '+
   'Beim Schritt zurück gilt das umgekehrte Vorzeichen. Verändere für eine Messung genau eine Größe, mit der du die Modelle unterscheiden kannst. '+
   'Schließe anhand der Messung ein Modell aus. Sage anschließend den Wert für die neue Einstellung voraus.'};
}
function run(recipe,seed,actions){
 const s=state(recipe,seed),stack=[];
 check(Array.isArray(actions)&&actions.length<=60,'Versuchsprotokoll prüfen.');
 for(const a of actions){
  if(fields(a,['op'])&&a.op==='undo'){
   check(stack.length>0,'Nichts zum Rückgängigmachen.');
   stack.pop();continue;
  }
  if(!stack.length){
   check(fields(a,['op','x','y'])&&a.op==='experiment'&&point(a.x)&&point(a.y)&&
    ((a.x===s.start.x)!==(a.y===s.start.y)),'Verändere genau eine Größe.');
  }else if(stack.length===1){
   check(fields(a,['op','model'])&&a.op==='exclude'&&number(a.model,0,1),'Wähle die auszuschließende Erklärung.');
  }else{
   check(stack.length===2&&fields(a,['op','value'])&&a.op==='predict'&&number(a.value,-999,999),'Gib eine ganze Zahl ein.');
  }
  stack.push(a);
 }
 const [test,exclude,prediction]=stack;
 const reading=test?read(s,s.truth,test):null;
 const complete=stack.length===3;
 const distinct=Boolean(test&&read(s,0,test)!==read(s,1,test));
 // Excluding a claim without decisive evidence earns nothing. A correct transfer remains observable.
 const points=complete?Number(distinct)+Number(distinct&&exclude.model!==s.truth)+Number(prediction.value===read(s,s.truth,s.transfer)):null;
 return {reading,excluded:exclude?.model??null,prediction:prediction?.value??null,complete,points};
}
function inspect(recipe){
 const problems=new Set(),variants=new Set();
 let passed=0;
 try{validate(recipe)}catch(e){return {passed,total:20,problems:[e.message]}}
 for(let seed=0;seed<20;seed++){
  try{
   const visible=make(recipe,seed);
   const {start,models,transfer}=visible;
   const fingerprint=JSON.stringify(visible);
   check(!variants.has(fingerprint),'Doppelte Versuchslage.');variants.add(fingerprint);
   const axis=models[0].x===models[1].x?'y':'x';
   const other=axis==='x'?'y':'x';
   const move=key=>({op:'experiment',x:start.x,y:start.y,[key]:start[key]+1});
   const test=move(axis),control=move(other);
   const result=run(recipe,seed,[test]);
   check(!result.complete&&result.points===null,'Vorzeitige Punktanzeige.');
   const matching=models.map((m,i)=>result.reading===start.value+m[axis]?i:null).filter(n=>n!==null);
   check(matching.length===1,'Messwert trennt die Erklärungen nicht.');
   const kept=matching[0],m=models[kept];
   // A second calculation works from the visible experiment only, step by step.
   let expected=start.value;
   for(const k of ['x','y']){
    const distance=transfer[k]-start[k];
    for(let n=0;n<Math.abs(distance);n++)expected+=Math.sign(distance)*m[k];
   }
   const reject={op:'exclude',model:1-kept},estimate={op:'predict',value:expected};
   const solution=[test,reject,estimate];
   const score=actions=>run(recipe,seed,actions).points;
   check(score(solution)===3&&score([{...test,[axis]:start[axis]-1},reject,estimate])===3,'Alternative Messung abgewiesen.');
   check(score([control,{...reject,model:kept},{...estimate,value:expected+1}])===0,'Falsche Lösung akzeptiert.');
   check(score([control,reject,estimate])===1,'Geratenen Ausschluss nicht anrechnen.');
   check(score([test,reject,{...estimate,value:expected+1}])===2,'Teilpunkte nicht schlüssig.');
   check(score([test,{...reject,model:kept},estimate])===2,'Ausschluss nicht getrennt bewertet.');
   check(score([control,{op:'undo'},...solution])===3,'Korrektur nicht möglich.');
   check(score(JSON.parse(JSON.stringify(solution)))===3,'Antwort beim erneuten Laden verändert.');
   const amount=recipe.baseline===90?-1:1;
   const edited={...recipe,baseline:recipe.baseline+amount};
   check(run(edited,seed,solution).points===2&&run(edited,seed,[test,reject,{...estimate,value:expected+amount}]).points===3,'Veränderte Zahlen brauchen eine neue Lösung.');
   passed++;
  }catch(e){problems.add(e.message)}
 }
 return {passed,total:20,problems:[...problems]};
}
module.exports={make,run,inspect,validate};
