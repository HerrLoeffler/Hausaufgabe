// OSKAR-0b9f576c. Server only. Pass only prompt and data to the player.
// Every model separates two observable decisions. No grades from the client.
const own = (a, names) => a !== null && typeof a === 'object' && !Array.isArray(a)
  && Object.keys(a).length === names.length && names.every(k => Object.hasOwn(a,k));
const points = (a,b) => Number(a) + Number(b);
const integer = (v,lo,hi) => Number.isInteger(v) && v >= lo && v <= hi;
const normal = s => s.normalize('NFC').trim().replace(/\s+/gu,' ').toLocaleLowerCase('de');
const short = s => typeof s === 'string' && s.length <= 60;
const same = (a,b) => a.length === b.length && a.every(x => b.includes(x));
const range = n => Array.from({length:n}, (_,i) => i);

// Lexical pairs are curated. Same noun, same tense and same non-finite form.
// Position of the subject varies. Neither solution index nor target forms go to the page.
const pairs = [
  ['basis-01', 'Heute hat das Kind gespielt', 'das Kind', 'die Kinder', 'hat', 'haben'],
  ['basis-02', 'Der Vater will Brot backen', 'Der Vater', 'Die Väter', 'will', 'wollen'],
  ['basis-03', 'Plötzlich ist der Ball geplatzt', 'der Ball', 'die Bälle', 'ist', 'sind'],
  ['basis-04', 'Die Katze kann leise schleichen', 'Die Katze', 'Die Katzen', 'kann', 'können'],
  ['basis-05', 'Damals durfte die Klasse mitfahren', 'die Klasse', 'die Klassen', 'durfte', 'durften'],
  ['basis-06', 'Das Pferd muss Wasser trinken', 'Das Pferd', 'Die Pferde', 'muss', 'müssen'],
  ['basis-07', 'Gestern hatte der Hund gebellt', 'der Hund', 'die Hunde', 'hatte', 'hatten'],
  ['basis-08', 'Die Lehrerin wird gleich vorlesen', 'Die Lehrerin', 'Die Lehrerinnen', 'wird', 'werden'],
  ['basis-09', 'Am Ufer blieb der Schwan stehen', 'der Schwan', 'die Schwäne', 'blieb', 'blieben'],
  ['basis-10', 'Das Buch wurde oft ausgeliehen', 'Das Buch', 'Die Bücher', 'wurde', 'wurden'],
  // Staging, 28.12.2026. Ten reviewed API utterances, with separately curated plurals.
  ['watt-01', 'Die Krabbe hat unter einem Stein Schutz gesucht', 'Die Krabbe', 'Die Krabben', 'hat', 'haben'],
  ['watt-02', 'Die Möwe ist über das Meer geflogen', 'Die Möwe', 'Die Möwen', 'ist', 'sind'],
  ['watt-03', 'Das Kind hat im Watt eine Krabbe entdeckt', 'Das Kind', 'Die Kinder', 'hat', 'haben'],
  ['watt-04', 'Der Fischer hat am Hafen ein Netz repariert', 'Der Fischer', 'Die Fischer', 'hat', 'haben'],
  ['watt-05', 'Das Boot hat in der Bucht leise geschaukelt', 'Das Boot', 'Die Boote', 'hat', 'haben'],
  ['watt-06', 'Die Robbe ist auf einen Felsen geklettert', 'Die Robbe', 'Die Robben', 'ist', 'sind'],
  ['watt-07', 'Der Junge hat am Meer eine Sandburg gebaut', 'Der Junge', 'Die Jungen', 'hat', 'haben', 'Die Jungs'],
  ['watt-08', 'Das Segelboot ist am Horizont verschwunden', 'Das Segelboot', 'Die Segelboote', 'ist', 'sind'],
  ['watt-09', 'Das Mädchen hat eine Muschel in den Eimer gelegt', 'Das Mädchen', 'Die Mädchen', 'hat', 'haben'],
  ['watt-10', 'Der Delfin ist neben dem Schiff aufgetaucht', 'Der Delfin', 'Die Delfine', 'ist', 'sind', 'Die Delphine']
].map(([exampleId,sentence,noun,subject,verb,form,other]) => {
  const tokens = sentence.split(' ');
  const start = tokens.findIndex((w,j) => w+' '+tokens[j+1] === noun);
  const pick = tokens.indexOf(verb);
  if (start < 0 || pick < 0 || tokens.lastIndexOf(verb) !== pick) throw Error('Satzpaar prüfen: '+exampleId);
  return Object.freeze({exampleId,sentence,noun,subject,verb,form,other,start,pick});
});
const examples = new Map(pairs.map(p=>[p.exampleId,p]));
if (examples.size !== pairs.length) throw Error('Doppelte Satzkennung');

