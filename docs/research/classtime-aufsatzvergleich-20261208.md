# Aufsatzvergleich: echte Abgabe, Teilbewertung und Wilma

8. Dezember 2026. GC-EXTENDED-QUESTION-TYPES-01 / GC-PEDAGOGY-KB-01, Fortsetzung von PR462 und bestehender Wilma-/Langtextplanung PR425. Ausschließlich selbst erstellte Aufgaben und fiktive Schülertexte, kein SEB, keine echte Klasse oder Productionänderung.

## Tatsächlicher Umfang

Zwei Aufgaben je20P: Erlebniserzählung mit variabler sinnvoller Handlung und Stellungnahme zur täglichen stillen Lesezeit mit ausdrücklich gleichwertiger Zustimmung/Ablehnung. Kriterien vor den Antworten festgelegt; beide Aufgaben manuell im normalen GradeCrew-Stagingeditor und im privaten Classtime-Set als langer Text angelegt.

GradeCrew: je zwei reguläre fiktive Abgaben. A enthält eine ausgearbeitete Erzählung mit3175Zeichen/510Whitespacewörtern und eine Stellungnahme mit6116Zeichen/858Whitespacewörtern. B enthält eine schwache Erzählung mit919Zeichen und eine begründete Gegenposition mit2796Zeichen/403Wörtern. Seitenzahl hängt vom Satz ab; die gemessenen Textlängen sind der Beleg.

Classtime: eine fiktive Gastabgabe mit denselben A-Texten, private Session36A5F6 beendet. Setc24c9195-628a-450c-93bd-37d5bf9e5486 bleibt privat. Keine öffentliche Bibliotheksfreigabe, Einladung, Nachricht oder Zahlung. Verwendete Fiktionen enthalten keine tatsächlichen Schülerdaten.

## Beobachtungen

| Prüfung | Tatsächliches Ergebnis | Folgerung |
|---|---|---|
| GradeCrew Langtext | Schülerformular6116Zeichen ohne Limitanzeige, reguläre Speicherung bestätigt; Lehrerantwort exakt4000Zeichen, Schlussmarker fehlt und Satz bricht ab | P0: vollständigen versionsgebundenen Langtextvertrag vor Freigabe prüfen; höhere KI-Grenze repariert vorherigen Verlust nicht |
| Lokaler Speicherabgleich | Vorhandene Routine reproduziert5019→4000Zeichen | Quellbefund unterstützt den realen Abgabefehler; kein Fixnachweis |
| Wilma Erzählung A | 20/20, unsicherer Vorschlag | Kriterien grundsätzlich erfüllt; keine universelle Gütequote |
| Wilma Erzählung B | 9/20, unsicherer Vorschlag; fehlendes Problem/Spannung/Höhepunkt erkannt | Teilpunkte unterscheiden Qualität, aber einzelne Kriteriensummen fehlen |
| Wilma Begründung | Gute Gesamtbegründung endet mitten im Wort | Strukturierte Kriterien-/Belegausgabe statt sehr kurzem Gesamttext nötig |
| Weitere KI-Prüfung | Expliziter Start für Stellungnahme B am Sitzungskontingent blockiert | Nicht wiederholt/umgangen; keine Qualitätsaussage über Bewertung einer Gegenposition |
| Classtime Langtext | Vollständiger6116Zeichen-Text einschließlich Schluss/Kontrollmarker im Lehrerdialog | Aufsatzeditor und vollständige Verarbeitung als konkrete Referenz |
| Classtime Bewertung | Keine automatische KI-Validierung im getesteten Konto; manuelle Dezimalpunkte; Raster laut UI noch nicht verfügbar | Gesamtpunkte plus Textmuster sind kein strukturiertes Aufsatzraster |
| Classtime teilweise korrigiert | Technischer Bedienwert17.5/20 für Aufgabe1, Aufgabe2 weiter ungeprüft/?/20; nach Freigabe trotzdem17.5/40 und44% gesamt | Offene Leistungen von abschließendem Prozentwert und Note unterscheiden |
| Classtime Reload | Erster Aufsatz und17.5-Punkte korrekt sichtbar | Frühere PHMQ5I-Detaildiskrepanz hier nicht reproduziert, keine allgemeine Defektbehauptung |
| Exportauswahl | Gemeinsamer Export mit Excel/PDF gesamt und Schüler-PDF, Unterauswahl für einzelne/gemeinsame Dateien bzw.ZIP | Ein gemeinsamer GradeCrew-Exportbutton sinnvoll; tatsächliche Exportdateien hier nicht geprüft |

