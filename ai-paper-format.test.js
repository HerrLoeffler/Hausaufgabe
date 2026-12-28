// AI Staging Checks runs ai-*.test.js. Exercise the local alternative to the
// AI type switch here as well as the existing paper regression suite.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readdirSync} from 'node:fs';
import {mountPaperChoice,openPaperChoice} from './tools/old-paper-native/remy-editor.mjs';
const lib=createRequire(new URL('./tools/ui/package.json',import.meta.url));
const {JSDOM}=lib('jsdom');
const dir=new URL('./tools/old-paper-native/',import.meta.url);
for(const root of [dir,new URL('ocr/',dir)])for(const file of readdirSync(root).sort())
  if(file.endsWith('.test.mjs'))await import(new URL(file,root));
function fixture(){
 const dom=new JSDOM('<main><article><div class="questionGrid"></div></article></main>');
 const doc=dom.window.document;
 dom.window.HTMLDialogElement.prototype.showModal=function(){this.open=true;};
 dom.window.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new dom.window.Event('close'));};
 const card=doc.querySelector('article');
 const q={id:'test',position:1,points:3,type:'text',manualReview:true,text:'Aufgabe 1 · Seite 2\nEin Test\nAntwortfelder: 1. a · 2. b',
   imageDataUrl:'data:image/jpeg;base64,/9j/2Q==',imageAlt:'Aufgabenblatt, Seite 2',acceptedAnswers:['Alt']};
 let current=true;const take=[];
 const options={card,q,current:()=>current,commit:r=>{take.push(r);return true;}};
 const find=key=>doc.querySelector(key);
 const field=(key,value)=>{const input=find(key);assert.ok(input,key);input.value=value;input.dispatchEvent(new dom.window.Event('input'));input.dispatchEvent(new dom.window.Event('change'));};
 const pick=txt=>{const b=[...doc.querySelectorAll('button')].find(x=>x.textContent===txt);assert.ok(b,txt);b.click();};
 return {doc,dom,q,options,take,find,pick,field,expire(){current=false;}};
}
test('choosing a type on the original is cancellable, keeps edits isolated and respects stale contexts',()=>{
 const f=fixture();mountPaperChoice(f.options);
 f.pick('Als Remy-Aufgabe bearbeiten');assert.ok(f.find('dialog[open]'));f.pick('Abbrechen');
 assert.equal(f.find('dialog'),null);assert.equal(f.take.length,0);
 assert.equal(openPaperChoice(f.options,'number'),true);
 f.field('[aria-label="Richtiges Ergebnis"]','0,75');f.expire();f.pick('Aufgabe übernehmen');
 assert.equal(f.take.length,0);assert.equal(f.find('dialog'),null);
 f.dom.window.close();
});
test('a teacher can supply multiple choices and switch the generated native card back to the original',()=>{
 const f=fixture();const original=structuredClone(f.q);openPaperChoice(f.options,'multi');
 f.pick('Aufgabe übernehmen');assert.ok(f.find('[role=alert]').textContent);
 f.pick('Antwort hinzufügen');
 for(const [i,t] of ['Wert A','Wert B','Wert C'].entries())f.field('[aria-label="Antwort '+(i+1)+'"]',t);
 f.find('[aria-label="Antwort 1 richtig"]').click();f.find('[aria-label="Antwort 3 richtig"]').click();
 f.pick('Aufgabe übernehmen');
 assert.equal(f.take[0].type,'multi');assert.equal(f.take[0].options.filter(o=>o.correct).length,2);
 assert.deepEqual(f.q,original);assert.equal(f.find('dialog'),null);
 mountPaperChoice({...f.options,q:f.take[0]});
 f.pick('Zurück zum Original');f.pick('Original wiederherstellen');
 assert.equal(f.take[1],f.q);assert.deepEqual(f.take[1],original);
 f.dom.window.close();
});
test('insert real worksheet fields, select words and turn them into native editable gaps, omit source if requested',()=>{
 const f=fixture();openPaperChoice(f.options,'gapfill');
 const text=f.find('dialog textarea');text.setSelectionRange(0,3);f.pick('Lücke markieren');assert.equal(text.value,'[Ein] Test');
 f.pick('2 Felder als Lücken');assert.match(text.value,/2\. b: \[ \]/);
 f.pick('Aufgabe übernehmen');assert.equal(f.take.length,0);
 f.field('dialog textarea','Der dritte Monat heißt [März].');f.field('[aria-label="Bild für die Klasse"]','none');
 f.pick('Aufgabe übernehmen');assert.equal(f.take[0].type,'gapfill');assert.ok(!f.take[0].imageDataUrl);
 assert.ok(!f.take[0].acceptedAnswers);f.dom.window.close();
});
test('switches preserve drafts per format but never turn bracket answers into public choice text',()=>{
 const f=fixture();openPaperChoice(f.options,'gapfill');
 f.field('dialog textarea','Nur im [Lückentext].');f.field('[aria-label="Antwortformat"]','single');
 assert.equal(f.find('dialog textarea').value,'Ein Test');
 f.field('[aria-label="Antwortformat"]','gapfill');assert.equal(f.find('dialog textarea').value,'Nur im [Lückentext].');
 f.pick('Abbrechen');f.dom.window.close();
});
test('unsupported formats and offscreen, stale or foreign cards do not create an override',()=>{
 const f=fixture();assert.equal(openPaperChoice(f.options,'matching'),false);
 f.expire();assert.equal(openPaperChoice(f.options,'multi'),false);assert.equal(f.find('dialog'),null);f.dom.window.close();
});
test('the editor distinguishes response fields from a private working area',async()=>{
 const f=fixture(),{paperNoteText}=await import('./tools/old-paper-native/answer-fields.mjs');
 f.q.text+=' · '+paperNoteText;
 mountPaperChoice(f.options);assert.match(f.find('.gcp-convert span').textContent,/2 Antwortfelder.*1 freiwillige Nebenrechnung/);f.dom.window.close();
});
test('a selected image region cannot silently become the full original if the source is unreadable',()=>{
 const f=fixture();mountPaperChoice(f.options);f.pick('Als Remy-Aufgabe bearbeiten');
 f.field('select[aria-label="Bild für die Klasse"]','area');
 f.field('select[aria-label="Antwortformat"]','text');
 f.pick('Aufgabe übernehmen');assert.equal(f.take.length,0);assert.match(f.find('[role=alert]').textContent,/Bildausschnitt|Bild geladen/);
 f.field('select[aria-label="Bild für die Klasse"]','none');f.pick('Aufgabe übernehmen');
 assert.equal(f.take.length,1);assert.equal(f.take[0].imageDataUrl,undefined);f.dom.window.close();
});
test('readable printed field captions keep already submitted labels and old draft values intact',async()=>{
 const {mountAnswerFields,answerFieldsValue,restoreAnswerFields}=await import('./tools/old-paper-native/answer-fields.mjs');
 const f=fixture(),q={...f.q,text:'Aufgabe 6 · Seite 3\nGegeben:\nGesucht:\nAntwort:\nAntwortfelder: 1. Antwort · 2. Antwort · 3. Rechenweg · 4. Antwort'};
 const section=f.doc.createElement('section');f.doc.body.append(section);
 const legacy='1. Antwort: A\n2. Antwort: B\n3. Rechenweg: C\n4. Antwort: D';
 assert(mountAnswerFields(section,q));assert(restoreAnswerFields(section,legacy));
 assert.deepEqual([...section.querySelectorAll('label')].map(n=>n.textContent),['1. Gegeben','2. Gesucht','3. Rechenweg','4. Antwort']);
 assert.equal(answerFieldsValue(section),legacy);f.dom.window.close();
});
test('custom margins remain editable and can be reset or cancelled without modifying the source',()=>{
 const f=fixture();mountPaperChoice(f.options);const before=structuredClone(f.q);f.pick('Als Remy-Aufgabe bearbeiten');
 f.field('select[aria-label="Bild für die Klasse"]','area');
 assert.equal(f.find('.gcp-crop-tools').hidden,false);const x=f.find('input[aria-label="Links abschneiden in Prozent"]');assert(x);
 f.field('input[aria-label="Links abschneiden in Prozent"]','17');assert.equal(x.valueAsNumber,17);
 f.pick('Ausschnitt zurücksetzen');assert.equal(x.valueAsNumber,0);f.pick('Abbrechen');assert.deepEqual(f.q,before);assert.equal(f.take.length,0);f.dom.window.close();
});
