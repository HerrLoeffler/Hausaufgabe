import {el,add,field,button,details,act} from './operations-ui.mjs';
export function renderCaseReview(parent,client,task){
 const review=task.review||{state:'open'},box=el('section',undefined,'ev-review');box.setAttribute('aria-label','Lokale Arbeitsnotizen');
 add(box,el('h2','Lokale Arbeitsnotizen'),el('p','Frage, Wiedereinstieg und Ergebnis bleiben bei diesem Vorgang. Es wird keine Nachricht versandt oder Chatbearbeitung gestartet.','ops-muted'));
 if(task.assignmentReviewRequired)box.append(el('p','Die übernommene Fachzuordnung ist historisch. Die aktuelle Zuständigkeit vor einer Übergabe bestätigen.','ev-warning'));
 if(review.question){const q=el('div',undefined,'ev-local-question');add(q,el('h3',review.question.text),el('p',review.question.state==='answered'?'Antwort festgehalten: '+review.question.answer:'Lokale Rückfrage offen.','ops-muted'));box.append(q);}
 if(review.question?.state==='open')box.append(actionForm('Deine lokale Antwort','answer','Antwort hier speichern'));
 else box.append(actionForm('Rückfrage festhalten','question','Rückfrage hier speichern'));
 if(review.state==='paused'){
  add(box,el('h3','Wiedereinstieg vorgemerkt'),el('p',review.resumeNext));const err=el('p',undefined,'error');add(box,button('Lokalen Vorgang wieder aufnehmen',()=>act(client,'/api/work-items/review',{id:task.id,revision:task.revision,action:'resume'},err),'button primary'),err);
 }else box.append(details('Später fortsetzen',actionForm('Womit geht es weiter?','pause','Wiedereinstieg vormerken')));
 if(review.result)box.append(add(el('div',undefined,'ev-local-result'),el('h3','Deine Ergebnisnotiz'),el('p',review.result.text,'ops-chat-text'),el('small','Lokal festgehalten · fachliche Abnahme und Veröffentlichung bleiben gesondert.','ops-muted')));
 box.append(details('Ergebnisnotiz festhalten',actionForm('Ergebnis und noch fehlender Nachweis','result','Ergebnisnotiz speichern')));parent.append(box);
 function actionForm(title,action,label){
  const form=el('form',undefined,'ev-note-form'),input=field(title,'review-'+action),err=el('p',undefined,'error'),save=el('button',label,'button secondary');input.input.required=true;input.input.maxLength=4000;input.input.dataset.keep='review-'+action+'-'+task.id;save.type='submit';
  add(form,input.label,save,err);form.onsubmit=async e=>{e.preventDefault();if(!form.reportValidity())return;save.disabled=true;const result=await act(client,'/api/work-items/review',{id:task.id,revision:task.revision,action,text:input.input.value},err,()=>{input.input.value='';input.input.dispatchEvent(new Event('input',{bubbles:true}));});if(!result)save.disabled=false;};return form;
 }
}