Die17.5Punkte sind ein selbst gewählter UI-Prüfwert und KEIN unabhängiges fachliches Urteil gegen Wilmas20/20. Endnoten in GradeCrew nicht bestätigt. Keine aus zwei Beispielen errechnete Modellgenauigkeit. Provideranzahl/Usage/Kostenquittungen für diese Fortsetzung nicht verfügbar; sichtbare Vorschläge sind keine solchen Quittungen.

## Nutzerwünsche und Umsetzungseinordnung

- Bewertungsregel statt einer vermeintlich einzigen Musterlösung, bei freier Satzbildung etwa alle Satzglieder genau einmal und finites Verb an zweiter Satzgliedposition. Eine ausdrücklich geforderte feste Grundstellung ist ein anderer Auftrag. Keine aus Beispielen erfundene globale V2-Regel für beliebige Sortieraufgaben.
- Ein kleines Wilma-Textfeld, daraus bewusste neue Vorschläge. Merkfunktionen sekundär, bestätigte Punkte bleiben bis zur Freigabe erhalten.
- Bewertungsschlüssel je Aufsatzaufgabe (Kriterien/Teilpunkte) und Notenschlüssel (Punkte→Note) getrennt. Vorhandene persönliche Deutsch-/Kunstbögen wurden privat gelesen, nicht in diesen öffentlichen Bericht kopiert. Für Schreibplan, Bildbezug und Handschrift muss tatsächlich beurteilbares Material vorliegen; fehlender Kontext ist nicht automatisch ein fachlicher Nullpunktbefund.
- Handschrift zuerst, anschließend wortgetreu tippen; Lehrkraft kann Papierkorrektur mit KI-Vorschlag vergleichen. Als fiktiver Schülerhinweis tatsächlich hinterlegt. Produktweiterbau braucht Original-/Abschrift-/Kriterienvergleich; kein vollständiger Foto-/OCR-/Vergleichsablauf implementiert.
- Ein Exportbutton mit Auswahl für vorhandene Formate; keine neue parallele Exportengine.

Ein isolierter privater UI-Kandidat d93718954a95865d655f5ea9fbd417b7a5cff7b9 enthält kompaktes Textfeld, primäre gespeicherte Kriterien/sekundäres Beispiel, Kriterienfeld und -erhalt beim clientseitigen Speichern sowie einen Exportdialog.39gezielte Tests grün. Code bleibt entsprechend bestehender Wilma-Übergabe privat; dieser PR enthält ausschließlich Dokumentation. Keine CI-/Integrations-/Stagingfreigabe des neuen Kandidaten.

Noch offen: strukturierte Punkte/Belege je Kriterium, eigener Aufsatz-Notenschlüssel, verlustfreie Langtextabgabe, kompletter Handschriftvergleich. Eine Kriterien-Textarea erledigt diese Vertragsarbeit nicht.

## Grenzen und Wiederaufnahme

CLI/SDK konnte den vorhandenen Cloud-/Budgetstand wegen DNS-Ausfall nicht lesend abgleichen; kein neuer Cloudschreib-/Providerstart über diesen Weg. Reguläre Staging-Browserprobe separat belegt. Lokaler Serverstart an Socketberechtigung gescheitert. Lokale HTML-Modulvorschau erzeugt; Browserfreigabe lehnte file-Protokoll ab. Kein Umgehungsversuch und keine behauptete visuelle Handy-/Tablet-/Desktopabnahme. Staging-Testende angefragt, wegen Browserfehler nicht als Erfolg gewertet: frischer lesender Einstieg zeigte weiterhin veröffentlicht. Fixture bleibt zur Wiederaufnahme erhalten; keine Wiederholung der Endaktion oder der KI-Prüfung.

Bestehende Model-/Budget-/Attemptgeschichte erhalten. Lokale Arbeit privat committet; keine öffentliche Produktquellübertragung. Production, Functions, Rules und Hosting aus diesem Chat unverändert.

Nächster ausführbarer Schritt: im bestehenden Assessment-/Wilma-Workstream den belegten Langtextverlust beheben und dann denselben vollständigen6116Zeichen-Fall wiederholen; UI-Kandidat über erlaubten HTTP-Vorschau-/privaten Releaseweg visuell abnehmen.

## Transfer ins Aufgabenlabor

Jede Aufgabenfassung erhält vorher festgelegte Kriterien, alternative richtige Antworten, Teilfehler und Gegenfälle. Echte Eingabe→Speicherung→Bewertung→Lehrerentscheidung→Schüleransicht→Export prüfen. Testbezeichnungen allein belegen keine unterschiedlichen Antworten. Fehler versionsgebunden erhalten, Reparatur am selben Fall prüfen und erst danach Transferfall bearbeiten. Dreisatz zusätzlich mit anderem korrekten Rechenweg, Rechenfehler, falscher Einheit und nicht proportionaler Beziehung prüfen. Persistente Rezepte/Prüfbelege sind kein behauptetes Training der Modellgewichte.
