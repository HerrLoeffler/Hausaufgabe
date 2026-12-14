# Ausführung · GC-AI-ROUTING-02 · 14.12.2026

**Stand branch_only.** Geprüfter Code c7ad6dfa8d3314dfa7e523623bfd434326f37d87, PR #468. Die zugehörigen Dienste wurden lokal aus versionsgebundenen Quellen zusammengesetzt. Kein Merge, keine bestätigte CI für diesen Code, keine Staging-Veröffentlichung, keine echte Modellanfrage und keine Änderung an Production. Die frühere HTML-Simulation und die in README.md genannten 16 Pilotprüfungen sind ein älterer Stand.

## Was ausgeführt wurde

| Bereich | Ergebnis | Grenzen |
|---|---|---|
| Remy | Der originale Hintergrundhandler hat auf lokaler Testinfrastruktur sechs Zahlenaufgaben für 15 Punkte gespeichert. Doppelzustellung erzeugte genau ein Quiz und einen Quotenaufruf. Null Modellaufrufe. | Mittelschule Bayern, Mathematik 7, Prozentrechnung, 6 Aufgaben, 15 Punkte, mittel, nur Zahlen, keine Wünsche, Ausgangstests, Materialien oder Medien. Sonst unveränderter Standardpfad. |
| Fundus | Vorhandener Feedbackschreiber, persönlicher Filter, Abgleich mit gespeicherter Aufgabe, spätere Korrektur, Neustart und Kontotrennung bestanden. Positive Alternative wird bevorzugt. Gesperrte Vorlage wird auch bei Wiederaufnahme übersprungen. | Firestore-Adapter mit lokalem SQLite-Testdouble. Noch kein Cloudnachweis. Import der letzten 100 Meldungen je Konto beim Erstellen, maximal 500 persönliche Zuordnungen je Version. Kein gemeinsames Modelltraining. |
| Ausfälle | Bei fehlendem Budget, API-Ausfall oder fehlender Prüfung bleibt der Entwurf erhalten. Bei gesperrtem Original und gesperrter Reserve bleibt eine sichtbare Lücke. | Sind überhaupt keine sicheren Aufgaben verfügbar, wird kein ungültiger Test erzeugt. Eine lückenlose Abdeckung beliebiger Themen besteht nicht. |
| Wilma | Erste Bewertung und zweites Urteil werden getrennt validiert. Unterschiede, Beleg und möglicher Notenwechsel erscheinen im vorhandenen Kriterienbereich. Ungültige Zweitantworten werden verworfen. Bei erneuter Prüfung derselben Fassung kein erneuter Versand. | Bestätigter getippter Aufsatz mit passendem Bewertungsbogen. Sonderhinweise und Materialaufträge bleiben im bisherigen Pfad. Keine Übernahme als Note. Modelltransport mit lokalen Antworten. |
| Qualität | Einseitige Untergrenze von 90 % für die fachliche Vorprüfung, 99 % als weiteres Ziel. Kritische Befunde und widersprüchliche Belege sperren die Eignung. | Kein realer Qualitätswert, keine automatische Freigabe. Die 64 Varianten je Szenario sind technische Kontrollen. |

## Prüfprotokoll

- 28/28 Pilot- und Integrationsprüfungen bestanden. 16 Grundprüfungen einschließlich der 640 Szenarien und 12 Integrationsprüfungen. Signierter Routingvertrag, echter Anthropic-Adapter und Budgetlogik mit simuliertem Transport, blockiertem unbekanntem Fall und gestopptem Zusatzaufruf. Keine Anbieterrechnung.
- 66/66 ausgewählte Remy-Prüfungen bestanden, nachdem die vorhandene teachingIntent-Abhängigkeit in zwei Testumgebungen ergänzt wurde. Keine Testbedingung abgeschwächt. Im unveränderten Paket zuvor sechs Fehler durch fehlende Abhängigkeit der isolierten Testumgebungen.
- 24/26 ausgewählte Wilma-Prüfungen bestanden. Dieselben zwei Abweichungen vor und nach der Änderung. Der Altfall audioScript erwartet eine offene Bewertung trotz vorhandenem Transkript. Beim Ordnen erwartet der Altfall einen Abschluss trotz manueller Prüfmarkierung. Vor Freigabe mit den zuständigen Fachquellen abgleichen. Keine pauschale Umstellung von Bewertungsregeln.
- Syntaxprüfung der beiden serverseitigen Wilma-Module sowie des Remy-Einstiegs. Echte Darstellung und Bedienung auf Telefon, Tablet und Desktop offen. Keine aktivierten Dienstkonten, Live- oder Cloudtests.

## Wiederholung mit vorhandenen unveränderten Dienstquellen

Node 24.22.3 lokal. Die Quellen aus dem vorhandenen Remy- und Wilma-Arbeitsbereich dienen ausschließlich zum Abgleich. Der Builder verändert keine Quelle, prüft die Anker und erzeugt neue Verzeichnisse. Die Ausgabe für Wilma ist ein Teilpaket, kein vollständiger Dienst. Die beiden Webdateien sind selektive Änderungen, kein Hosting-Root.

