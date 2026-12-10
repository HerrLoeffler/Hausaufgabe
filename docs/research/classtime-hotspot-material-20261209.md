# Classtime: Bild-Hotspot, Begleitmaterial und Plattformabdeckung

Stand 09.12.2026 · GC-EXTENDED-QUESTION-TYPES-01 / GC-PEDAGOGY-KB-01 · ausführender Classtime-Analysechat, bestehender Draft PR462. Ergänzt den [bisherigen Praxisbericht](classtime-ui-praxis-20261208.md) und den [Aufsatzvergleich](classtime-aufsatzvergleich-20261208.md).

## Auftrag und Ergebnis

Martin hat mit den Screenshots ausdrücklich den **Fragetyp Bild-Hotspot** gemeint: richtige Stellen in einer Grafik anklicken. Die davor vermutete Klassenauswertung ist ein gesonderter früherer Wunsch und bleibt offen. Die Begriffsklärung ist erledigt. Außerdem soll Begleitmaterial als Idee erhalten bleiben: links lesen, rechts Fragen beantworten, bei Bedarf auf Papier.

Bild-Hotspot wurde im normalen Editor erstellt, gespeichert und wieder geöffnet; eine reguläre Session mit einem synthetischen Gast wurde beantwortet, bewertet, endgültig abgegeben und beendet. Begleitmaterial wurde auf Desktop, emulierter Tablet- und Handybreite sowie im heruntergeladenen Aufgaben-PDF geprüft. Die bestehenden vier Fragen wurden erhalten; genau eine zusätzliche Hotspotfrage, eine neue reguläre Session und ein synthetischer Gast. Keine echten Schülerdaten, Abos, Zahlungen, Einladungen oder OAuth-Freigaben.

**Einordnung des abgegrenzten Rechercheauftrags: 8/10 Nähe zum Abschluss.** Der Hauptablauf und die wesentlichen Navigationsbereiche sind tatsächlich untersucht und die Konsequenzen dokumentiert. Offen bleiben insbesondere vollständige Tastaturabgabe, echte Touchgeräte, einzelne institutionelle Funktionen und Kooperation/Challenges im Endablauf. Das ist keine Bewertung der GradeCrew-Implementierung und kein gemessener Abdeckungsprozentsatz.

## Hotspot: Aufbau und reale Bewertung

Eigene Grafik mit drei beschrifteten Formen: A Kreis, B Quadrat, C Dreieck. Auftrag: „Lies links. Markiere rechts die Figur ohne Ecken und die Figur mit genau drei Ecken.“ Vier Punkte, Mehrpunktmodus. Zwei geschlossene Zielpolygone, A und C; B ist Distraktor. Gespeicherter Lesetext erklärt die Eckenzahlen; gespeicherte Lösungserklärung benennt A und C.

Im Editor muss ein Polygon geschlossen werden, bevor die Frage speicherbar ist. Der Einpunktmodus beschreibt eine beliebige passende Region als ausreichend; der Mehrpunktmodus verlangt die Zielregionen zusammen. Nur der Mehrpunktmodus wurde hier vollständig abgegeben. Lernende müssen für einen weiteren Marker ausdrücklich „Neuen Punkt hinzufügen“ wählen; ein weiterer Bildklick verschiebt sonst den aktiven Punkt.

Die Session verwendete die vorhandene Einstellung „Teilpunkte (ohne Abzug)“. Alle Fälle wurden über reguläres Antworten und Antwortändern mit demselben Gast geprüft:

| Tatsächlich gesetzte Marker | Sichtbare Bewertung |
|---|---:|
| A | 2/4 |
| C | 2/4 |
| A + C | 4/4 |
| A + B + C | 2,67/4 |
| B | 0/4 |

Abschließend A+C bei 390px Breite erneut abgegeben: 4/4. In der Lehrkräftematrix unabhängig 4,00 rückgelesen. Endgültige Abgabe durch „Abgeben und beenden“, anschließend „done_all“-Beleg; Lehrkraftsession zeigt nach regulärem Ende „Beendete Session“ und „Reaktivieren“. Die kurzzeitig wechselnden Abschlussmeldungen der Schüleransicht belegen keine zusätzlich geprüfte Schüler-PDF-/Lösungsansicht nach Sessionende.

**Transfer zu VIS01:** GradeCrews vorhandenen Bildbereichstyp verwenden und den aktuellen Vertrag vor Änderung lesen. Modus „eine passende Stelle“ und „alle geforderten Stellen“ sprachlich klar unterscheiden. Anzeige des aktiven Markers, Hinzufügen/Entfernen und verlangte Trefferzahl verständlich machen. Raten durch beliebig viele Zusatzpunkte in der Bewertung berücksichtigen. Die beobachteten 2,67 Punkte nicht ungeprüft übernehmen; bei GradeCrews halben Punkten einen ausdrücklichen fachlichen Bewertungsvertrag wählen. Grenzpunkte, doppelte Treffer derselben Region, überlappende Regionen, leere Antwort und maximale Markerzahl sind weitere notwendige eigene Vertragsfälle, hier nicht als getestet ausgeben.

