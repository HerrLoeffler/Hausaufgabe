# Vertiefung der Testgüte für GradeCrew

GC-PEDAGOGY-KB-01, freigegeben am 31. Dezember 2026 durch Martin. Fortsetzung im vorhandenen PR 487 auf `docs/testguete-20261230`. Ausgangspunkt ist e436e15a. Geplantes Höchstbudget sind 16 Stunden ab 30.12.2026 23.06 UTC. Die tatsächliche Laufzeit und abgeschlossene Arbeit werden gesondert dokumentiert. Ein Budget ist kein Nachweis geleisteter Stunden.

## Ziel und Ergebnis

Remy soll die Verbindung von Unterricht, Lernziel, Aufgabenanforderung und Punktverteilung begründen können. Emmi soll begründete Mängel erkennen und geeignete Aufgaben erhalten. Wilma soll Einzelkriterien, alternative Lösungen, Teilpunkte und Ungewissheit nachvollziehbar behandeln können. Der Fundus muss wissenschaftliche Befunde, übertragene Empfehlungen und selbst entwickelte Beispiele unterscheiden.

Gesichert werden ein Quellenregister mit Fundstellen und Grenzen, mindestens 20 Formatprofile, sechs fachliche Profile für die bayerische Mittelschule, eine ausgebaute Regel- und Fallabdeckung, eine gezielte Liste schwieriger Fälle und ein reproduzierbarer Datenbankexport. Umfangszahlen sind Planungsziele. Für jeden geprüften Datensatz zählen die fachliche Verschiedenheit und der dokumentierte Kontext. Automatisch erzeugte Varianten werden gesondert gezählt.

Der frühere Plan nennt 200–300 Quellen, 120–180 Regeln, 300–500 Prüffälle und 500–1.000 Schülerantworten als mögliche Ausbauziele. Diese Mengen werden nur übernommen, soweit jede Ergänzung einen belegten Zweck erfüllt und fachlich geprüft werden kann. Die eigenständige Validierung realer Prüfungen durch Lehrkräfte und Schülerdaten bleibt ein weiterer Arbeitsabschnitt. Die Wissensarbeit erhält keine Produktivfreigabe.

## Arbeit bis zur ersten Qualitätsentscheidung nach sechs Stunden

1. In ungefähr 30 Minuten Ausgangsstand und bekannte Mängel prüfen, Such- und Auswahlverfahren festhalten und den ersten Checkpoint sichern.
2. Etwa 90 Minuten für parallele Vertiefung von Messung, digitalen Formaten und KI-Korrektur verwenden. Primärtexte und widersprechende Befunde bevorzugen. Abstracts als solche markieren und entscheidende Behauptungen möglichst am Volltext prüfen.
3. Etwa 60 Minuten für 20 Formatprofile verwenden. Lernziel, geeignetes Antwortverhalten, fremde Anforderungen, Ratewege, Punktevertrag, Bedienung und gutes/schlechtes Beispiel erfassen.
4. Etwa 60 Minuten für fachliche Profile und unbekannte Gegenpaare verwenden. Zunächst Mathematik, Deutsch und GPG, anschließend Englisch, Natur und Technik sowie Wirtschaft und Beruf.
5. Etwa 45 Minuten für die Integration der Belege, neue Datenbanktabellen und Abdeckungsabfragen verwenden. Bestehende IDs und historische Prüfergebnisse erhalten.
6. Etwa 75 Minuten für getrennte Gegenprüfungen, Rechenkontrolle und die Qualitätsentscheidung verwenden. Bekannte Aufgaben oder in Regeln erkennbare Lösungen zählen nicht als unabhängige Prüfung.

Die Zeiten sind Orientierungswerte innerhalb eines gemeinsamen Budgets. Parallel laufende Agentenstunden werden nicht als verstrichene Arbeitszeit ausgegeben.

## Die verbleibenden zehn Stunden

Je zwei Stunden für offene Evidenzfragen, fachspezifische Anforderungen und Korrekturfälle vorsehen. Etwa zweieinhalb Stunden für unbekannte Gegenprüfungen und gezielte Astra-Prüfungen einplanen. Etwa anderthalb Stunden für technische Prüfung, Lesefassung, Export und Übergabe reservieren. Wenn ein Befund die Reihenfolge ändert, Anlass und verbleibende Arbeit im Checkpoint festhalten. Keine Wartezeit erzeugen, nur um ein Zeitbudget auszuschöpfen.

## Fachaufträge und Dateien

Die Hauptarbeit liegt beim bestehenden Fachchat Testgüte. Drei Sol-Fachaufträge erhalten getrennte Verzeichnisse unter `vertiefung/` und schreiben keine gemeinsamen Stammdateien.

| Fachauftrag | Eigentum | Arbeit und Abnahme |
|---|---|---|
| Messung | `messung/`, Quellen V01–V49 | Präzision, Schwellen, kleine Stichproben, Kennzahlgrenzen, Varianten und Fairness. Quellenzugang und Transfergrenzen belegen. |
| Digitale Formate | `formate/`, Quellen I01–I49 | 20 unterschiedliche Formatprofile mit Kontext, Gegenbeispiel und Bewertungsvertrag. Technische Eigenschaften und Lernwirksamkeit trennen. |
| KI-Korrektur | `korrektur/`, Quellen C01–C49 | Teilpunkte, Rubriken, Verzerrungen, Alternativantworten, OCR und menschliche Kontrolle. Keine Genauigkeit der Produktfigur aus Fremdstudien ableiten. |
| Hauptchat | Übrige Vertiefungsdateien und bestehender Fundus | Fachprofile, Fälle, unabhängige Prüfung, Datenbank, Quellenkontrolle, gezielte Integration und Checkpoints. |

