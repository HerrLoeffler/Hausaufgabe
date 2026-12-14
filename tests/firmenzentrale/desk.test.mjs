import test from 'node:test';
import assert from 'node:assert/strict';
import {overview,workflowGroups,report,readPublic} from '../../docs/prototypes/firmenzentrale/desk-model.mjs';
import {readFileSync} from 'node:fs';
const cases=JSON.parse(readFileSync(new URL('../../docs/prototypes/firmenzentrale/desk-cases.json',import.meta.url))).map(t=>({...t,id:t.key}));
const now=Date.parse('2026-12-14T16:00:00Z');
const state={operations:{items:cases}};
test('six workflow failures form one issue, not six incidents or an outage',()=>{
 const b=overview(state,now);assert.equal(b.signals.length,1);assert.equal(b.signals[0].g.count,6);assert.equal(b.signals[0].level,'hold');assert.match(report(b,now),/Modell und Preis/);
});
test('a later success clears a run warning, a different branch cannot',()=>{
 const g=overview(state,now).signals[0].g;
 const fail=[1,g.title,'main','failure','2026-12-01',g.path];
 const ok=[2,g.title,'main','success','2026-12-02',g.path];
 assert.equal(workflowGroups([fail,ok])[0].failed,false);
 assert.equal(workflowGroups([fail,[...ok.slice(0,2),'other',...ok.slice(3)]]).length,2);
});
test('urgent, stale and due are distinct and only a matching acknowledgement counts',()=>{
 const t={...cases[2],desk:{incident:{at:'2026-12-13',message:'test'},seen:'manual:1',due:'2026-12-10'},decision:{state:'open',question:'Test?'}};
 const b=overview({operations:{items:[t,t]}},now);assert.equal(b.rows.length,1);assert.equal(b.issues.length,1);assert.equal(b.signals[0].seen,false);assert.equal(b.rows[0].overdue,true);assert.equal(b.rows[0].done,false);
});
test('a partial refresh cannot become an empty green status',async()=>{
 await assert.rejects(readPublic(async()=>({})));
 const calls=[];const data=await readPublic(async path=>{calls.push(path);return path.startsWith('pulls')?[]:{workflow_runs:[]}},now);
 assert.equal(calls.length,2);assert.equal(data.seenAt,'2026-12-14T16:00:00.000Z');
});
import {portableClient} from '../../docs/prototypes/firmenzentrale/desk-file.mjs';
import {randomUUID} from 'node:crypto';
const memory=()=>{const map=new Map();return {getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,v)}};
test('offline operations persist across reload, export and restore without mutating source facts',()=>{
 const storage=memory(),seed={items:[]},c=portableClient(seed,storage);
 const id=randomUUID(),create={id,title:'Lokal',scope:'Test',next:'Arbeiten',responsible:'Team',domainId:'web',steps:['Dokumentieren']};
 c.post('/api/desk/new',create);
 const send=(revision,action,params)=>c.post('/api/desk',{id,revision,action,...params});
 send(1,'question',{message:'Test?'});
 send(2,'answer',{message:'Ja',reason:'Fiktiv',source:'review'});
 send(3,'step',{index:0,done:true,reason:'Lokal'});
 send(4,'raise',{message:'Vorfall'});
 c.refresh();assert.equal(overview(c.state,now).rows[0].alert,true);
 send(5,'resolve',{message:'Behoben'});
 assert.throws(()=>send(5,'note',{message:'Veraltet'}));
 const loaded=portableClient(seed,storage);
 assert.equal(loaded.state.operations.items[0].desk.history.length,6);
 const other=portableClient(seed,memory());other.restore(other.validate(loaded.backup()));
 assert.deepEqual(other.state.operations,loaded.state.operations);
 assert.throws(()=>other.validate('{"format":"unrelated"}'));
 assert.equal(seed.items.length,0);
});
test('failed sync retains last snapshot and never sends notes or credentials',async()=>{
 const calls=[];let fail=false;
 const client=portableClient({items:[]},memory(),async(url,params)=>{calls.push({url,params});return {ok:!fail,json:async()=>url.includes('pulls?')?[{number:17,title:'B',updated_at:'2026-12-14'}]:{workflow_runs:[]}}});
 await client.sync();assert.equal(client.state.publicFeed.prs[0][0],17);fail=true;await client.sync();
 assert.ok(client.error);assert.equal(client.state.publicFeed.prs[0][0],17);
 assert.ok(calls.every(({url,params})=>url.startsWith('https://api.github.com/repos/HerrLoeffler/Hausaufgabe/')&&params.credentials==='omit'&&!params.body));
});
test('read all PR pages, keep one copy across changing sort order, reject broken continuations',async()=>{
 const rows=Array.from({length:127},(_,i)=>({number:i+1,title:'Titel '+i,updated_at:'2026-12-11'}));
 const get=async path=>path.startsWith('actions')?{workflow_runs:[]}:path.endsWith('page=1')?rows.slice(0,100):rows.slice(99);
 const data=await readPublic(get,now);
 assert.equal(data.prs.length,127);assert.equal(data.limited,false);
 await assert.rejects(readPublic(async path=>path.endsWith('page=2')?{}:get(path),now));
});
test('same-time alerts stay separate, acknowledgement does not suppress a new incident',()=>{
 const incident={at:'2026-12-14T03:00:00Z',message:'A'};
 const rows=cases.slice(1,3).map(t=>({...t,desk:{...t.desk,incident}}));
 const make=()=>overview({operations:{items:rows},publicFeed:{runs:[]}},now);
 const b=make();assert.equal(b.signals.length,2);
 assert.notEqual(b.signals[0].key,b.signals[1].key);
 const s=b.signals[0];s.row.t.desk.history=[{action:'seen',key:s.key},{action:'seen',key:'other'}];
 assert.equal(make().signals.filter(s=>s.seen).length,1);
 s.row.t.desk.incident={...incident,at:'2026-12-14T04:30:00Z'};
 assert.equal(make().signals.filter(s=>s.seen).length,0);
});
test('Wilma has two recorded steps and is blocked on the cause until confirmed',()=>{
 const wilma=overview(state,now).rows.find(r=>r.t.key==='wilma-results');
 assert.equal(wilma.blocked,true);assert.equal(wilma.doneSteps,2);
 assert.match(wilma.steps[wilma.t.desk.sourceBlocker.step].label,/Fehlerursache/);
});
import {assignments,brief,stageBrief} from '../../docs/prototypes/firmenzentrale/desk-model.mjs';
test('coordinator and underlying jobs count once and link to their reply channel',()=>{
 const list=assignments({intake:{items:[{state:'waiting_user',routerRequestId:'router',workerRequestId:'work',text:'not a title',question:{text:'private'}},{state:'answered'}]},
  requests:[{id:'router',status:'completed'},{id:'work',status:'waiting_user'},{id:'other',status:'running',title:'Eigenständig'}]});
 assert.equal(list.length,2);
 assert.equal(list[0].needs,true);
 assert.equal(list[0].route,'#/arbeit/tagesliste');assert.equal(list[1].route,'#/eingang');
 assert.doesNotMatch(JSON.stringify(list),/private|not a title/);
});
test('a brief includes actionable pending work, without private history or a dispatch',()=>{
 const r=overview(state,now).rows.find(r=>r.t.key==='wilma-results');
 const text=brief({...r,t:{...r.t,desk:{...r.t.desk,history:[{action:'note',message:'nicht exportieren'}]}}});
 assert.match(text,/Fehlerursache/);assert.match(text,/pull\/462/);assert.match(text,/ohne neuen KI-Aufruf/);
 assert.doesNotMatch(text,/nicht exportieren|9 Texte zurückgelesen/);
 const store=memory(),task={id:'ab',delivery:'assigned'};
 const name='gradecrew-work-fields-v1';
 store.setItem(name,JSON.stringify({other:'Unverändert'}));
 for(const blocked of [{localOnly:true},{assignmentReviewRequired:true},{delivery:'sent'},{delivery:'unknown'},{delivery:'prepared'}]){
  assert.throws(()=>stageBrief(store,text,{...task,...blocked},false));
 }
 assert.throws(()=>stageBrief(store,text,task,true));
 stageBrief(store,text,task,false);
 assert.throws(()=>stageBrief(store,'zweiter',task,false));
 assert.deepEqual(JSON.parse(store.getItem(name)),{other:'Unverändert','owner-message-ab':text});
});
