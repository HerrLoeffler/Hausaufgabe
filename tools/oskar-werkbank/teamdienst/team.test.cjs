'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const {spawnSync}=require('node:child_process');
const {existsSync,readFileSync}=require('node:fs');
const {join,resolve}=require('node:path');
const {createRequire,Module}=require('node:module');
const archive=process.env.OSKAR_MISSION_ARCHIVE||resolve(__dirname,'../../../../../artifacts/vidis-betrieb-20261225/remy-betrieb/auto-v3/service-c14a797e/remyMehrfeld30Review.private.zip');
const enabled=existsSync(archive);
const areal=readFileSync(join(__dirname,'../auftrag-martin.md'),'utf8');
const staging='gradecrew-staging-2026',uid='fake-workshop-owner';
const budgetPath='aiRouting/oskar-budget-0b9f576c';
const master='aiRouting/oskar-hybrid-pilot-v1';
const license='aiRouting/oskar-mission-0b9f576c';
const legacy='aiRouting/oskar-discovery-license-v1';
let material;
function service(createInvoke){
 if(!material){
  const child=spawnSync('python3',['-B',join(__dirname,'fixture.py'),archive],{encoding:'utf8'});
  assert.equal(child.status,0,child.stderr);material=JSON.parse(child.stdout);
 }
 // Test-only loader for code from the digest-pinned archive and the local, reviewed delta.
 // No API response is ever compiled. Provider and all external persistence are doubles.
 const bound={'./team-session.cjs':{createInvoke},'../engine/discovery.cjs':{axes:{action:[],proof:[]}},
  './auftrag-budget.cjs':require('../auftrag-budget.cjs'),
  './auftrag.json':JSON.parse(material['auftrag.json'])};
 function link(key){
  if(Object.hasOwn(bound,key))return bound[key];
  if(['node:crypto','node:fs','node:util'].includes(key))return createRequire(__filename)(key);
  assert.ok(key.startsWith('./')&&Object.hasOwn(material,key.slice(2)),key);
  const local=new Module(key,module);local.filename=__filename;
  local.require=link;local._compile(material[key.slice(2)],__filename);
  return bound[key]=local.exports;
 }
 return {...link('./mission.cjs'),...link('./auftrag-dienst.cjs')};
}
function student(v){
 if(!v)return null;
 if(v.kind==='delay'){
  const remaining=v.calibration.end-v.calibration.stop;
  return {stop:v.goal-remaining,end:v.goal,secondStop:v.secondGoal-v.boost*remaining};
 }
 const axis=v.models[0].x===v.models[1].x?'y':'x';
 const a={x:v.start.x,y:v.start.y,[axis]:v.start[axis]+1};
 function caseFor(i){
  const m=v.models[i];
  return {reading:v.start.value+m[axis],excluded:1-i,
   forecast:v.start.value+(v.transfer.x-v.start.x)*m.x+(v.transfer.y-v.start.y)*m.y};
 }
 return {...a,first:caseFor(0),second:caseFor(1)};
}
function fixture(t,flags={}){
 const when=Date.UTC(2026,11,28,21,0,0);
 t.mock.method(Date,'now',()=>when);
 const original=process.env.GCLOUD_PROJECT;process.env.GCLOUD_PROJECT=staging;
 t.after(()=>{if(original===undefined)delete process.env.GCLOUD_PROJECT;else process.env.GCLOUD_PROJECT=original});
 const calls=[],limits=[],sample={x:'Zulauf',y:'Abfluss',measure:'Liter',baseline:40,xA:3,yA:-2,xB:2,yB:-2};
 let runs=0;
 const provider=()=>async({role,input,onSession,limitCents,readRound})=>{
  calls.push(role);limits.push(limitCents);
  assert.equal(limitCents,24);assert.ok(input.instruction.startsWith(areal));
  assert.match(input.instruction,/124 dokumentierte/);
  const sessionId=randomUUID();await onSession(sessionId);
  if(flags.uncertain)throw Error('unbestätigt');
  const data=input.rows[0];
  if(role==='research'){
   runs++;
   if(flags.repair&&runs===2)assert.equal(data.repair.problem.code,'model');
  }
  if(role==='oskar')assert.equal(Object.keys(readRound().result).length,7);
  if(role==='pupil'){
   assert.deepEqual(Object.keys(data),['visible']);assert.doesNotMatch(JSON.stringify(data),/"(?:truth|solution|correct|answer|vorgabe|probe|seed)":/i);
  }
  if(flags.delayRepair&&runs===4&&role==='developer'){
   assert.equal(data.repair.problem.code,'interpretation');
   assert.equal(data.repair.counterexample.visible.kind,'delay');
   assert.notDeepEqual(data.repair.counterexample.trial,student(data.repair.counterexample.visible));
   assert.equal(data.repair.recipe.lag,3);
  }
  const dose=role==='developer'&&data.base.id==='delay'&&flags.delay;
  const gap=role==='developer'&&!dose&&!['experiment','edit'].includes(data.base.id);
  const recipe=gap?null:dose?{station:'Wasserspender',unit:'ml',step:10,lag:3,boost:2}:{...sample,baseline:data.base?.id==='edit'?48:40};
  if(recipe&&(flags.broken||flags.repair&&runs===1||flags.followup&&runs<3))recipe.xA=recipe.xB;
  const raw={title:'Verborgener Antrieb',action:'Eine Pumpe umstellen',change:'Ein neuer Messwert widerlegt die Vermutung',
   evidence:'Begründete Prognose',mistake:'Beide zugleich geändert',transfer:'Wege',withoutTool:'Der Beleg fehlt.',
   goal:'Eine Vermutung widerlegen.',nearest:'Tabellen',missing:'Der Ausschluss.',antiPattern:'Raten',nextTest:'Falscher Eingriff',
   route:gap?'gap':dose?'delay':'experiment',recipe,teacherEdit:'Neuer Startwert',acceptance:'Die Prognose wechselt mit.',
   detail:'Kontrolliert eingreifen',verdict:'test',novelty:'new',validity:'Gut',alternative:'Rückweg',exploit:'Erraten',
   owner:'developer',next:'Neu bewerten',trial:student(data.visible)};
  if(role==='pupil'&&!data.visible)raw.verdict='review';
  if(flags.followup&&runs===3&&role==='pupil')raw.trial.first.forecast++;
  if(flags.followup&&runs===12&&role==='developer'){
   assert.equal(data.series,2);assert.equal(data.repair.problem.code,'interpretation');
   assert.equal(data.repair.counts.model,2);
  }
  if(flags.delayRepair&&runs===3&&role==='pupil'){
   assert.equal(data.visible.kind,'delay');raw.trial.secondStop=0;
  }
  if(dose){
   const properties=input.schema.properties;
   assert.deepEqual(properties.route.enum,['delay','gap']);
   assert.ok(properties.recipe.anyOf[0].required.includes('station'));
  }
  if(role==='inventor'){
   raw.action+=' '+(flags.repeatedTicket&&['delay','trace'].includes(data.base.id)?'Verzögerung':data.base.id);
   raw.evidence+=' '+(flags.repeatedTicket&&['delay','trace'].includes(data.base.id)?'Verzögerung':data.base.id);
  }
  if(flags.followup&&role==='inventor'&&!['experiment','edit'].includes(data.base.id)){
   raw.action='Eingriff ins Netz '+data.base.id;
   raw.evidence='Wirkung unter Last '+data.base.id;
   raw.change='Der gewählte Pfad verändert den Folgeknoten';
  }
  if(flags.delay&&role==='inventor'&&data.base.id==='delay'){
   raw.title='Die zweite Füllung';
   raw.action='Den Stopp vor dem Ziel auslösen';
   raw.change='Der gemessene Endstand bestimmt die zweite Stoppmenge';
   raw.evidence='Zwei auf das Ziel abgestimmte Stoppmengen und eine Endvorhersage';
  }
  const answer=Object.fromEntries(input.schema.required.map(x=>[x,raw[x]]));
  return {model:'gpt-6.3-astra',sessionId,turnId:randomUUID(),output:flags.malformed?'{}':JSON.stringify(answer),
   consumedCents:flags.consumedCents??1,usage:{input_tokens:1000,output_tokens:100}};
 };
 const {handle,mission,binding}=service(provider);
 const docs=new Map(Object.entries({
  ['users/'+uid]:{role:'teacher',status:'active'},
  ['remyMehrfeld30Access/'+uid]:{enabled:true,ownerId:uid},
  'aiRouting/remy-labor-autopilot-v1':{version:1,uid,active:true,enabled:true,status:'complete',phase:'end'},
  [license]:{uid,active:true,mission,binding,project:staging,limitEur:30000000,maxUsd:24000000,rateMicros:1250000,prior:83788,from:when-1000,until:when+3600000},
  [legacy]:{uid,active:false,roundId:'old'},
  [master]:{pending:null,spent:0}
 }));
 const doc=path=>({path,collection:name=>({doc:id=>doc(path+'/'+name+'/'+id)})});
 const owner=doc('remyMehrfeld30Reviewers/'+uid);
 const db={projectId:staging,doc,async runTransaction(f){
  const updates=new Map();
  const result=await f({async get(ref){
   assert.equal(updates.size,0,'Read after write');
   return {exists:docs.has(ref.path),data:()=>structuredClone(docs.get(ref.path))};
  },set(ref,value){updates.set(ref.path,structuredClone(value))}});
  updates.forEach((v,k)=>docs.set(k,v));return result;
 }};
 const ledger={async open(tx){
  const ref=db.doc(master),s=(await tx.get(ref)).data();
  return {info:{free:100000000,reason:s.pending?'Offene Vormerkung.':''},
   reserveTeam(id,lock,hash,uid){assert.ok(!s.pending);s.pending={id:hash([uid,id,lock,0]),amount:2000000,role:'oskar'};tx.set(ref,s)},
   apply(prev,current){assert.equal(prev.reserved,2000000);s.spent+=current.spent;s.pending=null;tx.set(ref,s)}};
 }};
 const api=(name,more={})=>handle({mission,op:'oskarDiscover'+name,...more},{db,uid,owner,ledger,secret:{value:()=>''}});
 async function round(){
  let row=await api('Status');
  assert.ok(row.enabled);const id=randomUUID();
  const request={id,binding,predecessor:row.id,confirm:true,stepToken:row.stepToken};
  row=await api('Start',request);const callsBefore=calls.length;
  assert.equal((await api('Start',request)).id,id);assert.equal(calls.length,callsBefore);
  while(row.status==='running'&&calls.length<300)row=await api('Step',{binding,id,stepToken:row.stepToken});
  return row;
 }
 return {api,round,docs,calls,binding,limits};
}
const integration=(name,f)=>test(name,{skip:enabled?false:'OSKAR_MISSION_ARCHIVE muss die private Basis 00056-pof bezeichnen.'},f);
integration('Acht Rollen führen den Versuch aus, beheben nur die fehlerhafte Fassung und berechnen nach Änderung neu',async t=>{
 const {round,docs,calls}=fixture(t,{repair:true});
 const a=await round(),b=await round(),c=await round();
 assert.equal(a.ideas[0].review.problem.code,'model');
 assert.equal(b.ideas[0].review.state,'verify');
 assert.equal(b.ideas[0].review.technical.passed,20);
 assert.equal(b.previous,a.id);assert.equal(c.previous,b.id);assert.equal(c.ideas[0].id,'edit');
 assert.equal(c.ideas[0].review.state,'verify');assert.equal(c.ideas[0].review.recipe.baseline,48);
 assert.equal(c.nextTarget.id,'delay');
 assert.equal(calls.length,24);assert.equal(new Set(calls).size,8);
 assert.equal(docs.get(budgetPath).receipts.length,3);assert.equal(docs.get(budgetPath).spent,docs.get(master).spent);
 assert.deepEqual(docs.get(legacy),{uid,active:false,roundId:'old'});
});
integration('Zwei erfolglose Reparaturen wechseln die Ursache, fehlendes Werkzeug erzeugt einen einmaligen Codeauftrag',async t=>{
 const {round,docs,api,binding}=fixture(t,{broken:true});
 let row;
 for(let i=0;i<3;i++)row=await round();
 assert.equal(row.ideas[0].review.stop,true);assert.equal(row.nextTarget.id,'delay');
 const d=await round();
 assert.equal(d.ideas[0].review.state,'ticket');assert.equal(d.ideas[0].review.ticket.task,'delay');
 assert.equal(d.nextTarget.id,'trace');
 await assert.rejects(api('Start',{id:randomUUID(),binding,predecessor:row.id,stepToken:d.stepToken,confirm:true}));
 assert.equal(docs.get(budgetPath).receipts.length,4);
});
integration('24 Cent je Rolle plus Sicherheitspuffer passen für alle acht Rollen in die Vormerkung',async t=>{
 const {round,docs,calls}=fixture(t,{consumedCents:24});
 const row=await round();
 assert.equal(row.status,'done');assert.equal(new Set(calls).size,8);assert.equal(calls.length,8);
 assert.equal(row.spentMicros,2000000);assert.equal(row.reservedMicros,0);
 for(const key of [master,budgetPath]){
  assert.equal(docs.get(key).spent,2000000);assert.equal(docs.get(key).pending,null);
 }
 assert.equal(docs.get(budgetPath).receipts.length,1);
});
integration('Unerwartete 25 Cent plus Puffer überschreiten die Rollendeckung und sperren die Fortsetzung',async t=>{
 const {round,docs,calls,api,limits}=fixture(t,{consumedCents:25});
 const row=await round();
 assert.deepEqual(limits,[24]);
 assert.equal(row.status,'blocked');assert.equal((await api('Status')).enabled,false);
 assert.equal(calls.length,1);assert.equal(docs.get(budgetPath).receipts.length,0);
 for(const key of [master,budgetPath]){
  assert.equal(docs.get(key).spent,0);assert.equal(docs.get(key).pending.amount,2000000);
 }
});
integration('Ungeklärte Kosten behalten beide Reservierungen, keine zweite Anfrage',async t=>{
 const {round,docs,calls}=fixture(t,{uncertain:true});
 const row=await round();assert.equal(row.status,'blocked');
 assert.equal(row.enabled,false);assert.equal(calls.length,1);
 assert.equal(docs.get(master).pending.amount,2000000);assert.equal(docs.get(budgetPath).pending.amount,2000000);
});
integration('Falsches Ausgabeformat bei bestätigtem Preis wird einmal abgerechnet und blockiert',async t=>{
 const {round,docs,calls}=fixture(t,{malformed:true});
 const row=await round();assert.equal(row.status,'failed');
 assert.equal(row.enabled,false);assert.equal(calls.length,1);
 assert.equal(docs.get(master).pending,null);assert.equal(docs.get(budgetPath).pending,null);
 assert.equal(docs.get(budgetPath).receipts.length,1);
});
integration('Ohne V2-Auftrag, mit fremder Bindung oder falschem Profil keine neue Runde',async t=>{
 const {api,docs,calls}=fixture(t);
 docs.get(license).binding='a'.repeat(64);await assert.rejects(api('Status'));
 docs.delete(license);await assert.rejects(api('Status'));assert.equal(calls.length,0);
});

