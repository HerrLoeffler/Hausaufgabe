// Private synthetic admin demo. Rebuild via node tools/oskar-system/aufgaben-bauen.mjs.
// Never use as a student delivery surface. Embedded solutions are for local testing only.
const aufgabenKern=(()=>{
const space=(()=>{
// OSKAR-0b9f576c. Server only. The client receives prompt and data, never examples or rubrics.
const integer = (x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi;
const shape = (a, ...keys) => a !== null && typeof a === 'object' && !Array.isArray(a)
  && Object.keys(a).length === keys.length && keys.every(k => Object.hasOwn(a, k));
const bits = (first, second) => Number(Boolean(first)) + Number(Boolean(second));
const point = p => '(' + p[0] + ' | ' + p[1] + ')';

// Staging 28.12.2026 · forest coordinate source, not a release of the original gallery.
// Keep increments on the server. A new task asks for two legs, not a single endpoint.
// The mushroom habitat is classified as Pilzforschung here, never as a plant.
const forest = [
  [1,1,1,3,'Messpunkt zwischen jungen Buchen'],
  [1,1,4,-1,'Beobachtung der Baumkronen'],
  [2,2,-1,1,'Wasser im Waldbach'],
  [2,1,1,3,'Pilzforschung'],
  [1,2,2,2,'Spuren am Waldweg'],
  [1,1,3,3,'Licht unter Bäumen'],
  [1,2,3,-1,'Sammelstelle für Samen'],
  [2,1,2,3,'Bodenproben'],
  [2,2,1,2,'Insekten auf der Lichtung'],
  [1,1,2,4,'Farne']
];
const notQuite = n => Math.abs(n) === 1 ? -n : n - Math.sign(n);
const weg = {
  id: 'weg', title: 'Zwei Wege zum Ziel', subject: 'Mathematik', grade: 5,
  action: 'Eine Verschiebung in zwei rechtwinklige Teilwege zerlegen',
  transfer: 'Geografie · Einen Weg auf einer Karte in Ost-West- und Nord-Süd-Strecke zerlegen.',
  make(s) {
    // Seed 0 originally matched the transferred fern route exactly. Keep that route at 19.
    const [x,y,dx,dy,context] = s === 0 ? [2,1,5,4] : s < 10 ? [
      s % 2 ? 7 : 1, s % 4 < 2 ? 1 : 7,
      (s % 2 ? -1 : 1) * (2 + Math.floor(s / 4)),
      (s % 4 < 2 ? 1 : -1) * (2 + (3 * s + 2) % 5)
    ] : forest[s - 10];
    const start = [x,y], target = [x + dx, y + dy];
    if (!dx || !dy || ![...start,...target].every(v => integer(v,0,8))) throw RangeError('Ungültiger Kartenweg');
    const intro = context ? 'Waldforschung · ' + context + '. ' : '';
    return {
      prompt: intro + 'Gehe von A ' + point(start) + ' nach B ' + point(target) +
        '. Wische einmal waagrecht und einmal senkrecht. Du wählst die Reihenfolge. Du kannst auch die Pfeile nutzen.',
      data: context ? {start, target, context} : {start, target},
      solution: [[dx, 0], [0, dy]], alternative: [[0, dy], [dx, 0]],
      partial: [[dx, 0]], wrong: [[notQuite(dx), 0], [0, notQuite(dy)]]
    };
  },
  gradeAnswer({start, target}, a) {
    if (!Array.isArray(a) || a.length < 1 || a.length > 2) return 0;
    let [x, y] = start, seenX = false, seenY = false;
    for (const step of a) {
      if (!Array.isArray(step) || step.length !== 2) return 0;
      const [dx, dy] = step;
      if (!integer(dx, -8, 8) || !integer(dy, -8, 8) || Boolean(dx) === Boolean(dy)) return 0;
      if (dx ? seenX : seenY) return 0;
      if (dx) seenX = true;
      else seenY = true;
      x += dx; y += dy;
      if (!integer(x, 0, 8) || !integer(y, 0, 8)) return 0;
    }
    return bits(seenX && x === target[0], seenY && y === target[1]);
  }
};

const schnitt = {
  id: 'schnitt', title: 'Zwei Schnitte, ein Anteil', subject: 'Mathematik', grade: 7,
  action: 'Zwei Schnittkanten unabhängig verschieben und die gemeinsame Fläche abgleichen',
  transfer: 'Werken · Zwei Stoffbahnen mit einer Vorgabe für die Gesamtfläche zuschneiden.',
  make(s) {
    const percent = 20 + 5 * (s % 10), larger = s < 10 ? 'A' : 'B';
    const total = percent * 40 / 100;
    const cut = (big, small) => larger === 'A' ? [big, small] : [small, big];
    return {
      prompt: 'Schneide von beiden Papierstreifen links ein Stück ab. Die beiden farbigen Stücke sollen zusammen ' +
        percent + ' % der 40 Felder bedecken. Das Stück von ' + larger + ' soll größer sein. Lass bei jedem Streifen einen Rest.',
      data: {percent, larger},
      solution: cut(total / 2 + 1, total / 2 - 1),
      alternative: cut(total / 2 + 2, total / 2 - 2),
      wrong: cut(1, 2), partial: cut(total / 2, total / 2)
    };
  },
  gradeAnswer({percent, larger}, a) {
    if (!Array.isArray(a) || a.length !== 2 || !integer(a[0], 1, 19) || !integer(a[1], 1, 19)) return 0;
    return bits((a[0] + a[1]) * 100 === 40 * percent, larger === 'A' ? a[0] > a[1] : a[1] > a[0]);
  }
};

function validRatio({group}, a) {
  return shape(a, 'num', 'den', 'count') && integer(a.den, 1, 16) && integer(a.num, 0, a.den)
    && (a.count === null || integer(a.count, 0, group));
}
const bezug = {
  id: 'bezug', title: 'Gleicher Anteil, andere Menge', subject: 'Mathematik', grade: 6,
  action: 'Eine Quote als Bruch einstellen und auf eine neue Gruppengröße übertragen',
  transfer: 'Biologie · Keimquoten in verschieden großen Saatproben vergleichen.',
  make(s) {
    const [num, den] = [[2, 5], [3, 4], [3, 8], [1, 3], [3, 5]][s % 5];
    const size = 4 + Math.floor(s / 5), sample = den * size, riders = num * size;
    const scale = 7 + (s % 4) + (size === 7 ? 1 : 0), group = den * scale;
    return {
      prompt: 'Von ' + sample + ' Kindern aus der ersten Gruppe fahren ' + riders +
        ' mit dem Rad. Baue diesen Anteil als Bruch mit höchstens 16 Teilen nach. Wie viele von ' + group +
        ' Kindern müssten in der zweiten Gruppe mit dem Rad fahren, damit der Anteil gleich ist?',
      data: {sample, riders, group},
      solution: {num, den, count: num * scale},
      alternative: {num: num * 2, den: den * 2, count: num * scale},
      wrong: {num: 1, den: 2, count: 0}, partial: {num, den, count: riders}
    };
  },
  reviewReason(data, a) {
    return validRatio(data, a) ? '' : 'Eingabe ungültig. Prüfe den Bruch und die Kinderzahl (0 bis ' + data.group + ').';
  },
  gradeAnswer(data, a) {
    if (!validRatio(data, a)) return 0;
    const {sample, riders, group} = data;
    return bits(a.num * sample === riders * a.den, a.count !== null && a.count * sample === riders * group);
  }
};

const hours = ['twelve','one','two','three','four','five','six','seven','eight','nine','ten','eleven'];
const minutes = ['', 'five', 'ten', 'quarter', 'twenty', 'twenty-five', 'half'];
function english(m) {
  const hour = Math.floor(m / 60) % 12, minute = m % 60;
  if (!minute) return hours[hour] + " o’clock";
  if (minute <= 30) return minutes[minute / 5] + ' past ' + hours[hour];
  return minutes[(60 - minute) / 5] + ' to ' + hours[(hour + 1) % 12];
}
// Staging 28.12.2026 · first two terms per checked matching variant, in source order.
// Only the time expressions transfer. No gallery acceptance, sorting card or clock approval.
// Arrival is the API phrase. The departure and duration are generated locally.
const arrivals = [
  'twenty-five past two', 'five to seven',
  'ten past two', 'twenty to five',
  'quarter past eight', 'twenty-five past ten',
  'twenty past three', 'quarter to six',
  'half past one', 'twenty-five past five',
  'five to two', 'twenty past six',
  'ten past seven', 'half past nine',
  'quarter to three', 'twenty-five past eight',
  'twenty past eleven', 'five past six',
  'half past five', 'twenty to ten'
];
function validTime(a) {
  return shape(a, 'dial', 'h', 'm') && (a.dial === null || (integer(a.dial, 0, 719) && a.dial % 5 === 0))
    && (a.h === null || integer(a.h, 0, 1)) && (a.m === null || integer(a.m, 0, 119));
}
const uhr = {
  id: 'uhr', title: 'How long is the journey?', subject: 'Englisch', grade: 6,
  action: 'Englische Uhrzeiten an einer Zeigeruhr einstellen und die Fahrzeit bestimmen',
  transfer: 'Mathematik · Zeitabstände über den Stundenwechsel berechnen.',
  make(s) {
    const endText = arrivals[s], end = dialByText.get(endText);
    if (end === undefined) throw Error('Zeitangabe fehlt in der geprüften Auswahl');
    const duration = 65 + 5 * (s % 11), start = (end - duration + 720) % 720;
    const startText = english(start);
    return {
      prompt: 'The train leaves at ' + startText + ' and arrives at ' + endText +
        '. Stelle die Ankunft auf der Uhr ein. Wie lange dauert die Fahrt? Sie dauert weniger als zwei Stunden. Du darfst alles in Minuten angeben.',
      data: {startText, endText},
      solution: {dial: end, h: 1, m: duration - 60},
      alternative: {dial: end, h: 0, m: duration},
      wrong: {dial: start, h: 0, m: 0}, partial: {dial: end, h: 0, m: duration - 60}
    };
  },
  reviewReason(data, a) {
    return validTime(a) ? '' : 'Eingabe ungültig. Prüfe die Uhr, die Stunden (0 oder 1) und die Minuten (0 bis 119).';
  },
  gradeAnswer({startText, endText}, a) {
    if (!validTime(a)) return 0;
    const start = dialByText.get(startText), end = dialByText.get(endText);
    if (start === undefined || end === undefined) return 0;
    return bits(a.dial === end, (a.h ?? 0) * 60 + (a.m ?? 0) === (end - start + 720) % 720);
  }
};
const dialByText = new Map(Array.from({length: 144}, (_, i) => [english(5 * i), 5 * i]));

// Constrained synonym lists for a written laboratory exercise, not speech assessment.
const scenes = [
  ['r31', 'bank', 'We sat on the bank.', 'The river flowed past our feet.', 'We stayed for ten minutes.', 'Ufer|Flussufer|Böschung|Uferböschung'],
  ['r83', 'bank', 'I visited the bank.', 'I needed to put money into my account.', 'My sister joined me.', 'Bank|Geldinstitut|Kreditinstitut|Bankfiliale|Geldhaus'],
  ['r24', 'coach', 'Our coach was late.', 'It had fifty seats and a luggage compartment.', 'It was a warm afternoon.', 'Reisebus|Bus|Fernbus|Omnibus'],
  ['r48', 'coach', 'We met our coach.', 'She trains our football team.', 'We met on Tuesday.', 'Trainerin|Fußballtrainerin|Coach|Trainer'],
  ['r61', 'flat', 'We rented a flat.', 'It has two bedrooms and a kitchen.', 'It was April.', 'Wohnung|Apartment|Appartement|Ferienwohnung'],
  ['r52', 'flat', 'The land was flat.', 'There were no hills or slopes.', 'We were in France.', 'flach|eben|platt|waagerecht'],
  ['r72', 'light', 'The bag was light.', 'It weighed only a few grams.', 'It was new.', 'leicht|sehr leicht|nicht schwer|federleicht'],
  ['r41', 'light', 'The light was gone.', 'We could not see anything in the dark.', 'We were all together.', 'Licht|Beleuchtung|Helligkeit'],
  ['r32', 'train', 'We caught the train.', 'We climbed into the last railway carriage.', 'We were in London.', 'Zug|Bahn|Eisenbahn'],
  ['r63', 'train', 'We train every day.', 'We practise football skills for a match.', 'We are on holiday.', 'trainieren|üben|wir trainieren|wir üben'],
  ['r18', 'book', 'We need to book early.', 'We want to reserve two hotel rooms.', 'We arrive in July.', 'buchen|reservieren|vorbestellen'],
  ['r29', 'book', 'I bought a book.', 'I read the first chapter on the bus.', 'It cost ten pounds.', 'Buch|Lesebuch|Band'],
  ['r30', 'right', 'Go right.', 'Take the turning opposite the one on your left.', 'My cousin was there.', 'rechts|nach rechts|rechts abbiegen'],
  ['r50', 'right', 'Your answer was right.', 'You made no mistake.', 'We were in class.', 'richtig|korrekt|zutreffend|fehlerfrei'],
  ['r60', 'change', 'I got some change.', 'The cashier gave me two coins back.', 'We left at noon.', 'Wechselgeld|Rückgeld|Kleingeld|Restgeld'],
  ['r66', 'change', 'We must change here.', 'We need a different bus to get home.', 'It was Wednesday.', 'umsteigen|wechseln|den Bus wechseln|Bus wechseln'],
  ['r55', 'park', 'We can park here.', 'There is a free space for our car.', 'It is Saturday.', 'parken|einparken|das Auto abstellen|abstellen'],
  ['r21', 'park', 'I walked through the park.', 'I saw trees, lawns and a playground.', 'It was late.', 'Park|Grünanlage|Parkanlage|Stadtpark'],
  ['r25', 'match', 'We watched a match.', 'The final score was two nil.', 'We were in Scotland.', 'Spiel|Partie|Wettkampf|Match|Begegnung'],
  ['r93', 'match', 'I used a match.', 'I struck it to light a candle.', 'We were in Wales.', 'Streichholz|Zündholz']
];
function normalize(s) {
  return s.trim().normalize('NFC').toLowerCase().replace(/^((der|die|das|ein|eine|einen|einem|den|dem|zu) +)/, '')
    .replace(/[.!?]+$/, '').replace(/\s+/g,' ').replaceAll('ß','ss')
    .replaceAll('ä','ae').replaceAll('ö','oe').replaceAll('ü','ue');
}
const bySceneId = new Map(scenes.map(scene => [scene[0], scene]));
function written(a) {
  return shape(a, 'text', 'clue') && typeof a.text === 'string' && a.text.length <= 64
    && (a.clue === null || integer(a.clue, 0, 1));
}
function known(scene, text) {
  return scene[5].split('|').map(normalize).includes(normalize(text));
}
// Both cue positions occur five times for odd and five times for even variant numbers.
const cuePositions = [0,1,1,0,1,1,0,0,0,1, 0,1,0,0,1,0,1,1,1,0];
const reise = {
  id: 'reise', title: 'Ein Wort auf Reisen', subject: 'Englisch', grade: 7,
  action: 'Eine passende Übersetzung schreiben und mit einem zweiten Satz belegen',
  transfer: 'Deutsch · Mehrdeutige Wörter durch den Kontext unterscheiden. Schriftlich, ohne Sprachaufnahme.',
  make(s) {
    const [sceneId, word, target, key, filler, list] = scenes[s];
    const clue = cuePositions[s], sentences = clue === 0 ? [key, filler] : [filler, key];
    const [first, second] = list.split('|');
    return {
      prompt: '„' + target + '“ Was bedeutet „' + word + '“ hier auf Deutsch? Schreibe ein passendes Wort oder eine kurze Wendung. Wähle den Satz, der die Bedeutung am besten belegt.',
      data: {sceneId, word, target, sentences},
      solution: {text: first, clue}, alternative: {text: second, clue},
      wrong: {text: 'Regenbogen', clue: 1 - clue}, partial: {text: first, clue: 1 - clue}
    };
  },
  gradeAnswer({sceneId, sentences}, a) {
    const scene = bySceneId.get(sceneId);
    if (!scene || !written(a) || !Array.isArray(sentences)) return 0;
    return bits(known(scene, a.text), sentences[a.clue] === scene[3]);
  },
  reviewReason({sceneId, target, word, sentences}, a) {
    const scene = bySceneId.get(sceneId);
    if (!scene || word !== scene[1] || target !== scene[2] || !Array.isArray(sentences)
      || sentences.length !== 2 || !sentences.includes(scene[3]) || !sentences.includes(scene[4])) {
      return 'Der Kontext wurde geändert. Bitte Übersetzung und Beleg neu prüfen.';
    }
    return written(a) && a.text.trim() && !known(scene, a.text)
      ? 'Weitere Übersetzung möglich. Bitte die Bedeutung im Satzzusammenhang prüfen.' : '';
  }
};

const models = [weg, schnitt, bezug, uhr, reise].map(model => ({
  ...model,
  make(seed) {
    if (!integer(seed, 0, 19)) throw RangeError('Variante 0 bis 19 wählen');
    return model.make(seed);
  }
}));

return models;})();
const proof=(()=>{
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

const models = [plural,temperature,limit,cards,switches];

return models;})();
const spaceUI=(()=>{
// Public players only. Never import the server-side model or its examples here.
const ink='#16323c', teal='#09675e', grey='#a6bab9', amber='#b95117';
function node(tag,parent,text='',props={}) {
  const item=document.createElement(tag);
  item.textContent=text;
  Object.assign(item,props);
  parent.append(item);
  return item;
}
function vector(tag,parent,attrs={}) {
  const item=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const [k,v] of Object.entries(attrs)) item.setAttribute(k,v);
  parent.append(item);
  return item;
}
function setText(el,txt){ el.textContent=txt; }
function button(root,txt,fn){
  const b=node('button',root,txt,{type:'button'});
  b.addEventListener('click',fn);
  return b;
}
function host(root) {
  root.replaceChildren();
  const r=node('div',root,'',{className:'gc-raum'});
  node('style',r,[
    '.gc-raum{color:'+ink+';display:grid;gap:14px;min-width:0;line-height:1.45;overflow-wrap:anywhere}',
    '.gc-raum *{box-sizing:border-box;min-width:0}',
    '.gc-raum .gc-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}',
    '.gc-raum .gc-group{display:grid;gap:8px;align-content:start;padding:12px;background:#f3f8f8;border-radius:12px}',
    '.gc-raum .gc-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(204px,100%),1fr));gap:12px}',
    '.gc-raum .gc-row button,.gc-raum .gc-group button{padding:9px 13px;border:1px solid #92adaf;border-radius:10px;background:white;color:'+teal+';min-height:44px;font:inherit;font-weight:600;cursor:pointer;line-height:1.35;white-space:normal;height:auto;width:auto}',
    '.gc-raum button[aria-pressed=true]{background:'+teal+';color:white}',
    '.gc-raum button[aria-pressed=true]:before{content:"✓ "}',
    '.gc-raum button:disabled{opacity:.55;cursor:default}',
    '.gc-raum label{display:grid;gap:4px;font-weight:600;max-width:100%}',
    '.gc-raum input{font:inherit;color:'+ink+';font-size:max(16px,1em);width:100%;height:44px;border:1px solid #799496;background:white;padding:7px;border-radius:8px;margin:0}',
    '.gc-raum input[type=range]{accent-color:'+teal+';height:44px;cursor:pointer;background:transparent;padding:0;border:none}',
    '.gc-raum input[type=number]{max-width:8em}',
    '.gc-raum :focus-visible{outline:3px solid #a04312;outline-offset:3px}',
    '.gc-raum svg{display:block;width:100%;height:auto;margin:auto;user-select:none}',
    '.gc-raum output{font-variant-numeric:tabular-nums;font-weight:650;color:'+teal+';background:none;padding:0}'
  ].join(''));
  return r;
}
const row=r=>node('div',r,'',{className:'gc-row'});
const group=r=>node('div',r,'',{className:'gc-group'});
const grid=r=>node('div',r,'',{className:'gc-grid'});
const limit=(v,min,max)=>Math.min(max,Math.max(min,v));
function input(parent,txt,type,value,min,max,handle) {
  const lab=node('label',parent,txt);
  const el=node('input',lab,'',{type,value:value??''});
  if(type!=='text')Object.assign(el,{min,max,step:1});
  else el.maxLength=64;
  el.addEventListener('input',()=>handle(type==='text'?el.value:el.value===''?null:Number(el.value)));
  return el;
}
function figure(parent,size,label,max) {
  const el=vector('svg',parent,{viewBox:'0 0 '+size,role:'img','aria-label':label});
  el.style.maxWidth=max+'px';
  return el;
}

function weg(root,d,change,initial) {
  const r=host(root), wrapper=grid(r);
  const plane=figure(wrapper,'304 304','Koordinatenfeld. Nach rechts steigt x, nach oben steigt y.',340);
  plane.style.touchAction='none';
  const X=x=>28+x*32,Y=y=>274-y*32;
  for(let i=0;i<9;i++){
    vector('path',plane,{d:'M'+X(i)+' 18V274M28 '+Y(i)+'H284',stroke:grey,fill:'none'});
    for(const [x,y] of [[X(i),294],[12,Y(i)+4]]) setText(vector('text',plane,{x,y,'text-anchor':'middle',fill:ink,'font-size':12}),String(i));
  }
  const route=vector('polyline',plane,{fill:'none','stroke-width':5,stroke:teal,'stroke-linejoin':'round'});
  for(const [label,[x,y],color] of [['A',d.start,ink],['B',d.target,amber]]){
    vector('circle',plane,{cx:X(x),cy:Y(y),r:12,fill:color});
    setText(vector('text',plane,{x:X(x),y:Y(y)+5,'text-anchor':'middle',fill:'white','font-size':14}),label);
  }
  const marker=vector('circle',plane,{r:15,fill:'none',stroke:teal,'stroke-width':3});
  const controls=group(wrapper);
  node('strong',controls,'x nach rechts · y nach oben');
  const status=node('output',controls);
  const arrows=row(controls);
  let steps=Array.isArray(initial)?structuredClone(initial):[];
  let pos, origin;
  const axis=([x])=>x===0?1:0;
  function paint(emit=true) {
    pos=[...d.start];
    const points=[[X(pos[0]),Y(pos[1])]];
    for(const [dx,dy] of steps){pos[0]+=dx;pos[1]+=dy;points.push([X(pos[0]),Y(pos[1])]);}
    route.setAttribute('points',points.map(p=>p.join(',')).join(' '));
    marker.setAttribute('cx',X(pos[0]));marker.setAttribute('cy',Y(pos[1]));
    status.textContent='Position ('+pos.join(' | ')+') · '+steps.length+' von 2 Teilwegen';
    undo.disabled=!steps.length;
    arrows.querySelectorAll('button').forEach((btn,i)=>{
      const ax=i<2?0:1;
      btn.disabled=(steps.length===2&&ax!==axis(steps[1]))||pos[ax]===(i%2?8:0);
    });
    if(emit)change(structuredClone(steps));
  }
  function move(ax,amount) {
    const delta=limit(pos[ax]+amount,0,8)-pos[ax];
    if(!delta)return;
    const previous=steps.at(-1);
    if(previous&&axis(previous)===ax) {
      previous[ax]+=delta;
      if(!previous[ax])steps.pop();
    } else if(steps.length<2) steps.push(ax?[0,delta]:[delta,0]);
    else return;
    paint();
  }
  ['←','→','↓','↑'].forEach((t,i)=>{
    const b=button(arrows,t,()=>move(i<2?0:1,i%2?1:-1));
    b.setAttribute('aria-label','Ein Feld nach '+['links','rechts','unten','oben'][i]);
    b.style.minWidth='44px';
  });
  const undo=button(row(controls),'Letzten Teilweg löschen',()=>{steps.pop();paint()});
  plane.setAttribute('tabindex','0');
  plane.setAttribute('aria-keyshortcuts','ArrowLeft ArrowRight ArrowDown ArrowUp');
  plane.addEventListener('keydown',e=>{
    const i=['ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].indexOf(e.key);
    if(i===-1)return;
    e.preventDefault();
    move(i<2?0:1,i%2?1:-1);
  });
  plane.addEventListener('pointerdown',e=>{
    if(!e.isPrimary)return;
    plane.setPointerCapture(e.pointerId);
    origin=[e.clientX,e.clientY];
  });
  plane.addEventListener('pointercancel',()=>{origin=null});
  plane.addEventListener('pointerup',e=>{
    if(!origin||!e.isPrimary)return;
    const dx=e.clientX-origin[0],dy=origin[1]-e.clientY;
    origin=null;
    const ax=Math.abs(dx)>=Math.abs(dy)?0:1;
    move(ax,Math.round((ax?dy:dx)*304/(32*plane.getBoundingClientRect().width)));
  });
  paint(false);
}

function schnitt(root,d,change,initial){
  const r=host(root), values=Array.isArray(initial)?initial.slice():[0,0];
  ['A','B'].forEach((name,i)=>{
    const g=group(r), title=node('output',g);
    const strip=figure(g,'404 44','Streifen '+name+' mit 20 Feldern',560);
    const cells=Array.from({length:20},(_,k)=>vector('rect',strip,{x:k*20+3,y:3,width:18,height:38,rx:2,stroke:grey}));
    const cut=vector('path',strip,{d:'M2 0V44',stroke:ink,'stroke-width':3});
    function render(n){
      values[i]=n;
      title.textContent='Streifen '+name+' · '+n+' Felder links · '+(20-n)+' rechts';
      cut.setAttribute('transform','translate('+(20*n)+' 0)');
      cells.forEach((rect,k)=>rect.setAttribute('fill',k<n?(i?amber:teal):'white'));
    }
    input(g,'Schnittkante '+name,'range',values[i],0,20,n=>{render(n);change(values.slice())});
    render(values[i]);
  });
}

function bezug(root,d,change,initial){
  const r=host(root), a={num:0,den:4,count:null,...initial};
  const cards=grid(r),left=group(cards),right=group(cards);
  node('strong',left,'Mein Bruch');
  const visual=figure(left,'240 40','Bruchstreifen',400);
  const indicator=node('output',left);
  function paint(){
    indicator.textContent=a.num+' von '+a.den+' gleich großen Teilen';
    visual.replaceChildren();
    for(let i=0;i<a.den;i++)vector('rect',visual,{x:240*i/a.den+1,y:2,width:240/a.den-2,height:36,rx:2,fill:i<a.num?teal:'white',stroke:grey});
  }
  const den=input(left,'Teile insgesamt','range',a.den,1,16,n=>{
    a.den=n; a.num=Math.min(a.num,n);num.max=n;num.value=a.num;paint();change({...a});
  });
  const num=input(left,'Farbige Teile','range',a.num,0,den.value,n=>{a.num=n;paint();change({...a})});
  node('strong',right,'Zweite Gruppe · '+d.group+' Kinder');
  const groupView=figure(right,'240 120','Kinder der zweiten Gruppe',280);
  function paintGroup(){
    groupView.replaceChildren();
    for(let i=0;i<d.group;i++)vector('circle',groupView,{cx:8+16*(i%15),cy:10+18*Math.floor(i/15),r:6,fill:i<a.count?teal:'white',stroke:grey});
  }
  input(right,'Davon mit dem Rad','number',a.count,0,d.group,n=>{a.count=n;paintGroup();change({...a})});
  paint();paintGroup();
}

function uhr(root,d,change,initial) {
  const r=host(root), wrapper=grid(r);
  const a={dial:null,h:null,m:null,...initial};
  const face=figure(wrapper,'240 240','Ankunftsuhr mit gekoppelten Zeigern',275);
  face.style.touchAction='none';
  vector('circle',face,{cx:120,cy:120,r:116,fill:'#f3f8f8',stroke:grey,'stroke-width':2});
  for(let i=0;i<60;i++){
    const angle=Math.PI*i/30, major=i%5===0;
    const x=n=>120+Math.sin(angle)*n,y=n=>120-Math.cos(angle)*n;
    vector('line',face,{x1:x(major?98:105),y1:y(major?98:105),x2:x(110),y2:y(110),stroke:major?ink:grey,'stroke-width':major?2:1});
    if(major)setText(vector('text',face,{x:x(84),y:y(84)+5,fill:ink,'text-anchor':'middle','font-size':16}),i/5||12);
  }
  const short=vector('line',face,{x1:120,y1:120,x2:120,y2:63,stroke:ink,'stroke-width':8,'stroke-linecap':'round'});
  const long=vector('line',face,{x1:120,y1:120,x2:120,y2:39,stroke:teal,'stroke-width':5,'stroke-linecap':'round'});
  vector('circle',face,{cx:120,cy:120,r:5,fill:ink});
  const g=group(wrapper);
  const output=node('output',g);
  function paint() {
    const m=a.dial??0;
    short.setAttribute('transform','rotate('+(m/2)+' 120 120)');
    long.setAttribute('transform','rotate('+(m*6)+' 120 120)');
    output.textContent=a.dial===null?'Ankunft noch offen':'Ankunft · '+(Math.floor(m/60)||12)+' Uhr '+String(m%60).padStart(2,'0');
  }
  const update=delta=>{a.dial=((a.dial??0)+delta+720)%720;paint();change({...a})};
  node('span',g,'Ziehe den langen Zeiger oder nutze die Tasten.');
  const hrs=row(g),mins=row(g);
  button(hrs,'− 1 Std.',()=>update(-60));
  button(hrs,'+ 1 Std.',()=>update(60));
  button(mins,'− 5 Min.',()=>update(-5));
  button(mins,'+ 5 Min.',()=>update(5));
  button(row(g),'Auf 12 Uhr stellen',()=>{a.dial=0;update(0)});
  let active=null;
  function drag(e,start=false){
    if(e.pointerId!==active)return;
    const b=face.getBoundingClientRect(),dx=e.clientX-b.left-b.width/2,dy=e.clientY-b.top-b.height/2;
    if(Math.hypot(dx,dy)<b.width/6)return;
    const target=Math.round(Math.atan2(dx,-dy)*6/Math.PI)*5;
    const minute=(a.dial??0)%60;
    const diff=start?(target+60)%60-minute:(target-minute+90)%60-30;
    if(diff||a.dial===null)update(diff);
  }
  face.addEventListener('pointerdown',e=>{if(e.isPrimary){active=e.pointerId;face.setPointerCapture(active);drag(e,true)}});
  face.addEventListener('pointermove',drag);
  face.addEventListener('lostpointercapture',()=>{active=null});
  node('strong',r,'Fahrzeit');
  const duration=row(r);
  input(duration,'Stunden','number',a.h,0,1,v=>{a.h=v;change({...a})});
  input(duration,'Minuten','number',a.m,0,119,v=>{a.m=v;change({...a})});
  paint();
}

function reise(root,d,change,initial){
  const r=host(root), a={text:'',clue:null,...initial};
  input(r,'Meine Übersetzung für „'+d.word+'“','text',a.text,0,0,v=>{a.text=v;change({...a})});
  const box=group(r);
  node('strong',box,'Welcher Satz hilft dir am meisten?');
  const controls=d.sentences.map((s,i)=>{
    const b=button(box,s,()=>{
      a.clue=a.clue===i?null:i;
      paint();change({...a});
    });
    b.lang='en';
    b.style.textAlign='left';
    return b;
  });
  const result=node('output',box);
  function paint(){
    controls.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===a.clue)));
    result.textContent=a.clue===null?'Noch kein Beleg gewählt':'Beleg '+(a.clue+1)+' gewählt';
  }
  paint();
}
const mounts={weg,schnitt,bezug,uhr,reise};

return mounts;})();
const proofUI=(()=>{
// Only the public task data and the learner's own input belong in this module.
const css = `
.gc-probe {--ink:#16323c;--sea:#09675e;--mist:#e8f6f1;--edge:#b4c9c7;display:grid;min-width:0;gap:14px;color:var(--ink);line-height:1.45;overflow-wrap:anywhere}
.gc-probe * {box-sizing:border-box;min-width:0}
.gc-probe .gp-row,.gc-probe .gp-sentence {display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.gc-probe .gp-sentence {font-size:1.08rem}
.gc-probe .gp-grid {display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,190px),1fr));gap:12px}
.gc-probe .gp-box {display:grid;align-content:start;gap:10px;padding:14px;border:1px solid var(--edge);background:#fff;border-radius:14px}
.gc-probe .gp-subject {color:#553b80;background:#f3eefc;border-radius:7px;padding:5px 8px;font-weight:650}
.gc-probe .gp-verb {color:var(--sea);background:var(--mist);border-radius:7px;padding:5px 8px;font-weight:700}
.gc-probe .gp-note {color:#46616b;font-size:.92em}
.gc-probe button,.gc-probe input {font:inherit;color:var(--ink);font-weight:550;min-height:44px;background:white;border-radius:10px;border:1px solid #728e93;box-shadow:none;padding:8px 11px;max-width:100%;margin:0}
.gc-probe label {display:grid;gap:5px;font-weight:600}
.gc-probe input {width:100%;font-weight:450}
.gc-probe input[type=range] {padding:0;accent-color:var(--sea);cursor:pointer}
.gc-probe button {cursor:pointer;white-space:normal;line-height:1.25;touch-action:manipulation}
.gc-probe button:hover:not(:disabled) {border-color:var(--sea);outline:1px solid var(--sea)}
.gc-probe button[aria-pressed=true],.gc-probe .gp-next {background:var(--sea);border-color:var(--sea);color:white}
.gc-probe button[aria-pressed=true]:before {content:'✓ ';font-size:.92em}
.gc-probe button:disabled {background:#ebf0f1;border-color:#bac8cb;color:#546a75;cursor:default}
.gc-probe :is(button,input):focus-visible {outline:3px solid #0758ad;outline-offset:3px}
.gc-probe .gp-value {font-weight:700;font-size:1.25em;line-height:1.4;font-variant-numeric:tabular-nums}
.gc-probe .gp-choices {display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,66px),1fr));gap:7px}
.gc-probe .gp-choices button {padding:6px;min-height:55px;font-weight:700}
.gc-probe .gp-lamps {display:flex;flex-wrap:wrap;gap:8px}
.gc-probe .gp-lamps > * {display:flex;align-items:center;justify-content:center;min-height:44px;min-width:44px;border-radius:50%;border:1px solid #738d91;font-weight:650;padding:5px}
.gc-probe .gp-lamps > .gp-on {background:#ffe3a2;color:#553b0c;border:2px solid #936818}
.gc-probe .gp-even > * {flex:1}
.gc-probe .gp-spread {display:flex;justify-content:space-between;font-size:.87em;color:#46616b;gap:5px}
`;

function node(tag,text,cls) {
  const x = document.createElement(tag);
  if(text !== null) x.textContent = text;
  if(cls) x.className = cls;
  return x;
}
function block(cls,...children) {
  const x=node('div',null,cls);
  x.append(...children);
  return x;
}
const row=(...children)=>block('gp-row',...children);
const box=(...children)=>block('gp-box',...children);
const grid=(...children)=>block('gp-grid',...children);
const even=(...children)=>block('gp-row gp-even',...children);
const note=x=>node('span',x,'gp-note');
const strong=x=>node('strong',x);
const value=x=>node('span',x,'gp-value');
const pressed=(button,active)=>button.setAttribute('aria-pressed',String(active));
function button(label,fn,cls) {
  const b=node('button',label,cls);
  b.type='button';
  b.addEventListener('click',fn);
  return b;
}
function field(name,initial,update) {
  const label=node('label',name);
  const x=node('input',null);
  x.value=initial;
  x.maxLength=60;
  x.spellcheck=false;
  x.autocomplete='off';
  x.addEventListener('input',()=>update(x.value));
  label.append(x);
  return {label,x};
}
function slider(label,min,max,start,change) {
  const x=node('input',null);
  Object.assign(x,{type:'range',min,max,step:1,value:start});
  x.setAttribute('aria-label',label);
  x.addEventListener('input',()=>change(Number(x.value)));
  return x;
}
function mount(render) {
  return (element,data,onChange,initial=null)=>{
    const root=block('gc-probe');
    element.replaceChildren(node('style',css),root);
    render(root,data,a=>onChange(structuredClone(a)),initial && structuredClone(initial));
  };
}

function plural(root,{words,start},send,initial) {
  let a=initial || {pick:null,subject:'',form:''};
  const noun=words.slice(start,start+2).join(' ');
  function predict() {
    const next=button('Mit dem Plural vergleichen',()=>{send(a);compare(true)},'gp-next');
    const line=block('gp-sentence');
    const wordButtons=[];
    words.forEach((word,index)=>{
      if(index===start) return line.append(node('span',noun,'gp-subject'));
      if(index===start+1) return;
      const b=button(word,()=>{
        a.pick=index;
        wordButtons.forEach(x=>pressed(x,x===b));
        next.disabled=false;
      });
      pressed(b,index===a.pick);
      wordButtons.push(b);
      line.append(b);
    });
    next.disabled=!Number.isInteger(a.pick);
    root.replaceChildren(box(strong('1 · Deine Vorhersage'),line),row(next));
  }
  function compare(focus) {
    const changed=block('gp-sentence'), original=block('gp-sentence');
    const subject=field('Subjekt mit Artikel',a.subject,text=>{a.subject=text;update()});
    const form=field('Verb im Plural',a.form,text=>{a.form=text;update()});
    function fill(line,newSentence) {
      line.replaceChildren();
      words.forEach((w,i)=>{
        if(i===start+1) return;
        const text=i===start ? (newSentence?a.subject||'…':noun) :
          i===a.pick ? (newSentence?a.form||'…':w) : w;
        line.append(node('span',text,i===start?'gp-subject':i===a.pick?'gp-verb':''));
      });
      line.append('.');
    }
    function update(){fill(changed,true); send(a)}
    fill(original,false); fill(changed,true);
    const back=button('Wort neu wählen',()=>{
      a={pick:null,subject:'',form:''};
      send(null);predict();root.querySelector('button').focus();
    });
    root.replaceChildren(box(strong('1 · Deine Vorhersage'),original),
      box(strong('2 · Dein Vergleich'),grid(subject.label,form.label),changed,
        note('Die Markierung zeigt deine Wahl. Die Großschreibung wird hier nicht bewertet.')),row(back));
    if(focus) subject.x.focus();
  }
  if(Number.isInteger(a.pick)) compare(false); else predict();
}

function temperature(root,d,send,initial) {
  let a=initial || {first:null,mid:null,end:null};
  const signed=n=>n>0?'+'+n:String(n).replace('-','−');
  const changes=d.changes.map(c=>signed(c)+' °C');
  const steps=grid();
  const options=changes.map((change,i)=>button(change,()=>{
    if(a.first===i)return;
    a={first:i,mid:null,end:null};
    send(a);draw();
  }));
  function stage(key,step,delta) {
    const display=value('');
    const from = step===1 ? d.start : a.mid;
    const bar=slider('Temperatur nach Schritt '+step,-18,18,a[key]??from??0,n=>set(n));
    const set=n=>{
      a[key]=n;bar.value=String(n);
      // A new starting value is visual context, never a submitted answer.
      if(key==='mid' && a.end===null) steps.querySelectorAll('input')[1].value=String(n);
      show();send(a);
    };
    const show=()=>{
      display.textContent=a[key]===null?'Noch offen':signed(a[key])+' °C';
      bar.setAttribute('aria-valuetext',display.textContent);
    };
    show();
    const down=button('−1 °C',()=>set(Math.max(-18,Number(bar.value)-1)));
    const up=button('+1 °C',()=>set(Math.min(18,Number(bar.value)+1)));
    return box(strong('Schritt '+step+' · '+delta),display,bar,
      block('gp-spread','−18','0','+18'),even(down,up));
  }
  function draw(){
    options.forEach((b,i)=>pressed(b,i===a.first));
    if(Number.isInteger(a.first)) steps.replaceChildren(stage('mid',1,changes[a.first]),stage('end',2,changes[1-a.first]));
  }
  root.append(value('Start bei '+signed(d.start)+' °C'),box(strong('Welche Änderung zuerst?'),even(...options)),steps);
  draw();
}

function limit(root,d,send,initial) {
  const a=initial || [{value:0,rule:''},{value:0,rule:''}];
  const labels=['A','B'];
  root.append(grid(...labels.map((l,i)=>box(strong('Regel '+l),value('ab '+d.limits[i]+' Punkten')))));
  root.append(grid(...a.map((answer,i)=>{
    const display=value('');
    const bar=slider('Punktzahl für Beispiel '+(i+1),0,d.max,answer.value,n=>{answer.value=n;show();send(a)});
    function show(){display.textContent=answer.value+' Punkte'}
    show();
    const choices=labels.map(l=>button(l,()=>{
      answer.rule=answer.rule===l?'':l;
      mark();send(a);
    }));
    choices.forEach((b,k)=>b.setAttribute('aria-label','Beispiel '+(i+1)+' · Nur Regel '+labels[k]));
    function mark(){choices.forEach((b,i)=>pressed(b,labels[i]===answer.rule))}
    mark();
    return box(strong('Beispiel '+(i+1)),display,bar,block('gp-spread','0',String(d.max)),note('Nur diese Regel passt'),even(...choices));
  })));
}

function cards(root,d,send,initial) {
  const a=initial || {row:Array(d.count).fill(0),subtotal:null};
  const tally=note('');
  const buttons=a.row.map((_,i)=>button('',()=>{a.row[i]=1-a.row[i];paint();send(a)}));
  function paint() {
    buttons.forEach((b,i)=>{
      const label=(a.row[i]?d.high:d.low)+' €';
      b.textContent=label;
      b.setAttribute('aria-label','Karte '+(i+1)+', '+label+' wechseln');
      pressed(b,Boolean(a.row[i]));
    });
    const high=a.row.filter(Boolean).length;
    tally.textContent=(d.count-high)+' günstig · '+high+' teuer';
  }
  paint();
  const sum=field('Wert der teureren Karten zusammen in €',a.subtotal??'',s=>{
    a.subtotal=/^\d{1,3}$/.test(s)?Number(s):null;
    sum.x.setCustomValidity(!s||a.subtotal!==null?'':'Bitte eine ganze Zahl eingeben.');
    send(a);
  });
  sum.x.inputMode='numeric';sum.x.maxLength=3;
  root.append(box(value(d.count+' Karten · Ziel '+d.total+' €'),note('Antippen wechselt zwischen '+d.low+' € und '+d.high+' €.'),
    block('gp-choices',...buttons),tally),sum.label);
}

function switches(root,d,send,initial) {
  const a=initial || {lit:[],twice:[]};
  const lamps=Array.from({length:6},(_,i)=>i+1);
  const start=lamps.map(i=>{
    const lit=d.start.includes(i);
    const lamp=node('span',(lit?'● ':'')+i,lit?'gp-on':'');
    lamp.setAttribute('aria-label','Lampe '+i+(lit?' leuchtet':' ist aus'));
    return lamp;
  });
  root.append(box(strong('Start · ● leuchtet'),block('gp-lamps',...start),
    grid(...d.buttons.map((set,i)=>note('Taste '+(i?'B':'A')+' schaltet '+set.join(', ')))),
    note('Jeder Druck wechselt bei den genannten Lampen zwischen an und aus.')));
  for(const [key,title] of [['lit','Am Ende an'],['twice','Zweimal umgeschaltet']]){
    root.append(box(strong(title),block('gp-lamps',...lamps.map(i=>{
      const b=button(String(i),()=>{
        if(a[key].includes(i)) a[key]=a[key].filter(n=>n!==i);
        else a[key].push(i);
        pressed(b,a[key].includes(i)); send(a);
      });
      b.setAttribute('aria-label',title+' · Lampe '+i);
      pressed(b,a[key].includes(i));
      return b;
    }))));
  }
}
const mounts={plural:mount(plural),temperatur:mount(temperature),gegenbeispiel:mount(limit),
  wertkarten:mount(cards),schaltplan:mount(switches)};

return mounts;})();
const monitor=()=>({reports:[{"id":"weg","passed":20,"total":20,"issues":[],"signature":"43d94117a531b0e99ed74bfe4362955b4d207d737cccd06524ae181f797ee4d6","solved":20},{"id":"schnitt","passed":20,"total":20,"issues":[],"signature":"044e4342f9df2bc2c0346090acf84b24c57618caef0065c5795648c7f270db34","solved":20},{"id":"bezug","passed":20,"total":20,"issues":[],"signature":"3ea1c82f31acd905c8da50644a9c5647dfd3bc2edbe74b6a4c8e90d5b8754ced","solved":20},{"id":"uhr","passed":20,"total":20,"issues":[],"signature":"e4c8ed14013310b3b194eebc711f1b6bc7f03eca5d7b01b1c387f3cf78914e6d","solved":20},{"id":"reise","passed":20,"total":20,"issues":[],"signature":"b6c65b295e2c2a52c71d8039a38eaf82966c0a82538871408d0fcb380eab6b06","solved":20},{"id":"plural","passed":20,"total":20,"issues":[],"signature":"69c816f5da67369be2a5175bde2b3fcfabd3ec923321cabebd855a60cc8f1535","solved":20},{"id":"temperatur","passed":20,"total":20,"issues":[],"signature":"fdc425bfde6b783036f102d479714a67ea9994433b63fea6340bd15aca48b36f","solved":20},{"id":"gegenbeispiel","passed":20,"total":20,"issues":[],"signature":"6c32ff98a603511a0178146f3fe88983a560b63388952f536254ad4807ef8ec0","solved":20},{"id":"wertkarten","passed":20,"total":20,"issues":[],"signature":"b2f25c7aed0d104ced0a5200be1727c7cb3c658801d00b991d660422b45fe579","solved":20},{"id":"schaltplan","passed":20,"total":20,"issues":[],"signature":"ed04b6f7b5c6bd246ad89f71d04957ac446933d87adc4946b3ace27b6f33250e","solved":20}]});
// Private authoring preview only. Never accept model code, data, rubrics, or point values from the client.



