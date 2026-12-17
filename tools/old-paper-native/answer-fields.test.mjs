import test from 'node:test';
import assert from 'node:assert/strict';
import {answerFieldLabels,answerPrompt,answerFieldsComplete,checkedPaperRevision} from './answer-fields.mjs';
import {answerFieldCount} from './paper-check.mjs';
const a={type:'text',text:'Berechne.\nAntwortfelder: Ansatz · Ergebnis',manualReview:true,acceptedAnswers:['Beispiel mit 0,5']};
test('editable text, private keys excluded and manual lock after a flattened revision',()=>{
  const b=checkedPaperRevision(a,{...a,manualReview:false,text:'Löse. Antwortfelder: Ansatz · Ergebnis'});
  assert.equal(b.manualReview,true);
  assert.deepEqual(answerFieldLabels(b),['Ansatz','Ergebnis']);
  assert.equal(answerPrompt(b),'Löse.');
  assert.equal(answerFieldCount([a,b]),4);
  assert.deepEqual(b.acceptedAnswers,a.acceptedAnswers);
  assert.equal(checkedPaperRevision(a,{...a,text:'Neu'}).text,'Neu\nAntwortfelder: Ansatz · Ergebnis');
  assert.equal(answerFieldsComplete(b,'Ansatz: 0,5\nErgebnis: '),false);
  assert.equal(answerFieldsComplete(b,'Ansatz: 0,5\n Fortsetzung\nErgebnis: 1'),true);
});
test('keeps essays, audio-only, short answers and manual keyless questions separate',()=>{
  for (const q of [{answerFormat:'essay'},{audioPresentation:'listening-only'},{manualReview:false},{text:'Beispiel'},{text:'Antwortfelder: Preis · Preis'}]){
    assert.deepEqual(answerFieldLabels({...a,...q}),[]);
    assert.equal(answerFieldsComplete({...a,...q},''),undefined);
  }
  assert.equal(checkedPaperRevision({...a,acceptedAnswers:[]},{...a,acceptedAnswers:[]}).acceptedAnswers.length,0);
});
test('no discarded key, type or irregular field count, explicit type changes still supported',()=>{
  for(const diff of [{acceptedAnswers:[]},{type:'number'},{text:'Neu\nAntwortfelder: A · B · C'}]){
    assert.throws(()=>checkedPaperRevision(a,{...a,...diff}),/Musterlösung/);
  }
  assert.equal(checkedPaperRevision(a,{type:'number'},'number').type,'number');
});
test('safeguards visual format, editable cells and the optional local note',()=>{
  const q={type:'visual',text:'Tabelle\nNebenrechnung (freiwillig, wird nicht gespeichert oder abgegeben)'};
  const table=n=>({...q,visualTask:JSON.stringify({format:'table',spec:{rows:[Array(n).fill({input:true})]},solution:{cells:Array(n).fill({})}})});
  const full=table(6);
  assert.equal(answerFieldCount([full]),7);
  assert.throws(()=>checkedPaperRevision(full,table(4)));
  assert.throws(()=>checkedPaperRevision(full,{...full,visualTask:'{"format":"axis"}'}));
  assert.equal(checkedPaperRevision(full,{...full,text:'Übung'}).text,full.text.replace('Tabelle','Übung'));
});
