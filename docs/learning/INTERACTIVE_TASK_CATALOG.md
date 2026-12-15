# Aufgaben- und Methodenfundus

Task GC-EXTENDED-QUESTION-TYPES-01 · Stand 22.10.2026. Zusammen mit den [Grundsätzen](INTERACTIVE_TASK_PRINCIPLES.md) lesen. Fach-/Jahrgangsangaben unten sind Einsatzideen, keine amtliche Lehrplanzuordnung. Alle neuen Umsetzungen zunächst im beauftragten Testumfang; kein automatischer Staging-/Live-Import.

## Wiederverwendbare Interaktionen

**Nachweis V1:** eigener integrierter Branch `feature/extended-question-types-20261020`, [gesicherter Commit](https://github.com/HerrLoeffler/Hausaufgabe/commit/415e7d5da047a2a5730a2f8ae37b52f7b5033dfd). Lokaler Remy→Editor→Schüler→Wilma-Ablauf, neun Beispiele/24 Punkte, tatsächlich 23/24 mit absichtlich falschem Balken. Vor Wiederverwendung aktuellen Code, Export und eigene Tests prüfen. Kein Cloud-/Gerätenachweis.

**Nachweis V2:** [PR265](https://github.com/HerrLoeffler/Hausaufgabe/pull/265), Task GC-VISUAL-PROTOTYPE-AI-02 / Issue255, zwölf visuelle Interaktionen. Online-KI und sichere Serverabgabe sind vom ausführenden Chat im PR/zugehöriger Übergabe dokumentiert; nicht von diesem Leitfaden erneut ausgeführt. Getrennte Testprojekt-Vorschau, keine Schul-Live-Freigabe. [PR271](https://github.com/HerrLoeffler/Hausaufgabe/pull/271) entfernt die Roh-JSON-Bearbeitung; ein offener Fix-PR ändert noch keine veröffentlichte Oberfläche.

| ID | Einsatzidee / Lernziel | Antwort und Prüfung | Herkunft / Grenze |
|---|---|---|---|
| VIS01 Bildbereiche | Organe, Kartenbereiche, technische Bauteile erkennen | Eine/mehrere stabile Regionen auswählen; richtige und falsche Auswahl nach bekanntem Schema | V1 hotspot, V2; geeignete eigene/rechtlich nutzbare Grafik nötig |
| VIS02 Beschriftung | Pflanzenteile, Satzglieder, Rechnungsbeleg fachlich zuordnen | Begriffe zu Zielregionen; eindeutige oder ausdrücklich mehrdeutige Zuordnung berücksichtigen | V1 image-labeling mit Verbindungslinien; V2 labeling; nicht auf nur ein Fachmotiv begrenzen |
| VIS03 Zahlenstrahl | Zahl, Bruch, Prozent oder Messwert verorten | Wert statt Bildschirmkoordinate; Einheit, Bereich und Toleranz definieren | V1 numberline, V2 scale |
| VIS04 Zeitachse | Mehrere Ereignisse zeitlich eintragen und Abstände verstehen | Jeder Ereignismarker eigener Wert; Randwerte, Reihenfolge und überlappende Labels prüfen | V1 Mehrmarker-Zeitachse; nicht mit einer Einpunkt-Skala gleichsetzen |
| VIS05 Bruch-/Prozentraster | Anteil eines gleichmäßig geteilten Ganzen darstellen | Anzahl/Anteil bewerten, äquivalente Zellmuster zulassen | V1 grid, V2; z. B. 25 % von 28 = 7 beliebige Felder |
| VIS06 Diagramm | Daten ablesen, Balken ergänzen, Aussagen prüfen | Werte pro Kategorie, Teilpunkte; einheitliche Skala/Einheit, kein Abschneiden verschiedener Werte auf dieselbe Höhe | V1 bar-chart, V2 chart; grafische Gleichheit eigens prüfen |
| VIS07 Winkel | Mit Messinstrument Winkel bestimmen | Numerischer Wert mit begründeter Toleranz; Skala, Mittelpunkt, Grundlinie nutzbar | V1 angle-measure, V2 bewegliches Instrument; 68°±1°-Grenzfall im V1 geprüft |
| VIS08 Koordinaten | Punkte setzen, Lage/Beziehungen beschreiben | Koordinaten und tolerierte Darstellung, keine beliebigen Pixel | V2 coordinate; Originalvertrag vor Portierung lesen |
| VIS09 Verbindungen | Beziehungen zwischen Elementen herstellen | Zulässige Kanten/Paare, mehrere mögliche Lösungen | V2 connections; kein Graphproblem durch reine Optik lösen lassen |
| VIS10 Textbeleg | Aussage anhand konkreter Textstellen begründen | Fachlich tragfähige Belege; sinnvolle Spannen/Alternativen | V2 evidence; Wortzahl allein ist kein Qualitätskriterium |
| VIS11 Bereich | Intervall, geeignete Zone oder Wertebereich wählen | Grenzen, inklusive/exklusive Endpunkte und Einheit vorab bestimmen | V2 range; nicht nur Mittelpunkt benoten |
| VIS12 Tabelle | Daten ordnen/ergänzen, Beziehungen erklären | Zellen, Einheiten und konsistente abgeleitete Werte | V2 table; kein automatischer Simulationsversuchsnachweis |
| VIS13 Korrektur | Fehler finden, verbessern und begründen | Fundstelle und Korrektur getrennt bewerten | V2 correction; vorhandenes markwords/text ebenfalls prüfen |

## PhET-inspirierte Testideen — noch keine GradeCrew-Freigabe

| ID | Konkrete eigene Testaufgabe | Wiederverwendung / zu prüfende Frage |
|---|---|---|
| EXP01 Gleichwertige Brüche | 1/3 und 2/6 am gleich großen Ganzen darstellen, Gleichheit begründen; danach neuer Bruch | VIS05 + Symbolantwort; adaptive Fachchat-Erkundung berichtet, eigene GradeCrew-Kopplung noch nicht qualifiziert. [Fractions Equality](https://phet.colorado.edu/de/simulations/fractions-equality) |
| EXP02 Gleicher Flächeninhalt | Zwei verschiedene Figuren mit demselben Flächeninhalt bauen; Umfang vergleichen | Raster + begrenzte Konstruktion; kein neues freies Zeichenwerkzeug voraussetzen. Korrekte Flächen-/Umfangsberechnung und mehrere Lösungen prüfen |
| EXP03 Variable und Graph | Erst Änderung vermuten, dann einen Parameter verändern; Tabelle/Graph vergleichen und erklären | VIS06/08/12 + gezielte Eingabe; eigene gekoppelte Darstellung und Transferfrage erst erproben |
| EXP04 Messen und experimentieren | Eine Größe variieren, mehrere Messwerte sammeln, begründete Aussage treffen | VIS03/07/12; Ausgangszustand, Einheiten und erlaubte Variablen kontrollieren |
| EXP05 Modell konstruieren | Bedingungen für eine Struktur erfüllen und Wirkung erklären, z. B. einfacher Stromkreis | VIS09 plus fachliches Modell; echte Simulation, sichere Bewertung und Rechte sind offen. Kein bloßes Linienziehen als Physikmodell ausgeben |

Primärgrundlage dieser Ideen: [PhET HTML-Katalog](https://phet.colorado.edu/de/simulations/filter?type=html), [Mathematik-Aufgabengestaltung](https://phet.colorado.edu/files/guides/Activity_Design_Guidelines_for_Math_en.pdf) und [naturwissenschaftliche Aufgaben](https://phet.colorado.edu/en/teaching-resources/virtual-workshop/science-activity-design). Nur EXP01 wurde zusätzlich vom Chat „GC · Adaptives Lernen – Konzept & Realisierung“ als praktisch erkundet berichtet; die übrigen Einträge sind unsere Transferideen, keine behaupteten Tests einzelner PhET-Simulationen. [Lizenzprüfung](INTERACTIVE_TASK_PRINCIPLES.md#nutzungsrechte-und-wissenspool) vor Fremdeinbettung.

## Weitere erhaltene Ideen aus ZUM/H5P und dem Nutzerprototyp

Die ursprüngliche Chat-Auswertung und Martins HTML-Prototyp sind Anregungen, keine verifizierte Liste heute live verfügbarer GradeCrew-Funktionen. Diese Kandidaten bleiben sichtbar, ohne jede Methode als neuen Datentyp zu behandeln:

| ID | Methode | Sinnvoller erster Test / Grenze |
|---|---|---|
| MOD01 Audio/Diktat | Hören, Informationen verbinden, gezielt schreiben | Eigene kurze Hörsituation mit fachlicher Anschlussfrage; Wiedergabe/Varianten/Rechte prüfen. Spracheingabe und Aussprachebewertung sind getrennte Erweiterungen |
| MOD02 Memory/Lernkarten | Zuordnen und verteilt wiederholen | Vorhandenes matching nutzen; Merken verdeckter Karten nicht mit fachlicher Beherrschung verwechseln |
| MOD03 Kreuzwort/Suchsel | Fachwörter abrufen oder wiedererkennen | Wortschatzübung, keine pauschale Kompetenzmessung; Schreibvarianten und zugängliche Alternative berücksichtigen |
| MOD04 Interaktives Video/Hörgeschichte | An Medienzeitpunkten nachdenken und antworten | Bestehende Aufgaben als Container; Pause/Zurückspringen und Prüfungsmodus definieren, Rechte prüfen |
| MOD05 Lernpfad/Verzweigung | Nach Antwort passende Hilfe, neue Probe oder Entscheidung anbieten | Bestehenden adaptiven Weg und Ergebnisverträge nutzen; keine zweite Kompetenzdatenbank |
| MOD06 Escape/Duell/Bingo | Bekannte Kompetenzen in Spielablauf wiederholen | Bestehende Games-Owner/Engines; Geschwindigkeit, Wettbewerb und Spielhilfe nicht als unabhängige Testleistung werten |
| MOD07 Konstruktion/Audioantwort | Selber zeichnen, modellieren oder sprechen | Zuerst enges Lernziel, Eingabe und Bewertung erproben; Lehrkraftprüfung nicht wegversprechen |
| MOD08 Mehrteilige Quellenaufgabe/Exkursion | Gemeinsame Quelle aus mehreren Perspektiven nutzen | Quelle/360°-Ansicht plus vorhandene Aufgaben; Medienzugriff, Bedienung und einzelne Kriterien prüfen |

Quellen zum Nachlesen, keine importierten Assets: [ZUM Deutsch Lernen](https://deutsch-lernen.zum.de/wiki/Hauptseite), [H5P Mark the Words](https://h5p.org/documentation/content-author-guide/tutorials-for-authors/mark-the-words). Neue technische Ideen aus [STACK/JSXGraph](https://docs.stack-assessment.org/en/Specialist_tools/JSXGraph/Author_quickstart/), [GeoGebra](https://geogebra.github.io/docs/manual/en/commands/Reflect/) und [Numbas-Bewertung](https://docs.numbas.org.uk/en/latest/marking-algorithm.html) bleiben Quellen für eine künftige gezielte Prüfung, kein beschlossener Bibliotheksimport.

## Einen Eintrag erweitern

Bestehende ID fortführen; Lernziel/Zielgruppe, eigene Aufgabenidee, Interaktion, Antwort/Bewertung, Quelle/Version, Rechte bei Übernahme, Modus und Wiederverwendung nennen. Ergebnis nur mit Commit/Umgebung/Prüfbeleg aufwerten. Offene Risiken und genau nächsten Test festhalten. Bestandene technische Prüfung, fachliche Abnahme, tatsächlicher Geräteeinsatz und Lernwirksamkeit sind verschiedene Nachweise. Bestehende Task-/Budgethistorie erhalten.

## GradeCrew-Homepage: kuratierte Beispiele und Erstellungsweise —25Oct2026

Die freigegebene Startseite ist als öffentliches, lokal bewertetes Showcase auf gradecrew.de veröffentlicht (GC-DESIGN-05, f8274f06,Hosting-only). [Arbeitsweise und Grenzen](HOMEPAGE_QUESTION_CREATION.md), [zehn maschinenlesbare Baupläne](homepage-task-blueprints.v1.json), [Nachweise](../../workstreams/homepage-release-20261025.md). VIS08,MOD01,VIS02,VIS04,EXP05 undVIS07-Variante sind zugeordnet; Standardmarkierung/Gruppe/Reihenfolge nutzen vorhandene Typen. Das ist keine Zulassung zum pädagogischen Laufzeitpool und kein Nachweis, dass Remy alle Demo-Widgets produktiv erzeugt. Das getrennt belegte echte KI-Labor PR296 für die nächste Anbindung wiederverwenden.


## EXP05 und MOD05 · Abstimmung kippen im Aufgabenlabor

**Stand 15.12.2026 · GC-EXTENDED-QUESTION-TYPES-01 · OSKAR-0b9f576c.** Eigene Testidee für GPG und Mathematik, Jahrgangsstufe 7. Keine Fremdassets. Ziel ist das Argumentieren über Mehrheiten mit mehreren möglichen Lösungen.

Lernende ändern in einem fiktiven Gemeinderat so wenige Ja-Stimmen wie möglich, damit ein Antrag scheitert. Erst nach Festlegung folgt eine neue Abstimmung mit einer veränderten Koalition. Deren Ausgangslage hängt von der ersten Sitzwahl ab. Die absolute Mehrheit ist ausdrücklich vorgegeben. Die Sitzanzahl je Gruppe ist ablesbar. Während der Auswahl erscheint keine Rückmeldung zur Richtigkeit.

* Ein Punkt für die kleinstmögliche Zahl von Wechseln, unabhängig von der Verteilung. Ein weiterer Punkt für die fehlenden Stimmen ausgehend von der eigenen Auswahl. Bei einem Fehler in Schritt eins bleibt Schritt zwei eigenständig lösbar.
* Übertragbare Regel für EXP05 und MOD05. Den konstruierten Zustand festhalten, alle gültigen Wege anerkennen und die Folgefrage aus diesem Zustand neu berechnen. Verwandte Laboransätze verwenden VIS10 mit MOD08, EXP04 mit VIS12 sowie VIS11 mit VIS12.
* Privater Laborzweig feature/oskar-credit-0b9f576c, Kern 824b4b8 und 6c4641e. Bei 20 Parameterfällen alle 8.620 Kombinationen der beiden Wechselzahlen gegen eine unabhängige Aufzählung geprüft. Davon erfüllen 110 Verteilungen das Minimum. Die Zahl bezeichnet Verteilungen, keine Schülerleistungen. UI-Teilfehler im simulierten DOM geprüft.
* Nächster Test auf einem Touchgerät mit zwei gleich guten Sitzverteilungen und unterschiedlichem Folgeergebnis. Prüfen, ob Lehrkräfte das Verfahren und die Teilpunkte fachlich bestätigen. Keine Online-, Unterrichts- oder Poolfreigabe. [Übergabe](../../workstreams/oskar-hybrid-20261215.md#api-pilot-und-methodenprüfung).

## VIS12 und MOD05 · Beleg fällt aus im Aufgabenlabor

GC-EXTENDED-QUESTION-TYPES-01 / OSKAR-0b9f576c. Aus einer Tabelle so wenige Merkmale markieren, dass sie genau die vorgegebene Zeile identifizieren. Danach fällt das erste markierte Merkmal von links weg. Ein neuer kürzester Beweis ist erforderlich. Ein fehlendes Merkmal kann dabei ebenso aussagekräftig sein wie ein vorhandenes. Übertragung zwischen fiktivem Liniennetz, Textmerkmalen und dokumentierten Spuren. Das ist eine Methode mit drei Kontexten.

* Jede andere Zeile muss sich an mindestens einer gewählten Stelle unterscheiden. Alle gleich kurzen Lösungen anerkennen. Die Auswertung des zweiten Teils hängt von der wirklichen Auswahl ab, auch wenn der erste Beweis misslingt. Ein Punkt je Teil, Rückmeldung erst nach Abgabe beider Teile. Nur als Laborprototyp.
* Auf dem privaten Laborzweig ab 83b4fad alle 2.100 vollständigen Antwortwege geprüft. Pro Variante 15 nichtleere Teilmengen der vier Merkmale und jeweils sieben nichtleere Teilmengen der drei verbliebenen Merkmale. 20 Tabellen. Die Gegenrechnung verwendet die Ausschlussmengen der übrigen Zeilen. Eine falsche Auswahl kann zu einem längeren erforderlichen Ersatzbeweis führen.
* Fachlich prüfen, ob der Belegverlust verständlich ist und die Auswahl auf einem Tablet bedienbar bleibt. Die optionale Weitergabe einer festen Methodenregel an Remy im selben Labor erteilt keine Freigabe für echte Leistungsnachweise. [Übergabe](../../workstreams/oskar-hybrid-20261215.md#gemeinsame-laborprüfung).
