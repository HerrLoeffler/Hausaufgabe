# Den Fundus in künftiger GradeCrew-Arbeit verwenden

Der Fundus ist eine versionierte Wissensgrundlage. Ein künftiger Anschluss an die Figuren muss im jeweiligen Produktauftrag fachlich und technisch geprüft werden. Der vorliegende Export nimmt diese Einbindung nicht automatisch vor.

## Gezielt abrufen

Aus dem Verzeichnis `docs/learning/testguete` funktionieren die folgenden Befehle mit Python 3.9 oder neuer und SQLite. Zusätzliche Pakete und Netzwerk sind für den Abruf nicht erforderlich.

```sh
python3 -B vertiefung.py inventory
python3 -B vertiefung.py rules --role Remy --text Begründung
python3 -B vertiefung.py rules --role Emmi --text Audio
python3 -B vertiefung.py cases --rule K02
python3 -B vertiefung.py sources --id W17
python3 -B vertiefung.py profiles
python3 -B vertiefung.py answer-families --subject 'Geschichte/Politik/Geographie'
python3 -B vertiefung.py difficult --status astra_pruefen
python3 -B vertiefung.py build Testguete-Vertiefung.sqlite
```

Der Builder erzeugt eine neue Datei. Bei bewusstem Neuerzeugen einer eigenen vorhandenen Exportdatei ist `--overwrite` verfügbar. Abfragen einer gespeicherten Datei erfolgen mit `--db PFAD` vor dem Unterbefehl. Sie öffnen die Datei nur lesend.

```sql
SELECT id, thema, frage, handlung, gegenprobe
FROM einsatz WHERE figur = 'Wilma';

SELECT regel_id, id, titel, fundstelle, befund, grenze, zugang
FROM herkunft_aktuell WHERE regel_id = 'KW12';

SELECT id, art, entscheidung, teilpunkte
FROM referenzfall
WHERE id IN ('KP10B', 'KP16A', 'KP16B');

SELECT id, thema, neue_faelle
FROM abdeckung WHERE neue_faelle = 0;
```

Für neue fachliche Auskünfte werden `quelle_aktuell` und `herkunft_aktuell` verwendet. Sie berücksichtigen die nachgeprüften Originalstellen. `quelle`, die bisherigen sechs Kapitel und die ursprünglichen Prüfergebnisse bleiben als nachvollziehbarer Ausgangsbestand erhalten. Aktualisierte Kapitel und neue Präzisierungen sind über ihre Version und Git-Historie zuzuordnen.

Für Antwortbeispiele gilt `referenzfall` als aktueller fachlicher Entwurf. Die Rohdateien `antwortbank-*/familien.json` dokumentieren die Herkunftsfassung. Eine spätere belegte Berichtigung steht in `referenzklaerung` und wird beim Build auf den aktuellen Fall angewendet. `prueferwartung` enthält den unveränderten Schlüssel des jeweiligen `pruefstand`. `gegenpruefung.stand` bindet ein früheres Urteil an genau diesen historischen Schlüssel. Frühere Prüfergebnisse dürfen deshalb nicht mit der heutigen Referenz neu als ursprünglicher Erfolg ausgegeben werden.

```sql
SELECT r.id, r.teilpunkte AS aktuell, p.teilpunkte AS urspruenglich
FROM referenzfall r JOIN prueferwartung p ON p.fall = r.id
WHERE r.id = 'WB-GP04-09' AND p.stand = 'antwortprobe-1-deutsch-gpg';

SELECT * FROM referenzklaerung WHERE fall = 'WB-GP04-09';
```

Build und Berichtsaufruf prüfen die eingefrorenen Dateihashes, die deklarierten Eingabehashes der Prüfer sowie Punktebereiche und Vektorlängen. Die Dateibindung ist damit konsistent. Die Angaben zum tatsächlichen Leseverhalten und nicht beobachtbaren Laufzeitmodell bleiben Selbstauskünfte beziehungsweise `unknown`.

## Angaben vor einer konkreten Prüfung

Ein sinnvoller Abruf benötigt Fach, Jahrgang und Klassenzug, behandelte Inhalte mit Materialstelle, gewünschte beobachtbare Handlung, Prüfungszweck, Aufgabenformat und erlaubte Hilfen. Für eine Bewertung kommen die tatsächlich bearbeitete Aufgabenfassung, Originalantwort und gültige Rubrik hinzu. Angaben, die den beabsichtigten Schluss ändern können, dürfen nicht erfunden werden.

Nur die zum Auftrag passenden Regeln und Fälle werden übernommen. Der gesamte Fundus gehört nicht ungefiltert in jeden Prompt. Quellenstellen begründen eine Empfehlung, ersetzen aber nicht die fachliche Lösung der neuen Aufgabe.

## Verantwortung je Figur

| Figur | Erwarteter Beitrag |
|---|---|
| Remy | Lernziel, beobachtbaren Beleg, Unterrichtsbezug, Formatwahl und Punkteverteilung verbinden. Neue Aufgabe einschließlich Alternativweg lösen. |
| Emmi | Geeignete Eigenschaften erhalten, konkrete Mängel begründen und fehlenden Kontext benennen. Bei Änderungen den Kompetenz- und Punktevertrag erneut prüfen. |
| Wilma | Originalbelege je Kriterium zuordnen, Alternativen und Folgefehler auftragsgemäß behandeln, offene Lesarten erhalten und einen nachvollziehbaren Vorschlag zeigen. |
| Oskar | Neue Aufgabenideen mit passendem Nachweiszweck entwickeln und ihre Reife sowie offenen Gegenfälle benennen. |
| Lehrkraft | Schulischen Rahmen, Unterrichtsbezug und tatsächliche Bewertungsentscheidung verantworten. Ungeklärte Fach- und Einzelfallfragen entscheiden oder an zuständige Stellen geben. |

## Nachvollziehbare Ausgabe

Eine verwendete Empfehlung nennt den Fundusstand, die ausgewählten Regel- und Quellenkennungen, den konkreten Aufgabenbezug und die Grenze der Aussage. Die Figur unterscheidet einen bekannten Mangel, eine offene Angabe und einen noch fehlenden empirischen Nachweis.

Ein Korrekturvorschlag hält die Kriterienpunkte, den Beleg in der Originalantwort und eine kurze Ergebnisbegründung fest. `null` bedeutet ungeklärt. Fehlen nötige Belege, entsteht keine erfundene Gesamtsumme. Änderungen am Raster erhalten einen eigenen Stand und werden auf alle betroffenen vergleichbaren Fälle geprüft.

Die Sammlung enthält eigene synthetische Muster. Sie erzeugt kein automatisches Training des eingesetzten Modells und keine pauschale Qualitätsfreigabe. Gemeinsame Wiederverwendung ist möglich, weil Dateien, Regeln und Quellen versioniert abrufbar sind.
