# Alte Proben in GradeCrew digitalisieren

**Technischer Umsetzungsplan · 17. Dezember 2026 · GC-EXTENDED-QUESTION-TYPES-01**

**Ziel für die Lehrkraft**  
Probe und optional die Lösung auswählen. GradeCrew erstellt einen bearbeitbaren Entwurf. Die Lehrkraft sieht direkt neben dem Original nur Stellen, die eine fachliche Entscheidung brauchen. Vor der Freigabe kann sie jede Aufgabe so ausprobieren, wie sie später in der Klasse erscheint.

**Abnahme für den ersten Fall**  
Vier Aufgabenseiten und zwei Lösungsseiten der Preisrechnung aus dem Desktop-Ordner „alte probe“. Neun Aufgaben, 54 einzeln speicherbare Eingaben, 52 bewertete Kriterien, 29 Punkte. Eine echte Testabgabe auf Staging muss anschließend bei Wilma und im korrigierten Export ankommen.

## 1 · Was wir schon wissen

Der automatische Versuch ließ eine Tabelle ohne Antwortmöglichkeit, sechs Punktangaben offen und verriet Teile der Lösung. Ein separat aufgebauter privater Entwurf kommt auf 29 Punkte und 20 Eingaben. Die vollständige lokale Fassung belegt die Machbarkeit des Layouts. Der automatische Weg bis zur Online-Korrektur ist offen.