integration('Zusatzprüfung liest nur die eigene verifizierte Fassung und verursacht keine weitere Buchung',async t=>{
 const {round,docs,api,binding,calls}=fixture(t);
 const a=await round(),rows=calls.length;
 const read=(op,actions=[],more={})=>api('Experiment',{binding,id:a.id,probe:{op,seed:0,actions},...more});
 const material=await read('open');
 assert.equal(material.id,a.id);assert.equal(material.mode,'open');assert.equal(material.missionBinding,binding);
 assert.doesNotMatch(JSON.stringify(material.payload),/truth|recipe|seed|solution/);
 const action={op:'experiment',x:2,y:1};
 assert.deepEqual((await read('measure',[action])).payload,{reading:43});
 assert.deepEqual((await read('score',[action,{op:'exclude',model:1},{op:'predict',value:39}])).payload,{points:3,complete:true});
 await assert.rejects(read('open',[],{binding:'0'.repeat(64)}));
 await assert.rejects(read('open',[],{id:randomUUID()}));
 assert.equal(calls.length,rows);assert.equal(docs.get(budgetPath).receipts.length,1);
});
integration('Gleiche technische Lücke erscheint nicht doppelt und das Ende des Auftrags ist verbindlich',async t=>{
 const {round,api,binding,docs}=fixture(t,{repeatedTicket:true});
 const rows=[];
 do{rows.push(await round())}while(rows.at(-1).nextTarget&&rows.length<16);
 assert.equal(rows.length,10);
 assert.equal(rows[2].ideas[0].review.state,'ticket');
 assert.equal(rows[3].ideas[0].review.ticket,null);
 assert.equal(rows[3].ideas[0].review.problem.code,'duplicate');
 assert.equal(rows.at(-1).enabled,false);
 assert.equal(rows.at(-1).finished.length,10);
 const last=rows.at(-1);
 await assert.rejects(api('Start',{binding,id:randomUUID(),predecessor:last.id,stepToken:last.stepToken,confirm:true}));
 assert.equal(docs.get(budgetPath).receipts.length,10);
});
integration('Abgelaufener Auftrag und belegter Rest unter zwei USD sperren vor einem neuen Start',async t=>{
 const {round,api,docs,calls}=fixture(t);
 await round();
 const ledger=docs.get(budgetPath);
 for(let i=0;i<11;i++){
  ledger.receipts.push({job:String(10+i).padStart(64,'0'),claim:'0'.repeat(64),binding:'1'.repeat(64),spent:2000000});
  ledger.spent+=2000000;
 }
 const status=await api('Status');
 assert.equal(status.enabled,false);assert.ok(status.orderBudget.free<2000000);
 docs.get(license).until=Date.now()-1;await assert.rejects(api('Status'));
 assert.equal(calls.length,8);
});

