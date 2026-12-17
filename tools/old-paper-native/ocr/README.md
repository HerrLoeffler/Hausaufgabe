# GC-EXTENDED-QUESTION-TYPES-01 · Punkte aus deutschen PDF-Proben lesen

Lokale Zweitprüfung für Lehrkräfte, Stand 17.12.2026. macOS mit Swift und PDFKit, Python 3, Node 22 oder neuer und dem vorhandenen GradeCrew-Paket `classroom/vendor/import-v1` samt Manifest, Tesseract-Kern, WASM und deutschen Sprachdaten. Kein Netzaufruf. Der ursprüngliche Test mit Apple Vision scheiterte auf diesem Host mit `nilError`. Das geprüfte Verfahren nutzt PDFKit und den lokalen Tesseract-Kern.

```sh
umask 077
python3 points.py --vendor /pfad/zu/classroom/vendor/import-v1 probe.pdf loesung.pdf > privat.json
node --test marks.test.mjs
```

Der zweite Dateipfad ist optional. Alternativ kann die Umgebungsvariable `GC_IMPORT_VENDOR` den Pfad zum überprüften lokalen Paket enthalten. Ohne Pfadangabe werden nahegelegene GradeCrew-Verzeichnisse geprüft. Nur den eigenen vertrauenswürdigen Paketpfad verwenden. Für temporäre Dokumente und Swift-Modulcache braucht das Skript Schreibrechte im Skriptverzeichnis. Jede PDF ist auf 8 MiB und 60 Seiten begrenzt. Bei identischen Dateien, beschädigten Abhängigkeiten oder unlesbarer PDF bricht die CLI mit Fehlerstatus ab. Beim Abbruch immer den Rückgabewert prüfen. Vorhandene Ergebnisdateien nicht direkt überschreiben.

## Ausgabe und Grenzen

- Die JSON-Ausgabe enthält private Aufgaben- und Lösungstexte. Sie gehört ausschließlich in die geschützte Lehrkraftumgebung. Keine Veröffentlichung und kein Einchecken. Papier und Lösung werden unabhängig gerendert, erkannt und an die SHA-256-Prüfsummen gebunden.
- `paper.pages[].lines[]` sowie bei vorhandenem Schlüssel `solution.pages[].lines[]` enthalten Rohtext, normalisierte Koordinaten ab links oben, Seiten ab 1 und die niedrigste Wortkonfidenz der Zeile. Die Konfidenz ist keine Erfolgsgarantie. Bei der Verwechslung eines Schrägstrichs mit der Ziffer 1 prüft die Software den Verlauf der ersten sichtbaren Linie anhand der Bildpixel. Der rohe OCR-Text bleibt unverändert.
- `paper.tasks` und `solution.tasks` zeigen die Belege je Aufgabe. Die obersten `tasks` verbinden beide Ergebnisse über die gedruckte Nummer. `matched` bedeutet nur, dass beide erkannten Punktewerte übereinstimmen. `review` markiert unvollständige Bindungen, `conflict` widersprüchliche Werte. Die Gesamtsumme kann eine unverbindliche Ergänzung aus dem Schlüssel enthalten. Darum stets auch beide unabhängigen Summen, Aufgabenanzahl und `totalMatches` prüfen.
- Das Verfahren unterstützt links beginnende nummerierte Hauptaufgaben, Buchstaben für Teilaufgaben und Schrägstrich- bzw. Punktangaben auf derselben Zeile. Tabellen, mehrspaltige Bögen, wiederholte Nummerierungen und ungewöhnliche Schriftbilder erfordern Sichtprüfung. Eine ausgelassene Überschrift kann unbemerkt bleiben. Die Kennzeichnung `needsReview` bleibt absichtlich wahr. Diese Erkennung vergibt keine Schülerpunkte und leitet keine verlässlichen Kriterien oder Lösungen aus OCR-Text ab.
- Die JavaScript-Funktionen `readPage(page,tsv,gray,width,height)`, `analyze(pages)`, `reconcile(paper,solution)` sind unabhängig von der Mac-CLI nutzbar. Die Implementierung erwartet Tesseract-TSV mit Zeilen und Wortpositionen sowie ein deckungsgleiches Graustufenbild mit einem Byte pro Pixel. Andere Rasterisierung kann andere Ergebnisse liefern.

## Lokaler Nachweis

11 synthetische Tests bestanden. Beide ursprünglichen Desktop-Dokumente zusätzlich mit dem beschriebenen Kommando geprüft. Die vier Aufgabenseiten und zwei Lösungsseiten ergaben getrennt jeweils neun Aufgaben und 29 Punkte. Die Zuordnung stimmte auch einzeln mit dem unabhängigen manuellen Abgleich überein. Das ist eine einzelne Lehrkraftprobe. Manche erkannten Rechnungen enthalten Textfehler. Keine Browser-, Staging-, Benotungs- oder Abgabefreigabe.
