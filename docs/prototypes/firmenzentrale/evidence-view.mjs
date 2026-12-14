import {evidenceBoard,safeEvidenceLink} from './evidence-model.mjs';
import {el,add,link,button,details} from './operations-ui.mjs';
const environments={local:'Lokal',staging:'Staging',preview:'Alte Vorschau',production:'Live'};
const date=x=>x?new Date(x).toLocaleDateString('de-DE'):'Datum fehlt';
const short=(x,n=155)=>x.length>n?x.slice(0,n).replace(/\s\S*$/,'')+' …':x;
export function renderEvidenceBoard(parent,client,bundle,ops){
 const board=evidenceBoard(bundle,ops.items),root=el('section',undefined,'ev-board');root.setAttribute('aria-label','Belegter Unternehmensstand');
 if(!board.items.length){add(root,el('h2','Quellenstand fehlt'),el('p',bundle?.error||'Noch keine belastbaren aktuellen Nachweise zugeordnet.','error'));parent.append(root);return;}
 const heading=add(el('div',undefined,'ev-intro'),el('h2','Was ist der Stand?'),el('p',`Quellenstand ${date(board.capturedAt)} · feste Auszüge, keine Live-Vollprüfung.`,'ops-muted'));
 const nav=el('div',undefined,'ev-filters');nav.setAttribute('role','group');nav.setAttribute('aria-label','Arbeitsstand filtern');
 const list=el('div',undefined,'ev-list'),empty=el('p','Keine Themen mit diesem Nachweisstand.','ops-muted');
 let selected='all';try{selected=localStorage.getItem('gradecrew-evidence-filter-v1')||'all';}catch{}
 const entries=[['all','Alle Themen',board.items.length],['works','Funktioniert im belegten Umfang',board.counts.works],['blocked','Blockiert oder offen',board.counts.blocked],['testable','Jetzt testbar',board.counts.testable]];
 if(!entries.some(x=>x[0]===selected))selected='all';const buttons=[];
 const show=()=>{let count=0;for(const node of list.children){const i=board.items.find(x=>x.id===node.dataset.evidenceId);node.hidden=selected==='works'?(!i.works||!!i.proofProblem):selected==='blocked'?!i.hasBlocker:selected==='testable'?!i.testable:false;if(!node.hidden)count++;}empty.hidden=!!count;for(const [id,b] of buttons)b.setAttribute('aria-pressed',String(selected===id));};
 for(const [id,title,count] of entries){const b=button(`${title} (${count})`,()=>{selected=id;try{localStorage.setItem('gradecrew-evidence-filter-v1',id);}catch{}show();});buttons.push([id,b]);nav.append(b);}
 for(const item of board.items){
  const card=el('article',undefined,'ev-item');card.dataset.evidenceId=item.id;
  const head=el('header'),title=el('div');add(title,el('h3',item.title),el('p',`${environments[item.environment]||'Umgebung ungeklärt'} · ${item.proofLabel}`,'ev-meta'));add(head,title,el('span',item.review?.state==='paused'?'Wiedereinstieg vorgemerkt':item.proofProblem?'Stand prüfen':item.testable?'Lokal erprobbar':'Abnahme offen','ev-state'));card.append(head);
  const facts=el('div',undefined,'ev-facts');
  for(const [label,text,kind] of [['Was funktioniert?',item.works,'works'],['Wo hängt es?',item.proofProblem||item.blocker,'blocked'],['Was kann ich testen?',item.testable?'Diesen lokalen Ablauf, ohne Providerstart.':'Voraussetzungen und Abnahme zuerst klären.','testable']]){
   const row=el('div',undefined,'ev-fact ev-'+kind);add(row,el('h4',label),el('p',short(text||'Nicht belegt.')));facts.append(row);
  }
  card.append(facts);if(item.proofProblem)card.append(el('p',item.proofProblem,'ev-warning'));
  const next=el('div',undefined,'ev-next');add(next,el('strong','Nächster Schritt'),el('p',item.review?.state==='paused'?item.review.resumeNext:item.next));card.append(next);
  if(item.review?.question?.state==='open')card.append(el('p','Lokale Rückfrage: '+item.review.question.text,'ev-warning'));
  if(item.review?.result)card.append(details('Gespeicherte Ergebnisnotiz · keine Fachabnahme',el('p',item.review.result.text,'ops-chat-text')));
  const actions=el('div',undefined,'ev-actions');
  if(item.workId)actions.append(link('Vorgang öffnen',`#/arbeit/auftrag/${item.workId}`,'button primary'));
  else actions.append(el('span','Vorgang noch nicht gebunden.','error'));
  const steps=el('ol');for(const text of item.test?.instructions||[])steps.append(el('li',text));
  actions.append(details(item.testable?'Lokalen Testablauf ansehen':'Testvoraussetzungen ansehen',steps));card.append(actions);
  const provenance=renderEvidenceSources(bundle,item);
  card.append(provenance);list.append(card);
 }
 add(root,heading,nav,list,empty,el('p','Teilbelege bleiben Teilbelege. Älter als 14 Tage: erneut prüfen. Ergebnisnotizen erteilen keine Veröffentlichung.','ev-limit'));parent.append(root);show();
}

export function renderEvidenceSources(bundle,item){
 const provenance=details('Quelle, Stand und Grenzen');
  const sourceIds=[...(item.sourceIds||[]),...(item.relatedSourceIds||[])];
  for(const id of sourceIds){const source=bundle.sources.find(s=>s.id===id);if(!source)continue;const box=el('div',undefined,'ev-source'),href=safeEvidenceLink(source.url);add(box,el('h4',source.title),el('p',`Beleg ${date(source.at)} · gelesen ${date(source.checkedAt)} · ${environments[source.environment]||source.environment}`,'ev-meta'),el('p',source.excerpt||'Kein Auszug vorhanden.'));if(href)box.append(link('Quellenauszug öffnen',href,'ops-text-link'));box.append(el('small','SHA256 '+source.sha256,'ev-hash'));provenance.append(box);}
 return provenance;
}
