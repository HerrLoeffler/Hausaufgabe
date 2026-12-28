import test from 'node:test'
import assert from 'node:assert/strict'
import {daily,orderText,esc,when,link,filtered,renderReport} from '../../docs/prototypes/firmenzentrale/office-model.mjs'
const now = new Date('2026-12-28T13:00:00+01:00')
const data={cases:[
 {id:'p',title:'Antwort fehlt',at:'2026-12-26',state:'waiting',unread:true,questions:[{at:'2026-10-12'}]},
 {id:'o',title:'Bald fällig',at:'2026-10-01',state:'open',due:'2026-12-28',unread:true},
 {id:'x',title:'Alt',at:'2026-10-22',state:'open',questions:[{at:'2026-10-12'}],unread:true},
 {id:'q',title:'Aktuell',at:'2026-12-28',state:'open',questions:[{at:'2026-12-28',text:'Antwort?'}],unread:true},
 {id:'h',title:'Abgelegt',state:'archive',at:'2026-12-27',unread:true}],
 records:[{id:'t',kind:'task',state:'focus',title:'Anrufen',domain:'customers'},{id:'u',kind:'note',state:'open',title:'Notiz'},{id:'a',kind:'goal',state:'done',due:'2026-01-02'}],
 orders:[{id:'r',state:'waiting_user',question:{text:'Test?'}},{id:'s',state:'running',workerStatus:'queued'},{id:'e',updatedAt:'2026-12-28',state:'answered',unread:true}]}
test('Only concrete due or fresh personal work is in today, ordered by urgency',()=>{
 const day=daily(data,now)
 assert.deepEqual(day.personal.map(x=>x.id),['r','q','o','t'])
 assert.deepEqual(day.changed.map(x=>x.id),['p','q'])
 assert.deepEqual(day.waiting.map(x=>x.id),['p'])
 assert.deepEqual(day.results.map(x=>x.id),['e'])
 assert.equal(day.remaining.length,1)
 assert.equal(orderText(data.orders[1]),'In der Warteschlange')
})
test('Queries include PR number, titles and domains without trusting markup',()=>{
 assert.equal(filtered([{title:'Eintrag',numbers:[480]}],'#480').length,1)
 assert.equal(filtered(data.records,'anru','customers')[0].id,'t')
 assert.equal(filtered(data.records,'anru','design').length,0)
 assert.equal(link('javascript:alert(1)','x'),'')
 assert.equal(link('https://github.com.evil.example/a','x'),'')
 assert.equal(link('https://evil.example/','x'),'')
 assert.equal(esc('<img onerror="x">'),'&lt;img onerror=&quot;x&quot;&gt;')
 assert.ok(!renderReport('# Hallo\n<img src=x>\n[öffnen](javascript:alert(1))').includes('<img'))
})
test('Dates without time are treated as calendar dates on the Mac',()=>{
 assert.equal(when('2026-12-28',now),'Heute')
 assert.equal(when('2026-12-27',now),'Gestern')
 assert.equal(when(null,now),'Datum offen')
})

test('Scheduled review of a finished order and dormant questions are separate',()=>{
 const d=daily({...data,orders:[{id:'m',state:'answered',due:'2026-12-27',unread:true,updatedAt:'2026-12-26'}]},now)
 assert.ok(d.personal.some(x=>x.id==='m'))
 assert.deepEqual(d.oldQuestions.map(x=>x.id),['p','x'])
})

import {orderAttachment} from '../../docs/prototypes/firmenzentrale/office-model.mjs'
import {composer} from '../../docs/prototypes/firmenzentrale/office-view.mjs'
const topics=[{id:'one',ref:'GC-CHECK-01',numbers:[480,472],title:'Erlaubnis <prüfen>',state:'waiting'},
 {id:'two',ref:'GC-CHECK-02',numbers:[481],title:'Betrieb',state:'open'},
 {id:'three',ref:'GC-OLD-01',numbers:[190],unlisted:true,state:'archive'}]
test('An explicit unique reference proposes a visible, removable link to the project',()=>{
 for(const t of ['Prüfe #480.', 'Prüfe #480 und #472','PR 480 klären','Status zu GC-CHECK-01?','gc-check-01']){
  assert.equal(orderAttachment(t,topics)?.id,'one',t)
 }
 for(const t of ['480 Stück', 'Prüfe #480 und #481','Unklar #480 und #490','Prüfe #190', 'Code #480a','GC-CHECK-010','GC-CHECK-01-BETA',''])assert.equal(orderAttachment(t,topics),null,t)
 assert.equal(orderAttachment('#480',[...topics,{...topics[0],id:'dup'}]),null)
 const html=composer({cases:topics,connected:true},{},true,{text:'Prüfe #480'})
 assert.ok(html.includes('Erlaubnis &lt;prüfen&gt;'))
 assert.ok(!html.includes('Erlaubnis <prüfen>'))
 assert.ok(html.includes('data-attachment="one"'))
 assert.ok(!composer({cases:topics},{title:'Zugeordnet'},false,{text:'Prüfe #480'}).includes('data-attachment="one"'))
})
test('A request for the day can include a bounded summary, other orders stay scoped',()=>{
 for(const t of ['Was muss ich heute tun?', 'Meine Aufgaben für heute', 'Gib mir einen Tagesplan', 'Was steht heute an?'])assert.equal(orderAttachment(t,topics)?.id,'today')
 assert.equal(orderAttachment('Schreibe mir einen Elternbrief.',topics),null)
 assert.equal(orderAttachment('Was muss ich heute für #480 tun?',topics)?.id,'one')
})

test('Review near local midnight closes the reminder for that local date',()=>{
 const at=new Date(2026,11,28,0,1)
 const d=daily({orders:[{id:'early',state:'answered',due:'2026-12-28',reviewedAt:at.toISOString()}],records:[],cases:[]},now)
 assert.equal(d.personal.length,0)
})
test('Disabling a matched reference persists while the draft is visible',()=>{
 const html=composer({cases:topics,connected:true},{},true,{text:'#480 prüfen',excluded:'one'})
 assert.ok(html.includes('data-attachment="one"'))
 assert.ok(!html.includes('data-attachment="one" checked'))
})

import {topbar} from '../../docs/prototypes/firmenzentrale/office-view.mjs'
test('A GitHub cooldown is visible separately, including the next local check',()=>{
 const state={connected:true,sources:{codex:{lastSuccess:new Date().toISOString()},github:{error:'Abruflimit',retryAt:Date.now()/1000+60}}}
 const rendered=topbar(state,'heute')
 assert.match(rendered,/GitHub pausiert bis \d{1,2}:\d\d/)
 assert.ok(!rendered.includes('Abgeglichen um'))
})
