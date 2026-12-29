// Unabhängige fachliche Gegenprobe. Eingaben sind ausschließlich die sichtbaren
// Arbeitsaufträge und Materialien. Keine Fallnummern, Musterlösungen oder Noten.
function requireThat(value, problem) {
  if (!value) throw new Error(problem);
}

function route({start:[x,y],target:[u,v]}) {
  const dx=u-x, dy=v-y;
  requireThat(dx && dy, 'Zwei nichtleere Teilwege sind unmöglich.');
  return [[dx,0],[0,dy]];
}

function cuts({percent,larger}) {
  // 20 Kästchen pro Streifen. Möglichst gleichmäßig teilen, ohne Gleichstand.
  const total=40*percent/100;
  const more=Math.floor(total/2)+1, less=total-more;
  requireThat(Number.isInteger(total) && less>0 && more<20 && ['A','B'].includes(larger),
    'Keine zwei passenden Schnitte mit Rest.');
  return larger==='A'?[more,less]:[less,more];
}

function proportion({riders,sample,group}) {
  // Vom kleinsten möglichen Nenner aus einen gleichwertigen Bruch suchen.
  for(let den=1;den<=16;den++){
    const num=riders*den/sample, count=num*group/den;
    if(Number.isInteger(num) && Number.isInteger(count)) return {num,den,count};
  }
  throw new Error('Der Anteil ist mit den gegebenen ganzen Zahlen nicht darstellbar.');
}

const hourNames='twelve one two three four five six seven eight nine ten eleven'.split(' ');
const amounts=new Map([
  ['five',5],['ten',10],['quarter',15],['twenty',20],['twenty-five',25],['half',30]
]);
function minutes(text) {
  const words=text.toLowerCase().trim().replace(/ o['’]clock$/,'').split(/\s+/);
  const hour=hourNames.indexOf(words.pop());
  requireThat(hour>=0,'Unbekannte Stunde.');
  if(!words.length) return hour*60;
  const [amount,relation]=words;
  requireThat(words.length===2 && amounts.has(amount) && ['to','past'].includes(relation),
    'Minutenangabe unklar.');
  const offset=amounts.get(amount)*(relation==='to'?-1:1);
  return (hour*60+offset+720)%720;
}

function clock({startText,endText}) {
  const dial=minutes(endText), duration=(dial-minutes(startText)+720)%720;
  requireThat(duration>0 && duration<120,'Fahrzeit erfüllt die Vorgabe nicht.');
  return {dial,h:Math.floor(duration/60),m:duration%60};
}

// Mehrdeutige Wörter anhand von Hinweisen auf das Sachgebiet übersetzen.
// Die Reihenfolge der beiden Belegsätze und die Kennung der Szene sind unerheblich.
const dictionary=new Map([
  ['bank',[[/river|shore|stream/,'Ufer'],[/money|account|deposit/,'Bank']]],
  ['coach',[[/seats|luggage|passengers/,'Reisebus'],[/she trains|her team/,'Trainerin']]],
  ['flat',[[/bedroom|kitchen|tenant/,'Wohnung'],[/hills|slope|level/,'flach']]],
  ['light',[[/weigh|grams|kilogram/,'leicht'],[/dark|shine|bright/,'Licht']]],
  ['train',[[/railway|carriage|tracks/,'Zug'],[/practise|drills|skills/,'trainieren']]],
  ['book',[[/reserv|hotel rooms/,'buchen'],[/chapter|read|pages/,'Buch']]],
  ['right',[[/turning|left|direction/,'rechts'],[/mistake|correct|error/,'richtig']]],
  ['change',[[/cashier|coins|cash/,'Wechselgeld'],[/different bus|another train/,'umsteigen']]],
  ['park',[[/car\b|vehicle/,'parken'],[/lawns|trees|playground/,'Park']]],
  ['match',[[/score|tournament|football/,'Spiel'],[/struck|candle|flame/,'Streichholz']]]
]);

function translate({word,sentences}) {
  const meanings=dictionary.get(word.toLowerCase())??[];
  const matches=[];
  sentences.forEach((sentence,clue)=>{
    for(const [cue,text] of meanings) {
      if(cue.test(sentence.toLowerCase())) matches.push({text,clue});
    }
  });
  requireThat(matches.length===1,'Kein eindeutiger Beleg für „'+word+'“.');
  return matches[0];
}

export function solve({id,prompt,data}) {
  requireThat(typeof prompt==='string' && prompt.trim() && data,'Arbeitsauftrag fehlt.');
  switch(id) {
    case 'weg': return route(data);
    case 'schnitt': return cuts(data);
    case 'bezug': return proportion(data);
    case 'uhr': return clock(data);
    case 'reise': return translate(data);
    default: throw new Error('Unbekannte Aufgabenform.');
  }
}