```sh
node tools/assessment-pilot/assemble.mjs "$REMY_ROOT" "$WILMA_ROOT" "$NEW_BUILD" "$GC_WEB_ROOT"
GC_BUILD="$NEW_BUILD" REMY_ROOT="$NEW_BUILD/remy" GC_WEB_ROOT="$GC_WEB_ROOT" node --test tools/assessment-pilot/{integration.test,test}.mjs
(cd "$NEW_BUILD/remy" && node --test test/{ai-job,automatic-recipe-flow,feedback-learning-flow,feedback-learning,quality,question-feedback,recipe-plan,recipe-quality}.test.js)
(cd "$NEW_BUILD/wilma/lib/wilma" && node --test {core,provider,review-error,scoring,fundus}.test.mjs)
```

Benötigt die aufgelösten Worker-Abhängigkeiten. Die Testdatei verwendet lokal node:sqlite. Die Testumgebung web-test und Testdoubles werden nicht veröffentlicht. Bei abweichenden Dienstquellen zuerst die Änderungen neu abgleichen und neu testen. Kein Überschreiben des aktiven Standes mit einem Archiv.

## Aktivierung in der vorgesehenen Umgebung

- Nur gradecrew-staging-2026. Der alte automatische Gateway-Start ist an hausaufgabe-staging gebunden. Diese Projektkennung entspricht im neueren Wilma-Code einem Liveprojekt und ist für diesen Auftrag ausgeschlossen.
- Remy liest GC_REMY_POOL_UID_SHA256 und Wilma GC_WILMA_SECOND_UID_SHA256 als serverseitiges Ergebnis von storage.hash(uid), also SHA-256 über die JSON-Darstellung des Arrays mit genau dieser UID. Kein Clientparameter. Ohne passenden Schalter bleibt die Änderung für das Konto aus. Die Schalter ersetzen weder Anmeldung noch bestehende Rechte und Kontingente.
- Optionale Sperrliste GC_REMY_BLOCKED_RECIPES mit kommagetrennten Rezeptnamen und dem Suffix -reserve für Alternativen. Vor Aktivierung bestätigen, dass gcAssessmentStage und aiRouting nur dem jeweiligen Server zugänglich sind. Aufbewahrung und Löschung der neuen privaten Checkpoints vor Verwendung echter Daten klären. Keine Regeländerung in diesem Paket.
- Erst nach dem kostenlosen Staging-Lauf und nach betrieblicher Freigabe ist GC_ASSESSMENT_EVAL mit Wert synthetic-only für den begrenzten Vergleich vorgesehen. Signierte neue Richtlinie, zugehöriger öffentlicher Prüfschlüssel, gültige Modell- und Preisbindung, verfügbare Dienstidentitäten und Evaluationsbudget erforderlich. Keine Simulationsrichtlinie freischalten. GC_REMY_EVAL_TRANSPORT separat nur für den Transportvergleich. Die normale lokale Rechenprobe braucht keine externe Zahlenauswahl.
- Wilma versendet nur ausdrücklich erlaubte synthetische Anfragen mit passendem Prüfwert aus GC_SYNTHETIC_ESSAY_DIGESTS. Bei fehlender Qualifikation bleibt die manuelle Prüfung offen. Eingabe besteht ausschließlich aus assignment, text und contract. Keinerlei frühere Bewertung oder personenbezogene Konto-ID mitgeben. Keine Versuche an den früheren Schülerarbeiten.
- Rückweg über Abschalten der beiden Kontoschalter und Wiederherstellung der zuvor erfassten Staging-Revisionen. Bestehende Belege und Reserven unverändert lassen.

## Was die Veröffentlichung noch verhindert

Die direkte Abfrage von cloudfunctions.googleapis.com, firebasehosting.googleapis.com und der Staging-Domain scheiterte an der Namensauflösung. Die Firebase-CLI lieferte kein aktuelles Inventar. Der vorhandene GitHub-Workflow für Functions akzeptiert einen geprüften aktuellen Integrationsstand. Der zugeordnete Web-Branch 5e45e9df ist älter als die lokalen Dienstkandidaten und enthält diese Änderungen nicht. Der Gateway-Arbeitsbranch darf nicht als vollständiger App-Stand ausgerollt werden.

Nächster ausführbarer Schritt im Releasezugang ist der lesende Abgleich der tatsächlichen Quellgenerationen von processAiTestJob und reviewWilmaAnswers sowie der beiden Webdateien auf gradecrew-staging-2026. Nach dem Abgleich die selektiven Änderungen übernehmen, bestehende Wilma-Abweichungen klären und die aufgelisteten Prüfungen erneut durchführen. Erst anschließend kontobegrenzt auf Staging veröffentlichen und mit einem zweiten Gerät nachweisen.
