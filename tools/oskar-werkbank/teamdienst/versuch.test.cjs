'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {make,run,inspect,validate}=require('./versuch.cjs');
const design={x:'Zulauf',y:'Abfluss',measure:'Liter',baseline:40,xA:3,yA:-2,xB:2,yB:-2};
test('Unterscheidende Intervention, Kontrollversuch und Wiederaufnahme',()=>{
 const s=make(design,0);
 assert.deepEqual(Object.keys(s).sort(),['x','y','measure','start','transfer','prompt','models','range'].sort());
 const a={op:'experiment',x:2,y:1},b={op:'experiment',x:1,y:2};
 const tail=[{op:'exclude',model:1},{op:'predict',value:39}];
 assert.equal(run(design,0,[a]).reading,43);
 assert.equal(run(design,0,[b]).reading,38);
 assert.equal(run(design,0,[b,...tail]).points,1);
 assert.equal(run(design,0,[a,...tail]).points,3);
 assert.equal(run(design,0,[b,{op:'undo'},a,...tail]).points,3);
 assert.equal(run(design,0,[a,...tail,{op:'undo'}]).points,null);
 assert.equal(run(design,0,[a,...tail,{op:'undo'},{op:'predict',value:7}]).points,2);
 assert.equal(run(design,0,[]).points,null);
});
test('Keine Mehrfachänderung, ungültige Begriffe, Antwortschlüssel oder Eingaben zulassen',()=>{
 for(const r of [{...design,xA:2},{...design,yA:3},{...design,y:'Zulauf'},{...design,measure:'<html>'},{...design,xA:5},{...design,approved:true}]){
  assert.throws(()=>validate(r));assert.equal(inspect(r).passed,0);
 }
 for(const a of [[{op:'experiment',x:1,y:1}],[{op:'experiment',x:4,y:3}],[{op:'experiment',x:1,y:7}],[{op:'experiment',x:0,y:1,points:3}],[{op:'predict',value:45}],[{op:'undo'}]]){
  assert.throws(()=>run(design,0,a));
 }
});
test('20 Varianten, Richtungswechsel, beide Zielgrößen und Teilpunktgrenzen',()=>{
 for(const xA of [-4,-2,0,3,4])for(const xB of [-4,-2,0,3,4]){
  if(xA===xB)continue;
  for(const r of [{...design,xA,xB},{...design,xA:-1,xB:-1,yA:xA,yB:xB,baseline:90}]){
    assert.deepEqual(inspect(r),{passed:20,total:20,problems:[]});
  }
 }
});
