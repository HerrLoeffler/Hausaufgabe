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
