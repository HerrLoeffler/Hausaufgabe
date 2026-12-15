'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const L=require('./learning.cjs'),{assess}=require('./scorecard.cjs');
const {publicTask}=require('./transfer.cjs');
const {fixture,plan}=require('./fixture.cjs');
const submit=(G,r,m,c,v)=>L.decide(G,r,m,{revision:L.view(r,m).revision,idea:c.id,vote:v});
test('20 Varianten, 2 neue Aufgaben, 12 Kriterien, keine Lösung in der Schülerprojektion',()=>{
 const G=fixture(),m=L.blank('b'),r=L.start(G,[plan],m,'a'),c=r.cards[0];
 assert.equal(L.eligible(c),true);assert.equal(c.score.total,30);assert.equal(c.score.criteria.length,12);
 assert.equal(c.score.blind,2);assert.equal(c.score.variants,20);
 assert.equal(Object.hasOwn(publicTask(c.transfer),'answer'),false);
 assert.equal(Object.hasOwn(L.view(r,m).cards[0],'plan'),false);
 assert.equal(L.view(r,m).variants,20*r.cards.length)
});
test('Falscher Schlüssel, Lösungsleck, fehlende Perspektive, wiederholte Gegenprobe und unfaire Korrektur sperren',()=>{
 for(const failure of ['wrong','leak','lens','duplicate','grading']){
  const G=fixture(),C=G.creative,D=G.discovery,{sample}=C;
  if(failure==='wrong')C.sample=(p,i)=>({...sample(p,i),key:['1','2']});
  if(failure==='leak')C.sample=(p,i)=>{const t=sample(p,i);t.student.correct='sichtbar';return t};
  if(failure==='lens'){const batch=D.batch;D.batch=(p,n)=>{const b=batch(p,n);for(const r of b.batch)r.plan.lens='Direkt';return b}}
  if(failure==='duplicate')D.blind=()=>[sample(plan,0),sample(plan,0)];
  if(failure==='grading')C.grade=()=>({points:2,max:2});
  assert.ok(assess(G,plan).blocked.length,failure);
  assert.equal(L.start(G,[plan],L.blank('b'),'a').top.length,0,failure)
 }
});
test('Veraltete Entscheidung scheitert, Ablehnung fließt in neue Auswahl ein',()=>{
 const G=fixture(),m=L.blank('b'),r=L.start(G,[plan],m,'a'),c=r.cards.find(x=>r.top.includes(x.id));
 const old=L.view(r,m).revision;submit(G,r,m,c,'reject');
 assert.throws(()=>L.decide(G,r,m,{revision:old,idea:c.id,vote:'accept'}));
 const next=L.start(G,[plan],m,'b');
 assert.ok(next.cards.filter(x=>next.top.includes(x.id)).every(x=>L.signature(x.plan)!==L.signature(c.plan)));
 assert.equal(L.history(m).rejected,1)
});
test('Zwei Überarbeitungen, keine Endlosschleife',()=>{
 const G=fixture(),m=L.blank('b'),r=L.start(G,[plan],m,'a');
 for(let i=0;i<2;i++)submit(G,r,m,r.cards[0],'revise');
 assert.equal(r.cards[0].version,3);assert.equal(r.cards[0].previous.length,2);
 assert.throws(()=>submit(G,r,m,r.cards[0],'revise'));
 assert.equal(L.history(m).refined,2)
});
test('Rundenkopien, Geschwister und Morgenlauf zählen nicht als unabhängige Freigaben',()=>{
 const G=fixture(),m=L.blank('b'),r=L.start(G,[plan],m,'a'),k=r.cards[0].key;
 for(const c of r.cards)submit(G,r,m,c,'accept');
 const day=L.morning(G,[plan],m,'2026-12-15','a');
 assert.equal(day.top.length,0);
 submit(G,day,m,day.cards[0],'accept');
 assert.equal(L.evidence(m,k).length,0);
 assert.throws(()=>submit(G,r,m,r.cards[0],'release'));
 assert.equal(Object.keys(m.grants).length,0)
});
test('Drei unabhängige Situationen, zwei Fächer und Perspektiven sowie ausdrückliche Freigabe und Rücknahme',()=>{
 const G=fixture(),m=L.blank('b'),r=L.start(G,[plan],m,'a'),c=r.cards[0];
 submit(G,r,m,c,'accept');
 const row=m.rows[0];
 m.rows.push({...row,id:'x',origin:'b',kind:'cipher',field:'Informatik',signature:'b',lens:'Gegenprobe',seq:++m.serial});
 m.rows.push({...row,id:'y',origin:'c',kind:'witness',field:'Deutsch',signature:'c',seq:++m.serial});
 assert.equal(L.evidence(m,c.key).length,3);assert.equal(Object.keys(m.grants).length,0);
 submit(G,r,m,c,'release');assert.equal(Object.keys(m.grants).length,1);
 submit(G,r,m,c,'withdraw');assert.equal(Object.keys(m.grants).length,0);
 assert.equal(L.evidence(m,c.key).length,0);assert.throws(()=>submit(G,r,m,c,'release'))
});


