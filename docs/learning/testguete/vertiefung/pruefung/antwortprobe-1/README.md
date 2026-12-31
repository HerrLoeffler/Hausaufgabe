# Mehrkriterielle Antworten in sechs Fächern

GC-PEDAGOGY-KB-01, 31.12.2026. Diese zusätzliche Gegenprüfung betrifft 30 fachlich verschiedene Aufgabenfamilien und 336 selbst entworfene synthetische Antworten. Je Fach gibt es fünf Aufgabenfamilien. Alle Materialien, Zahlen und Antworten sind eigens erfunden. Der Bestand ergänzt die frühere 40er-Einzelprobe und die offen geschlüsselten Entwicklungsgegenpaare.

## Vorgehen und Bindung an die Daten

Die Herkunftsaufträge erstellten Lernziel, Material, Auftrag, zwei bis vier getrennte Kriterien, Punktevertrag und mehrere semantisch verschiedene Antwortausprägungen. Vor der Gegenprüfung wurden Eingaben und Schlüssel je Bereich getrennt eingefroren. Die drei `*-manifest.json` halten die genauen SHA-256-Hashes fest. Bestehende eingefrorene Dateien werden vom Freeze-Befehl nicht überschrieben.

Für jeden Bereich wurden zwei neue Prüfer mit frischem Kontext beauftragt. Sie lasen nach den Projektregeln ausschließlich ihre zugewiesene fachliche Eingabedatei. Erwartungsvektoren, Kurzbelege, Referenzbanken und andere Urteile waren ausgeschlossen. Das gemeinsame Dateisystem ist keine technisch abgeschottete Prüfungsumgebung. Die Trennung beruht auf den dokumentierten Aufträgen.

Die Eingabe enthält den vollständigen Auftrag, Originalmaterial, Rubrik mit Höchstpunkten und den gültigen Punktevertrag. Dieser Vertrag darf fachliche Lösungen oder zulässige Wege ausdrücklich benennen. Verdeckt sind die vorab je konkreter Antwort vergebenen Kriterienpunkte. Bei technisch fehlendem Original gehört der Erfassungsstatus zum nötigen Input. Ihn wegzulassen würde eine andere Bewertungsaufgabe erzeugen.

Alle sechs Aufträge forderten `gpt-6.1-sol` mit `high` an. Das tatsächliche Laufzeitmodell und Reasoning waren für die Prüfer nicht unabhängig beobachtbar und bleiben `unknown`. Kosten und Usage sind unbekannt. Die Metadaten dokumentieren die erklärte Dateinutzung. Der Leseweg gleicht ihren deklarierten Eingabehash mit der tatsächlichen Datei ab. Das belegt keine nachträgliche Einsicht in das interne Leseverhalten.

## Ursprüngliche Ergebnisse

Die Werte gelten unverändert gegen den vor Prüferstart festgelegten Referenzentwurf. A und B sind jeweils getrennte Prüfer, keine zweifache Zählung unabhängiger Schülerleistungen.

| Bereich | Antworten | Kriterien insgesamt | Numerische Kriterien | Offene Kriterien | Vollständige Vektoren A und B | Numerische Treffer A und B |
|---|---:|---:|---:|---:|---:|---:|
| Mathematik und NT | 120 | 372 | 368 | 4 | jeweils 120/120 | jeweils 368/368 |
| Deutsch und GPG | 103 | 360 | 357 | 3 | jeweils 102/103 | jeweils 356/357 |
| Englisch und WiB | 113 | 419 | 418 | 1 | jeweils 113/113 | jeweils 418/418 |
| Gesamt pro Durchgang | 336 | 1.151 | 1.143 | 8 | jeweils 335/336 | jeweils 1.142/1.143 |

Alle 336 Handlungskategorien stimmen pro Durchgang überein. Alle acht offenen Kriterien bleiben offen. Die acht offenen Kriterien betreffen vier Antworten, deren Gesamtsumme nicht festgelegt wird. Auf den übrigen 332 Antworten lässt sich eine Summe vergleichen. Ein einziger zusätzlicher Punkt in WB-GP04-09 erzeugt pro Gesamtdurchgang eine absolute und gerichtete mittlere Abweichung von 1/332 Punkten gegen den ursprünglichen Entwurf. Die JSON-Berichte nennen diese Werte je Bereich. Gleiche Gesamtsummen bei falschen Kriterienvektoren wurden hier nicht beobachtet. Dass der Auswerter solche Fälle erkennt, ist gesondert geprüft.