const catalog = [...space,...proof];
const byId = new Map(catalog.map(m=>[m.id,m]));
let cached;
function requireValue(test) { if (!test) throw new Error('Ungültiger oder überholter Laborauftrag.'); }
function fields(obj, names) {
  requireValue(obj && Object.getPrototypeOf(obj)===Object.prototype &&
    Object.keys(obj).length===names.length && names.every(k=>Object.hasOwn(obj,k)));
}
function source(id, seed) {
  if(id==='plural' && seed>=10) return 'Ausflug ans Meer · Satz aus dem API-Lauf. Die Pluralprobe wurde ergänzt.';
  if(id==='uhr') return 'England · Die Uhrzeit stammt aus einer bestandenen Zuordnung. Die neue Zeigeruhr wird gesondert geprüft.';
  if(id==='weg' && seed>=10) return 'Forschungstag im Wald · Koordinaten aus der API. Der zweite Weg kam im Labor hinzu.';
  return 'Lokale Variante des ursprünglichen Oskar-Entwurfs.';
}
function execute(request) {
  requireValue(request && typeof request.op==='string');
  const op=request.op;
  if(op==='list'||op==='check') fields(request,['op']);
  else {
    requireValue(op==='open'||op==='score');
    fields(request,['op','id','seed',...(op==='score'?['revision','answer']:[])]);
    requireValue(byId.has(request.id) && Number.isInteger(request.seed) && request.seed>=0 && request.seed<20);
  }
  if(op==='check'||!cached) cached=monitor(catalog);
  if(op==='check') return structuredClone(cached);
  if(op==='list') return catalog.map(({id,title,subject,grade,action,transfer})=>({id,title,subject,grade,action,transfer}));
  const {id,seed}=request;
  const report=cached.reports.find(r=>r.id===id);
  requireValue(report && !report.issues.some(x=>x.seed===seed));
  const revision=report.signature;
  const model=byId.get(id);
  const {prompt,data}=model.make(seed);
  if(op==='open') return {id,seed,prompt,data:structuredClone(data),revision,source:source(id,seed)};
  const answer=request.answer;
  requireValue(request.revision===revision && answer!==undefined && new TextEncoder().encode(JSON.stringify(answer)).length<=4096);
  const manual=model.reviewReason?.(data,answer)||'';
  const points=model.gradeAnswer(data,answer);
  requireValue([0,1,2].includes(points));
  // An unrecognized translation requires a human decision.
  return {id,seed,revision,points:manual?null:points,manual,max:2};
}

