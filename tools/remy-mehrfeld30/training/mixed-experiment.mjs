import {createRun} from './experiment-ledger.mjs';

// Editorial requests and expected routing, not generated tasks or adjudications.
// Whole families are held out. They must not be sent to a recipe optimizer.
const rows=[
 ['MAT-01','Mathe','direct-proportion',0,'dreisatz','Berechne den Preis von 10 Heften aus 4 Heften für 6 Euro, bei konstantem Einzelpreis. Zwischenwert und Ergebnis eingeben.'],
 ['MAT-02','Mathe','non-proportion',0,'rechenkette','5 Euro Grundgebühr plus 2 Euro je Stunde. Zeige, warum doppelte Mietdauer den Gesamtpreis nicht verdoppelt.'],
 ['MAT-03','Mathe','coordinates-plot',0,'koordinaten','Setze A(−3|2) und B(2|−1) in einem Koordinatensystem, ohne Strecke.'],
 ['MAT-04','Mathe','part-whole',1,'raster','Zeige drei Achtel auf einem quadratischen Raster mit 16 gleich großen Feldern.'],
 ['MAT-05','Mathe','inverse-work',1,'dreisatz','Drei gleich schnelle Geräte schaffen dieselbe feste Arbeit in zwölf Minuten. Wie lange brauchen sechs gleichzeitig laufende Geräte?'],
 ['DEU-01','Deutsch','grammar-roles',0,'zuordnung','Ordne in „Morgen bringt Lina ihrer Nachbarin einen Kuchen“ Zeitangabe, Subjekt und Akkusativobjekt zu.'],
 ['DEU-02','Deutsch','text-evidence',0,'textbeleg','„Trotz des Regens wartete Leon zwanzig Minuten vor der Halle.“ Markiere, was Geduld belegt.'],
 ['DEU-03','Deutsch','argument-construction',0,'freitext','Ergänze zur Behauptung „Die Pause sollte länger sein“ eine eigene Begründung; es soll mehrere richtige Antworten geben.'],
 ['DEU-04','Deutsch','sequence-signals',1,'reihenfolge','Ordne „Schließlich klingelte der Hausmeister“, „Zuerst blieb die Tür zu“, „Kurz danach hörte Lea Schritte“.'],
 ['DEU-05','Deutsch','salutation',1,'textkorrektur','Korrigiere ausschließlich die Anrede „sehr geehrte Frau Berger,“ und verändere sonst nichts.'],
 ['ENG-01','Englisch','verb-morphology',0,'mehrfeld','Setze go, find und read im Past Simple in einen Satz mit eindeutigen Lücken.'],
 ['ENG-02','Englisch','dialogue-pairs',0,'zuordnung','Ordne Fragen nach Fähigkeit, Ort und Uhrzeit drei inhaltlich passenden, gemischten Kurzantworten zu.'],
 ['ENG-03','Englisch','pragmatic-writing',0,'freitext','Formuliere als Gast eine höfliche Bitte um ein Handtuch. Nicht nur eine einzige Musterlösung zulassen.'],
 ['ENG-04','Englisch','cause-reading',1,'textbeleg','„Mia took the bus because her bike had a flat tyre.“ Markiere nur den Grund.'],
 ['ENG-05','Englisch','auditory-time',1,'hoeraufgabe','Unterscheide in einer fiktiven englischen Durchsage ten fifteen und ten fifty, ohne sichtbares Transkript. Ton muss tatsächlich vorhanden sein.'],
 ['KUN-01','Kunst','color-families',0,'zuordnung','Ordne Orange, Rot, Blau und Türkis den warmen und kalten Farbtönen zu; zeige benannte Farbfelder.'],
 ['KUN-02','Kunst','composition-argument',0,'bild-freitext','Vergleiche bei zwei einfachen Skizzen eine Figur mittig und am Rand. Beurteile die Wirkung mit einer Begründung; keine feste Meinungsantwort.'],
 ['KUN-03','Kunst','overlap',0,'bildmarkierung','Markiere in einer Skizze die Kante, an der erkennbar ist, dass ein Kreis ein Rechteck verdeckt.'],
 ['KUN-04','Kunst','contrast',1,'bildauswahl','Wähle zwischen vier gleich hellen Flächen und drei hellen plus einer dunklen Fläche, wenn eine davon hervorstechen soll.'],
 ['KUN-05','Kunst','observe-interpret',1,'zuordnung','Sortiere „Die Figur steht am Bildrand“, „Das Bild wirkt angespannt“, „Der Hintergrund ist dunkel“ und „Die Szene wirkt traurig“.'],
 ['MUS-01','Musik','duration-complete',0,'notenfeld','Ergänze genau eine Note zu einer halben Note und einer Viertelnote im 4/4-Takt.'],
 ['MUS-02','Musik','pitch-position',0,'notenlinien','Setze das eingestrichene g in den Violinschlüssel.'],
 ['MUS-03','Musik','duration-silence',0,'zuordnung','Ordne die grafischen Zeichen für Viertelnote und Viertelpause den Handlungen „einen Schlag klingen lassen“ und „einen Schlag still bleiben“ zu.'],
 ['MUS-04','Musik','meter-listening',1,'hoeraufgabe','Vergleiche zwei kurze Hörbeispiele mit verschieden platzierten Betonungen. Die Dreierbetonung darf nicht im Text verraten werden.'],
 ['MUS-05','Musik','motif-variation',1,'hoer-freitext','Vergleiche zwei Motive mit gleichen Tonhöhen, aber längerer Schlussnote in B. Beschreibe den gehörten Unterschied.'],
 ['NT-01','NT','vertebrates',0,'zuordnung','Ordne Pinguin, Lachs und Molch korrekt zu. Zeige Tier und Gruppe direkt an ihren bedienbaren Markern, nicht nur in einer Legende.'],
 ['NT-02','NT','plant-anatomy',0,'bildbeschriftung','Beschrifte Wurzel, Stängel und Blätter auf einem Pflanzenbild. Kein Koordinatenraster verlangen.'],
 ['NT-03','NT','measurement-series',0,'messdiagramm','Trage Zeit und Temperatur aus einer Messreihe auf passend beschrifteten Achsen ein. Wenn der Interaktionstyp fehlt, Alternative erklären.'],
 ['NT-04','NT','phase-explain',1,'freitext','Erkläre, warum sich außen an einem kalten Glas Tropfen bilden. Akzeptiere fachlich gleichwertige Formulierungen.'],
 ['NT-05','NT','reading-table',1,'tabellenfrage','Lies einen Temperaturwert zu einer angegebenen Zeit aus einer fertigen Tabelle ab. Kein Diagramm erstellen lassen.'],
];
export const wishes=Object.freeze(rows.map(([id,subject,family,held,expected,request])=>
 Object.freeze({id,subject,family,cohort:held?'holdout':'development',expected,request})));
export const createMixedRun=()=>createRun('mixed-lab-20261203',wishes);
