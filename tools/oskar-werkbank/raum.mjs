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

export const models = [weg, schnitt, bezug, uhr, reise].map(model => ({
  ...model,
  make(seed) {
    if (!integer(seed, 0, 19)) throw RangeError('Variante 0 bis 19 wählen');
    return model.make(seed);
  }
}));