const plural = {
  id:'plural', title:'Die Pluralprobe', subject:'Deutsch', grade:6,
  action:'Die finite Verbform vorhersagen und den Satz selbst in den Plural setzen.',
  transfer:'In Englisch den Wechsel zwischen is und are im eigenen Satz prüfen.',
  make(i) {
    const {exampleId,sentence,noun,subject,verb,form,other,start,pick} = pairs[i];
    const words = sentence.split(' ');
    const solution = {pick,subject,form};
    return {
      prompt:'Tippe das finite Verb an. Setze dann das markierte Subjekt und das Verb in den Plural.',
      data:{exampleId,words,start}, solution, alternative:{pick,subject:other ?? subject.toUpperCase(),form:form.toUpperCase()},
      partial:{pick,subject:noun,form:verb}, wrong:{pick:words.length-1,subject:noun,form:verb}
    };
  },
  gradeAnswer(data, a) {
    // The server supplies data from its own draft. Never trust a client-selected example.
    const pair = examples.get(data?.exampleId);
    if (!pair || !own(a,['pick','subject','form']) || !integer(a.pick,0,pair.sentence.split(' ').length-1) ||
        a.pick === pair.start || a.pick === pair.start+1 || !short(a.subject) || !short(a.form)) return 0;
    const nounMatches = [pair.subject,pair.other].some(word=>word && normal(a.subject) === normal(word));
    return points(a.pick === pair.pick, nounMatches && normal(a.form) === normal(pair.form));
  }
};

const temperature = {
  id:'temperatur', title:'Durch den Nullpunkt', subject:'Mathematik', grade:6,
  action:'Zwei Temperaturänderungen anordnen und den Verlauf in zwei Schritten einstellen.',
  transfer:'Kontostände mit Gutschrift und Abbuchung über die Nullgrenze verfolgen.',
  make(i) {
    const sign = i%2 ? -1 : 1;
    const start = sign * (2+Math.floor(i/2));
    const extra = 1+(i%4);
    const changes = [-sign*(Math.abs(start)+extra+2+(i%3)), sign*extra];
    const end = start+changes[0]+changes[1];
    const good = first => ({first,mid:start+changes[first],end});
    return {
      prompt:'Wähle die Reihenfolge der beiden Änderungen. Stelle die Temperatur nach jedem Schritt ein.',
      data:{start,changes}, solution:good(0), alternative:good(1),
      partial:{...good(0),end:start}, wrong:{first:0,mid:start,end:start}
    };
  },
  gradeAnswer({start,changes},a) {
    if (!own(a,['first','mid','end']) || !integer(a.first,0,1) ||
        ![a.mid,a.end].every(v => v === null || integer(v,-18,18))) return 0;
    return points(a.mid === start+changes[a.first], a.end === start+changes[0]+changes[1]);
  }
};

const limit = {
  id:'gegenbeispiel', title:'Zwei Regeln im Vergleich', subject:'Mathematik', grade:7,
  action:'Eine Behauptung durch zwei selbst gewählte Gegenbeispiele widerlegen.',
  transfer:'In Informatik abweichende Ergebnisse zweier Bedingungen aufspüren.',
  make(i) {
    const lo = 3+i;
    const hi = lo+2+(i%4);
    const limits = i%2 ? [hi,lo] : [lo,hi];
    const id = limits[0] < limits[1] ? 'A':'B';
    const choose = (value,rule=id) => ({value,rule});
    return {
      prompt:'„Beide Regeln lassen dieselben Punktzahlen zu.“ Widerlege das mit zwei verschiedenen ganzen Zahlen. Wähle jeweils die einzige passende Regel.',
      data:{limits,max:30},
      solution:[choose(lo),choose(hi-1)], alternative:[choose(lo+1),choose(lo)],
      partial:[choose(lo),choose(hi)], wrong:[choose(hi),choose(lo-1)]
    };
  },
  gradeAnswer({limits,max},a) {
    if (!Array.isArray(a) || a.length !== 2) return 0;
    const correct = new Set();
    for (const row of a) {
      if (!own(row,['value','rule']) || !integer(row.value,0,max) || !['','A','B'].includes(row.rule)) return 0;
      const [x,y] = limits.map(v => row.value >= v);
      if (x !== y && row.rule === (x?'A':'B')) correct.add(row.value);
    }
    return correct.size;
  }
};

