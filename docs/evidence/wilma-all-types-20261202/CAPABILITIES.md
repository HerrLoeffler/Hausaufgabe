# Wilma-Typmatrix – gesicherter Zwischenstand 02.12.2026

Task GC-PEDAGOGY-KB-01 / GC-WEB-REPAIR-20261007, bestehende PR438. **Unfertiger Quellkandidat, branch_only. Kein neuer Stage-/Live-Release.** Ausgangs-Live6c094856, Function00008-cax, Hostingee2dc478ddb9c4c8 bleibt unverändert. Neue Productionfreigabe liegt nicht vor.

## Tatsächlich vorhandene Vertragsfamilien

| Familie | Typen/Unterformate | Bisheriger Einsatz | Neuer Adapterstand / offene Abnahme |
|---|---|---|---|
| Normal | single, multi, dropdown, truefalse, number, text, gapfill, matching, ordering, grouping, markwords | Kern-Live; bisher Wilmapfad nur text/gapfill/ordering | Gemeinsamer typisierter Capability-/Antwort-/Regelvertrag für alle11 lokal implementiert; Core/Queue/Scoring/Fundus/Lernen/Snapshot eingebunden. Gesamtabnahme noch offen. |
| Visual | hotspot, labeling, scale, angle, grid, chart, connections, coordinate, evidence, range, table, correction, timeline, sequence | Eigene Remy-/Visual-Stage;8Formate im normalen Wähler, weitere validierbar/früher geprüft. Kein bestehender Kern-Live-Rollout. | Bestehende reine Visualengine/Validator aus4895648 wiederverwendet,14Adaptertests Lösung/leer/fehlend/ungültig grün. Keine Behauptung neuer Stage-/Liveverfügbarkeit. |
| Visual-Rechenweg | table mit trainingPolicy relation-v1/relation-choice-v1, trainingRelation, numericForm, Feldmodi numeric/text/operation, Dreisatzlayout | Vorhandenes Mehrfeld-Training/Labor | Vorhandenen rationalen Rechenweg-Prüfer eingebunden; Policy/Relation snapshotgebunden. Zusätzliche Alternativweg-/Rundungsabnahme offen. |
| Labor | diagram (chain/branch, number/text/choice), recipe (sources/maze/music), rhythm, pitch | Private Mehrfeldentwürfe und remyMehrfeld30Review, keine normale Schülerabgabe/Wilmaansicht | Reine vorhandene Punktverträge als Adapter angebunden; normale/laborbezogene Host-/Speicher-/UI-Endabnahme noch offen. Keine automatische neue Produktintegration aller Labore. |
| Nicht benotbar | notice (clarify/decline) | Laborhinweis/Rückfrage | Explizit not_assessment; kein erfundener0-Punktevorschlag. |
| Noch nicht implementiert | Langtext/Handschrift/OCR | Plan, kein vorhandener vollständiger Antwortvertrag | Kein erfundener Typ-/Qualitätsnachweis. Separater Plan bleibt. |

## Freie Eingaben und Unsicherheit

Freitext `text` erhält einen Vorschlag, bleibt grundsätzlich lehrkraftprüfpflichtig; vorhandene ausdrücklich bestätigte Entscheidungen und bereits abgeschlossene alte Regelzustände bleiben erhalten. Auch freie Texteingaben in diagram-Textfeldern und Visual-table/correction mit Textmodus werden erkannt: Referenztreffer erzeugt prüfpflichtigen Regelvorschlag, unbekannter nichtleerer Text braucht semantische Prüfung. Auswahl-/Beschriftungstexte sind keine freien Eingaben. Modellunsicherheit muss mit Grund sichtbar bleiben; technische fehlende/ungültige Daten erhalten keinen erfundenen Score.

Alle11Normaltypen unterscheiden vorhanden-leer, fehlend, ungültig und Kontext unvollständig; Index0 bleibt von leer getrennt. Bestehende normalisierte Indizes, Paare, Gruppen, Farben, Originalfelder, Einheiten/Toleranzen und Visual-/Laborpolicies werden snapshotgebunden. Kein automatischer Notenschreibvorgang aus Vorschlägen. Offener eigener Fundus bleibt ein Vorschlag.

## Konkreter Altfall – nur berechtigt gelesen

Genau eine bezeichnete offene Matchingabgabe mit5Paaren/2Punkten geprüft. Die heutige Aufgabenkennung fehlt sowohl in Antworten als auch Grading.19von20aktuellen Dokumentkennungen passen, eine frühere Antwort/Gradingkennung ist erhalten, aber nicht mehr an eine vorhandene Originalfrage gebunden. Geschützter Attempt ist submitted; gradingKey/decoder/sourceFingerprint wurden durch den bestehenden Submit-Lifecycle regulär entfernt, retained solutionSnapshot ist null. Kein beweisbarer Alias aus Originalsnapshot verfügbar. **Keine Leerabgabe festgestellt und keine Antwort aus aktueller Musterlösung/Position rekonstruiert.** Echte Noten unverändert, keine echte Providerübermittlung. Verlustfreie Wiederherstellung bleibt mangels ursprünglicher Aufgabenfassung offen; Zukunftsschutz neuer Revisionen wird gesondert implementiert/geprüft.

## Bereits ausgeführte lokale Prüfungen dieses Zwischenstands

-69gezielte Vertrags-/Typ-/Scoringtests erfolgreich (inkl14Visualformate,4Laboradapter, Textfeldpflicht).
-139bestehende Wilma-Servertests erfolgreich. Eine geteilte veränderbare Testfixture wurde isoliert, damit vorherige Lückenfälle spätere Budgettests nicht verfälschen.
-891Web-/UItests:890erfolgreich,1Statistikfixture nach Wechsel vom fiktiven nicht existierenden manual-Typ auf echten Freitext noch anzupassen; keine grüne Gesamt-CI behauptet.
-Farbmarkierungs-Teacherdecoder: neuer Verhaltenstest zuerst rot, danach3/3grün; Decoderänderung gehört zum getrennten Assessmentgate und ist nicht deployed.

Noch offen: zusammenhängende Finaltests, echte Browser-/Zoom-/Fokusprüfung, unabhängiger Diffreview, unveränderlicher öffentlicher Quellstand+CI, nötige Assessment-/Snapshotgates, isolierte Stageintegration und begrenzte echte fiktive E2E. Keine neuen Providerstarts, Reserven oder echten Notenwrites aus dieser Aufgabe. Alte Budgets/Versuche bleiben erhalten. Kein Abschluss „alle Typen fertig“ aus diesen lokalen Adapterprüfungen.
