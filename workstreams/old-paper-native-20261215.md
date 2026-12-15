# GC-EXTENDED-QUESTION-TYPES-01 · Alte Probe als bearbeitbarer Entwurf

Fachchat „Alte Probe digitalisieren“, Link unbekannt. 15.12.2026 ab 22:45 UTC. Fortsetzung der lokalen Preisrechnung-Übergaben vom 14.12. und der Remy-Testreihe. Branch feature/old-paper-native-20261215 auf feature/remy-live-review-20261202 2f8355c0, getrennte Montage auf dem bestätigten Staging-Stand der App aed72e2b. Keine Vollveröffentlichung des Branchs. Release Train staging-batch-2026-10-07-web-repair. Nur Staging-Test und interner Auftrag, maximal 3 EUR zusammen, keine Production. Requested und actual Modell/Aufwand unbekannt, keine Umschaltung. Fachprüfung, Editorintegration und Bewertung getrennt beauftragt.

## Plan vor Implementierung
1. Alle sechs Bildseiten und Notengrenzen gegen das Original prüfen.
2. Tatsächliche Entwürfe im angemeldeten Editor kontrollieren, keine fremden Tests überschreiben.
3. Arbeitsblattstruktur mit den beantwortbaren Aufgaben abgleichen. Private Musterlösung und Korrekturraster separat halten. Lehrkraft kann einen überprüften strukturierten Entwurf als neue Vorlage übernehmen.
4. Übernahme, Bearbeitbarkeit, richtige, falsche und leere Eingaben sowie Bewertungsgrenzen prüfen. Keine Unterrichtsveröffentlichung.
5. Fehler beheben, Prüflauf wiederholen und nur die bestätigten Stufen melden.

## Ausgangsbefund
main 4e09043c über Connector bestätigt. Shell-DNS scheitert, Audit per lokalem Refspiegel und aktuelle PR-Suche separat. 28 aktive Einträge, 36 Überschneidungen im Spiegel, 53/0 vor/hinter dem alten Integrationsbranch. PR474 und 477 bearbeiten Oskar. Änderungen unter tools/old-paper-native und diese Übergabe, kein direktes Überschreiben des gemeinsam verwendeten app.js. Weitergeltende Übergaben unter artifacts/preisrechnung-editor-20261214 sowie artifacts/preisrechnung-analyse-20261214 im Projekt. Die früheren Serverabbrüche OTD_SOLUTION_CRITERIA und OTD_SOLUTION_UNBOUND bleiben getrennt. Altentwurf im Browser hatte 9 Hauptanweisungen, davon 8 ohne Antwortaufgabe. Nur 6 von 29 Punkten erreichbar. Anderer Entwurf mit 15 Fragen. Bisher keine neue KI. Nächster Schritt ist ein einzelner kontrollierter Staging-Import mit beiden unveränderten Vorlagen.
