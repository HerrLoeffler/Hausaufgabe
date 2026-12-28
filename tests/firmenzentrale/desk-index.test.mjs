import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {overview} from '../../docs/prototypes/firmenzentrale/desk-model.mjs';
import {selection,indexRows,areasFor} from '../../docs/prototypes/firmenzentrale/desk-index.mjs';
import {portableClient} from '../../docs/prototypes/firmenzentrale/desk-file.mjs';
const read=name=>JSON.parse(readFileSync(new URL('../../docs/prototypes/firmenzentrale/'+name,import.meta.url)));
const now=Date.parse('2026-12-14T18:00:00Z');
const rows=(items,at=now)=>indexRows(overview({operations:{items}},at));
const file=read('snapshots/GradeCrew-Status-20261214.json');
const proofs=file.records.map(record=>({id:record.key,domainId:record.domainId,title:record.title,priority:2,next:'Bestehender Vorschlag',
  statusImports:{test:{...file,records:undefined,record,recordHash:'test'}}}));
test('seven sources stay unique, failure outranks successful steps and expires without false promotion',()=>{
 const list=rows([...proofs,proofs[0]]);assert.equal(list.length,7);
 const tests=selection(list,{page:'tests'});assert.equal(tests.length,6);assert.ok(tests.every(r=>!r.stalled));
 const [lab]=selection(list,{page:'blocked'});assert.match(lab.need,/Korrektur/);assert.match(lab.action,/belegten Fehler/);
 assert.equal(selection(rows(proofs,now+15*86400000),{page:'tests'}).length,0);
 assert.equal(selection(list,{term:'KLASSENLISTE ausgewahlte',area:'classroom',priority:'2',status:'ready'}).length,1);
 assert.equal(selection(list,{area:'governance'}).length,0);
 assert.equal(areasFor(list,true).length,11);assert.equal(areasFor(list,true).reduce((n,a)=>n+a.list.length,0),7);
});
test('preserve edited steps and disputed evidence, without turning a closed plan into a release',()=>{
 const row=rows([{...proofs[2],statusHolds:[{state:'open'}],desk:{responsible:'Test',steps:[{done:true,label:'X'}]}}])[0];
 assert.equal(row.ready,false);assert.equal(row.displayNext,'Bestehender Vorschlag');assert.equal(row.stalled,true);
 assert.equal(selection([row],{status:'complete'}).length,0);
 assert.equal(areasFor([row],false)[0].done,1);
});
test('the dated homepage incident remains available after indexing and reads are pure',()=>{
 const list=read('desk-cases.json').map(t=>({...t,id:t.key})),before=JSON.stringify(list);
 const board=overview({operations:{items:list}},now),sorted=selection(indexRows(board));
 assert.equal(sorted[0].id,'homepage-gate');assert.equal(sorted[0].details.g.id,49238196880);
 assert.equal(selection(sorted,{status:'stalled'}).length,2);
 assert.equal(selection(sorted,{sort:'title'})[0].title,'Didacta · Bewerbung');
 assert.equal(JSON.stringify(list),before);
});
test('manual inquiry, change of status, reload, report grouping and reopening stay on one ID',()=>{
 const mem=new Map(),storage={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v)};
 const client=()=>portableClient({items:[]},storage,()=>assert.fail('no network'));
 const id=randomUUID(),c=client(),payload={id,inquiry:'mail',priority:1,title:'Probe',scope:'Frage',responsible:'Support',domainId:'customers',steps:[],next:'Prüfen'};
 assert.throws(()=>c.post('/api/desk/new',{...payload,inquiry:'invalid'}));
 c.post('/api/desk/new',payload);
 const move=(revision,state,message)=>c.post('/api/desk',{id,revision,action:'inquiry',state,message});
 assert.throws(()=>move(1,'closed',''));
 move(1,'waiting','Test');move(2,'closed','Beantwortet');
 const loaded=client(), list=rows(loaded.state.operations.items);
 assert.equal(selection(list,{page:'inquiries',status:'closed'}).length,1);
 assert.equal(selection(list,{status:'open'}).length,0);assert.equal(list[0].displayNext,'Beantwortet');
 move(3,'open','Neue Rückfrage');
 assert.equal(selection(rows(client().state.operations.items),{page:'inquiries',status:'open',priority:'1'})[0].id,id);
});
