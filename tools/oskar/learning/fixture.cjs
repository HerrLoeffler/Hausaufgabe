'use strict';
// A minimal, fully synthetic alternative studio. Never use a paid provider in these tests.
const plan={kind:'data',lens:'Direkt',view:'Liste',level:1,steps:['gesamt','differenz'],title:'Messwerte',scene:'Vergleiche vier Messungen.',reason:'Größen ablesen und Unterschiede berechnen.'};
function fixture(){
 const lenses=['Direkt','Fehlersuche','Gegenprobe'];
 const sample=(p,i)=>{
  const facts={amounts:[i+11,8,7,5],names:['Nord','West','Süd','Ost'],unit:'mm'};
  const student={title:p.title,scene:p.scene,kind:p.kind,lens:p.lens,facts,steps:p.steps.map(label=>({type:'number',label}))};
  return {student,key:[i+31,i+3].map(String)}
 };
 const batch=(p,n)=>({variety:n,batch:Array.from({length:n},(_,i)=>({plan:{...p,lens:lenses[i%3]},i}))});
 return {discovery:{fields:{data:'GPG'},inspect:()=>true,batch,blind:d=>[sample(d.plans[0],76),sample({...d.plans[0],lens:lenses[1]},91)]},
  creative:{seed:()=>plan,validate:()=>true,sample,grade:(t,a)=>({points:t.key.filter((x,i)=>Number(String(a[i]).replace(',','.'))===Number(x)).length,max:t.key.length})}}
}
module.exports={fixture,plan};