integration('Zweiter Werkzeugvertrag mit Nachlauf trennt Prognose und zweite Einstellung',async t=>{
 const {round,api,binding,calls}=fixture(t,{delay:true});
 await round();await round();
 const third=await round();
 assert.equal(third.ideas[0].id,'delay');assert.equal(third.ideas[0].review.state,'verify');
 assert.equal(third.ideas[0].review.technical.passed,20);
 const send=(op,actions=[])=>api('Experiment',{binding,id:third.id,probe:{op,seed:0,actions}});
 const {payload}=await send('open');
 const pick=student(payload);
 assert.equal(payload.kind,'delay');
 const actions=[{op:'stop',value:pick.stop},{op:'forecast',value:pick.end},{op:'transfer',value:pick.secondStop}];
 assert.equal((await send('measure',actions.slice(0,2))).payload.reading,payload.goal);
 assert.equal((await send('score',actions)).payload.points,3);
 assert.equal(calls.length,24);
});

integration('Nachlauf bekommt den fehlerhaften Transfer wieder vorgelegt und wird erneut blind gelöst',async t=>{
 const {round,calls}=fixture(t,{delay:true,delayRepair:true});
 await round();await round();
 const third=await round(),fourth=await round();
 assert.equal(third.ideas[0].review.problem.code,'interpretation');
 assert.equal(third.ideas[0].review.state,'repair');
 assert.equal(third.nextTarget.id,'delay');
 assert.equal(fourth.previous,third.id);
 assert.equal(fourth.ideas[0].id,'delay');
 assert.equal(fourth.ideas[0].review.state,'verify');
 assert.equal(fourth.ideas[0].review.solved,true);
 assert.equal(fourth.nextTarget.id,'trace');
 assert.equal(calls.length,32);
});

