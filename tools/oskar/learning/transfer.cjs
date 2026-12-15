'use strict';

// Server-side transfer tasks. The public projection deliberately omits answer.
const TRACKS=new Set(['witness','mix','rhythm','habitat','cipher','fair','route','atoms','lever','system','data']);
const teacher=value=>'Lehrkraftlösung: '+value;
const ensure=(ok,message)=>{if(!ok)throw Error(message)};
const safeSeed=value=>{
 ensure(Number.isSafeInteger(value)&&value>=0,'Seed muss eine nicht negative ganze Zahl sein.');
 return value%100
};
const table=(heads,rows)=>[heads.join(' | '),...rows.map(row=>row.join(' | '))].join('\n');
const coordinate=index=>'ABCD'[index%4]+(Math.floor(index/4)+1);
const permutations=values=>values.length<2?[values.slice()]:values.flatMap((value,index)=>
 permutations(values.filter((_,i)=>i!==index)).map(rest=>[value,...rest]));

function finalOrder(facts){
 const orders=permutations([0,1,2,3]).filter(order=>{
  const at=Object.fromEntries(order.map((value,index)=>[value,index]));
  const records=facts.record.every(([a,b])=>at[a]<at[b]);
  const falseVoices=facts.voices.filter(([a,b])=>!(at[a]<at[b])).length;
  return records&&falseVoices===1
 });
 ensure(orders.length===1,'Quellenlage ergibt keine eindeutige Reihenfolge.');
 return orders[0].map(index=>facts.names[index])
}

function pairRows(facts){
 const rows=facts.rows,limit=Number(facts.rule.match(/höchstens (\d+)/)?.[1]);
 ensure(Number.isFinite(limit)&&rows.length===4,'Entscheidungsdaten sind unvollständig.');
 const pairs=[];
 for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++){
  const cost=rows[i].values[0]+rows[j].values[0];
  if(cost<=limit)pairs.push({names:[rows[i].name,rows[j].name],cost,rows:[rows[i],rows[j]]})
 }
 return {limit,pairs}
}

function shifted(pattern,shift){
 return pattern.flatMap((value,index)=>value?[((index+shift)%pattern.length)+1]:[]).sort((a,b)=>a-b)
}

function applyProgram(start,program){
 let values=start.slice();
 for(const command of program){
  if(command==='Mitte tauschen')[values[1],values[2]]=[values[2],values[1]];
  else if(command==='Nach links')values=[...values.slice(1),values[0]];
  else if(command==='Nach rechts')values=[values.at(-1),...values.slice(0,-1)];
  else if(command==='Spiegeln')values.reverse();
  else throw Error('Unbekannter Maschinenbefehl.');
 }
 return values
}

function shortest(facts){
 const n=facts.names.length,closed=facts.closed,best=[];
 function visit(node,path,cost){
  if(node===n-1){best.push({path:path.slice(),cost});return}
  for(let i=0;i<facts.links.length;i++){
   if(i===closed)continue;
   const [a,b]=facts.links[i],next=a===node?b:b===node?a:null;
   if(next===null||path.includes(next))continue;
   visit(next,[...path,next],cost+facts.times[i])
  }
 }
 visit(0,[0],0);
 const min=Math.min(...best.map(row=>row.cost)),winners=best.filter(row=>row.cost===min);
 ensure(winners.length===1,'Netz hat mehrere gleich schnelle Lösungen.');
 return {names:winners[0].path.map(index=>facts.names[index]),cost:min}
}

function systemValue(facts){
 const operations={
  'Summe':(a,b)=>a+b,
  'Abstand':(a,b)=>Math.abs(a-b),
  'Produkt':(a,b)=>a*b,
  'Kleinerer Wert':(a,b)=>Math.min(a,b),
  'Größerer Wert':(a,b)=>Math.max(a,b),
  'Rest nach Abzug (mindestens null)':(a,b)=>Math.max(0,a-b),
  'Wie oft passt der zweite Wert in den ersten?':(a,b)=>Math.floor(a/b),
  'Rest der ganzzahligen Division':(a,b)=>a%b
 };
 let value=facts.inputs[0].v;
 for(const [index,name] of facts.operations.entries()){
  ensure(operations[name],'Unbekannte Rechenoperation.');
  value=operations[name](value,facts.inputs[index+1].v)
 }
 return value
}