Angefordert wird für anspruchsvolle Facharbeit `gpt-6.1-sol` mit `high`. Grund sind widersprüchliche Evidenz, Bewertung von Teilantworten und der Transfer auf digitale Klassenarbeiten. Die Modellwahl erfolgt an einer unterstützten Aufgabengrenze. Beobachtete Laufzeitwerte und angeforderte Einstellungen werden getrennt erfasst. Routinepflege kann Luna mit medium übernehmen. Astra mit xhigh ist für begründet ungelöste Fachfragen freigegeben.

## Wann ein Fall eine Astra-Prüfung erhält

Ein Fall wird erst nach einem dokumentierten Sol-Prüfversuch vorgeschlagen. Er muss eine konkrete offene Fachfrage und mindestens einen der folgenden Anlässe enthalten.

- Geeignete Quellen widersprechen sich nach dem Abgleich von Zielgruppe, Merkmal und Prüfungszweck weiterhin.
- Zwei unabhängige Bewertungen führen bei vollständigem Kontext zu verschiedenen Einzelpunkten, Entscheidungen oder Noten.
- Eine fachlich wichtige Regel führt trotz geklärter Angaben zu unvereinbaren Bewertungsfolgen.

Jeder Vorschlag benennt die Aufgabe, vollständigen nötigen Kontext, betroffenen Regel-IDs, passende Quellen und Fundstellen, die strittigen Ergebnisse, den bisherigen Klärungsversuch und die Frage für Astra. Kurze prüfbare Ergebnisbegründungen werden gespeichert. Private Denkprotokolle werden nicht angefordert oder abgelegt.

Fehlender Kontext, fehlender Volltext, Netzwerkfehler und ein bloß ungewöhnlicher Aufgabentyp sind eigene Bearbeitungszustände. Eine große Zahl offener Fälle löst eine Prüfung der Kriterien aus. Sie begründet keine pauschale Weitergabe an Astra und keine künstliche Quote. Eine normale Sol-Stichprobe prüft auch unmarkierte Fälle, damit die Markierung keine schwierigen Fehler übersieht.

Astra kann die Frage klären, bedingt beantworten oder offen lassen. Vorherige Ergebnisse bleiben erhalten. Bei schulrechtlicher oder pädagogischer Zuständigkeit wird die tatsächlich nötige Fachentscheidung kenntlich gemacht. Ein stärkeres Modell erteilt keine Schulfreigabe.

## Fachliche und technische Abnahme

- Alle 58 bisherigen Regeln besitzen ausdrücklich zugeordnete Fälle. Gute unveränderte Aufgaben, fehlerhafte Aufgaben und fehlender Kontext sind vertreten.
- Korrekturfälle prüfen Einzelkriterien und Punktevektoren. Gleiche Gesamtsummen allein gelten nicht als Treffer.
- Gegenpaare ändern genau die fachlich entscheidende Eigenschaft. Zahlen-, Schreib- und Reihenfolgevarianten werden als verwandte Familien geführt.
- Erwartungsschlüssel entstehen vor der Gegenprüfung. Prüfende erhalten weder Schlüssel noch lösungsverratende Beispiele. Zurückgehaltene Fälle werden nach fachlichen Familien getrennt.
- Quellenkarten dokumentieren Volltext, Abstract oder amtliche Fundstelle und die Grenzen der Übertragung. Aus einer Empfehlung entsteht keine wissenschaftliche Wirksamkeitsbehauptung.
- Fremdschlüssel, eindeutige IDs, Links zwischen Regeln/Fällen/Quellen, Rollenabruf, Teilpunkte, Abdeckung und Export werden reproduzierbar geprüft.
- Genauigkeit, Fehlalarme, übersehene Mängel, Punkteabweichungen, offene Entscheidungen und deren Nenner werden getrennt berichtet. Synthetische Fälle ergeben keinen Produkt- oder Schulnachweis.

## Sicherung und Zuständigkeit

Vor längeren Prüfungen und nach sinnvollen Teilschritten werden Dateien mit Commit auf dem bestehenden Branch gesichert. Die Übergabe nennt PR, tatsächlichen Remote-SHA, laufende Aufträge und Restarbeit. TODO erhält nur die Ergänzung zum bestehenden Wissensauftrag. Der bisherige Runtime-Pool und fremde PRs bleiben bei ihren Zuständigen. Stufe ist `branch_only`, solange keine passende spätere Stufe belegt ist.

Der gelesene Skill `gradecrew-learning-handoff` ist für persönliche Lernübungen bestimmt und wird hier nicht angewendet. Verwendet werden die Skills für parallele unabhängige Fachaufträge und Prüfung vor Abschluss. Im Dokumentationsumfang werden SEC02 sowie PRIV07/12 für datenfreie Beispiele und nachvollziehbare Beleggrenzen geprüft. Die anderen Produktkontrollen werden durch diese Wissensarbeit nicht erneut behauptet.
