'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const helper=fs.readFileSync(path.join(__dirname,'clock.cjs'),'utf8');
const normalize=vm.runInThisContext(helper+'\nnormalizeGallery');
const card=(labels,prompt='Sortiere die Uhrzeiten von früh nach spät.')=>({family:'order',labels,prompt});
const morning=['10:20','9:55','11:30','08:20 Uhr'];

test('Nur Karte 5 von 8 ändern und Permutation zur Prüfung dokumentieren',()=>{
 const gallery={options:Array.from({length:8},(_,i)=>i===4?card(morning):card(['7:00','8:00','9:00','10:00']))};
 const before=structuredClone(gallery);
 assert.deepEqual(normalize('wish',gallery),[{index:5,positions:[3,1,0,2]}]);
 assert.deepEqual(gallery.options[4].labels,['08:20 Uhr','9:55','10:20','11:30']);
 before.options[4]=gallery.options[4];
 assert.deepEqual(gallery,before);
 assert.deepEqual(normalize('wish',gallery),[]);
});

test('Englische Uhrzeiten nach Minuten sortieren, alle 24 Eingangsfolgen gleichwertig',()=>{
 const ascending=['quarter past eight','ten to nine','nine o’clock','twenty-five past ten'];
 const permutations=xs=>xs.length?xs.flatMap(x=>permutations(xs.filter(y=>y!==x)).map(t=>[x,...t])):[[]];
 for(const input of permutations(ascending)) {
   for(const [prompt,expected] of [
     ['Früheste Uhrzeit zuerst.',ascending],
     ['Sort from latest to earliest.',[...ascending].reverse()]
   ]) {
    const option=card(input,prompt);
    normalize('wish',{options:[option]});
    assert.deepEqual(option.labels,expected);
   }
 }
});

test('Fachlich mehrdeutige, unvollständige und ungeeignete Fälle nicht umdeuten',()=>{
 for(const t of [
   card(morning,'Sortiere die Uhrzeiten.'),
   card(morning,'Früheste Zeit zuerst, späteste Zeit zuerst.'),
   card(morning,'Absteigend über Mitternacht.'),
   card(morning,'Nicht aufsteigend ordnen.'),
   card(['9:05','09:05','8:00','10:00']),
   card(['25:10','3:00','8:00','10:00']),
   card(['8:00','quarter past eleven','10:30','9:15']),
   card(['9:00','12:00','8:00']),
   card(['12:00','9:45','9:15 – 9:30','8:45']),
   card(['A','B','C','D']),
   {...card(morning),family:'match'}
 ]) {
  const before=structuredClone(t);
  assert.deepEqual(normalize('wish',{options:[t]}),[]);
  assert.deepEqual(t,before);
 }
 for(const phase of ['quality','pupil','remy','emmi','research']) {
   const t=card(morning);
   assert.deepEqual(normalize(phase,{options:[t]}),[]);
   assert.deepEqual(t.labels,morning);
 }
});

// Run the existing acceptance branch on an archive verified by patch.py. This
// isolates routing, not provider validation or scoring, from persistence.
test('Bestätigte Dienstbasis sperrt Wechsel der Bedienhandlung und schützt gewählte Karte',
 {skip:!process.env.OSKAR_TEST_ARCHIVE},()=>{
 const run=require('node:child_process').spawnSync('python3',['-B','-c',
   "from patch import *; import sys; print(changes(Path(sys.argv[1]).read_bytes())[WORKSHOP].decode())",
   path.resolve(process.env.OSKAR_TEST_ARCHIVE)],{cwd:__dirname,encoding:'utf8'});
 assert.equal(run.status,0,run.stderr);
 const text=run.stdout;
 const accept=vm.runInNewContext('('+text.slice(text.indexOf('function accept('),text.indexOf('function judge('))+')',{
   ai:{mechanism:t=>t.family,verify(){}},hash:JSON.stringify,correct:(r,reason)=>{r.fault=reason;}
 });
 const K={Z:{supports:()=>false},signature:t=>t.title};
 const original=Array.from({length:8},(_,i)=>({...card(morning),title:'Titel '+i}));
 for(const index of [0,4]) {
  const r={phase:'wish',options:structuredClone(original),repair:{issues:[{index:index+1}]},index:0};
  accept(K,{},r,{options:[{...card(morning),family:'match',title:'Ersatz'}]});
  assert.deepEqual(r.options,original);
  assert.match(r.fault,index===0?/nicht zuverlässig/:/Bedienhandlung/);
 }
 const r={phase:'wish',options:structuredClone(original),repair:{issues:[{index:5}],series:false},index:0};
 const substitute={...card(morning),title:'Neue Reihenfolge'};
 accept(K,{},r,{options:[substitute]});
 assert.equal(r.phase,'pupil');
 assert.deepEqual(Array.from(r.options),original.map((v,i)=>i===4?substitute:v));
 assert.equal(r.evidence,undefined);
});