const handlers={
 witness(task){
  const f=task.facts,order=finalOrder(f);
  const claims=[...f.record.map(([a,b])=>'Protokoll: '+f.names[a]+' vor '+f.names[b]),
   ...f.voices.map(([a,b],i)=>f.speakers[i]+': '+f.names[a]+' vor '+f.names[b])];
  return {from:'Deutsch · Quellenkarten',to:'Informatik · Prozesslog',
   question:'Bringe die vier Systemereignisse in die einzige vollständige Reihenfolge, die zum Protokoll und genau einer falschen Meldung passt.',
   material:'Ereignisse: '+f.names.join(', ')+'.\n'+claims.join('\n'),
   answer:teacher(order.join(' → ')),method:'Belege prüfen → einen widerspruchsfreien Ablauf rekonstruieren',
   limit:'Gilt nur, wenn das Protokoll stimmt und genau eine Meldung falsch ist.'}
 },
 mix(task){
  const f=task.facts,{limit,pairs}=pairRows(f),score=rows=>rows.reduce((sum,row)=>sum+row.values[1]+2*row.values[2]-row.values[3],0);
  const ranked=pairs.map(pair=>({...pair,score:score(pair.rows)})).sort((a,b)=>b.score-a.score);
  ensure(ranked.length>1&&ranked[0].score>ranked[1].score,'Gewichtete Entscheidung ist nicht eindeutig.');
  return {from:'Politik · Entscheidungstabelle',to:'Mathematik · gewichtete Optimierung',
   question:'Welche zwei Maßnahmen maximieren den gewichteten Nutzen unter der Budgetgrenze?',
   material:table(['Maßnahme',...f.criteria],f.rows.map(row=>[row.name,...row.values]))+'\nBudgetgrenze: '+limit+' Kosteneinheiten. Gewichtung: Schatten + 2 × Artenvielfalt − Pflegeaufwand.',
   answer:teacher(ranked[0].names.join(' + ')),method:'Zielkonflikt → Nebenbedingung und gewichtete Zielfunktion',
   limit:'Die Gewichtung ist eine Modellannahme und ersetzt keine reale politische Abwägung.'}
 },
 rhythm(task){
  const f=task.facts,positions=shifted(f.pattern,f.shift);
  return {from:'Musik · Taktband',to:'Informatik · zyklische Zeitstempel',
   question:'An welchen Zeitstempeln sendet der verzögerte Prozess sein Signal?',
   material:'Acht Zeitstempel, 1 steht links. Startsignal: '+f.pattern.map(v=>v?'●':'–').join(' ')+'. Verzögerung: '+f.shift+' Zeitstempel. Nach 8 folgt wieder 1.',
   answer:teacher(positions.join(' · ')),method:'Rhythmische Verschiebung → zyklische Indexverschiebung',
   limit:'Die Übertragung bildet Zeitpunkte ab, nicht Lautstärke, Dauer oder musikalischen Ausdruck.'}
 },
 habitat(task,seed){
  const f=task.facts,index=(seed*7+3)%f.map.length,target=f.map[index];
  const rows=f.map.map((values,i)=>[coordinate(i),...values]);
  return {from:'Biologie · Kartenebenen',to:'Informatik · boolescher Filter',
   question:'Welche Station erfüllt genau die geforderte Kombination aus vier Sensorsignalen?',
   material:table(['Station',...f.names],rows)+'\nGesucht: '+f.names.map((name,i)=>name+'='+(target[i]?'1':'0')).join(', ')+'. 1 bedeutet vorhanden, 0 bedeutet fehlt.',
   answer:teacher(coordinate(index)),method:'Lebensraummerkmale → boolesche Datensuche mit vier Bedingungen',
   limit:'Das Modell prüft nur die vier binären Merkmale und keine Abstufungen oder Wechselwirkungen.'}
 },
 cipher(task){
  const f=task.facts,order=applyProgram(f.start,f.program);
  return {from:'Informatik · Zeichenmaschine',to:'Sport · Choreografieplan',
   question:'In welcher Reihenfolge stehen die vier Symbolkarten nach allen Bewegungsbefehlen?',
   material:'Start: '+f.start.join(' → ')+'. Befehle nacheinander: '+f.program.join(', ')+'. Nach links und rechts wird im Kreis verschoben; Spiegeln kehrt die Reihe um; Mitte tauschen vertauscht Platz 2 und 3.',
   answer:teacher(order.join(' → ')),method:'Algorithmus ausführen → Bewegungsfolge auf Positionen übertragen',
   limit:'Die Übertragung prüft Reihenfolge und Umkehrung, nicht räumliche Abstände oder Körperbewegungen.'}
 },
 fair(task){
  const f=task.facts,totals=f.table.map(row=>row.reduce((a,b)=>a+b,0)),max=Math.max(...totals),winners=totals.flatMap((v,i)=>v===max?[i]:[]);
  ensure(winners.length===1,'Gesamtnutzen hat mehrere Maxima.');
  return {from:'Ethik · Verteilungsregel',to:'Mathematik · Summendiagramm',
   question:'Welches Projekt bildet im Summendiagramm die höchste Säule, und wie hoch ist sie?',
   material:table(['Projekt','Gruppe A','Gruppe B','Gruppe C','Gruppe D'],f.table.map((row,i)=>[f.names[i],...row]))+'\nAlle Angaben sind Nutzenpunkte.',
   answer:teacher(f.names[winners[0]]+' – '+max+' Punkte'),method:'Gerechtigkeitsdaten → aggregieren und als Gesamthöhe vergleichen',
   limit:'Die Summe zeigt Gesamtnutzen, aber verdeckt die Verteilung zwischen den Gruppen.'}
 },
 route(task){
  const f=task.facts,result=shortest(f),links=f.links.map(([a,b],i)=>f.names[a]+' ↔ '+f.names[b]+': '+f.times[i]+' ms'+(i===f.closed?' (ausgefallen)':''));
  return {from:'Geografie · Wegenetz',to:'Informatik · Netzwerk-Routing',
   question:'Welche aktive Verbindungskette hat nach dem Ausfall die kleinste Gesamtlatenz?',
   material:links.join('\n')+'. Start: '+f.names[0]+'. Ziel: '+f.names.at(-1)+'.',
   answer:teacher(result.names.join(' → ')+' ('+result.cost+' ms)'),method:'Kürzesten Weg planen → Routing bei einem Kantenausfall',
   limit:'Die Modellzeiten sind fest; Wartezeiten, Kapazitäten und weitere Ausfälle bleiben unberücksichtigt.'}
 },
 atoms(task){
  const f=task.facts,count=Math.min(Math.floor(f.x/f.a),Math.floor(f.y/f.b)),leftA=f.x-count*f.a,leftB=f.y-count*f.b;
  return {from:'Chemie · Teilchenbild',to:'Wirtschaft · Bausatzlogistik',
   question:'Wie viele vollständige Bausätze lassen sich packen, und welche Teile bleiben übrig?',
   material:'Lager: '+f.x+' Teile A und '+f.y+' Teile B. Ein Bausatz benötigt '+f.a+' Teile A und '+f.b+' Teile B. Nur vollständige Bausätze zählen.',
   answer:teacher(count+' Bausätze; Rest '+leftA+' A und '+leftB+' B'),method:'Teilchenerhaltung → ganzzahlige Bündelung mit Rest',
   limit:'Die Übertragung zeigt Stückbilanz, aber keine chemischen Bindungen oder Reaktionen.'}
 },
 lever(task){
  const f=task.facts,distance=f.left*f.l/f.right;
  ensure(Number.isInteger(distance),'Der Gleichgewichtsabstand ist nicht ganzzahlig.');
  return {from:'Physik · Hebelmodell',to:'Mathematik · proportionale Gleichung',
   question:'Welcher Abstand x erfüllt die Gleichung für das Gleichgewicht?',
   material:'Linke Seite: '+f.left+' N im Abstand '+f.l+' m. Rechte Seite: '+f.right+' N im Abstand x. Gleichgewicht bedeutet: linke Kraft × linker Abstand = rechte Kraft × x.',
   answer:teacher(distance+' m'),method:'Drehmomentmodell → fehlenden Faktor einer Produktgleichung bestimmen',
   limit:'Das vereinfachte Modell ignoriert Eigengewicht, Reibung und Verformung des Balkens.'}
 },
 system(task,seed,plan){
  const f=task.facts,value=systemValue(f),unit=plan.values[3];
  const rows=f.operations.map((op,i)=>[String(i+1),op,f.inputs[i+1].name,String(f.inputs[i+1].v)]);
  return {from:'Biologie · Bestandsmodell',to:'Wirtschaft · Lagerfluss',
   question:'Wie groß ist der Lagerbestand nach allen Veränderungen in der angegebenen Reihenfolge?',
   material:'Startbestand: '+f.inputs[0].v+' '+unit+'.\n'+table(['Schritt','Operation','Eingang','Wert'],rows),
   answer:teacher(value+' '+unit),method:'Bestandsentwicklung → geordnete Lagerbuchungen',
   limit:'Jeder Schritt wird vollständig nacheinander ausgeführt; gleichzeitige oder unbekannte Zu- und Abgänge fehlen.'}
 },
 data(task){
  const f=task.facts,range=Math.max(...f.amounts)-Math.min(...f.amounts);
  return {from:'GPG · Messstation',to:'Mathematik · statistische Spannweite',
   question:'Wie groß ist die Spannweite der vier Messwerte?',
   material:table(['Messort',f.unit],f.names.map((name,i)=>[name,String(f.amounts[i])])),
   answer:teacher(range+' '+f.unit),method:'Ortsvergleich → Maximum und Minimum zu einer Spannweite verbinden',
   limit:'Die Spannweite nutzt nur zwei Werte und beschreibt weder Verteilung noch typische Größe.'}
 }
};

