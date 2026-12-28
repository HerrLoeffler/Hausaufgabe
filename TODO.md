# GradeCrew — Runtime-Unteraufträge

Zentrale Prioritäten und Releasezustände stehen auf aktuellem main.


- [ ] GC-WEB-REPAIR-20261007 / mobile Schüler-Browseransicht: Abgabe nur am Testende, sticky Aufgabennavigation, echtes GC-Logo. Isolierter Branch fix/staging-feedback-mobile-student-20261019; lokale28/28 gezielte Tests und Chromium375/390/1280 grün. Review/CI/interne Testvorschau noch offen, kein Schul-/Live-Deploy. Übergabe: workstreams/mobile-student-chrome-20261019.md.

- [ ] GC-DESIGN-05 / Homepage25Oct: Nutzer hat gradecrew.de-Veröffentlichung beauftragt. Zehnteilige freigegebene Demo wird getrennt von der bestehenden Live-App auf9497e756 paketiert; Bestandslinks bleiben erhalten. Auth303/visuelle265/300 bleiben getrennt. Entstehungsweise und KI-Grenzen unter docs/learning/HOMEPAGE_QUESTION_CREATION.md; Blueprints und Originalpläne dauerhaft sichern. Übergabe workstreams/homepage-release-20261025.md. Veröffentlichung noch offen.

- [ ] GC-EXTENDED-QUESTION-TYPES-01 · Alte Probe digitalisieren. Privater Staging-Entwurf mit 29 P und 20 Eingaben erneut geprüft. PR 479 korrigiert auch die Sammelaktion für Tabellen. 21 Modultests lokal bestanden. Vier Webdateien, 54 getrennte Online-Felder und echte Testabgabe bleiben offen. [Übergabe](workstreams/old-paper-native-20261215.md).

- [ ] GC-EXTENDED-QUESTION-TYPES-01 · [Importplan](docs/learning/OLD_PAPER_PLAN_20261217.md) vom 17.12.2026. Staging-Abgleich, verlustfreier Neuimport, 54 Feldzuordnungen, 52 Kriterien, 29 Punkte und echte Abgabe mit Wilma offen.

- [ ] GC-EXTENDED-QUESTION-TYPES-01 · Erneuter Praxistest 17.12. Private PDF-Erkennung mit 54 getrennten Feldern lokal geprüft. Bedienung, Punkte, Staging und Wilma offen. [Übergabe](workstreams/old-paper-native-20261215.md).

- [ ] GC-EXTENDED-QUESTION-TYPES-01 · Lokaler Probelauf 54/52/29 mit privatem Raster geprüft, Vierdateien-Kandidat auf f2d5dd57529f4cb1. Betreiberabgleich, native Online-Felder, Wilma und Gerätetest offen.

- [ ] GC-EXTENDED-QUESTION-TYPES-01 · 17.12.2026. Private Emmi-Kopie gespeichert und wieder geöffnet. Online weiterhin 20 Eingaben. Neuer Editor + Secure mit 53 Abgabewerten und einem lokalen Notizfeld im DOM geprüft. Zwei-PDF-Übernahme, selektives Staging mit sechs Hostingdateien, Einzel-/Gesamt-KI und echte Wilma-Abgabe offen. [Stand](workstreams/old-paper-native-20261215.md).

- [ ] GC-EXTENDED-QUESTION-TYPES-01 · 17.12.2026 18:55 UTC. [Zwei-PDF-Abgleich und Emmi im Importeditor](workstreams/old-paper-native-20261215.md) lokal geprüft. Nur den Sechsdateien-Stand der PR 479 für die Staging-Abnahme verwenden. Danach echte Online-Abgabe inklusive Wilma unter bestehender Gesamtgrenze prüfen.

- [ ] GC-EXTENDED-QUESTION-TYPES-01 · 17.12.2026 19:07 UTC. Emmi und Oskar direkt am Import auf Staging abnehmen. Tabelle 4 als echte Antwort mit drei Punkten noch offen, keine Freigabe.

- [ ] GC-EXTENDED-QUESTION-TYPES-01 · 17.12.2026 19:21 UTC. [Originalausschnitte in GradeCrew](workstreams/old-paper-native-20261215.md) mit 54 Feldern lokal geprüft. Private Staging-Kopie mit 20 Antworten vorhanden. Sechs Dateien integrieren, echte Abgabe mit Wilma und Geräteabnahme offen.

- [ ] GC-EXTENDED-QUESTION-TYPES-01 · 19:32 UTC · Original zuerst, bearbeitbare Scanbereiche und automatische Oskar-Alternativen im Import. PR 479, auf Branch in Arbeit.

- [ ] GC-EXTENDED-QUESTION-TYPES-01 · 19:37 UTC · Original zuerst und Oskar im Import lokal geprüft. [Prüfstand und verbleibende Grenzen](docs/learning/OLD_PAPER_PLAN_20261217.md). Integration, Geräteabnahme, KI-Lauf und Wilma fehlen.

- [ ] GC-EXTENDED-QUESTION-TYPES-01 · 19:53 UTC · [Testlauf und Import](workstreams/old-paper-native-20261215.md). Sechs Hostingdateien mit aktuellem Staging abgleichen. Reale Testabgabe bereits erfolgt, keine Doppelstarts. Wilma, privates Raster und Speicherwiederherstellung abschließen.

- [ ] GC-EXTENDED-QUESTION-TYPES-01 · 20:01 UTC · [PR 479 und Abnahme](workstreams/old-paper-native-20261215.md). 20-Feld-Test abgeschlossen. Nur aktuellen 54-Feld-Stand durch Betreiber auf Staging ausliefern, anschließend Gerätewechsel und Wilma über alle offenen Antworten belegen. Bestehende Runde nicht wiederholen.

- [ ] GC-EXTENDED-QUESTION-TYPES-01 · [Originaltreue beim Übernehmen alter Proben](workstreams/old-paper-review-20261228.md). PDF, Fotoseite, Originalkorrektur und ausfüllbare PDF auf feature/gc-old-paper-review-20261228. 146 Modultests, Vorschau und simulierte Abgabe lokal geprüft. Staging-Abnahme offen. Kein Deployment.

- [x] GC-EXTENDED-QUESTION-TYPES-01 · [Angemeldete Schüleransicht der Preisrechnung auf Staging](workstreams/old-paper-review-20261228.md). Version 52c9d683895edbe4, zwei private Entwürfe mit je neun Aufgaben, 29 Punkten und neun Bildern geprüft. Aufgaben 5 und 9 in der zweiten Kopie bearbeitbar. Persönlicher Nutzertest, Gerätewechsel und Wilma separat offen. Keine Production.

- [x] GC-EXTENDED-QUESTION-TYPES-01 · [Echte Testklasse, Wilma und native PDF-Aufgaben](workstreams/old-paper-review-20261228.md). 716669b6909066a0. Sieben Klassenläufe, 14 Abgaben und 102/102 bestätigte Punktwerte auf der Vorversion. Fünf eigene PDF-Paare, 30/30 Aufgabenformate bei lokalen Bildscans und zwölf Scan-Aufgaben nach der letzten Auslieferung im angemeldeten Arbeitsbereich geprüft. Nutzertest durch Martin, Gerätewechsel und getrennte Live-Freigabe offen. Keine Production.