const cards = {
  id:'wertkarten', title:'Gleiche Anzahl, anderer Wert', subject:'Mathematik', grade:5,
  action:'Karten einzeln tauschen, bis der Gesamtwert stimmt, und einen Teilwert begründen.',
  transfer:'In Wirtschaft ein vorgegebenes Einkaufsbudget aus zwei Preisklassen ausschöpfen.',
  make(i) {
    const count = 6+i%5, low = 1+Math.floor(i/5), high = low+2+i%3;
    const needed = 2+i%(count-3);
    const row = range(count).map(j=>Number(j<needed));
    const total = needed*high+(count-needed)*low;
    return {
      prompt:'Tausche Karten so, dass die Summe genau '+total+' € beträgt. Wie viel sind die teureren Karten zusammen wert?',
      data:{count,low,high,total},
      solution:{row,subtotal:needed*high}, alternative:{row:[...row].reverse(),subtotal:needed*high},
      partial:{row:[...row],subtotal:total}, wrong:{row:row.map(()=>0),subtotal:0}
    };
  },
  gradeAnswer({count,low,high,total},a) {
    if (!own(a,['row','subtotal']) || !Array.isArray(a.row) || a.row.length !== count ||
        !range(count).every(j=>integer(a.row[j],0,1)) ||
        !(a.subtotal===null || integer(a.subtotal,0,999))) return 0;
    const expensive = a.row.reduce((s,n)=>s+n,0);
    const targetCount = (total-count*low)/(high-low);
    return points(expensive === targetCount, a.subtotal === targetCount*high);
  }
};

function toggleSets({start,buttons:[first,second]}) {
  const lamps = range(6).map(i=>i+1);
  return {
    lit:lamps.filter(n => [start,first,second].filter(r=>r.includes(n)).length%2===1),
    twice:first.filter(n=>second.includes(n))
  };
}

const switches = {
  id:'schaltplan', title:'Doppelt geschaltet', subject:'Informatik', grade:7,
  action:'Den Endzustand vorhersagen und doppelt geschaltete Lampen gesondert markieren.',
  transfer:'Im Mathematikunterricht gerade und ungerade Anzahlen von Änderungen untersuchen.',
  make(i) {
    const rotate = arr => arr.map(k=>1+(k+i)%6).sort((a,b)=>a-b);
    const pattern = Math.floor(i/6);
    const data = {
      start:rotate([[0,1],[1,2],[0,2,4],[1,2,4]][pattern]),
      buttons:[rotate([0,1,2]), rotate([[1,2,3],[0,2,4],[1,2,5],[0,1,4]][pattern])]
    };
    const solution = toggleSets(data);
    return {
      prompt:'Beide Tasten werden je einmal gedrückt. Sage voraus, welche Lampen am Ende leuchten und welche zweimal umschalten.',
      data, solution, alternative:{lit:[...solution.lit].reverse(),twice:[...solution.twice].reverse()},
      partial:{lit:solution.lit,twice:[]}, wrong:{lit:[],twice:[]}
    };
  },
  gradeAnswer(data,a) {
    if (!own(a,['lit','twice']) || ![a.lit,a.twice].every(r=> Array.isArray(r) && r.length<=6
        && new Set(r).size === r.length && range(r.length).every(j=>integer(r[j],1,6)))) return 0;
    const target = toggleSets(data);
    return points(same(a.lit,target.lit),same(a.twice,target.twice));
  }
};

export const models = [plural,temperature,limit,cards,switches];
