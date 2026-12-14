'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const O=require('./evidence.cjs');
const tactic='Belege abgleichen';
const make=(i,change={})=>({id:'s'+i,kind:['witness','fair','witness'][i%3],field:['Deutsch','Ethik','Deutsch'][i%3],label:'Modell',view:'Text',tools:['choice'],steps:['A','B'],lens:O.lenses[i%3],n:10,tactic,blind:true,teacher:true,trial:true,at:'2026-12-14',lesson:{use:'Belege vergleichen',limit:'Nur bei unabhängigen Belegen',transfer:'In GPG vergleichen'},...change});
function ledger(rows){
 const l=O.empty();
 for(const r of rows)O.write(l,r);
 return l
}
const method=l=>O.all(l).find(c=>c.type==='Methode');
test('200 neue Titel, Namen, Punkte oder Werte in derselben Situation reichen nie',()=>{
 const l=ledger(Array.from({length:200},(_,i)=>make(0,{id:'neu'+i,title:'Test '+i,n:i%2?10:20})));
 const c=method(l);
 assert.equal(c.passed,1);assert.equal(c.runs,200);assert.equal(c.ready,false);
 assert.throws(()=>O.decide(l,{op:'release',key:c.key}));
});
test('Erst unabhängige Bestätigung, Gegenprobe in anderen Fächern und Einsatz im Testzugang erlauben Freigabe',()=>{
 for(const delta of [{blind:false},{trial:false},{teacher:false},{issue:'Bedienung'}]){
  const l=ledger([make(0),make(1,delta),make(2)]);
  assert(!method(l).ready)
 }
 const l=ledger([make(0),make(1),make(2)]),c=method(l);
 assert(c.ready);assert(!c.live);
 O.decide(l,{op:'release',key:c.key,confirm:true});
 assert(method(l).live);
 O.write(l,make(1,{issue:'Unlösbar'}));
 assert(!method(l).live);assert(!method(l).ready);
 assert.equal(method(l).level,'Überarbeiten');
 O.decide(l,{op:'revise',key:c.key,confirm:true});
 assert.equal(method(l).passed,0);
 assert.equal(method(l).version,2);
});
test('Komponenten und Aufgabenmuster haben jeweils eigene Belege',()=>{
 const l=ledger([make(0),make(1),make(2)]);
 assert.equal(O.all(l).filter(c=>c.type==='Aufgabenmuster').length,2);
 assert(!O.all(l).some(c=>c.type==='Aufgabenmuster'&&c.ready));
 assert(O.all(l).some(c=>c.type==='Eingabe'&&c.ready));
 assert(!method(ledger([make(0),make(1,{kind:'witness',field:'Deutsch'}),make(2)])).ready)
});