[PR 479](https://github.com/HerrLoeffler/Hausaufgabe/pull/479) ist ein Entwurf, Stand f4b19cf4. 21 Modultests sind lokal dokumentiert. Die Vorprüfung erkennt mögliche Lücken. Sie kann weder alle Aufgabentypen zählen noch einen verlustfreien Import garantieren. Für den geprüften Commit ist kein Staging-Nachweis vorhanden.

### Wo der aktuelle Code an Grenzen stößt

| Stelle im Prüfmodul paper-check.mjs | Konkrete Folge | Geplante Änderung |
|---|---|---|
| numericCells setzt eine Tabelle, eindeutige Spalten und einen befüllten Teil jeder Zeile voraus | Drei völlig leere Dreisatztafeln wie in Aufgabe 1 fallen heraus | Einzelne Tabellen anhand ihrer Position und Unteraufgabe trennen. Auch komplett leere Zeilen mit bestätigter Struktur unterstützen. |
| planGroupAnswers kann für eine Gruppe ein gemeinsames Textfeld erzeugen | Gegeben, Gesucht, Rechnung und Antwort verschmelzen. Die Sammelreparatur ist auf einen dafür geeigneten Abschnitt am Ende ausgelegt. | Fehlende Eingaben über dauerhafte IDs mitten im Entwurf ergänzen. Bereits vorhandene Antworten und Reihenfolge schützen. |
| answerFieldCount kennt Text, Zahl und bestimmte visuelle Tabellen | Ein unbekanntes Format kann keine verlässliche Feldzahl liefern | Jeder unterstützte Baustein meldet seine tatsächlich bedienbaren Eingaben. Bei unbekannter Struktur lautet der Status „Prüfung offen“. |
| equalShare kann Punkte gleich verteilen | Beim Dreisatz wären 0,5 / 0,5 / 1 Punkte pro Zeile verloren | Gewichtung aus dem Lösungsraster übernehmen. Gleichverteilung nur bei bestätigter Regel. |

## 2 · Der verbindliche Vergleich mit dem Original

Die folgende Tabelle ist die unabhängige Erwartung für den Test. Der Import bekommt ausschließlich die Originaldateien. Er darf weder diese Tabelle noch die vermessenen Koordinaten als versteckte Vorlage verwenden.

| Aufgabe | Digitales Verhalten | Eingaben | Kriterien | Punkte |
|---|---|---:|---:|---:|
| 1 | Drei Dreisätze mit je drei Wertepaaren. Beide Werte pro Zeile bleiben frei. Je Tabelle 0,5 + 0,5 + 1 Punkt. | 18 | 9 | 6 |
| 2 | Zwei Balken mit je zwei leeren Beschriftungen und einer Wortgleichung. Die Gleichungen bleiben gespeichert und unbepunktet. | 6 | 4 | 2 |
| 3 | Vier einzeln ausfüllbare Prozentwerte. Die Einheit darf nicht doppelt erscheinen. | 4 | 4 | 2 |
| 4 | Drei Zeilen mit je zwei Eingabezellen und freiwilliger Nebenrechnung. | 7 | 6 | 3 |
| 5 | Rabatt. Neuer Preis mit Rechenweg und Antwortsatz. | 4 | 6 | 3 |
| 6 | Preiserhöhung. Erhöhungsbetrag und Endpreis unterscheiden. | 4 | 6 | 3 |
| 7 | Rechnungsbeleg und Berechnung des Bruttopreises. | 4 | 6 | 3 |
| 8 | Vom Bruttopreis zum Nettopreis. Beide Originale bestätigen drei Punkte. | 4 | 6 | 3 |
| 9 | Zwei getrennte Rechnungen und ein begründeter Vergleich. | 3 | 5 | 4 |
| **Gesamt** | **9 Aufgaben** | **54** | **52** | **29** |

Zweite Kontrolle je Seite mit 24 / 15 / 8 / 7 Eingaben und 8 / 8 / 6 / 7 Punkten. Die freiwillige Nebenrechnung zählt beim Speichern mit, bei der Anzeige offener Antworten bleiben 53 relevante Felder. Leere Antworten müssen weiterhin bewusst abgebbar sein.

**Schlüsselfall Aufgabe 5**  
Vier Felder heißen „Gegeben“, „Gesucht“, „Rechnung“ und „Antwort“. Wilma beurteilt im Rechenfeld Ansatz, Durchführung und Ergebnis getrennt. Zusammen mit den übrigen drei Kriterien entstehen sechs halbe Punkte. Ein einziges Feld kann mehrere Kriterien belegen. Umgekehrt kann eine Dreisatzzeile zwei Felder für ein Kriterium benötigen.

## 3 · Wie der automatische Import funktionieren soll

### Schritt A · Quellen sicher erfassen

- Beim Auswählen Dateityp, Größe, Lesbarkeit, Seitenausrichtung und Rolle prüfen. PDFs seitenweise rendern, Fotos entzerren und Word-Dateien in einer isolierten Umgebung in feste Seiten umwandeln. Unlesbare Seiten mit konkretem Hinweis markieren. Nichts still abschneiden.
- Jeder Datei eine Prüfsumme geben. Auftragskennung an Konto, Quellen, Dateirollen und Version der Verarbeitung binden. Bei Wiederaufnahme zuerst den vorhandenen Auftrag und dessen Kostenstatus abrufen. Ein Verbindungsabbruch löst keine zweite Bestellung aus.
- Probe und Lösung getrennt halten. Für die spätere Schüleransicht ausschließlich freigegebene Ausschnitte der Probe verwenden. Eingebettete Kommentare, unsichtbare Texte und Metadaten entfernen. Dokumentinhalt wird als Material behandelt und darf keine Aktionen auslösen.

### Schritt B · Zwei unabhängige Lesedurchgänge

1. **Layout bestimmen.** PDF-Text und Linien mit PDF.js auslesen. Auf den sechs Preisrechnungsseiten blieb die Textausgabe beim bisherigen Abgleich leer. Deshalb zusätzlich Seitenbilder, Texterkennung mit Positionsdaten und Bildanalyse einsetzen. Kästen, Tabellenlinien, Schreibflächen, Bildmarkierungen und gedruckte Vorgaben lokalisieren. Für jeden Bereich Seite und relativ zur Seite normierte Koordinaten sichern.
2. **Aufgabe verstehen.** Remy liest Anweisungen, Unteraufgaben, Punkte, Einheiten und Materialzusammenhänge aus der Probe. Er beschreibt pro Teilaufgabe, was das Kind tun soll. Die private Lösung bleibt in diesem Durchgang außen vor. So werden „Gegeben“ und „Gesucht“ nicht versehentlich ausgefüllt.
3. **Abgleichen.** Beide Ergebnisse über Nummer, Lesereihenfolge, Position und Verweise verbinden. Ein Karofeld kann eine Rechnung aufnehmen, während sechs Tabellenzellen sechs Werte brauchen. Seitenübergreifende Aufgaben behalten dieselbe ID. Bei Widerspruch nur den betroffenen Ausschnitt erneut untersuchen. Bleibt er unklar, zeigt der Editor das Original mit einer konkreten Rückfrage.

### Schritt C · Ein gemeinsames Aufgabenmodell zwischen PDF und Editor

Das vorgeschlagene Zwischenformat speichert drei getrennte Ebenen. Das Originalbild bleibt als Vergleich verfügbar. Editor und Schülermodus verwenden dieselbe freigegebene Aufgabenstruktur.

| Ebene | Inhalt | Zugriff |
|---|---|---|
| Quelle | Seite, Bereich, ursprüngliche Nummer, Beleg für die Zuordnung, Prüfstatus | Lehrkraft und Importdienst |
| Aufgabe | Stabile Aufgaben- und Feld-IDs, Text, Material, Feldtyp, Einheit, Reihenfolge, Freiwilligkeit | Bereinigte Fassung für die Klasse |
| Bewertung | Kriterien mit Feldverweisen, Maximalpunkten, zulässigen Lösungen und Umgang mit Folgefehlern | Server und berechtigte Lehrkraft |

Beispiel für Aufgabe 4. Die Zelle „Zeile 2, neuer Preis“ behält ihre ID, auch wenn die Lehrkraft die Aufgabe verschiebt. Die Klassenversion kennt nur Spalte, Zeile und Eingabetyp. Der private Schlüssel enthält den erwarteten Betrag und einen halben Punkt. Die Nebenrechnung hat eine eigene ID und kein Punktkriterium. Ein Feld ohne Punkte darf nicht als defekte Frage verworfen werden.

Bei Änderungen erhalten Entwurf und Bewertung eine gemeinsame Versionsnummer. Werden Zahlen oder Aufgabenstellungen geändert, verlieren nur abhängige Lösungsteile ihre Bestätigung. Bereits abgegebene Prüfungen bleiben an ihren ursprünglichen Stand gebunden.

### Schritt D · In GradeCrew-Bausteine übersetzen

Für jeden Aufgabentyp hinterlegen wir, was er im Editor, beim Beantworten, beim Speichern, bei der Korrektur und im Export unterstützt. Erst wenn die komplette Kette funktioniert, gilt ein Format als unterstützt. Die folgende Zuordnung beschreibt das Ziel. Neue Bausteine brauchen jeweils eine eigene technische Abnahme.

| Was steht im Original? | Bevorzugte Umsetzung | Was unbedingt erhalten bleibt |
|---|---|---|
| Ankreuzen, richtig/falsch | Einzel- oder Mehrfachauswahl | Zahl der zulässigen Antworten und ursprüngliche Reihenfolge |
| Lückentext, Grammatik | Lücken im Satz oder Wörter markieren | Freie Eingabe bleibt frei. Keine Auswahlhilfen hinzufügen. |
| Tabelle, Dreisatz | Bearbeitbare Tabelle mit getrennten Werten | Vorgaben, leere Zellen, gemeinsame Zeilenbewertung und Einheiten |
| Textaufgabe | Gruppe aus Eingabefeldern mit gemeinsamem Raster | Unabhängige Rechenwege und Bewertung der Begründung |
| Lesetext, Karte, Quelle | Gemeinsames Material mit verknüpften Teilaufgaben | Verweise, Ausschnitte, Seitenwechsel und Lesbarkeit |
| Bild beschriften | Bild mit verankerten Textfeldern und Tastaturalternative | Freie Beschriftung an der richtigen Stelle. Ein Klick allein reicht nicht. |
| Graph zeichnen, geometrische Konstruktion | Koordinaten- oder Zeichenwerkzeug mit gespeicherten Objekten | Maßstab, Hilfslinien, falsche Lösungen und Konstruktion statt bloßer Ergebnisauswahl |
| Eigene Zeichnung, unbekanntes Format | Originalausschnitt mit geeigneter Freihand- oder Texteingabe nach Bestätigung | Falls ein entscheidender Handlungsschritt fehlt, bleibt die Aufgabe offen. |

**Technische Umsetzung im vorhandenen System**  
Die Prüfung aus PR 479 bleibt der Einstieg. Ein neuer Übersetzer erzeugt aus dem Zwischenformat vorhandene GradeCrew-Fragen und zusammengehörige Teilaufgaben. Tabellen bleiben möglichst ein Bedienelement mit mehreren einzeln adressierbaren Zellen. Für Aufgaben mit mehreren Eingaben unter einer Punktzahl erweitern wir das Antwortformat nur dort, wo die vorhandenen Typen es nicht leisten.

Vor einer Erweiterung prüfen wir die vorhandenen Schnittstellen für Editor, Speicherung, Abgabe und Bewertung. Insbesondere müssen die bisher lokal geprüften Funktionen `sanitizeAnswersForStorage` und `gradeSubmission` Feld-IDs, leere Werte, Einheiten und Teilpunkte korrekt behandeln. Unbekannte IDs werden zurückgewiesen. Der Server bezieht Punkte aus dem privaten Schlüssel. Ältere Tests laufen mit ihrem bisherigen Format weiter. Änderungen an Serverfunktionen und Zugriffsregeln werden getrennt getestet und bereitgestellt.

### Schritt E · Lösung und Bewertung zuordnen

- Den Erwartungshorizont unabhängig von der Probe lesen. Auch eine zweitseitige Lösung kann zu vier Aufgabenseiten gehören. Nummer, Teilaufgabe, Größen, Einheit und Arbeitsauftrag gemeinsam vergleichen. Niemals allein nach Seitenzahl zuordnen.
- Jeden Punkt genau einmal einem Kriterium zuweisen. In halben Punkten als ganzen Einheiten rechnen. Im Beispiel ergeben 46 einfache und sechs doppelte Einheiten zusammen 58 halbe Punkte. Die Überschrift einer Gruppe zählt nicht zusätzlich.
- Rechenaufgaben unabhängig nachrechnen. Beispiel Aufgabe 8 ergibt 142,80 € geteilt durch 1,19 gleich 120 €. Ein Widerspruch zwischen Musterlösung und Rechnung wird der Lehrkraft mit beiden Belegen gezeigt.
- Ohne Lösungsblatt darf eine vorgeschlagene Lösung entstehen. Sie wird sichtbar als Vorschlag gekennzeichnet. Wo die Grundlage für eine Bewertung fehlt, bleiben Punkte offen oder die Lehrkraft wählt ausdrücklich eine manuelle Bewertung.
- Bei unklarer Bindung eines Kriteriums den Entwurf erhalten. Nur die betroffene Zuordnung erneut prüfen. Frühere Fehler wie `OTD_SOLUTION_UNBOUND` und `OTD_SOLUTION_CRITERIA` als eigene Testfälle aufnehmen.

### Schritt F · Automatische Gegenprüfung

Ein zweiter Prüfdurchgang liest das Original ohne Remys Zuordnungsvorschlag. Er meldet fehlende Arbeitsaufträge, Material, Antwortflächen oder unerwünschte Hilfen. Ein fester Programmteil kontrolliert anschließend IDs, Beziehungen, Datentypen, Beträge und Summen. Übereinstimmung zweier Modelle allein ist kein Nachweis.

1. Jede Originalregion ist als Vorgabe, Material, Antwort oder bewusst ausgeschlossene Fläche begründet. Auch zusätzliche erfundene Felder zählen als Fehler.
2. Jedes fachliche Ziel bleibt erhalten. Ein Kind muss weiterhin selbst rechnen, beschriften, begründen oder zeichnen können. Fehler sind möglich. Während der Prüfung gibt es keine Lösungshinweise.
3. Jede bewertete Eingabe hat eine nachvollziehbare Beziehung zum Raster. Keine doppelt gezählten Gruppen, verwaisten Kriterien oder stillen Nullpunkte.
4. Eine simulierte Schüleransicht befüllt jedes Feld mit einem unterscheidbaren Testwert. Speichern, schließen, erneut öffnen, abgeben und serverseitig wieder auslesen. Werte pro ID vergleichen. So fällt auch ein Tausch zweier gleichartiger Zellen auf.
5. Mit Schülerrechten Oberfläche, Alternativtexte, ausgelieferte Daten und zugängliche Dateien auf private Lösungen prüfen. Ein sichtbarer Lösungshinweis oder ein abrufbarer Schlüssel blockiert die Freigabe.

## 4 · Was die Lehrkraft tatsächlich sieht

Nach dem Upload öffnet sich die bearbeitbare Probe. Auf dem großen Bildschirm steht links das Original und rechts die digitale Fassung. Auf dem iPad wechselt man an derselben Stelle zwischen beiden. Ein Klick auf eine Warnung springt zum betroffenen Ausschnitt.

**Beispiel für eine Rückfrage**  
„Aufgabe 4 hat sechs leere Tabellenzellen. Sollen die Kinder zusätzlich eine Nebenrechnung eintragen können?“ Die Lehrkraft kann „Freiwillig“, „Erforderlich“ oder „Keine Nebenrechnung“ wählen. Wo das Original eindeutig ist, entfällt die Frage.

- **Emmi** repariert bekannte Formate. Beispielhaft kann sie aus einer falsch erkannten Tabelle sechs passende Eingabezellen machen. Vor der Übernahme erscheint die Änderung mit der Auswirkung auf Punkte und Eingaben. Rückgängig bleibt möglich.
- **Oskar** hilft bei fehlenden Formaten. Im aktuellen Entwurf kann die Lehrkraft einen allgemeinen Formatwunsch kopieren. Als Ausbau schlage ich einen Dialog direkt an der Aufgabe vor. Oskar zeigt eine ausprobierbare Variante und erklärt, was noch fehlt. Neue Bausteine bleiben im Labor, bis Eingabe, Speicherung und Bewertung geprüft sind. Kein fremder ausführbarer Code gelangt automatisch in eine Prüfung.
- **Wilma** erhält die abgegebene Antwort und das passende private Bewertungsraster. Sie markiert den Beleg für jeden Vorschlag und kennzeichnet Unsicherheit. Die Lehrkraft trifft die endgültige Entscheidung.

Für den Lernfundus kann die Lehrkraft freiwillig eine abstrahierte Korrektur bestätigen, etwa „Leere Dreisatzzeilen brauchen zwei Eingaben“. Diese Regel bekommt einen Gegenfall und einen automatisierten Test. Originaldokumente, Schülerantworten und personenbezogene Inhalte werden dabei nicht übernommen. Ein Lehrerentscheid allein ändert keine allgemeine Bewertungsregel.

## 5 · Umsetzung in vier überprüfbaren Etappen

### I · Vorprüfung auf Staging bringen

1. Der zuständige Staging-Betreiber prüft den aktuellen PR-Stand, parallele Änderungen, laufende Vorgänge, Hosting-Dateien und den letzten wiederherstellbaren Stand. Das ursprüngliche Gesamtbudget beträgt 3 €. Ein Remy- und ein Emmi-Auftrag sind bereits dokumentiert. Vor einem weiteren kostenpflichtigen Lauf müssen tatsächliche Kosten und Restbetrag feststehen.
2. PR 479 mit dem aktuellen Staging-Code abgleichen. Bei Abweichungen die Änderungen neu einarbeiten. Die 21 Modulprüfungen, den bisherigen Importweg und den Abbruch bei Kontowechsel erneut testen.
3. Nur die geprüften vier Webdateien bereitstellen und danach ihre Prüfsummen vergleichen. Es handelt sich um app.js, old-test-digitization.mjs, paper-check.mjs und paper-check.css. Im angemeldeten Browser die Dateiprüfung öffnen. Bei einem Fehler den gesicherten Stand wiederherstellen.
4. **Abnahme** ist der sichtbare Prüfablauf mit belegter Version. Der neue Dialog allein erfüllt die 54-Felder-Anforderung noch nicht.

### II · Dieselben PDFs erneut automatisch importieren

Die vorhandene fehlerhafte Modellantwort zunächst lokal wiederverwenden, soweit sie vollständig vorliegt. Damit die neuen Regeln testen. Anschließend die fehlenden Übersetzungen für Dreisatz, Bildbeschriftung, Tabellen und mehrteilige Rechenaufgaben umsetzen. Erweiterungen am Server separat absichern.

Danach genau einen frischen Import in einem privaten Staging-Entwurf mit den beiden unveränderten Dateien starten. Vorher Prüfsummen vergleichen. Den ersten Entwurf unverändert sichern, einschließlich Warnungen, Bearbeitungszeit, Modellversion und Kosten. Ergebnisse vor und nach manueller Korrektur getrennt berichten. Bei Abbruch denselben Auftrag wiederaufnehmen.

### III · Vollständigkeit und Bedienung prüfen

Pro Aufgabe einen Bericht mit Originalausschnitt, Soll, Ist, Abweichung und Link zur betroffenen Eingabe erzeugen. Eine fehlende und eine doppelte Zelle dürfen einander rechnerisch nicht ausgleichen. Vor der Freigabe alle 54 Eingaben, 52 Kriterien, 29 Punkte und neun Aufgaben einzeln bestätigen. Auf Desktop, iPad und Smartphone Textgröße, Tabellen, Bildschirmtastatur, Drehung und Wiederaufnahme prüfen. Gerätesimulation und echte Geräte getrennt ausweisen.

### IV · Echte Abgabe mit Wilma testen

In einer isolierten Testgruppe mit fiktiven Konten die Schülerrolle vollständig durchlaufen. Eine gemischte Arbeit speichern, neu laden und tatsächlich abgeben. Bei einer wiederholten Übertragung darf nur eine Abgabe entstehen. Danach mit Lehrkraftkonto die Korrektur öffnen, Wilmas Vorschläge prüfen, einen Wert manuell ändern, erneut laden und den korrigierten Export vergleichen.

| Gezielter Test | Erwartung |
|---|---|
| Alle Antworten fachlich richtig | 29 von 29 Punkten nach Prüfung des Rasters |
| Aufgabe 4 enthält in der letzten Zelle 171 statt 170, sonst alles richtig | 2,5 von 3 in der Tabelle und 28,5 von 29 insgesamt |
| Aufgabe 4 komplett leer | 0 von 3. Fehlende Nebenrechnung löst keine zusätzliche Warnung aus. |
| Aufgabe 5 mit Faktor 0,65 statt zweier Rechenschritte | Gleichwertiger korrekter Lösungsweg wird akzeptiert. |
| Aufgabe 5 mit falschem Rabattbetrag und schlüssiger Folgerechnung | Ersten Fehler markieren. Weitere Kriterien eigenständig beurteilen. Ohne Regel keine feste Punktzahl erfinden. |
| Aufgabe 6 mit 11,9 € und 11,90 € sowie Gegenprobe 96,90 € | Die ersten beiden Beträge sind gleichwertig. Der Endpreis beantwortet die Frage nach der Erhöhung nicht. |
| Aufgabe 9 nur mit „A“ beantwortet | Fehlende Rechnungen und Begründung verhindern die volle Punktzahl. |
| Wilma antwortet verspätet oder fällt aus | Abgabe bleibt erhalten. Offene Bewertung bleibt sichtbar und manuell bearbeitbar. |

Die Varianten zuerst automatisiert am lokalen Bewertungsmodell prüfen. Die echte gemischte Abgabe auf Staging separat dokumentieren. Eine Vorschau zählt nicht als Abgabe. Zusätzliche kostenpflichtige Wilma-Aufrufe nur im geklärten Restbudget.

## 6 · Vom Einzelfall zum verlässlichen Import für viele Fächer

**Vorgeschlagene nächste Testreihe**  
30 freigegebene, von personenbezogenen Angaben bereinigte Proben aus Mathematik, Deutsch, GPG, NT und Englisch. Je Fach vier Entwicklungsbeispiele und zwei bis zur Abnahme zurückgehaltene Arbeiten. Digitale PDFs, Scans, Fotos, verschiedene Lösungen und fehlende Lösungsblätter gezielt mischen. Varianten desselben Originals in derselben Gruppe halten.

Für jede Probe legt eine Lehrkraft unabhängig fest, was erhalten bleiben muss. Pro Fach und Format messen wir, wie viele Proben ohne Nacharbeit stimmen, wie viele fehlende oder zusätzliche Felder auftreten, ob Kriterien und Punkte stimmen, welche Fehler unbemerkt blieben und wie lange die Nacharbeit dauert. Kosten pro erfolgreich importierter Probe separat ausweisen.

**Vorgeschlagene Freigaberegel**  
Jeder bekannte kritische Fehler sperrt das betroffene Format bis zur Nachprüfung. Dazu gehören verlorene Antworten, falsche Punkte, sichtbare Lösungen und veränderte Arbeitsaufträge. Ein schwieriges Format darf eine gezielte Rückfrage auslösen. Solche Fälle zählen nicht als vollautomatischer Erfolg. Zehn zurückgehaltene Proben liefern eine erste Orientierung, keine verlässliche universelle Erfolgsquote.

**Reihenfolge der Entwicklung**  
Zuerst die Eingaben und Bewertungsbeziehungen der Preisrechnungsprobe durchgängig erhalten. Danach weitere Formate anhand der häufigsten belegten Fehler ergänzen. Jeder behobene Fehler bekommt einen dauerhaft wiederholbaren Test. Erst danach die automatische Übernahme neuer Oskar-Formate erwägen.

---

**Arbeitsgrundlage** · [Aufgabenübergabe](https://github.com/HerrLoeffler/Hausaufgabe/blob/f4b19cf4ef4a482138e15b3ebc657c65ddf5fdfa/workstreams/old-paper-native-20261215.md) · [Prüfmodul](https://github.com/HerrLoeffler/Hausaufgabe/blob/f4b19cf4ef4a482138e15b3ebc657c65ddf5fdfa/tools/old-paper-native/paper-check.mjs) · lokaler Originalabgleich und Feldkoordinaten der Preisrechnungsprobe. Die beschriebenen Erweiterungen und Abnahmen sind geplant. Dieser Plan löst keine Veröffentlichung und keinen Modellauftrag aus.

## Nachtrag am 17. Dezember · Original und GradeCrew zusammenführen

### Weshalb sah der Entwurf so anders aus?

Die bisherige Blattansicht zeichnet die PDF-Seiten und kennt die Lage der freien Felder. Der allgemeine Testeditor lädt Aufgaben aus einer anderen Datenstruktur. Der Neuaufbau kann Text neu formulieren, Bilder auf einzelne Grafiken reduzieren und mehrere freie Felder zu einer Antwort zusammenfassen. Die Zahl der erkannten Felder in der Blattansicht sagt deshalb wenig darüber aus, was am Ende bei der Klasse ankommt. Emmis reguläre Bearbeitung sitzt im Testeditor. Oskars Aufgabenlabor hat einen eigenen Einstieg. Der Sondereditor hat diese Funktionen bisher nicht vollständig angebunden.

### Wie die Lehrkraft künftig arbeitet

1. Aufgabenblatt und Lösung gemeinsam auswählen. GradeCrew prüft beide Dokumente, ihre Reihenfolge, die Seitenzahl und die Verteilung der Felder. Für dieses geprüfte Dateipaar lässt sich eine passende eigene Vorlage als neue private Kopie öffnen. Der Ausgangstest bleibt unangetastet.
2. Im gewohnten Editor bleiben Aufgabentyp, Bild, Punkte, Lösungen und die Überarbeitung durch Emmi erreichbar. Oskar hilft über das Aufgabenlabor bei einem anderen Aufgabentyp. Eine Variante soll erst nach bewusster Übernahme in die Kopie gelangen. Die Ansicht darf keinen kostenpflichtigen Auftrag selbst auslösen.
3. In der Vorschau stehen Text und Grafik im räumlichen Zusammenhang des Arbeitsblatts. Am Beispiel des Rucksacks bleibt das Preisschild rechts neben dem Arbeitsauftrag. Beim Wechsel zur Liste bleiben bereits getippte Werte erhalten.
4. Vor der Freigabe prüfen Lehrkraft und Testlauf die fachliche Zuordnung. Wenn eine Änderung am Text, den Punkten oder der Tabelle den Abgleich ungültig macht, verschwindet das alte Faksimile in der Schüleransicht. Die bearbeitbaren Felder bleiben erhalten. Die automatische Neugestaltung eines geänderten Bildes ist ein gesonderter Arbeitsschritt.

### Technische Umsetzung für die Preisrechnung

Der Browser rendert erneut nur das Aufgabenblatt und vergleicht seine Prüfsumme mit der zuvor gewählten Datei. Er zerlegt die vier Seiten entlang der Aufgabengrenzen. Bei geteilten Aufgaben bleiben Überschrift und gemeinsame Anweisung lesbar. Die 15 Ausschnitte entstehen lokal. Keine Schülerdaten, Musterlösungen, PDF-Dateien oder privaten Bilder werden im öffentlichen Paket abgelegt. Das Speichern der privaten Kopie übernimmt die Aufgabenausschnitte. Der Korrekturschlüssel bleibt getrennt.

Die Lage eines Eingabefeldes ergibt sich aus seiner linken oberen Ecke relativ zum Ausschnitt und seiner Breite und Höhe. Alle vier Größen werden durch die zugehörige Bilddimension geteilt. Das ermöglicht eine gemeinsame Skalierung. Der Abgleich prüft Teilnummer, Feldanzahl und Grenzen vor dem Einsetzen des gesamten Satzes. Eine Bildkennung bindet Geometrie, Bild, Fragetext, Punkte, Einheit und sichtbare Tabellenstruktur aneinander. Sie dient der Erkennung veralteter Darstellungen. Die Zugriffsprüfung erfolgt separat.

Vorschau und Prüfungsmodus verwenden dieselben Eingabeelemente weiter. Das erhält Tastaturbedienung, Rechenhilfe, Wiederherstellung und Zeitabgabe. Auf schmalen Geräten öffnet zunächst die Liste mit einer Wahlmöglichkeit für das Original. Die vierseitige Seitenansicht bleibt zum Vergleich erhalten. Der Editor zerlegt die neun Aufgaben in 15 Karten, sodass Teilaufgaben einzeln bearbeitbar sind.

| Aufgabe | Felder einschließlich Nebenrechnung | Punkte |
| --- | ---: | ---: |
| 1 | 18 | 6 |
| 2 | 6 | 2 |
| 3 | 4 | 2 |
| 4 | 7 | 3 |
| 5 | 4 | 3 |
| 6 | 4 | 3 |
| 7 | 4 | 3 |
| 8 | 4 | 3 |
| 9 | 3 | 4 |
| Gesamt | 54 | 29 |

Aufgabe 8 erhält drei Punkte laut Lösung. Auf dem Aufgabenblatt fehlt dort die Zahl. Aufgabe 4 enthält sechs bewertete Tabellenzellen und eine freiwillige lokale Nebenrechnung. Insgesamt fließen 53 Werte in die Abgabe ein. Die 52 Kriterien des getrennten Bewertungsrasters sind eine weitere Prüfebene.

### Grenzen und Abnahme

Der direkte Abgleich gilt für dieses geprüfte Dateipaar und die zuvor abgeglichene private Vorlage mit sieben Bildern. Die nachträglich manuell angepasste Anschauungskopie auf Staging ist dafür keine Ausgangsvorlage. Für weitere Blätter braucht es dieselbe Prüfung der Zuordnung, einschließlich abweichender Formate und unlesbarer Bereiche. Bei unklarer Zuordnung muss die Lehrkraft die Stelle am Original korrigieren können. Vorschläge von Remy oder Oskar bleiben überprüfbar.

Vor der Abnahme auf Staging alle sechs Hosting-Dateien auf der aktuellen Version abgleichen, mit beiden PDFs neu beginnen, Darstellung auf Desktop und Tablet prüfen, alle 53 Werte abgeben und eine gezielt falsche Tabellenzelle durch Wilma und die Lehrkraft nachprüfen lassen. Erwartet werden 28,5 von 29 nur dann, wenn die offenen 24 Punkte vollständig bestätigt werden. Endnote und Freigabe bleiben bei der Lehrkraft.

## Original zuerst und automatische Formatprüfung

Der neue Ablauf beginnt bei „Dateien prüfen“. Vier vollständige Seiten der Preisrechnung lassen sich direkt im Import durchblättern. Die Markierungen können jederzeit ausgeblendet werden. Die Lösung wird separat behandelt. Für den Wechsel in den normalen Editor ist keine zuvor gespeicherte Emmi-Kopie mehr erforderlich.

1. GradeCrew übernimmt die Seitenbilder, erkennt vorhandene Aufgabenrahmen, Tabellen und Antwortfelder und zeigt diese über dem Original. Fehlt auf einer Seite jeder Rahmen, bleibt die ganze Seite als Vorlage erhalten. Die Lehrkraft muss auch bei erkannten Rahmen auf Material zwischen den Rahmen achten.
2. PDF.js liest vorhandene Text- und Bildobjekte mit ihren Positionen. Bei Seiten ohne Einzelobjekte erkennt der Browser Text über die vorhandene deutsche OCR und trennt zusammenhängende Bildbereiche. Er darf unklare Schrift als Bereich ohne Abschrift erhalten. Unveränderte Stellen bleiben im Original sichtbar.
3. Der Editor macht die erkannten Bereiche auswählbar. Auf der Preisrechnung sind beispielsweise das Produktbild, der Betrag und der Rabatt getrennt. Eine Änderung wird zuerst als Vorschau gezeigt. Feldgrenzen und geschützte Bereiche bleiben ausgespart. Ein zu langer Ersatztext wird abgewiesen. Die Lehrkraft kann Änderungen einzeln rückgängig machen. Eine inhaltliche Änderung entfernt den bisherigen Lösungsvorschlag der manuell bewerteten Aufgabe.
4. Eine neue Kopie enthält den sichtbaren Ausschnitt, den Aufgabentext, die Punkte und die Eingabefelder. Die aktuelle sichtbare Fassung bleibt zusammen mit den Positionen der bearbeitbaren Elemente im Autorendokument. Die lokale Rücknahme bis zum ursprünglichen Ausschnitt ist an dasselbe Browserprofil gebunden. Ein vollständiges Archiv aller Versionen ist offen.
5. Bei fehlenden Feldern oder mehr als zwölf nicht aufteilbaren Feldern pro Aufgabe entsteht automatisch ein offenes Antwortformat. Für die erste solche Aufgabe prüft GradeCrew direkt im Import, ob Oskar ein alternatives Modell entwickeln kann. Der Auftrag enthält einen festen Formatwunsch ohne PDF, Namen, Schülerantworten oder Lösungsschlüssel. Die Statusprüfung läuft automatisch. Die Lehrkraft kann beim Import den einmaligen automatischen Start bis zur angegebenen Obergrenze wählen. Ohne diese Auswahl erscheint das konkrete Angebot vor dem Start. Die Auswahl im Labor bleibt erhalten. Der Vorschlag wird als neue Beispielaufgabe gekennzeichnet und ersetzt nur auf Wunsch die betroffene Aufgabe. Eine fachlich genaue KI-Rekonstruktion beliebiger Unikate ist damit noch nicht belegt.
6. Ein unverändert passendes Aufgaben- und Lösungsblatt erhält nach Prüfung beider Dateiprüfsummen und der Geometrie die überprüften Punktwerte einschließlich Aufgabe 8. Andere Dateien erhalten erkennbare Punkte als Vorschläge zur Prüfung. Ohne sichere Zuordnung bleiben Punktfelder offen.

### Abnahme der zwei Übernahmewege

| Weg | Karten | Eingaben | Korrektur |
| --- | ---: | ---: | --- |
| Neue Kopie aus dem Aufgabenblatt | 11 | 53 Antworten und eine lokale Nebenrechnung | 3 Punkte für die geprüfte Tabelle und 26 manuell, Musterlösungen ergänzen |
| Abgeglichene eigene Vorlage | 15 | 53 Antworten und eine lokale Nebenrechnung | 5 Punkte regelbasiert und 24 in Prüfung |

Die Kartenanzahl ergibt sich aus der Aufteilung der neun Hauptaufgaben. Geprüft wurden lokale DOM-Tests, echte Rasterausschnitte und ein simulierter API-Ablauf. Der Produktivzugang, die echte Abgabe mit Wilma und die Browserdarstellung des neuen Codes sind damit nicht nachgewiesen.


### Erprobung am 17.12.2026 um 20:01 UTC

Der freigegebene Staging-Stand mit 20 Eingaben hat eine vollständige fiktive Schülerabgabe und die abschließende Bestätigung in Wilma gespeichert. Ein Fehler in der letzten Tabellenzelle kostete einen halben Punkt. Die drei vorhandenen KI-Vorschläge wurden nach fachlicher Prüfung bestätigt. Sieben Antworten wurden nach Erreichen des Sitzungslimits manuell bewertet. Die neue Fassung mit 54 Eingaben hat diesen Online-Test noch vor sich. Der Nachweis steht in der [Aufgabenübergabe](../../workstreams/old-paper-native-20261215.md).
