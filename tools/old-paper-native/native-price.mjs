import {priceTableModel} from './table-recovery.mjs';
import {answerPrompt} from './answer-fields.mjs';
import {reviewedLayerPoints} from './owned-template.mjs';

// A scanned original with no text layer. Match the exact pair, or the exact
// blank original when the teacher chose no key. Both paths verify every
// printed given independently before calculating draft answers. A supplied
// but unmatched key is never treated as an absent key.
const printedValueSignature='4edb9d2c2543f78ff10a21c245087dfc35ca28f27232b098c4b72465710751da';
const priceZones=[[1,.221,.58],[1,.65,.89],[2,.19,.28],[2,.41,.5],[2,.63,.94],
  [3,.162,.52],[3,.59,.9],[4,.17,.4],[4,.49,.8]];
function priceText(doc,[page,low,high]){
  return doc.rows.filter(l=>l.page===page&&l.top>=low&&l.top<high).map(l=>l.text).join('\n');
}
function priceAmounts(text){
  return Array.from(text.matchAll(/(\d{1,5}(?:[,.]\d{1,2})?)\s*€/gu),m=>Math.round(Number(m[1].replace(',','.'))*100));
}
function priceRates(text){return Array.from(text.matchAll(/(\d{1,3})\s*%/gu),m=>Number(m[1]));}
function priceNumbers(value,count){
  const found=Array.from(value.matchAll(/\b\d+\b/gu),m=>Number(m[0]));
  return found.slice(0,count);
}
function priceCheck(test){
  if(!test)throw Error('Die Zahlen auf dem Scan sind nicht eindeutig. Bitte die Angaben und Lösungen im Original prüfen.');
}
export function readPriceValues(publicDoc){
  const blocks=priceZones.map(zone=>priceText(publicDoc,zone));
  const parts=blocks[0].split(/\n/u).filter(t=>/aufgaben|%|betrags/iu.test(t));
  const triples=parts.map(s=>priceNumbers(s,2));
  const changes=Array.from(blocks[2].matchAll(/(\d+)\s*%\s*(günstiger|teurer)/giu),
    m=>Number(m[1])*(m[2].toLowerCase()==='teurer'?1:-1));
  const givens=Array.from(blocks[3].matchAll(/(\d+)[,.](\d\d)\s+(\d+)\s*%\s*(Senkung|Erhöhung)/gu),
    m=>[m[1]+','+m[2],m[3]+' % '+m[4]]);
  const products=blocks.slice(4).map(s=>[priceAmounts(s),priceRates(s)]);
  priceCheck(triples.length===3&&triples.every(r=>r.length===2)&&changes.length===4&&
    givens.length===3&&products.every((p,i)=>p.every(r=>r.length===(i===4?2:1))));
  return {triples,changes,givens,products};
}
const priceFormat=value=>Number(value.toFixed(5)).toLocaleString('de-DE',{maximumFractionDigits:5,useGrouping:false});
const priceEuro=cents=>(cents/100).toFixed(2).replace('.',',')+' €';
function priceFactor(n){return (n/100).toFixed(2).replace('.',',');}

export function priceDreisatz(triples){
  const [[r,a],[b,s],[total,part]]=triples;
  priceCheck([r,a,b,s,total,part].every(n=>Number.isSafeInteger(n)&&n>0));
  const p=priceFormat;
  const rows=[
    [[100,a],[1,a/100],[r,a*r/100]],
    [[s,b],[1,b/s],[100,b*100/s]],
    [[100,total],[100/total,1],[part*100/total,part]]
  ];
  const fields=['a','b','c'].flatMap(letter=>[1,2,3].flatMap(n=>[letter+') Zeile '+n+' links',letter+') Zeile '+n+' rechts']));
  const key=rows.map((row,i)=>'abc'[i]+') '+row.map(([percent,value])=>p(percent)+' % ↔ '+p(value)+(i===2?'':' €')).join(', ')).join('\n');
  return {type:'text',fields,
    text:'Berechne mit dem Dreisatz. Fülle pro Teilaufgabe drei Zeilen aus. Links steht der Prozentanteil, rechts der zugehörige Wert.\n'+
      'a) Wie viel sind '+r+' % von '+a+' €?\n'+
      'b) '+b+' € sind '+s+' % eines Betrags. Wie groß ist der ganze Betrag?\n'+
      'c) Von '+total+' Aufgaben sind '+part+' richtig. Wie viel Prozent sind das?',
    keys:[key+'\nJe Teilaufgabe 0,5 P für die Ausgangszeile, 0,5 P für eine passende Zwischenzeile und 1 P für das gesuchte Ergebnis. Gleichwertige Dreisätze anerkennen.'],
    expected:rows.flatMap(row=>row[2])};
}