Die maschinenlesbaren [ursprünglichen Ergebnisse](ergebnisse-original.json) lassen sich mit `python3 -B antwortprobe.py report` aus dem übergeordneten Fundusverzeichnis erneut berechnen. Berichtsaufruf und Datenbankimport prüfen eingefrorene Dateihashes, erklärte Eingabebindung, Status, Vektorlänge und gültige numerische Bereiche. Boolesche Werte, nicht endliche Zahlen und Punkte außerhalb der Rubrik werden zurückgewiesen. Fehlende Urteile würden die Nenner nicht verkleinern.

## Der eine Referenzfehler

In WB-GP04-09 lautet die Antwort „90000,180000,200000. Rollstuhl. Prognose. Brücken finde ich schön.“ Die ersten drei Kriterien verlangen zugeordnete Vergleiche beziehungsweise eine sachlich begründete Entscheidung. Sie sind nicht erfüllt. K4 verlangt die Einordnung eines ausdrücklich geschätzten Zukunftswerts. Der vollständige Vertrag erlaubt Kurzantworten und fordert für dieses Kriterium nur richtige Erkenntnisart und Zeitrichtung. „Prognose“ erfüllt das im eindeutigen Fragekontext.

Der ursprüngliche Entwurf gab [0,0,0,0]. Beide getrennten Prüfer gaben [0,0,0,1]. Eine anschließende [Klärung mit dem Herkunftsauftrag](../../antwortbank-deutsch-gpg/GP04-09-klaerung.json) bestätigt den einen Punkt. Der Fehler bestand darin, die unzureichende Wortliste bei anderen Kriterien pauschal auf dieses andersartige Kriterium zu übertragen.

Die [dokumentierte Berichtigung](klaerungen.json) wird nur auf den aktuellen `referenzfall` angewendet. Die Ausgangsbank, Eingaben, Schlüssel, Urteilsdateien und ursprünglichen Vergleichswerte bleiben unverändert. Die SQLite-Tabellen `pruefstand`, `prueferwartung` und `gegenpruefung` bewahren die historische Bindung. `referenzklaerung` erklärt die aktuelle Abweichung. Eine nachträgliche informierte Adjudikation ist kein zusätzlicher verdeckter Erfolg.

Die Frage ist anhand des vollständigen Vertrags auf Sol-Ebene gelöst. Sie erfüllt deshalb nicht mehr die Kriterien für einen ungelösten Astra-Vorschlag. Fehlender Lehrkraftentscheid, fehlende Originalantwort und wissenschaftliche Zugangslücken werden ebenfalls nicht durch einen Modellwechsel ersetzt.

## Was daraus folgt und offenbleibt

Die Fallarbeit zeigt den praktischen Wert vollständiger Bewertungsverträge, der Einzelkriterien und einer nachvollziehbaren Referenzhistorie. Sie zeigt außerdem, dass auch ein eigens erstellter Schlüssel kritisiert werden muss. Für Wilma wäre eine Übereinstimmung der Gesamtsumme allein unzureichend.

Die 336 Antworten sind aus 30 verwandten Aufgabenfamilien konstruiert. Sie sind keine zufällige Schülerstichprobe. Erstellung, Gegenprüfung und Klärung verwenden dieselbe angeforderte Modellfamilie. Gemeinsame systematische Fehler sind möglich. Eine hohe Übereinstimmung misst hier weder reale Korrekturgenauigkeit noch Prüfungsvalidität, Schwierigkeit oder Fairness in einer Klasse. Ein Aufruf der produktiven Figuren fand nicht statt.

Für die nächste fachliche Abnahme liegt im Offline-Paket `Antwortbank-Lehrkraftbogen.csv` mit vollständigem Material und leeren Urteilsfeldern bereit. Eine Lehrkraft sollte ihre Bewertung vor Einsicht in die Referenz festlegen. Meinungsunterschiede werden je Kriterium am gültigen Vertrag geklärt. Neue Modelle oder Prompts brauchen neue aufgezeichnete Prüfungen auf zurückgehaltenen Aufgabenfamilien. Aus den vorhandenen Entwicklungsbeispielen darf keine unabhängige Zukunftsleistung abgeleitet werden.
