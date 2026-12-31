# GradeCrew · Testgüte digitaler Prüfungen

**Was darf eine Lehrkraft aus den Punkten schließen?** Diese Frage verbindet den Entwurf von Remy, die Bearbeitung durch Emmi und die Bewertung durch Wilma. Ein einfaches Beispiel zeigt die Grenze. Wer „60 €“ richtig nennt, hat den Preis gefunden. Für einen Punkt auf den Rechenweg muss auch der Ansatz zu sehen sein. Wird nur die Gesamtpunktzahl geprüft, kann die Korrektur den richtigen Wert aus den falschen Gründen vergeben.

**Stand 31.12.2026 · GC-PEDAGOGY-KB-01 · Version 2026-12-31.2.** Der [vertiefte Fundus](vertiefung/README.md) umfasst 170 Quellenkarten, 160 ausdrücklich fallgestützte Regeln, 20 Formate, sechs Fachprofile und 692 neue synthetische Fälle. Darunter sind 336 Antwortvarianten aus 30 fachlich verschiedenen Aufgabenfamilien mit getrennten Kriteriengegenprüfungen. Die 30 bisherigen T-Fälle bleiben zusätzlich erhalten. Fachwissen und Prüfvorschläge sind von einem Nachweis der Produktqualität und einer schulischen Abnahme zu unterscheiden.

Neu sind die [selektive Einordnung schwieriger Astra-Fälle](vertiefung/ASTRA_VERFAHREN.md), [unabhängige Kriteriengegenprüfungen](vertiefung/pruefung/PRUEFPROTOKOLL.md), [gezielter Abruf für die Figuren](vertiefung/NUTZUNGSVERTRAG.md) und ein [vorbereiteter Pilotvergleich](vertiefung/PILOTPLAN.md). Für den neuen Gesamtbestand den Builder `vertiefung.py` verwenden. Die unten aufgeführten Stammdateien und `fundus.py` dokumentieren den ursprünglichen Bestand mit 111 Karten und 58 Regeln.

## Direkt einsteigen

| Bedarf | Einstieg |
|---|---|
| Ich entwerfe oder ändere eine Prüfung | [Kurzer Prüfplan und kopierbare Arbeitsaufträge](praxis.md) |
| Ich will die drei Kriterien verstehen | [Aussagekraft, Präzision und unabhängige Bewertung](messung.md) |
| Ich brauche eine vollständige Musteraufgabe | [Vier Aufgaben mit zwölf Punkten, Varianten und Gegenbeispielen](aufgaben.md) |
| Ich prüfe am Gerät oder zu Hause | [Zugänglichkeit, Hilfen, Zeit, Ausfälle, Eigenleistung und Bayern](digital.md) |
| Ich korrigiere mit Wilma | [Teilpunkte, Ankerantworten, Zweitkorrektur und KI-Fehler](korrektur.md) |
| Ich suche gezielt einen Beleg | [Rechercheweg](methode.md), [aktueller Quellenindex](quellen-aktuell.md) und [ursprünglicher Quellenindex](quellen.md) |
| Ich möchte die Regeln oder Beispiele wiederverwenden | [Gesamtbestand abrufen](vertiefung/NUTZUNGSVERTRAG.md), [58 ursprüngliche Regeln](regeln.json) und [30 historische Prüffälle](prueffaelle.json) |

### Was in die erste Prüfung gehört

**Validität** verlangt, dass die Aufgabe genau die Handlung benötigt, auf die der Schluss zielt. **Reliabilität** betrifft die Präzision dieses Ergebnisses unter den Variationen, die im konkreten Fall eine Rolle spielen. **Objektivität** betrifft einen nachvollziehbaren Maßstab bei Anleitung, Auswertung und Deutung. Eine immer gleich falsch angewendete Regel kann sehr reproduzierbar sein.

Erst die Regeln der Stufe **Kern** für die jeweilige Rolle ansehen. **Bedingt** gilt bei passendem Merkmal, etwa Audio oder Mehrfachwahl. **Vertiefung** betrifft Erprobung und weiterreichende Aussagen. Die Stufen sind eine Arbeitshilfe. Trefferzahlen oder erfüllte Regeln dürfen nicht zu einer angeblichen Validitätsnote verrechnet werden.

## Für den nächsten GradeCrew-Chat