function transfer(G,plan,seed){
 ensure(G?.creative?.validate&&G?.creative?.sample,'Aufgabenmodell fehlt.');
 G.creative.validate(plan);
 ensure(TRACKS.has(plan.kind)&&handlers[plan.kind],'Für diese Aufgabenfamilie gibt es keinen geprüften Transfer.');
 const normalized=safeSeed(seed),sample=G.creative.sample(plan,normalized),task=sample?.student;
 ensure(task?.kind===plan.kind&&task.facts&&Array.isArray(task.steps),'Erste Schüleraufgabe ist unvollständig.');
 const result=handlers[plan.kind](task,normalized,plan);
 const keys=['from','to','question','material','answer','method','limit'];
 ensure(keys.every(key=>typeof result[key]==='string'&&result[key].trim()),'Transfer ist unvollständig.');
 ensure(result.answer.startsWith('Lehrkraftlösung: '),'Lösung ist nicht als Lehrkraftlösung gekennzeichnet.');
 ensure(!/Lehrkraftlösung|\bLösung\b|\bAntwort\b/i.test(result.question+' '+result.material),'Öffentliche Aufgabe verrät die Lösung.');
 return Object.freeze(result)
}

function publicTask(result){
 ensure(result&&typeof result==='object'&&typeof result.answer==='string','Transfer fehlt.');
 const {answer:_answer,...visible}=result;
 return Object.freeze(visible)
}

function check(result,response){
 ensure(result&&typeof result.answer==='string','Transfer fehlt.');
 if(typeof response!=='string')return false;
 const expected=result.answer.slice('Lehrkraftlösung: '.length);
 const normalize=value=>value.normalize('NFKC').replace(/\s+/g,' ').replace(/−/g,'-').trim().toLocaleLowerCase('de-DE');
 return normalize(response)===normalize(expected)
}

module.exports={transfer,publicTask,check,families:Object.freeze([...TRACKS])};