test('Auch eine knapp falsche, formal gültige Zahl darf keine Punkte bringen',()=>{
 const G=fixture(),old=G.creative.grade;
 G.creative.grade=(t,a)=>{
  const reply=old(t,a);
  if(Number(a[0])===Number(t.key[0])+1)reply.points++;
  return reply
 };
 const verdict=assess(G,plan);
 assert.ok(verdict.blocked.some(x=>x.includes('plausible Eingabe')));
 assert.equal(L.start(G,[plan],L.blank('b'),'first').top.length,0)
});
test('Nach dem Sammelentscheid kommt kein zweiter Stapel. Eine neue Runde behält eigene Prüfungen.',()=>{
 const G=fixture(),m=L.blank('b'),r=L.start(G,[plan],m,'a');
 const v=L.view(r,m);assert.equal(v.top.length,1);
 L.decide(G,r,m,{revision:v.revision,idea:'top',vote:'accept'});
 assert.equal(L.view(r,m).top.length,0);
 const day=L.morning(G,[plan],m,'day','a');
 assert.ok(day.top.every(id=>L.signature(day.cards.find(c=>c.id===id).plan)!==m.rows[0].signature));
 const fresh=L.start(G,[plan],m,'b');assert.equal(fresh.top.length,1)
});

test('Synthetische Lastprobe über fünf Fächer mit Sammelentscheid und ohne automatische Freigabe',()=>{
 const G=fixture(),m=L.blank('b'),a=assert;
 const parts={data:['gesamt','differenz'],lever:['platz','moment'],atoms:['bauen','rest'],system:['eins','zwei'],rhythm:['kanon','ruecklauf']};
 const plans=Array.from({length:10},(_,i)=>{const kind=Object.keys(parts)[i%5];return {...plan,values:['Start','A','B','Stück'],title:'Beispiel '+i,kind,steps:parts[kind],view:'Beispiel '+i,level:i%2+1}});
 G.discovery.fields={data:'GPG',lever:'Physik',atoms:'Chemie',rhythm:'Musik',system:'Biologie'};
 const orig=G.creative.sample;
 G.creative.seed=k=>plans.find(p=>p.kind===k);
 G.creative.sample=(p,i)=>{
 if(p.kind==='data')return orig(p,i);
 const k=i+4,pattern=Array.from({length:8},(_,j)=>Number(j===i%8));
 const [facts,key]=({
  lever:[{left:k,l:2,right:2},[k,k*2]],
  atoms:[{a:2,b:1,x:k*2,y:k+1},[k,1]],
  system:[{inputs:[{v:k},{name:'A',v:3},{name:'B',v:8}],operations:['Summe','Summe']},[k+3,k+11]],
  rhythm:[{pattern,shift:2},[(i+2)%8+1,8-i%8]]
 })[p.kind];
 return {student:{kind:p.kind,lens:p.lens,title:p.title,scene:p.scene+' Beispiel '+i,facts,steps:p.steps.map(label=>({label,type:p.kind==='rhythm'?'choice':'number'}))},key:key.map(String)}
 };
 G.discovery.blind=d=>[G.creative.sample(d.plans[0],76),G.creative.sample({...d.plans[0],lens:"Fehlersuche"},91)];
 const lab=L.start(G,plans,m,'case-001'),v=L.view(lab,m);
 const top=v.top.map(id=>v.cards.find(c=>c.id===id));a.ok(Buffer.byteLength(JSON.stringify(lab))<820000);
 a.equal(v.explored,100);a.equal(v.count,20);a.equal(v.variants,400);a.equal(v.blind,40);a.equal(new Set(top.map(c=>c.field)).size,5);
 L.decide(G,lab,m,{idea:'top',vote:'accept',revision:v.revision});
 a.equal(m.rows.length,5);a.equal(Object.keys(m.grants).length,0);a.equal(L.view(lab,m).top.length,0);
});