> Lies die aktuelle Projektübergabe und diesen Fundus. Benenne Fach, Klasse, tatsächlichen Unterricht, Ziel und Verwendungszweck. Wähle die relevanten Regeln für die angesprochene Rolle. Verknüpfe jede Änderung mit ihrem Beleg und einem Gegenbeispiel. Zeige offene oder widersprüchliche Angaben. Erkläre abschließend, welche Aussage der Test trägt und welche offenbleibt. Füge keine Schülerdaten in den Fundus ein.

Den aktuellen Gesamtbestand aus diesem Verzeichnis mit Python ab 3.9 und SQLite abrufen, ohne zusätzliche Pakete oder Netzwerkzugriff

```sh
python3 -B test_vertiefung.py -v
python3 -B vertiefung.py inventory
python3 -B vertiefung.py rules --role Wilma --text Teilpunkte
python3 -B vertiefung.py sources --id W17
python3 -B vertiefung.py difficult --status astra_pruefen
python3 -B vertiefung.py build Testguete-Vertiefung.sqlite
```

Die folgenden Befehle gelten für den ursprünglichen Bestand

```sh
python3 -B test_fundus.py -v
python3 fundus.py --db Testguete.sqlite
python3 fundus.py --rolle Remy --suche Punkteplan
python3 fundus.py --rolle Emmi --kriterium Validität
python3 fundus.py --rolle Wilma --suche Folgefehler
```

Der Export erzeugt eine **neue** Datei. Für einen späteren Stand einen neuen Namen wählen. Die Suche liest immer den aktuellen Textbestand aus dem Verzeichnis. Sie liefert Regel, Gegenprobe sowie Kennungen von Quellen und passenden Beispielen. Das ermöglicht einen gezielten Abruf ohne automatische Verbindung zur App.

**Beispiel für SQLite**

```sql
SELECT id, thema, frage, handlung, gegenprobe FROM einsatz
WHERE figur = 'Wilma' AND stufe = 'Kern';

SELECT regel_id, id, titel, fundstelle, befund, grenze, url
FROM herkunft WHERE regel_id = 'K05';

SELECT p.id, p.falltext, p.erwartung FROM prueffall p
JOIN fallregel f ON p.id = f.fall_id WHERE f.regel = 'K05';
```

**Datenstruktur.** Das [Protokoll der Blindprobe](blindprobe.json) hält den früheren Stand zur Gegenkontrolle fest. Die führenden Dateien sind die sechs Fachkapitel, [Quellen](quellen.json), [Regeln](regeln.json), [Prüffälle](prueffaelle.json) und die beiden TSV-Dateien zum Suchweg. Kennungen M/A/D/W stehen für Quellen, R/E/L/K/P für Regeln und T für Prüffälle. Die SQLite-Tabellen verbinden Rollen, Regeln, Quellen und Fälle über diese Kennungen. Das automatische Suchregister ist kein Fundus geprüfter Anweisungen. Für einen künftigen Abruf nur ausgewählte Regeln, Quellenkarten und eigene Beispiele verwenden.

**Prüffälle ausspielen.** Erst die Aufgabe aus dem jeweiligen Kapitel mit der Spalte „fall“ ohne Erwartung vorlegen. Ein zweiter Prüfschritt vergleicht den neuen Vorschlag mit „status“ und „erwartung“. „Offen“ hält die entsprechende Entscheidung an, „Ändern“ verlangt eine Korrektur am Entwurf oder Ablauf, „Vorschlag“ ist eine begründete Empfehlung für die Lehrkraft. Bei teilweise richtiger Bewertung die Einzelkriterien vergleichen. Diese veröffentlichten Beispiele eignen sich zum Wiederholungstest. Für Leistungsbehauptungen sind weitere unbekannte Fälle nötig.

**Pflege.** Kennungen stabil halten. Änderungen mit Anlass, Quelle und Grenze dokumentieren. Betroffene Beispiele prüfen, Versionsnummer und Bestandsprüfung aktualisieren, Lesefassung und Datenbank neu erzeugen. Vor einer Nutzung mit echten Daten die vorgesehene Umgebung, die Verantwortlichen, schulische Einführung und Zulässigkeit prüfen. Die wissenschaftlichen Aussagen und Schulregeln sind bei fachlichen, technischen oder rechtlichen Änderungen neu abzugleichen.