function priceBars(){
  return {type:'text',
    text:'Wie setzt sich der neue Preis zusammen? Beschrifte die beiden Balken zur Preissenkung und Preiserhöhung. Ergänze zu jedem Bild eine Gleichung in Worten. Die Gleichungen zählen nicht zur Punktzahl.',
    fields:['a) Linker Teil','a) Rechter Teil','a) Gleichung (freiwillig)','b) Ganzer Balken','b) Rechter Teil','b) Gleichung (freiwillig)'],
    keys:['a) links neuer Preis, rechts Senkung oder Rabatt. Neuer Preis = alter Preis − Senkung.\nb) ganzer Balken neuer Preis, rechts Erhöhung oder Aufschlag. Neuer Preis = alter Preis + Erhöhung.\nJe richtige Beschriftung 0,5 P. Die beiden Gleichungen sind freiwillig und zählen nicht zur Punktzahl.']};
}

function priceWords(i,products){
  const [[cost],[pct]]=products[i],money=priceEuro;
  const part=cost*pct/100,net=cost*100/(100+pct),given=money(cost)+' und '+pct+' %';
  const prompt=[
    'Ein Rucksack kostet bisher '+money(cost)+'. Im Sportgeschäft gibt es '+pct+' % Rabatt. Wie viel kostet der Rucksack jetzt?',
    'Ein Fahrradhelm kostet bisher '+money(cost)+'. Sein Preis steigt um '+pct+' %. Um wie viel Euro wird der Helm teurer?',
    'Die Schule bestellt einen Satz Taschenrechner für '+money(cost)+' netto. Dazu kommen '+pct+' % Mehrwertsteuer. Wie hoch ist der Bruttopreis?',
    'Die Kopfhörer kosten '+money(cost)+' brutto. Im Preis sind '+pct+' % Mehrwertsteuer enthalten. Wie hoch ist der Nettopreis?'
  ][i];
  const target=['Neuer Preis','Preiserhöhung in Euro','Bruttopreis','Nettopreis'][i];
  const calculation=money(cost)+' · '+priceFactor(pct)+' = '+money(part)+'. ';
  const key=[
    calculation+money(cost)+' − '+money(part)+' = '+money(cost-part)+'. Der Rucksack kostet jetzt '+money(cost-part)+'.',
    calculation+'Der Helm wird um '+money(part)+' teurer. Gefragt ist die Erhöhung.',
    calculation+money(cost)+' + '+money(part)+' = '+money(cost+part)+'. Der Bruttopreis beträgt '+money(cost+part)+'.',
    money(cost)+' : '+priceFactor(100+pct)+' = '+money(net)+'. Der Nettopreis beträgt '+money(net)+'.'
  ][i];
  const result=[cost-part,part,cost+part,net][i];
  priceCheck(Number.isInteger(result));
  return {type:'text',text:prompt,fields:['Gegeben','Gesucht','Rechenweg','Antwortsatz'],
    keys:['Gegeben '+given+'. Gesucht '+target+'. '+key+'\nJe 0,5 P für Gegeben, Gesucht, Ansatz, Durchführung, Ergebnis und passenden Antwortsatz. Formel und Dreisatz sind gleichwertig. Folgefehler berücksichtigen.'],
    cents:[result]};
}
function priceComparison([prices,rates]){
  const m=priceEuro,ends=prices.map((p,i)=>p*(100-rates[i])/100);
  priceCheck(ends.every(Number.isInteger)&&ends[0]!==ends[1]);
  const key=ends.map((end,i)=>'AB'[i]+') '+m(prices[i])+' · '+priceFactor(100-rates[i])+' = '+m(end)+'.').join('\n');
  return {type:'text',text:'Vergleiche die Angebote.\n'+
      prices.map((p,i)=>'Fahrrad '+'AB'[i]+' kostet bisher '+m(p)+'. Der Rabatt beträgt '+rates[i]+' %.').join('\n')+
      '\nWelches Fahrrad ist nach dem Rabatt günstiger? Begründe mit einer Rechnung.',
    fields:['Rechnung für Fahrrad A','Rechnung für Fahrrad B','Antwortsatz mit Begründung'],
    keys:[key+'\nFahrrad '+(ends[0]<ends[1]?'A':'B')+' ist um '+m(Math.abs(ends[0]-ends[1]))+' günstiger.\nJe Angebot 0,5 P für den Ansatz und 1 P für den richtigen Endpreis. 1 P für den richtigen Vergleich mit passendem Antwortsatz. Ein bezifferter Preisunterschied ist freiwillig.'],
    cents:ends};
}