integration('Neu belegter zweiter Fehler bleibt nach der ersten Serie in der Warteschlange',async t=>{
 const {round,calls}=fixture(t,{followup:true});
 const sequence=[];
 while(sequence.length<17){
  const row=await round();sequence.push(row);
  if(!row.nextTarget)break;
 }
 assert.equal(sequence[2].ideas[0].review.state,'followup');
 assert.equal(sequence[2].ideas[0].review.problem.code,'interpretation');
 assert.equal(sequence[3].ideas[0].id,'delay');
 assert.equal(sequence[10].ideas[0].id,'transfer');
 assert.equal(sequence[11].ideas[0].id,'experiment');
 assert.equal(sequence[11].ideas[0].review.origin,sequence[2].id);
 assert.equal(sequence[11].ideas[0].review.series,2);
 assert.equal(sequence[11].ideas[0].review.state,'verify');
 assert.equal(sequence[12].ideas[0].id,'edit');
 assert.equal(sequence[12].nextTarget,null);
 assert.equal(calls.length,13*8);
});

integration('Vor dem Transfer ändern, neu benoten und zurücknehmen, ohne Runde oder Kosten zu verändern',async t=>{
 const {round,api,docs,binding,calls}=fixture(t,{delay:true});
 const first=await round();await round();const third=await round();
 const receipts=structuredClone(docs.get(budgetPath));
 for(const row of [first,third]){
  const request=async(op,actions=[],version)=>{
   const answer=await api('Experiment',{binding,id:row.id,probe:{op,seed:0,actions,...version!==undefined?{version}:{}}});
   assert.equal(answer.id,row.id);assert.equal(answer.mode,op);
   return answer.payload;
  };
  const draft=await request('edit');
  assert.equal(draft.version,0);assert.equal(draft.canUndo,false);
  const old=await request('open');
  const dose=old.kind==='delay';
  const actions=dose?[{op:'stop',value:220},{op:'forecast',value:250},{op:'transfer',value:300}]:
   [{op:'experiment',x:2,y:1},{op:'exclude',model:1},{op:'predict',value:39}];
  assert.equal((await request('score',actions,0)).points,3);
  const change=dose?{version:0,wish:'Setze den Nachlauf auf 4 Schritte'}:
   {version:0,recipe:{...draft.recipe,baseline:45}};
  const changed=await request('save',[change]);
  assert.equal(changed.version,1);assert.equal(changed.canUndo,true);
  assert.ok((await request('save',[change])).error);
  await assert.rejects(request('score',actions,0));
  assert.ok((await request('score',actions,1)).points<3);
  const original=await request('undo',[{version:1}]);
  assert.deepEqual(original.recipe,draft.recipe);assert.equal(original.version,2);
  assert.equal((await request('score',actions,2)).points,3);
  const receipt=await api('Receipt',{id:row.id});
  assert.deepEqual(receipt.ideas,row.ideas);
 }
 assert.equal(calls.length,24);
 assert.deepEqual(docs.get(budgetPath),receipts);
});
