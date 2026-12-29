import test from 'node:test';
import assert from 'node:assert/strict';
import {plan,assess,criteria,barriers,stages} from './auftrag.mjs';
import {execute} from './kern.mjs';
const report=execute({op:'check'}).reports.find(r=>r.id==='uhr');
const proof='lokal/test-2026-12-28';
const input=()=>({task:'OSKAR-0b9f576c',private:true,decisions:[{id:'uhr',variant:1,revision:report.signature,choice:'Verbessern',reason:'Punkte unfair',edited:false}]});
const full=()=>({id:'uhr',revision:report.signature,contradictions:false,
 ratings:Object.fromEntries(criteria.map(k=>[k,{proof,value:3}])),
 safety:Object.fromEntries(barriers.map(k=>[k,{proof,status:'pass'}])),
 checks:Object.fromEntries(stages.map(([k])=>[k,proof]))});
test('Ohne Belege bleibt selbst bei 200 bestandenen Gegenproben die Beurteilung offen',()=>{
 const draft=plan();
 assert.equal(draft.rolePlan.length,8);assert.equal(draft.models.length,10);
 for(const m of draft.models){
  assert.equal(m.solved,20);assert.equal(m.assessment.score,null);assert.equal(m.assessment.approved,false);
  assert.equal(m.assessment.pending.length,6);assert.equal(m.assessment.unrated.length,12);
 }
});
test('Höchstpunktzahl erlaubt weder eine automatische Freigabe noch einen Ausgleich harter Mängel',()=>{
 const v=full();const decision=assess(report,v);
 assert.equal(decision.status,'zur menschlichen Sichtung');assert.equal(decision.approved,false);
 assert.equal(decision.score,36);
 assert.equal(assess(report,v,true).status,'gesperrt');
 v.safety.Lernziel.status='fail';assert.equal(assess(report,v).status,'gesperrt');
 v.safety.Lernziel.status='pass';
 delete v.checks.Abgabe;assert.equal(assess(report,v).status,'nacharbeiten');
 assert.equal(assess(report,{...v,revision:'früher'}).score,null);
});
test('Schwellen, fehlende Nachweise und schwache Einzelkriterien bleiben sichtbar',()=>{
 const v=full();v.ratings.Validität.value=1;assert.equal(assess(report,v).status,'nacharbeiten');
 for(const k of criteria)v.ratings[k].value=2;
 assert.equal(assess(report,v).score,24);assert.equal(assess(report,v).status,'nacharbeiten');
 for(const k of criteria.slice(0,4))v.ratings[k].value=3;
 assert.equal(assess(report,v).status,'zur menschlichen Sichtung');
 v.contradictions=true;assert.equal(assess(report,v).status,'nacharbeiten');
 for(const k of criteria)v.ratings[k].value=1;
 assert.equal(assess(report,v).status,'gesperrt');
 delete v.ratings.Validität.proof;assert.equal(assess(report,v).score,null);
});
test('Urteile in passende Arbeitsaufträge überführen, eigene und alte Fassungen getrennt lassen',()=>{
 const f=input(), read=()=>plan(f).models.find(r=>r.id==='uhr');
 assert.match(read().next,/Teilpunkte/);assert.equal(read().requests.length,1);
 f.decisions[0].edited=true;assert.equal(read().separateReview,1);assert.equal(read().requests.length,0);
 f.decisions[0].edited=false;f.decisions[0].revision='e'.repeat(64);assert.equal(read().separateReview,1);
 for(const change of [{variant:90},{id:'neu'},{name:'fremd'},{choice:'freigeben'},{reason:'unzulässig'}]){
  const other=input();Object.assign(other.decisions[0],change);assert.throws(()=>plan(other));
 }
 f.decisions.push({...f.decisions[0]});assert.throws(()=>plan(f));
});