const archive=[{"id":"M01-V05","title":"Stromkreis prüfen durch gezieltes Trennen","total":22,"passed":14,"decision":"Offen zurückgestellt","words":["Trenne zuerst genau eine Stelle.","Zu Beginn leuchten alle drei Lampen. 1 liegt im gemeinsamen Stück; danach teilen sich zwei Wege mit 2 und 3. Trenne genau eine Stelle und prüfe danach genau eine Lampe.","Stelle K2 trennen","Stelle K3 trennen","Stelle K1 trennen","Prüfe jetzt genau eine Lampe.","An der getrennten Stelle fällt 2 sofort aus. Mehr siehst du noch nicht sicher.","2 prüfen","3 prüfen","1 prüfen","An der getrennten Stelle fällt 3 sofort aus. Mehr siehst du noch nicht sicher.","An der getrennten Stelle fällt 1 sofort aus. Mehr siehst du noch nicht sicher.","Deute nun deine Trennung mit dieser Prüfung.","Prüfung: 2 ist aus.","Der getrennte Teil lag im gemeinsamen Weg.","Nur ein eigener Weg wurde abgetrennt.","Dafür reicht meine Prüfung noch nicht.","Prüfung: 3 ist an.","Prüfung: 1 ist an.","Prüfung: 2 ist an.","Prüfung: 3 ist aus.","Prüfung: 1 ist aus.","Fertig."],"rows":[[0,1,1,2,3,4],[5,6,4,7,8,9],[5,10,7,7,8,9],[5,11,10,7,8,9],[12,13,13,14,15,16],[12,17,16,14,15,16],[12,18,19,14,15,16],[12,19,22,14,15,16],[12,20,25,14,15,16],[12,18,28,14,15,16],[12,13,31,14,15,16],[12,20,34,14,15,16],[12,21,37,14,15,16],[22,13,0],[22,13,1],[22,13,0],[22,17,0],[22,17,2],[22,17,0],[22,18,0],[22,18,2],[22,18,0],[22,19,0],[22,19,2],[22,19,0],[22,20,0],[22,20,1],[22,20,0],[22,18,0],[22,18,2],[22,18,0],[22,13,1],[22,13,0],[22,13,0],[22,20,1],[22,20,0],[22,20,0],[22,21,1],[22,21,0],[22,21,0]]},{"id":"M02-V03","title":"Sichtfeld mit Sperre: Quelle durch Gegenprobe identifizieren","total":22,"passed":3,"decision":"Offen zurückgestellt","words":["Prüfe die Behauptung mit einer Sperre.","Muster: A→links+mitte, B→mitte+rechts, C→links+rechts. Start: Mitte zeigt Signal. Schließe erst genau ein Fenster.","Fenster links schließen","Fenster mitte schließen","Fenster rechts schließen","Wähle eine Prüfluke.","Geschlossen: links. Jetzt siehst du nur Teilbefund: rechts zeigt eine schwache Spur, mitte ist noch ungeprüft.","Prüfluke mitte öffnen","Prüfluke rechts öffnen","Geschlossen: mitte. Jetzt siehst du nur Teilbefund: links zeigt eine schwache Spur, rechts ist noch ungeprüft.","Prüfluke links öffnen","Geschlossen: rechts. Jetzt siehst du nur Teilbefund: mitte zeigt eine schwache Spur, links ist noch ungeprüft.","Wähle die Quelle.","Geschlossen: links. Neue Beobachtung an mitte: Signal. Die andere offene Luke bleibt schwach sichtbar. Welche Quelle erklärt den Start-Hinweis?","Quelle A","Quelle B","Quelle C","Geschlossen: links. Neue Beobachtung an rechts: kein Signal. Die andere offene Luke bleibt ungeprüft. Welche Quelle erklärt den Start-Hinweis?","Geschlossen: mitte. Neue Beobachtung an links: Signal. Die andere offene Luke bleibt ungeprüft. Welche Quelle erklärt den Start-Hinweis?","Geschlossen: mitte. Neue Beobachtung an rechts: kein Signal. Die andere offene Luke bleibt schwach sichtbar. Welche Quelle erklärt den Start-Hinweis?","Geschlossen: rechts. Neue Beobachtung an links: Signal. Die andere offene Luke bleibt schwach sichtbar. Welche Quelle erklärt den Start-Hinweis?","Geschlossen: rechts. Neue Beobachtung an mitte: Signal. Die andere offene Luke bleibt ungeprüft. Welche Quelle erklärt den Start-Hinweis?","Auftrag beendet.","Deine Entscheidung wurde geprüft."],"rows":[[0,1,1,2,3,4],[5,6,4,7,8],[5,9,6,10,8],[5,11,8,10,7],[12,13,10,14,15,16],[12,17,13,14,15,16],[12,18,16,14,15,16],[12,19,19,14,15,16],[12,20,22,14,15,16],[12,21,25,14,15,16],[22,23,2],[22,23,0],[22,23,0],[22,23,1],[22,23,0],[22,23,0],[22,23,1],[22,23,0],[22,23,0],[22,23,2],[22,23,0],[22,23,0],[22,23,1],[22,23,0],[22,23,0],[22,23,1],[22,23,0],[22,23,0]]},{"id":"M03-V03","title":"Zahlmaschine mit Schaltertest","total":22,"passed":0,"decision":"Offen zurückgestellt","words":["Schalte genau ein Modul ab, teste dann eine Zahl und entscheide.","Kandidaten: A: +4 dann ·2 oder B: ·5 dann +1.","erstes Modul ausschalten","zweites Modul ausschalten","Wähle jetzt eine Testzahl.","Kandidaten: A: +4 dann ·2 oder B: ·5 dann +1. Das erste Modul ist aus. Sichtbar bleibt nur: A wirkt wie ·2, B wirkt wie +1.","1","0","3","Kandidaten: A: +4 dann ·2 oder B: ·5 dann +1. Das zweite Modul ist aus. Sichtbar bleibt nur: A wirkt wie +4, B wirkt wie ·5.","Welche volle Regel passt zu diesem Befund?","Kandidaten: A: +4 dann ·2 oder B: ·5 dann +1. Erstes Modul aus. Testzahl 1 ergibt 2.","A: +4 dann ·2","B: ·5 dann +1","Kandidaten: A: +4 dann ·2 oder B: ·5 dann +1. Erstes Modul aus. Testzahl 0 ergibt 0.","Kandidaten: A: +4 dann ·2 oder B: ·5 dann +1. Erstes Modul aus. Testzahl 3 ergibt 6.","Kandidaten: A: +4 dann ·2 oder B: ·5 dann +1. Zweites Modul aus. Testzahl 1 ergibt 5.","Kandidaten: A: +4 dann ·2 oder B: ·5 dann +1. Zweites Modul aus. Testzahl 0 ergibt 4.","Kandidaten: A: +4 dann ·2 oder B: ·5 dann +1. Zweites Modul aus. Testzahl 3 ergibt 7.","Fertig.","Kandidaten: A: +4 dann ·2 oder B: ·5 dann +1. Testzahl 1 ergab 2.","Kandidaten: A: +4 dann ·2 oder B: ·5 dann +1. Testzahl 0 ergab 0.","Kandidaten: A: +4 dann ·2 oder B: ·5 dann +1. Testzahl 3 ergab 6.","Kandidaten: A: +4 dann ·2 oder B: ·5 dann +1. Testzahl 1 ergab 5.","Kandidaten: A: +4 dann ·2 oder B: ·5 dann +1. Testzahl 0 ergab 4.","Kandidaten: A: +4 dann ·2 oder B: ·5 dann +1. Testzahl 3 ergab 7."],"rows":[[0,1,1,2,3],[4,5,3,6,7,8],[4,9,6,6,7,8],[10,11,9,12,13],[10,14,11,12,13],[10,15,13,12,13],[10,16,15,12,13],[10,17,17,12,13],[10,18,19,12,13],[19,20,1],[19,20,0],[19,21,2],[19,21,0],[19,22,2],[19,22,0],[19,23,1],[19,23,0],[19,24,2],[19,24,0],[19,25,2],[19,25,0]]},{"id":"M04-V03","title":"Quellenkette mit Widerruf trennen","total":22,"passed":0,"decision":"Offen zurückgestellt","words":["Widerrufe genau einen Weitergabeschritt. Entscheide danach, ob die zwei Meldungen noch unabhängig belegt sind oder nur dieselbe Quelle doppelt zählen.","Zwei Meldungen melden: Probe startet heute. Das Schwarze Brett gibt beide weiter. Zusätzlich gibt es direkte Hinweise von Bibliothek.","Schwarzes Brett → Rechte Meldung zu „Probe startet heute“","Bibliothek → Linke Meldung zu „Probe startet heute“","Büro → Schwarzes Brett","Schwarzes Brett → Linke Meldung zu „Probe startet heute“","Bibliothek → Rechte Meldung zu „Probe startet heute“","Folgere aus der veränderten Kette.","Widerrufen: Schwarzes Brett → Rechte Meldung zu „Probe startet heute“. Übrig links: Büro / Bibliothek. Übrig rechts: Bibliothek.","Unabhängig belegt","Nur dieselbe Herkunft oder zu schwach","Widerrufen: Bibliothek → Linke Meldung zu „Probe startet heute“. Übrig links: Büro. Übrig rechts: Büro / Bibliothek.","Widerrufen: Büro → Schwarzes Brett. Übrig links: Bibliothek. Übrig rechts: Bibliothek.","Widerrufen: Schwarzes Brett → Linke Meldung zu „Probe startet heute“. Übrig links: Bibliothek. Übrig rechts: Büro / Bibliothek.","Widerrufen: Bibliothek → Rechte Meldung zu „Probe startet heute“. Übrig links: Büro / Bibliothek. Übrig rechts: Büro.","Abgeschlossen.","Übrig links: Büro / Bibliothek. Übrig rechts: Bibliothek.","Übrig links: Büro. Übrig rechts: Büro / Bibliothek.","Übrig links: Bibliothek. Übrig rechts: Bibliothek.","Übrig links: Bibliothek. Übrig rechts: Büro / Bibliothek.","Übrig links: Büro / Bibliothek. Übrig rechts: Büro."],"rows":[[0,1,1,2,3,4,5,6],[7,8,6,9,10],[7,11,8,9,10],[7,12,10,9,10],[7,13,12,9,10],[7,14,14,9,10],[15,16,0],[15,16,1],[15,17,2],[15,17,0],[15,18,0],[15,18,1],[15,19,0],[15,19,1],[15,20,0],[15,20,1]]},{"id":"M05-V03","title":"Salzprobe durch Verdünnen statt Ablesen","total":22,"passed":21,"decision":"Offen zurückgestellt","words":["Waehle ein Glas fuer die Wasserzugabe.","Glas A: 120 ml. Glas B: 140 ml. Zwei Deutungen sind offen: I gleiche Anfangskonzentration, II nur gleich viel Salz. Du gibst genau 20 ml Wasser in ein Glas und vergleichst dann erneut per Vergleichsprobe.","Glas A verduennen","Glas B verduennen","Ziehe die beste Folgerung aus dieser Gegenprobe.","Du hast Glas A verduennt. Jetzt: A 140 ml, B 140 ml. Wenn I gilt: A wirkt schwaecher als B. Wenn II gilt: Beide wirken gleich stark. Die Vergleichsprobe zeigt: A wirkt schwaecher als B.","Das spricht fuer gleiche Anfangskonzentration.","Das spricht fuer nur gleich viel Salz.","Die Probe spricht gegen nur gleich viel Salz.","Mit dieser Probe kann man die Deutungen nicht trennen.","Beide Deutungen bleiben gleich gut moeglich.","Du hast Glas B verduennt. Jetzt: A 120 ml, B 160 ml. Wenn I gilt: A wirkt staerker als B. Wenn II gilt: A wirkt staerker als B. Die Vergleichsprobe zeigt: A wirkt staerker als B.","Die Abgabe ist abgeschlossen.","A 140 ml, B 140 ml. Wenn I: A wirkt schwaecher als B. Wenn II: Beide wirken gleich stark. Beobachtung: A wirkt schwaecher als B.","A 120 ml, B 160 ml. Wenn I: A wirkt staerker als B. Wenn II: A wirkt staerker als B. Beobachtung: A wirkt staerker als B."],"rows":[[0,1,1,2,3],[4,5,3,6,7,8,9,10],[4,11,8,6,7,8,9,10],[12,13,2],[12,13,0],[12,13,2],[12,13,0],[12,13,0],[12,14,0],[12,14,0],[12,14,0],[12,14,1],[12,14,0]]},{"id":"M06-V03","title":"Mikroskopbild durch Filtertest prüfen","total":22,"passed":8,"decision":"Offen zurückgestellt","words":["Lege genau einen Farbfilter auf und entscheide danach, welche Markierung den Fleck wirklich trägt.","Mischbild: Ein langer Fleck mittig wirkt graugrün; eine Nebenfärbung stört den Blick.","Rotfilter auflegen","Grünfilter auflegen","Blaufilter auflegen","Mit Rotfilter bleibt die Fleckstelle klar sichtbar, der grüne Schleier wird schwach.","Rot trägt den Fleck","Grün trägt den Fleck","mit diesem Filter nicht entscheidbar","die andere Farbe ist nur Störung","Mit Grünfilter wird die Fleckstelle unauffällig; sichtbar bleibt vor allem die überlagernde Schicht.","Mit Blaufilter werden Fleck und Umgebung fast gleich dunkel. Die Stelle bleibt nicht trennbar."],"rows":[[0,1,1,2,3,4],[0,5,4,6,7,8,9],[0,10,8,6,7,8,9],[0,11,12,6,7,8,9],[0,5,2],[0,5,0],[0,5,0],[0,5,2],[0,10,0],[0,10,0],[0,10,1],[0,10,0],[0,11,0],[0,11,0],[0,11,1],[0,11,0]]},{"id":"M07-V02","title":"Nahrungsnetz: Störfaktor durch gezieltes Entfernen trennen","total":22,"passed":22,"decision":"Gezielt überarbeiten","words":["Entferne zuerst genau eine Art.","Arten: Barsch 7, Grille 4, Kaefer 4, Schnecke 7. Pruefe, ob Barsch die Art Grille direkt frisst oder nur ueber Kaefer wirkt.","Barsch entfernen","Kaefer entfernen","Schnecke entfernen","Waehle jetzt die beste Deutung.","Nach Entfernen von Barsch: Barsch fehlt, Grille gleich, Kaefer gleich, Schnecke gleich.","Barsch frisst Grille direkt","Barsch wirkt auf Grille nur ueber Kaefer","mit dieser Probe nicht entscheidbar","Barsch hat keinen Einfluss auf Grille","Nach Entfernen von Kaefer: Barsch weniger, Grille mehr, Kaefer fehlt, Schnecke gleich.","Nach Entfernen von Schnecke: Barsch mehr, Grille mehr, Kaefer weniger, Schnecke fehlt.","Abgeschlossen."],"rows":[[0,1,1,2,3,4],[5,6,4,7,8,9,10],[5,11,8,7,8,9,10],[5,12,12,7,8,9,10],[13,6,0],[13,6,1],[13,6,1],[13,6,0],[13,11,0],[13,11,2],[13,11,0],[13,11,0],[13,12,0],[13,12,2],[13,12,0],[13,12,0]]}]
function formatHint(execute,family,seed){
  const {revision,prompt,data:d}=execute({op:'open',id:family,seed})
  const {subject,grade,action:goal,title}=execute({op:'list'}).find(x=>x.id===family)
  // These are the visible fields of the existing ten renderers only. Do not copy
  // answers, example IDs, scores, model code or any state entered in the UI.
  const sourceText={
    weg:()=> 'Koordinatenfeld von 0 bis 8. A ('+d.start.join(' | ')+'), B ('+d.target.join(' | ')+').',
    schnitt:()=> 'Zwei Streifen A und B mit je 20 gleich großen Feldern.',
    bezug:()=> 'Erste Gruppe mit '+d.sample+' Kindern, davon '+d.riders+' mit dem Rad. Zweite Gruppe mit '+d.group+' Kindern.',
    uhr:()=> 'Abfahrt '+d.startText+', Ankunft '+d.endText+'.',
    reise:()=> '„'+d.target+'“ · '+d.sentences.join(' / '),
    plural:()=> d.words.join(' ')+'. Markiertes Subjekt „'+d.words.slice(d.start,d.start+2).join(' ')+'“.',
    temperatur:()=> 'Start bei '+d.start+' °C. Änderungen '+d.changes.join(' °C und ')+' °C.',
    gegenbeispiel:()=> 'Regel A ab '+d.limits[0]+' Punkten, Regel B ab '+d.limits[1]+' Punkten. Zulässige Werte von 0 bis '+d.max+'.',
    wertkarten:()=> d.count+' Karten mit je '+d.low+' € oder '+d.high+' €. Zielwert '+d.total+' €.',
    schaltplan:()=> 'Von sechs Lampen leuchten zu Beginn '+d.start.join(', ')+'. Taste A schaltet '+d.buttons[0].join(', ')+', Taste B schaltet '+d.buttons[1].join(', ')+'.'
  }[family]()
  return {kind:'werkbank',family,seed,revision,prompt,sourceText,subject,grade,goal,title}
}
const hint=(family,seed)=>formatHint(execute,family,seed)
function createView(root,execute,catalog,players,archive,hint){
  const doc=root.ownerDocument
  const node=(parent,tag,text='',cls='')=>{
    const item=doc.createElement(tag)
    if(cls)item.className=cls
    if(text)item.textContent=text
    parent.append(item)
    return item
  }
  const button=(p,label,fn,cls='')=>{
    const b=node(p,'button',label,cls)
    b.type='button'
    b.addEventListener('click',fn)
    return b
  }
  const select=(p,title,options,update)=>{
    const label=node(p,'label',title,'small strong')
    const menu=node(label,'select','','gap')
    for(const [key,value] of options)node(menu,'option',value).value=String(key)
    menu.addEventListener('change',()=>update(menu.value))
    return menu
  }
  const publicEvent=detail=>doc.dispatchEvent(new CustomEvent('oskar:modell',{detail}))
  root.replaceChildren()
  const wrap=node(root,'article','','panel osk-task')
  node(wrap,'style',`
    .osk-task{overflow-wrap:anywhere;min-width:0}
    .osk-task .ot-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(255px,100%),1fr));gap:16px;align-items:end}
    .osk-task label,.osk-task select,.osk-task option{min-width:0;max-width:100%}
    .osk-task .ot-paper{display:grid;gap:15px;min-width:0}
    .osk-task .ot-paper>*,.osk-task .ot-grid>*{min-width:0}
    .osk-task .ot-material{white-space:pre-line;font-size:1.04rem}
    .osk-task .ot-choices{display:grid;gap:10px;justify-items:stretch}
    .osk-task .ot-choices button{justify-content:flex-start;text-align:left;white-space:pre-line;line-height:1.45}
    .osk-task .ot-sum{border-left:4px solid #e5a436;background:#fff3dc;padding:14px;border-radius:8px;color:#563c0d}
    .osk-task .ot-report{background:#e2f5ee;padding:14px;border-radius:10px;color:#064c41}
    .osk-task .ot-report p,.osk-task .ot-sum p{margin:5px 0}
    .osk-task .ot-paper h3:focus{outline:none}
    .osk-task .ot-paper h3:focus-visible{outline:2px solid #2655a9;outline-offset:3px}
    .osk-task .ot-grid select{font-size:1rem}
    .osk-task .ot-criteria{display:flex;flex-wrap:wrap;gap:8px}
    .osk-task .ot-criteria .tag{font-weight:550}
    .osk-task .gp-subject:before{content:'Subjekt · ';font-size:.82rem;font-weight:450}
    @media(max-width:520px){.osk-task .buttons>button{flex:auto}.osk-task .gp-row.gp-even{flex-direction:column;align-items:stretch}}
  `)
  const models=execute({op:'list'})
  const result=node(wrap,'div','','line')
  node(result,'h2','Aufgaben selbst ausprobieren')
  node(result,'span','Keine Noten','tag warm')
  node(wrap,'p','Die Entwürfe stammen aus früheren API-Runden. Die Werkbank zeigt die zehn bekannten Formate, an denen das Labor seine Prüfverfahren testet.','sub')
  const tabs=node(wrap,'div','','buttons tools space')
  let series='archiv',family=models[0].id,seed=0,archiveIndex=0,epoch=0
  const api=button(tabs,'7 API-Entwürfe',()=>switchTo('archiv'))
  const bench=button(tabs,'10 Werkbankformate',()=>switchTo('werkbank'))
  const head=node(wrap,'div','','ot-grid space')
  const paper=node(wrap,'div','','ot-paper space')
  const questions=[
    'Kannst du über zwei unterschiedliche Trennstellen zur gleichen Deutung kommen? Prüfe, ob die Punkte zu beiden Wegen passen.',
    'Unterscheide die Quellen mit einer Sperre. Würdest du gleich viele Punkte bekommen, wenn das Signal die Quellen gar nicht trennt?',
    'Teste eine zweite Zahl mit demselben Schalter. Liefern die beiden Maschinen damit unterscheidbare Ergebnisse?',
    'Widerrufe erst den linken und dann den rechten Hinweis. Sind gleichwertige Belege auch gleich bewertet?',
    'Verdünne im zweiten Durchgang das andere Glas. Kannst du die beiden Erklärungen in beiden Fällen auseinanderhalten?',
    'Wechsle nur den Filter. Reicht eine richtige Endauswahl, obwohl der Fleck nicht mehr erkennbar ist?',
    'Ändere nur den ersten Eingriff. Zeigt die Beobachtung jetzt wirklich, ob die Arten direkt voneinander abhängen?'
  ]
  function switchTo(next){
    if(series===next)return
    series=next
    render()
  }
  function render(){
    const current=++epoch
    api.setAttribute('aria-pressed',String(series==='archiv'))
    bench.setAttribute('aria-pressed',String(series==='werkbank'))
    head.replaceChildren()
    paper.replaceChildren()
    if(series==='archiv')showArchive(current)
    else showBench(current)
  }

  function showArchive(current){
    const task=archive[archiveIndex]
    const picker=select(head,'Früherer Entwurf',archive.map((x,i)=>[i,x.title]),value=>{
      archiveIndex=Number(value)
      render()
      head.querySelector('select').focus()
    })
    picker.value=String(archiveIndex)
    const path=[0]
    function draw(focus=false){
      if(epoch!==current)return
      const index=path.at(-1),[p,m,k,...options]=task.rows[index]
      const done=!options.length
      paper.replaceChildren()
      node(paper,'span',task.id+' · '+(done?'Versuch beendet':'Schritt '+path.length)+' · Vorbereitete Simulation','small muted')
      const prompt=node(paper,'h3',task.words[p])
      prompt.tabIndex=-1
      node(paper,'p',task.words[m],'box ot-material')
      const choices=node(paper,'div','','ot-choices')
      options.forEach((value,i)=>button(choices,task.words[value],()=>{
        if(path.at(-1)!==index)return
        path.push(k+i)
        draw(true)
      }))
      if(done){
        const feedback=node(paper,'div','','ot-sum')
        feedback.setAttribute('role','status')
        node(feedback,'strong','Simulierte Wertung · '+k+' von 2 Punkten')
        node(feedback,'p',questions[archiveIndex])
        node(feedback,'p','Damals bestanden '+task.passed+' von '+task.total+' technischen Fällen. '+task.decision+'. Kein Nachweis einer fairen Bewertung.','small')
      }
      if(path.length>1){
        const steps=node(paper,'details')
        node(steps,'summary','Bisherige Entscheidungen')
        const list=node(steps,'ol')
        path.slice(1).forEach((choice,i)=>{
          const previous=task.rows[path[i]]
          node(list,'li',task.words[previous[3+choice-previous[2]]])
        })
      }
      const controls=node(paper,'div','','buttons')
      button(controls,'Schritt zurück',()=>{if(path.length>1){path.pop();draw(true)}}).disabled=path.length===1
      button(controls,'Neu versuchen',()=>{path.length=1;draw(true)}).disabled=path.length===1
      if(focus)prompt.focus()
    }
    draw()
    node(head,'p','Jeweils die letzte gespeicherte Fassung aus insgesamt 22 Versuchen. Die Vorschau spielt die damaligen Entscheidungen und Ergebnisse nach.','small muted')
    publicEvent({kind:'archiv',family:task.id})
  }

  function showBench(current){
    const task=execute({op:'open',id:family,seed})
    const meta=models.find(x=>x.id===task.id)
    const model=catalog.find(x=>x.id===task.id)
    const selected=select(head,'Werkbankformat',models.map(x=>[x.id,x.title]),value=>{
      family=value
      seed=0
      render()
      head.querySelector('select').focus()
    })
    selected.value=family
    const selectedSeed=select(head,'Variante',Array.from({length:20},(_,i)=>[i,(i+1)+' von 20']),value=>{
      seed=Number(value)
      render()
      head.querySelectorAll('select')[1].focus()
    })
    selectedSeed.value=String(seed)
    node(paper,'p',meta.subject+' · Klasse '+meta.grade+' · Regression an einem bisherigen Format','small muted')
    node(paper,'h3',task.prompt,'ot-material')
    const view=node(paper,'div')
    const controls=node(paper,'div','','buttons')
    const check=button(controls,'Antwort prüfen',submit,'primary')
    button(controls,'Zurücksetzen',()=>{render();paper.querySelector('button,input')?.focus()})
    const status=node(paper,'div')
    status.hidden=true
    status.setAttribute('role','status')
    const comparison=node(paper,'div')
    let answer=null
    function clear(){
      status.hidden=true
      status.replaceChildren()
      comparison.replaceChildren()
    }
    function score(input){
      return execute({op:'score',id:task.id,seed:task.seed,revision:task.revision,answer:structuredClone(input)})
    }
    function submit(){
      if(epoch!==current||answer==null)return
      const invalid=[...view.querySelectorAll('input')].find(x=>!x.validity.valid)
      if(invalid){invalid.reportValidity();return}
      clear()
      const mark=score(answer)
      status.hidden=false
      status.className=mark.points===2?'ot-report':'ot-sum'
      node(status,'strong',mark.points===null?'Wertung offen':mark.points+' von '+mark.max+' Punkten · Technikprobe')
      node(status,'p',mark.manual||['Prüfe beide Entscheidungen noch einmal.','Ein Teil stimmt. Vergleiche deinen Weg mit einer anderen Lösung.','Beide Teile stimmen. Probiere einen zweiten Lösungsweg.'][mark.points])
      node(status,'p',meta.action,'small')
      const sample=model.make(task.seed)
      const details=node(comparison,'details')
      node(details,'summary','Mit den fünf synthetischen Testantworten vergleichen')
      node(details,'p','Das sind die hinterlegten Vergleichsfälle der Werkbank. Eine unabhängige Korrektur durch Wilma steht aus.','small muted')
      const group=node(details,'div','','buttons tools space')
      const target=node(details,'div','','space')
      const cases=[['solution','Muster'],['alternative','Alternative'],['partial','Teilantwort'],['wrong','Fehlversuch'],['blank','Leer']]
      for(const [key,label] of cases){
        const data=sample[key]??null
        const norm=score(data)
        const buttonNode=button(group,label+' · '+(norm.points===null?'offen':norm.points+'/2'),()=>{
          if(current!==epoch)return
          for(const b of group.children)b.setAttribute('aria-pressed',String(b===buttonNode))
          target.replaceChildren()
          node(target,'p',norm.manual|| (data===null?'Keine Eingabe.':'Gespeicherte Testantwort · Nur Ansicht'),'small muted')
          if(data!==null){
            const sampleView=node(target,'div','','space')
            players[task.id](sampleView,task.data,()=>{},structuredClone(data))
            for(const input of sampleView.querySelectorAll('button,input'))input.disabled=true
            sampleView.inert=true
          }
        })
      }
      node(comparison,'p','Nächste Übertragungsprobe · '+meta.transfer,'small muted space')
    }
    check.disabled=true
    players[task.id](view,task.data,value=>{
      if(epoch!==current)return
      answer=structuredClone(value)
      clear()
      check.disabled=value==null
    },null)
    publicEvent(hint(family,seed))
  }
  render()
}
return {execute,hint,mount:root=>createView(root,execute,catalog,{...spaceUI,...proofUI},archive,hint)}
})();
export function mountAufgaben(root){return aufgabenKern.mount(root)}
export function werkbankVersuch(request){return aufgabenKern.execute(request)}
export function werkbankHinweis(family,seed){return aufgabenKern.hint(family,seed)}
export const familien = Object.freeze(werkbankVersuch({op:"list"}).map(x=>x.id))
