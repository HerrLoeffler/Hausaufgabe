# Oskars Lernkreislauf in der bestehenden Administration

GC-EXTENDED-QUESTION-TYPES-01 · OSKAR-0b9f576c · Nur für den Betreiber von gradecrew-staging-2026.

## Produktverhalten

Der vorhandene Knopf „Neue Runde“ bleibt der einzige kostenpflichtige Start. Die bis zu zehn Ideen stammen aus dem bestehenden, serverseitig gebundenen KI-Auftrag. Dieser Auftrag, die Kostengrenzen und die Behandlung unklarer Antworten bleiben erhalten. Die Erweiterung arbeitet erst nach der Sicherung und Inhaltsprüfung. Mit „Kostenlos prüfen“ ist dieselbe Auswertung auch bei alten, erfolgreichen Runden möglich. Ein Prüffehler darf keine zweite Anbieteranfrage auslösen.

Aus bis zu 100 zulässigen Entwürfen wählt Oskar maximal 20 für die vollständige Prüfung. Varianten und Transferbeispiele entstehen lokal auf dem Server. Sie sind keine weiteren KI-Antworten. Die Vorauswahl berücksichtigt bisherige Entscheidungen, die Breite der Aufgabenfamilien und unterschiedliche Denkaufträge. Die zwölf Entwurfskriterien ergeben bis zu 36 Punkte. Für eine Empfehlung sind mindestens 28 Punkte, mindestens zwei je Kriterium, 20 Varianten, alle drei Perspektiven, zwei zusätzliche Gegenproben und ein verwendbarer Fachwechsel erforderlich. Eine fachliche oder technische Sperre hat Vorrang. Oskar zeigt bis zu fünf Empfehlungen. Weitere Befunde und der Prüfverlauf sind aufklappbar.

„In den Fundus übernehmen“ bestätigt einen Vorschlag. „Weiterentwickeln“ ändert die Perspektive und prüft erneut, höchstens zweimal. „Verwerfen“ schließt das Muster von der nächsten Empfehlung aus. Bei drei voneinander verschiedenen Ursprüngen und Situationen, mindestens zwei Aufgabenfamilien, Fächern und Perspektiven wird eine getrennte Freigabe für Remy angeboten. Eine Nacht und alle Ableitungen desselben KI-Belegs bleiben ein Ursprung. Nur die Methode wird für eine passende freie Stelle vorgeschlagen. Remys Regeln, das Fach, das Lernziel, das erlaubte Format, festgelegte Plätze und ausgeschlossene Aufgaben gehen vor. Eine belegte negative Rückmeldung zieht die betroffene Freigabe zurück.

Die Scorecard beschreibt Entwurfsqualität. Sie weist keine Geräteprüfung, Unterrichtswirksamkeit oder unabhängige Zweit-KI nach. Das Gedächtnis verändert Auswahl und Methodeneinsatz. Das Basismodell und der genehmigte Modellaufruf bleiben unverändert.

## Private Montage und Abnahme

Ausschließlich vom bestätigten Admin-Runden-Paket ausgehen. Die ältere Einmalversion aus dem Stamm von PR 474 darf die bestätigten Admin-Runden nicht ersetzen. Den Arbeitszweig in einen separaten Checkout holen und die aktuellen Hashes der drei privaten Vorlagen gegen die bestätigte Betreiberübergabe abgleichen. Auch den bereits montierten privaten Worker mit dem bekannten Vorgänger vergleichen. Bei abweichendem Stand die Änderungen in die neuere Quelle übernehmen. Keine Zugangsdaten, echten Abgaben, vollständigen Funktionsquellen oder privaten Pakete ins Repository kopieren.

Im Verzeichnis tools/oskar/learning mit Node 22, unzip, zip, jsdom und den bestehenden Funktionsabhängigkeiten den absoluten Pfad zum privaten Verzeichnis mit rounds.cjs und candidate als OSKAR_PARENT verwenden.

```sh
export OSKAR_ROUNDS="$OSKAR_PARENT/rounds.cjs"
export OSKAR_ARCHIVE="$OSKAR_PARENT/candidate/remyMehrfeld30Review.private.zip"
node --test learning.test.cjs nightly.test.cjs integration.test.cjs remy.test.cjs view.test.cjs transfer.test.cjs
node assemble.cjs "$OSKAR_PARENT" "$OSKAR_OUTPUT"
```

OSKAR_OUTPUT muss ein neuer privater Ordner sein. Die Montage enthält eine zusätzliche Prüfung mit dem echten Studio-Kern und bricht bei unvollständiger Auswahl ab. Die Testdatei fixture.cjs deckt absichtlich nur ein kleines, synthetisches Modell ab. Die echte Kernprüfung ist davon getrennt. Zusätzliche Abnahme vor jeder Veröffentlichung umfasst den ursprünglichen Runden-Test, den gemeinsamen Worker, die ursprüngliche Antwortwiederherstellung, Kosten- und Rollenprüfung, Geräteprüfung sowie Rückweg. Der Montagecode veröffentlicht nichts.

Die neue Bindung vor der Aktivierung gegen vorhandene Rollen und alte Fundusdaten prüfen. Eine Migration darf keine alten Freigaben, Antwortbelege, Kosten oder Reservierungen überschreiben. Clientzugriff auf private Datensätze bleibt gesperrt. Die Lernansicht ist ausschließlich Teil von lab-entry.mjs unter der vorhandenen Admin-Sitzung. Keine neue Seite. Den privaten Betreiberstand und Rückweg für remyMehrfeld30Review, processAiTestJob und /lab-entry.mjs abgleichen. Erst nach beidseitiger Kontrolle der neuen Bindung selektiv integrieren. Keine Änderung an Production.

## Tageslauf

Die optionale Funktion nightly.forAdmin erhält ownerUid, onSchedule und getFirestore vom Betreiber. Sie arbeitet um 05:00 Uhr in Europe/Berlin mit dem jüngsten vollständig geprüften Original, ohne Modellzugriff und ohne neue Freigabe. Ein Tagesdokument pro Admin und Berliner Datum verhindert doppelte Verarbeitung. Bei Fehlern den Tagesbeleg prüfen. Die bestehende kostenpflichtige Forschungsnacht bleibt getrennt. Ein normaler Admin-Release richtet keinen Zeitplan ein.

Für die separat geprüfte Staging-Funktion im Funktionsordner neben training die bereits authentifizierte Admin-SDK-Instanz verwenden.

```js
if (process.env.GCLOUD_PROJECT === 'gradecrew-staging-2026' && process.env.OSKAR_LEARNING_OWNER) {
  exports.oskarLearningMorning = require('./training/nightly.cjs').forAdmin({
    ownerUid: process.env.OSKAR_LEARNING_OWNER,
    onSchedule: require('firebase-functions/v2/scheduler').onSchedule,
    getFirestore: () => db
  });
}
```

Der Zeitplan hat keine automatische Wiederholung und ruft keinen Modellanbieter auf. Cloud-Betriebskosten sind separat zu prüfen. Ein aktiver Zeitplan ist erst durch einen eingerichteten Job und ein erfolgreiches Tagesdokument nachgewiesen.