## Begleitmaterial: Digital und Papier

Desktop: Quelle links neben der Frage, Trennung verschiebbar und Panel einklappbar. Auch in der Lehrkraftkorrektur zugänglich. Das tatsächlich gespeicherte Material blieb nach Wiederöffnung erhalten.

Bei 768×1024 und 390×844 im Browser wird Material als seitliches Panel über der Frage angezeigt. Damit lesen und antworten dort nicht gleichzeitig nebeneinander. Auf Handybreite ließ sich das Panel schließen und die skalierte Grafik korrekt mit zwei Treffern beantworten. Viewport danach zurückgesetzt. Das sind Browseremulationen, keine physischen iPad-/Handytests.

Das offizielle [Begleitmaterial-Handbuch](https://help.classtime.com/de/articles/48830-Begleitmaterial-Panel), am 09.12.2026 gelesen, beschreibt Textmaterial pro Frage; Wiederholung über mehrere Fragen erfolgt durch Kopieren. Lernende erhalten dort keinen Materialdownload. PDF-/Bildmaterial im Panel wird in dieser Quelle nicht als unterstützt beschrieben. Diese Dokumentationsangaben sind von den eigenen Bedienbelegen zu unterscheiden.

**Druck tatsächlich geprüft:** „Ausdrucken“ des gesamten eigenen Sets erzeugte ein zweiseitiges Aufgaben-PDF. Beide Seiten wurden als Text gelesen, Seite2 zusätzlich gerendert und visuell geprüft. Die neue Hotspotgrafik ist vollständig vorhanden. Der zugehörige Lesetext steht jedoch nicht auf dem Blatt; stattdessen QR-Code und Webverweis auf Begleitmaterial. Damit ist dieses getestete PDF für eine vollständig analoge Bearbeitung der Leseaufgabe allein unvollständig. Nicht auf sämtliche Classtime-Exportarten verallgemeinern.

**GradeCrew-Idee, noch keine Umsetzung:** eine gemeinsame Quelle mehreren Fragen zuordnen; auf Desktop daneben lesen, auf schmalen Geräten zwischen Quelle und Fragen wechseln und die Antwort dabei erhalten. Separates druckbares Quellenblatt mit Titel, Seitenzahlen und eindeutigen Aufgabenverweisen anbieten; Quelle optional mit Aufgaben gemeinsam exportieren. Keine Lösungen oder privaten Bewertungsdaten im Quellenblatt. Materialversion beim Veröffentlichen an den Prüfungsstand binden. Bestehende Materialerstellung, Medienablage und Publishprüfung verwenden, kein zweites Upload-/Job-/Billing-System anlegen. „Aufgaben aus Material erzeugen“ und „Quelle während der Bearbeitung anzeigen“ sind verschiedene Produktfähigkeiten; der vorhandene Material-UI-Arbeitsstand ist kein Beleg, dass die neue geteilte Schüleransicht bereits auf Staging läuft.

## Weitere Aufgabenformen: untersuchte Bedeutung

Zusätzlich zu den früheren echten Kurztext-/Aufsatz-/Lückentextabgaben wurden sechs weitere Editorformen geöffnet und ohne neue Frageanlage untersucht:

| Form | Beobachteter Aufbau | Erkenntnis für GradeCrew |
|---|---|---|
| Multiple Choice | Mehrere richtige Checkboxen, formatierte Optionen, eigenes Bild je Option | Einzel- und Mehrfachwahl sichtbar unterscheiden |
| Richtig/Falsch | Zwei feste Optionen mit Lösungsauswahl | Schlanker Editor für einfache Entscheidung |
| Sortieren | Geordnete Richtextzeilen | Keine Bildkartenunterstützung aus Textzeilen behaupten |
| Kategorisieren | Eine Radioauswahl je Tabellenzeile | Genau eine Kategorie pro Aussage |
| Matching/Checkboxen | Mehrere Checkboxen je Zeile | Mehrfachzuordnung hat anderen Bewertungsvertrag |
| Text hervorheben | Vorbereitete Auswahlgruppen im Text und Vorschau | Autorisierte Textauswahl ist kein freies Markieren beliebiger Stellen |

Für Hervorheben wurde die eigene Vorschau „Ein [*Dreieck; Kreis] hat [vier; *drei] Ecken.“ geprüft; Dreieck und drei werden als korrekt gezeigt. Keine Schülerabgabe dieses Typs behauptet. Lückentexteditor nochmals geöffnet; das offizielle [Fragetypen-Handbuch](https://help.classtime.com/de/articles/37781-erklarung-der-fragetypen) erläutert freie und auswählbare Lücken, auch gemischt. Menüeinträge und Variantenzahl nicht als widersprüchliche Produktzahl behandeln.

## Plattformabdeckung statt pauschalem „alles getestet“

Der frühere Bericht enthält die 23 Neuerungseinträge und die vollständige erste angemeldete Erkundung. Dieser Nachtrag erweitert sie; die alten Prüfungen wurden nicht unnötig wiederholt.

| Bereich | Belegter Umfang | Grenze |
|---|---|---|
| Fragensammlung/Editor | Eigene Sets, neue Frage, Speichern/Wiederöffnen, Typwechsel, Validierung, Richtext; 11 Menütypen betrachtet | Nicht jeder Typ mit jeder Kombination abgegeben |
| Material/Medien | Eigene PNG, Zielpolygone, gespeicherter Lesetext, Desktop/Tablet-/Handybreite | Panel-PDF-/Bildimport nicht nachgewiesen |
| Schülerweg | Früher SC/Kurztext/Lücke/Aufsatz, jetzt Hotspotgegenfälle und Endabgabe | Physische Geräte, vollständige Tastaturreise offen |
| Live-Korrektur | Matrix, Antwortdialog, frühere manuelle Dezimalpunkte/Kommentar; jetzt Hotspotscore und Abgabequittung | Kein KI-Gütemaß und keine individuelle Rubrikvollautomatik abgeleitet |
| Sessionsteuerung | Regulärer Start/Ende, Sichtbarkeit und vorhandene Teilpunkteeinstellung; frühere Notenskala | Institutionelle Sperr-/SEB-Abnahme zurückgestellt |
| Bibliothek/Ordnung | Sets, Ordner/Mehrfachauswahl, öffentliche Sammlung, Suche/Vorschau | Kein Fremdmaterial in GradeCrew kopiert |
| Sessions/Archiv | Aktive und beendete Sessions, Suche/Filter/Labels, Vorlage getrennt vom Durchlauf | Keine Archivlöschung und keine Datenmigration |
| Klassen | Klassenliste und Erstellungsdialog, Name/Fach/optionale Stufe | Abgebrochen; kein Import, keine echten Klassen oder Einladungen |
| Export/Druck | Früher Exportoptionen betrachtet, jetzt Aufgaben-PDF tatsächlich heruntergeladen und geprüft | Excel, alle Schüler-PDF-Varianten und ZIP-Inhalte nicht geprüft |
| Profil/Plattformhilfe | Profilnavigation, Sprachen, Hilfe/Neuerungen; früher Tarifansicht gelesen | Kein Kauf, Profiländerung oder Rechtewechsel |
| Kooperation/Challenges/KI-Import | Sichtbare Einstiege bzw. offizielle Beschreibungen | Kein vollständiger praktischer Endablauf |

## Konkrete Lernpunkte und Anschluss

1. **Begleitmaterial / MOD08:** gemeinsamen Quellenbezug, geteilte Desktopansicht, mobilen Wechsel und vollständiges Quellen-PDF als Idee im bestehenden Materialfachweg ausarbeiten. Kein fest beschlossener Funktionsumfang aus Martins „könnte“ ableiten.
2. **Bild-Hotspot / VIS01:** jetzigen GradeCrew-Editor, Schülerweg und serverseitige Punkte gegen die obigen Gegenfälle prüfen; nur belegte Lücken isoliert ergänzen. Vorhandene ältere Stagingbelege erhalten, keinen zweiten Hotspottyp bauen.
3. **Ordnung:** wiederverwendbare Testvorlage von einzelnen Durchführungen trennen; beendete Durchläufe auffindbar lassen. Nicht nach Abschluss unsichtbar verschwinden lassen.
4. **Bewertung:** direkt vom Matrixfeld zur konkreten Antwort und zum passenden Kriterium; offene, fehlende und unbestätigte Zustände nicht als null Punkte darstellen. Der frühere Lernüberblick bleibt eigener offener Anschluss.
5. **Bedienbarkeit:** Nach dem Speichern tatsächliches Ergebnis rücklesen. Ein älterer Solo-Übungslink zeigte noch den alten Fragenstand; deshalb aktuelle normale Session verwendet. Native AX-Werteintragung aktualisierte das Richtextmodell zunächst nicht; durch normale Tastatureingabe und Wiederöffnung korrigiert. Beides nicht als belegten Datenverlust ausgeben.

Nächster ausführbarer Produktanschluss: im bestehenden aktuellen GradeCrew-Bildbereichsweg die obige Bewertungs- und Bedienmatrix gegen den tatsächlichen Stand abgleichen und nur konkrete Abweichungen beheben; die Materialidee im vorhandenen Materialauftrag mitführen.

Recherche und Dokumentation liegen auf docs/classtime-analysis-20261208 / PR462. Keine neue GradeCrew-Runtimeimplementierung, Integration, Stagingbereitstellung oder Productionänderung durch diesen Test. Keine neue Papierfall-KI-Runde und kein Budget-/Ledgerreset. Private Browserkennungen, Session-/Gastdetails und Druckbelege bleiben im lokalen Forschungscheckpoint.
