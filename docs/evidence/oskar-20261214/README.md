# GC-EXTENDED-QUESTION-TYPES-01 · Lösungsprüfung für Oskars zehn Beispiele

14.12.2026 · Lokal geprüft mit dem [Aufbau aus PR 474](https://github.com/HerrLoeffler/Hausaufgabe/tree/0f879f9d6da2bd9550decd6b3aea44f71b46aca5/tools/oskar) und der privaten Studioquelle b3adf74. Laufzeitänderung f9bdc1d8. Der Folgeeintrag 2788b294 führt den Auftrag weiter. Ergebnisse gelten für die hier festgehaltenen Fassungen.

## Was wurde geprüft?

- `check.cjs` erhält für jede Berechnung nur die Angaben der Schüleransicht. Die zehn Verfahren lösen zum Beispiel die widersprüchlichen Aussagen anhand aller 24 möglichen Reihenfolgen, berechnen jeden möglichen Weg mit und ohne Sperre und vergleichen zulässige Projektpaare. Sie berücksichtigen auch Korrekturvorschläge und Unterschiede zwischen zwei Fällen. Der Vergleich mit dem Schlüssel erfolgt erst danach. Je 100 erzeugte Fälle in drei Denkaufträgen pro Beispiel ergaben 3.000 Übereinstimmungen bei insgesamt 6.600 Teilantworten. Beim ersten Durchgang 39 Abweichungen. Die Referenzrechnung gab bei fehlendem gemeinsamen Schlag eine leere Zeichenfolge statt der auswählbaren Antwort „Keiner“ aus. Nur diese Übersetzung im Prüfskript wurde korrigiert.
- `series.cjs` öffnete im exportierten HTML alle 10er- und 20er-Reihen der zehn Beispiele. 300 Seiten, 660 Eingabeschritte, pro Serie drei Denkaufträge und keine doppelte Schülerdarstellung innerhalb derselben Serie. Eingabefelder und Seitenauswahl wurden in jsdom geprüft, vollständige, leere und einzeln falsche Antworten separat mit dem Bewerter. Es gibt Überschneidungen zwischen den Reihen. Die 300 Seiten werden weder zu den 3.000 Fällen addiert noch als 300 unabhängige Lernsituationen gezählt.

Das ist eine technische Kontrolle dieser Beispiele. Die unabhängige Rechnung prüft strukturierte Angaben. Weder visuelle Verständlichkeit auf Geräten noch externe KI-Antworten, Lehrkraftbestätigungen, Übertragbarkeit und Lernwirkung lassen sich daraus ableiten. Es wurden keine Prüfergebnisse in den Fundus geschrieben.

## Wiederholung

In der privaten Prüfkopie nach Montage und Export gemäß PR 474 aus diesem Verzeichnis mit den bestehenden Node-Abhängigkeiten ausführen. B ist das Verzeichnis mit der zugehörigen manifest.json, ROOT die lokale Projektwurzel.

```sh
node check.cjs "$B"
node series.cjs "$B" "$ROOT/outputs/Oskar-Kreativlabor.html"
```

| Prüfgegenstand | SHA-256 |
| --- | --- |
| Manifest | 0b9f576cac5ca18943809cc244e0e6d9f0041eaa981ca8d2f9e69e6cb430ba35 |
| Studio-Kern | 106c7eb6896b73c09417b86ca0cee96f26eb7b8146d3155888f729518985088b |
| HTML-Vorschau | ba2c7d9e34ca41e1888323ad6c6ba276b66f573d756015067bdebad9619353b2 |

## Wiederholung am 14.12.2026 für die ergänzte Remy-Planung

[PR 474, Fassung 46a008cc](https://github.com/HerrLoeffler/Hausaufgabe/tree/46a008cc64e3a9a8787b3f938e94bd1d76533c78/tools/oskar) aus einer eigenen Kopie erneut montiert. Die geänderten Skripte und Tests stimmen über die Git-Objektkennungen mit dem Remote-Stand überein. Das neue Manifest hat SHA-256 `2fefcc0e2897a48978a11e82c3d9d41f9a612e3e31c071711dbe522dd090abb7`, die Dienstbindung lautet `674f338e0864a92d23b7931752af6620dc3df55d0bce8722d7124d62bf8f07e4`. Der Studio-Kern und die eigenständige Vorschau sind bytegleich mit den oben genannten Fassungen.

Die beiden Prüfskripte ergaben auf diesem Aufbau wieder 3.000 Fälle mit 6.600 Teilantworten sowie 300 Seiten mit 660 Eingabeschritten. Zusätzlich 18/18 Oskar- und 53/53 Studio-Tests bestanden. Bei der ersten isolierten Ausführung fehlte der Katalog im separat entpackten Unterordner für die Rezeptprüfung. Zweite Ausführung mit vollständigem Originalkatalog aus der Montage, ohne Änderung der Prüfungen. Der Worker-Vergleich mit den in regression.py dokumentierten Ergänzungen des Testkontexts ergab für beide Kopien 360/360. Datenbank, externe Modellantworten und Transport sind in diesen Tests ersetzt.

Eine offene Prozentprobe der Jahrgangsstufe 7 mit sechs Aufgaben und 20 Punkten führte in drei Formulierungen zu sechs Dreisatztafeln im alten Plan. Für den berechtigten Pilot lässt die neue Planung eine davon bestehen und fünf Plätze offen. Punkte je Platz, eine ausdrücklich geforderte Dreisatzaufgabe und feste Materialvorgaben bleiben erhalten. Eine erfundene Aufgabenposition oder nachträglich veränderte Antwortauswahl zählen nicht als Beleg. Die tatsächliche Vielfalt der vom Anbieter erzeugten Probe bleibt zu prüfen.

Für den Betrieb gilt weiterhin nur der ursprüngliche Auftrag. Die Bindung eines abgeschlossenen Tests ist keine Erlaubnis, eine bestehende Fassung zu überschreiben oder neu abzurechnen. Bei Folgeständen und Kombinationen mit PR 475 den genauen Dienst- und Worker-Stand erneut prüfen.
