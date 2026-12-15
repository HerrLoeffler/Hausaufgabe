'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {JSDOM}=require('jsdom');
const code=fs.readFileSync(path.join(__dirname,'play.js'),'utf8');
const add=(parent,tag,text='',cls='')=>{
 const el=parent.ownerDocument.createElement(tag);el.className=cls;el.textContent=text;parent.append(el);return el;
};
const button=(parent,label,fn,primary=false)=>{
 const el=add(parent,'button',label,primary?'button primary':'button secondary'); el.type='button'; el.onclick=fn; return el;
};
const play=Function('add','button',code+'\nreturn playTransfer')(add,button);
function fixture(kind,material,extra={}){
 const window=new JSDOM('<main id="oskarWorkspace"></main>').window;
 const host=window.document.querySelector('main');
 const transfer={question:'Welche Antwort passt?',material,answer:'Lehrkraftlösung: VERGLEICH',method:'HINTERGRUND',limit:'GRENZE',...extra};
 play(host,{kind,transfer});
 const all=selector=>Array.from(host.querySelectorAll(selector));
 const act=label=>all('button').find(el=>el.textContent===label);
 const click=label=>{const el=act(label); assert.ok(el,label); el.click()};
 const fill=(...values)=>values.forEach((value,i)=>{const el=all('input,textarea')[i];el.value=value;el.dispatchEvent(new window.Event('input',{bubbles:true}))});
 const locked=()=>assert.doesNotMatch(host.innerHTML,/VERGLEICH|HINTERGRUND|GRENZE/);
 const confirmed=expected=>{
  click('Antwort vergleichen');
  assert.match(host.textContent,/VERGLEICH/);
  assert.ok(host.textContent.includes(expected),host.textContent);
  assert.equal(all('input,textarea,button[aria-pressed]').length,0);
  assert.equal(window.document.activeElement,host.querySelector('.ox-play-result'));
  click('Neu versuchen');
  locked(); assert.ok(act('Antwort vergleichen').disabled);
  assert.equal(all('[aria-pressed=true]').length,0);
  assert.ok(all('input,textarea').every(field=>field.value===''));
 };
 locked(); assert.ok(act('Antwort vergleichen').disabled);
 return {host,all,click,act,fill,locked,confirmed};
}
test('rhythm permits an incorrect pattern without revealing the expected number or position',()=>{
 const x=fixture('rhythm','Acht Zeitstempel, 1 steht links. Startsignal: – – ● ● – – ● –. Verzögerung: 3 Zeitstempel. Nach 8 folgt wieder 1.');
 assert.equal(x.all('[aria-pressed]').length,8);
 x.click('8');x.click('3');x.click('8');x.click('6');x.locked();x.confirmed('3 · 6');
});
for(const [kind,text] of [['witness','Ereignisse: A, B, C, D.\nProtokoll: C vor A'],['cipher','Start: A → B → C → D. Befehle nacheinander: Mitte tauschen.']]){
 test(kind+' permits reorder, undo, complete wrong sequence, reset',()=>{
  const x=fixture(kind,text);
  x.click('C');x.click('C');x.click('A');x.click('D');x.click('B');
  assert.ok(x.act('Antwort vergleichen').disabled);
  x.click('C');x.confirmed('A → D → B → C');
 });
}
for(const [kind,rows,choices,values,expected] of [
 ['mix','Maßnahme | Kosten\nA | 3\nB | 2\nC | 1\nGesucht: zwei Maßnahmen',['A','C'],[],'A + C'],
 ['fair','Projekt | Gruppe A\nKino | 3\nSport | 2',['Sport'],['0'],'Sport – 0 Punkte'],
 ['habitat','Station | Licht\nA1 | 0\nA2 | 1',['A1','A2'],[],'A2'],
 ['system','Startbestand: 20 Tiere.\nSchritt | Operation | Eingang | Wert\n1 | Summe | Nachwuchs | 1',[],['0'],'0 Tiere'],
 ['data','Messort | Fahrräder\nNord | 20\nOst | 11',[],['12'],'12 Fahrräder']
]){
 test(kind+' renders data with column and row headers, supports response and reset',()=>{
  const x=fixture(kind,rows);
  assert.ok(x.all('table th[scope=col]').length>=2);
  assert.ok(x.all('table th[scope=row]').length>=1);
  choices.forEach(x.click);x.fill(...values);x.confirmed(expected);
 });
}
test('route allows incorrect path and duration without automatic feedback',()=>{
 const x=fixture('route','Schule ↔ Markt: 10 ms (ausgefallen)\nMarkt ↔ Museum: 2 ms. Start: Schule. Ziel: Museum.');
 x.click('Markt');x.fill('8');x.confirmed('Schule → Markt → Museum (8 ms)');
});
test('atoms requires three complete values, including zero, and lever accepts a decimal comma',()=>{
 const x=fixture('atoms','Lager: 12 Teile A und 2 Teile B.');
 x.fill('3','0');assert.ok(x.act('Antwort vergleichen').disabled);
 x.fill('3','0','1');x.confirmed('3 Bausätze; Rest 0 A und 1 B');
 const y=fixture('lever','Linke Seite: 10 N.');y.fill('2,5');y.confirmed('2,5 m');
});
test('unexpected formats fall back to plain text, isolated per card, never interpreted as HTML',()=>{
 for(const kind of ['unknown','cipher','witness','mix','rhythm','route','habitat','fair']){
  const x=fixture(kind,'<script>test</script>');
  assert.equal(x.all('textarea').length,1); x.fill('   ');assert.ok(x.act('Antwort vergleichen').disabled);
  x.fill('<img src=x>'); x.confirmed('<img src=x>'); assert.equal(x.all('script,img').length,0);
 }
});
