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


## Fachübergreifende Vertiefung · 10.12.2026

[Aufgabenatlas](AUFGABENATLAS.md) mit 36 Ideen und vier Bauplänen für EXP03, VIS06/08/12, VIS09/EXP05 und VIS10/MOD08. Neu als Entwurfsregel: Bei Varianten die gesuchte Größe gegen alle sichtbaren Angaben und Nachbarfragen prüfen. Im Erkundungsmodus gekoppelte Darstellungen dürfen im Leistungsnachweis keine Zielantwort verraten. [Prüfstand und Grenzen](../../workstreams/aufgabenatlas-20261210.md). Keine Runtimefreigabe.

## Lokale Gegenproben · 10.12.2026

[Aufgabenatlas-Übergabe](../../workstreams/aufgabenatlas-20261210.md), privater Stand 399a0bd, Node 24, DOM-Simulation. Ergänzt EXP03/VIS08 um die Prüfung beliebiger mathematisch gleichwertiger Punktpaare. Zwei Stützpunkte belegen ohne Einschränkung auf Geraden keine Funktionsgleichheit. In EXP05/VIS09 beurteilt die Strukturprüfung einfache offenkettige C4/C5-Gerüste unabhängig von der Knotennummer. VIS10/MOD08 trennt Satzbeleg und fachliche Deutung. Im Vergleich identischer A4- und Digitalaufträge der Prozentprobe bleiben bei vollständig bearbeiteter Fassung 8 von 20 Punkten für Rechenwege und Begründungen offen. Ein unklarer Term außerhalb des zugelassenen Bereichs wird zur Sichtung vorgelegt. Keine allgemeine Zulassung der Modelle.

## Interaktive Fachmodelle · 10.12.2026

[Lokale Modellwerkstatt](../../workstreams/aufgabenatlas-20261210.md) · GC-EXTENDED-QUESTION-TYPES-01, privater Prüfstand 6b264b0, 33 lokale Modell- und DOM-Tests. EXP03/04 trennt bei der Gleichungswaage die Richtung des Kippens, den Erhalt der Lösungsmenge, die Isolation und die Zahlenprobe. Zwei leere Schalen sind ausbalanciert, aber kein Lösungsnachweis. Ein physikalischer Hebel wäre ein anderes Modell. EXP05/VIS09 prüft für vier kleine Moleküle zusätzlich Bindungsordnung und Zusammenhang. H–H neben O=O erfüllt lokale Summen, bildet aber kein H₂O₂. Die Zugprobe verbindet eine symmetrische Ausgangsfigur mit Gegenlagen. Beim Umkreis bleibt die Konstruktion mit zwei Mittelsenkrechten stabil, zwei Seitenhalbierende bestehen nur den Sonderfall. Die Strukturregel gilt nur im geschlossenen Werkzeugraum. Zahlenvarianten, bestandene Tests und Lernerfolg sind getrennte Größen.

Konzeptionelle Vergleichsstellen sind [GeoAssignment](https://github.com/geogebra/geogebra/blob/b77a484d43fec0ea3f2d53da21e6e8cd66a5682a/source/shared/common/src/main/java/org/geogebra/common/util/GeoAssignment.java#L283-L316), [Gleichungsziel](https://github.com/phetsims/equality-explorer/blob/710777e10fd6a58546d8548b386328730b3fa7fc/js/solveit/model/SolveItLevel.ts#L224) und [Molekülauswahl](https://github.com/phetsims/build-a-molecule/blob/23ea5bd5da66b15bb610c44ca024bd8f06f56cbf/js/common/model/MoleculeList.ts#L284). PhET-Einzelstände sind historisch. Keine Übernahme, keine Runtimefreigabe. Die Laborprüfung ist noch nicht mit einer gespeicherten Abgabe verbunden.
