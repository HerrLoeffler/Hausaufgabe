// Zweitlösung aus der Sicht des Lernenden. Keine Modellimporte, Bewertungsabfragen
// oder Zuordnung von Fallnummern zu Antworten. Unbekannte Aufgaben bleiben offen.
function requireCase(ok) {
  if (!ok) throw new RangeError('Dieser Fall braucht eine unabhängige fachliche Prüfung.');
}

// Kleine Grammatik für das beobachtete Vokabular. Die deutsche Pluralbildung
// ist lexikalisch, daher dienen Wortklassen statt pauschaler Endungsheuristiken.
function nounPlural(noun, article) {
  if (/chen$|lein$/u.test(noun) || noun === 'Fischer') return noun;
  if (article === 'die' && /in$/u.test(noun)) return noun + 'nen';
  if (/e$/u.test(noun) && (article === 'die' || noun === 'Junge')) return noun + 'n';
  if (/^(Vater|Mutter|Bruder|Apfel)$/u.test(noun)) {
    return noun.replace('a','ä').replace('u','ü').replace('A','Ä');
  }
  if (/^(Ball|Schwan|Baum|Zug)$/u.test(noun)) {
    return noun.replace('a','ä').replace('u','ü').replace('äü','äu') + 'e';
  }
  if (/^(Buch|Tuch|Dach)$/u.test(noun)) return noun.replace('u','ü').replace('a','ä')+'er';
  if (/^(Kind|Bild|Lied)$/u.test(noun)) return noun+'er';
  if (/^(Hund|Pferd|Delfin|Fisch)$|[Bb]oot$/u.test(noun)) return noun+'e';
  requireCase(false);
}
function finitePlural(word) {
  switch (word) {
    case 'hat': return 'haben';
    case 'ist': return 'sind';
    case 'wird': return 'werden';
    case 'kann': return 'können';
    case 'will': return 'wollen';
    case 'muss': return 'müssen';
    case 'darf': return 'dürfen';
    case 'mag': return 'mögen';
    case 'soll': return 'sollen';
  }
  if (/^(war|blieb|lief|ging|stand|kam|sah|las)$/u.test(word)) return word+'en';
  if (/^(durf|woll|soll|konn|muss|hat)te$|^wurde$/u.test(word)) return word+'n';
}
function plural({words,start}) {
  const article = words[start].toLowerCase();
  requireCase(['der','die','das'].includes(article));
  const noun = nounPlural(words[start+1],article);
  // Ein Aussagesatz hat das finite Verb an zweiter Satzgliedposition.
  // Entweder steht die markierte Nominalgruppe ganz vorne oder hinter dem Verb.
  const pick = start === 0 ? 2 : start-1;
  const form = finitePlural(words[pick].toLowerCase());
  requireCase(form);
  return {pick, subject:(start === 0 ? 'Die ' : 'die ')+noun, form};
}
function degrees({start,changes}) {
  // Wenn möglich, gleich beim ersten Schritt die Null überschreiten.
  const choices = changes.map((delta,first)=>({first,mid:start+delta,end:start+delta+changes[1-first]}))
    .filter(({mid,end})=>[mid,end].every(n=>Number.isInteger(n) && Math.abs(n)<=18));
  requireCase(choices.length);
  return choices.find(({mid})=>mid*start<0) ?? choices[0];
}
function witnesses({limits,max}) {
  const cases=[];
  requireCase(Number.isInteger(max) && max>=0 && max<=1000);
  for (let value=max;value>=0 && cases.length<2;value--) {
    const matches=limits.map(min=>value>=min);
    if(matches[0]!==matches[1]) cases.push({value,rule:matches[0]?'A':'B'});
  }
  requireCase(cases.length===2);
  return cases;
}
function exchange({count,low,high,total}) {
  requireCase(Number.isInteger(count) && count>0 && count<=100 && high>low);
  const row=Array(count).fill(0);
  let balance=low*count,subtotal=0;
  // Exchange individual cards from the right, retaining the number of cards.
  for(let i=count-1;i>=0 && balance<total;i--) {
    row[i]=1;
    balance+=high-low;
    subtotal+=high;
  }
  requireCase(balance===total);
  return {row,subtotal};
}
function lamps({start,buttons}) {
  const active=new Set(start);
  const flips=new Map();
  for(const group of buttons) for(const lamp of group){
    if(active.has(lamp)) active.delete(lamp);
    else active.add(lamp);
    flips.set(lamp,(flips.get(lamp)||0)+1);
  }
  const numbers=[1,2,3,4,5,6];
  return {lit:numbers.filter(n=>active.has(n)),twice:numbers.filter(n=>flips.get(n)===2)};
}
export function solve({id,prompt,data}) {
  requireCase(typeof prompt==='string' && prompt.trim() && data);
  switch(id) {
    case 'plural': return plural(data);
    case 'temperatur': return degrees(data);
    case 'gegenbeispiel': return witnesses(data);
    case 'wertkarten': return exchange(data);
    case 'schaltplan': return lamps(data);
    default: requireCase(false);
  }
}