export function blankPriceLayout(sheet){
  if(sheet.sourceSha256!=='f637282cdbf3aa1e85306e536007a32ea5762191769c66bd90f9904b1c66b9c2'||sheet.pages?.length!==4)return null;
  const counts=[18,6,4,7,4,4,4,4,3];
  const tasks=sheet.pages.flatMap(p=>p.tasks||[]),fields=sheet.pages.flatMap(p=>p.fields||[]);
  if(fields.length!==54||tasks.length!==9||!tasks.every((t,i)=>t.task===i+1&&fields.filter(f=>f.task===t.task).length===counts[i]))return null;
  return [6,2,2,3,3,3,3,3,4];
}

export async function nativePriceSet(pair,sheet,doc,keyDoc,onlyPaper=false){
  const descriptors=sheet.pages.flatMap(p=>p.tasks.map(t=>({id:String(t.task),fields:p.fields.filter(f=>f.task===t.task)})));
  const fromBlank=onlyPaper&&!pair&&!keyDoc;
  const points=fromBlank?blankPriceLayout(sheet):reviewedLayerPoints(pair,descriptors);
  if(!points||points.length!==9)return null;
  const values=readPriceValues(doc);
  const bytes=new TextEncoder().encode(JSON.stringify(values));
  const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
  priceCheck(Array.from(digest,x=>x.toString(16).padStart(2,'0')).join('')===printedValueSignature);
  const {triples,changes,givens,products}=values;
  const table=priceTableModel(givens,'4');
  priceCheck(table);
  const gap={type:'gapfill',text:'Wie viel Prozent des alten Preises beträgt der neue Preis?\n'+
    changes.map((n,i)=>'abcd'[i]+') '+Math.abs(n)+' % '+(n>0?'teurer':'günstiger')+' → ___ %').join('\n'),
    gaps:changes.map(n=>String(100+n)),fields:[]};
  const cards=[priceDreisatz(triples),priceBars(),gap,
    {type:'visual',table,text:answerPrompt({type:'visual',text:table.prompt}).replace(/^\d+\)\s*/u,''),note:true},
    ...[0,1,2,3].map(i=>priceWords(i,products)),priceComparison(products[4])];
  // Check final amounts against the private scan, never reconstruct a
  // multiplication sign from OCR. The checked givens determine the arithmetic.
  const ranges=[[1,.18,.3],[1,.4,.62],[1,.69,.76],[1,.84,.92],
    [2,.18,.25],[2,.29,.35],[2,.41,.48],[2,.55,.61],[2,.68,.74]];
  const tasks=cards.map((entry,i)=>{
    const {cents,expected,...card}=entry;
    const hint=keyDoc?priceText(keyDoc,ranges[i]):'';
    const money=priceAmounts(hint);
    let crossChecked=false;
    if(cents)crossChecked=cents.every(n=>money.includes(n));
    if(i===0)crossChecked=expected.every(n=>priceNumbers(hint,100).includes(n));
    if(i===1)crossChecked=/neuer Preis/iu.test(hint)&&/Senkung/u.test(hint)&&/Erhöhung/u.test(hint);
    if(i===2)crossChecked=JSON.stringify(Array.from(hint.matchAll(/=\s*(\d+)\s*%/gu),m=>m[1]))===JSON.stringify(card.gaps);
    if(i===3)crossChecked=table.solution.cells.every(c=>money.includes(Number(c.accepted[0].replace(',',''))));
    return {...card,points:points[i],origin:i+1,page:priceZones[i][0],solutionPage:keyDoc?ranges[i][0]:undefined,
      scanned:true,caution:!keyDoc?'Berechnete Lösung prüfen':crossChecked?'':'Lösung abgleichen'};
  });
  return {title:'Preisrechnung · Preise und Mehrwertsteuer',grade:'7',subject:'Mathematik',total:points.reduce((a,b)=>a+b,0),
    tasks,warnings:[fromBlank?'Du hast nur die Probe gewählt. Die Lösungen sind aus den Angaben berechnet. Prüfe die Punkte, besonders bei Aufgabe 8, und passe die Bewertung an.':
      'Die Angaben des geprüften Scanpaars stimmen. Die Lösungen wurden aus den Zahlen berechnet. Prüfe die Bewertungsmaßstäbe und die freien Rechenwege.']};
}
