'use strict';
// Check UI/service boundaries using the real learning module with synthetic assessed plans.
// This is neither a browser nor a provider test. Inject only dependencies not used by this scenario.
const test=require('node:test');
const fs=require('node:fs');
const {join}=require('node:path');
const read=p=>fs.readFileSync(join(__dirname,p),'utf8');
const ok=(v,m='unexpected decision')=>{if(!v)throw Error(m)};
const logic={};
const ids=new Map();
const hash=x=>{
 const key=JSON.stringify(x);if(!ids.has(key))ids.set(key,(ids.size+1).toString(16).padStart(24,'0'));return ids.get(key);
};
Function('require','module',read('../learning/learning.cjs'))(name=>name==='./evidence.cjs'?{hash}:{},logic);
const L=logic.exports;
const {mount}=Function('require','__dirname',read('decisions.test.cjs')+';return {mount}')(k=>k==='node:fs'?{readFileSync:()=>read('decisions.js')}:()=>{},'.');
const task=(i,kind,field,lens,origin)=>{
 const plan={kind,steps:['a'+i],lens};
 const score={total:36,blocked:[],open:[],variants:20,blind:2,lenses:['Direkt','Fehlersuche','Gegenprobe'],
  criteria:Array.from({length:12},(_,n)=>({name:'Kriterium '+n,reason:'synthetisch',score:3}))};
 const c={plan,kind,field,lens,score,id:hash(i),title:field+' '+i,tactic:'Darstellungen verbinden',vote:null,
  transfer:{method:'Perspektive wechseln',limit:'Test',to:'Fach'},key:'method-A',version:1,source:'KI',previous:[]};
 return {cards:[c],seed:'seed-'+i,origin,explored:1,revision:0};
};
function run(){
 const m=L.blank('test');
 let lab;
 const snapshot=()=>({role:'admin',version:5,latest:'r',round:{id:'r',status:'done',at:10,plans:lab.cards,lab:L.view(lab,m)},memory:L.history(m)});
 let ui;
 const reply=()=>{L.decide(null,lab,m,ui.sent.at(-1));return snapshot()};
 ui=mount(...Array(9).fill(reply));
 const select=t=>{lab=t;ui.api.render(snapshot())};
 const accept=async t=>{select(t);await ui.click(/^Übernehmen$/);ok(!ui.find(/^Übernehmen$/));ok(ui.status.textContent.includes('Fundus'))};
 return {ui,m,select,accept,snapshot};
}
test('An accepted idea needs three independent examples before separate release and withdrawal',async()=>{
 const {ui,m,accept}=run();
 await accept(task(0,'lever','Physik','Direkt','origin-1'));
 await accept(task(1,'atoms','Chemie','Fehlersuche','origin-2'));
 ok(!ui.find(/Für Remy freigeben/));
 await accept(task(2,'rhythm','Musik','Gegenprobe','origin-3'));
 ok(ui.find(/Für Remy freigeben/));ok(!m.grants['method-A']);
 await ui.click(/Für Remy freigeben/);ok(m.grants['method-A']?.examples.length===3);
 await ui.click(/Zurückziehen/);ok(!m.grants['method-A']);ok(!ui.find(/Für Remy freigeben/));
});
test('Three variants of the same original are not three independent examples',async()=>{
 const {ui,m,accept}=run();
 await accept(task(0,'lever','Physik','Direkt','one'));
 await accept(task(1,'atoms','Chemie','Fehlersuche','one'));
 await accept(task(2,'rhythm','Musik','Gegenprobe','one'));
 ok(!ui.find(/Für Remy freigeben/));ok(!m.grants['method-A']);
});
test('After rejecting a known structure, a new context alone earns no recommendation',async()=>{
 const {ui,select,snapshot}=run();
 select(task(0,'lever','Physik','Direkt','one'));
 await ui.click(/^Verwerfen$/);
 const reskinned=task(0,'lever','Technik','Direkt','two');
 reskinned.cards[0].title='Anderer Titel';
 select(reskinned);ok(!snapshot().round.lab.top.length);ok(!ui.find(/^Übernehmen$/));
});
