# GC-BRAIN-01 · Gemeinsame Projektübergabe für gradecrew.de

Stand 28.12.2026, 20:19 UTC. Dokumentationsentwurf zur Prüfung. Zuständig für diese Zusammenfassung ist der ausführende Dokumentations-Fachchat. Die Zentrale koordiniert Web, Unterricht, Betrieb, unabhängige Abnahme und Abrechnung. Die vorhandenen Fachzuständigkeiten und Task-IDs gelten weiter.

Nachtrag nach unabhängigem Dokumentationsreview und ergänzender Fachübergabe vom 28.12.2026. Der lokale Prüfcommit basiert auf einem gesonderten Referenzsnapshot der bezeichneten main-Dateien. Die Ausgangsdateien TODO.md und GRADECREW_STATE.json stimmen bytegenau mit dem erneut gelesenen main 4e09043c überein. Das lokale Repository enthält keinen vollständigen main-Stammbaum. Die geprüften Textänderungen sind vor Übernahme auf dem dann bestätigten tatsächlichen main-Baum aufzusetzen. Eine reguläre main-Abstammung dieses lokalen Commits wird nicht behauptet.

## Ziel und belastbarer Umfang

Das gemeinsame Ziel bleibt GradeCrew auf gradecrew.de. Weitere Sprachen sind zurückgestellt. Der neue Dienst befindet sich im privaten Aufbau. Der übergebene Veröffentlichungsauftrag ersetzt keine Nachweise des tatsächlich ausgelieferten Pakets. DNS und echte Zahlungen wurden durch diesen Dokumentationsauftrag nicht geändert.

Die folgende Tabelle ergänzt die historischen Angaben auf main. Sie ersetzt weder den Release Train noch frühere Nachweise. „Übergeben“ bezeichnet die Fachstände aus der Koordination vom 28.12. um 20:19 UTC. Für diese Punkte wurden hier keine neuen Funktionstests ausgeführt.

| Task | Vorhandener Stand und Herkunft | Grenze und nächster fachlicher Nachweis |
|---|---|---|
| GC-RELEASE-06 | UI-Delta auf [9f98b28d](https://github.com/HerrLoeffler/Hausaufgabe/commit/9f98b28d73248c223e47bd61519aa416e86bc057), [CI 52374592342](https://github.com/HerrLoeffler/Hausaufgabe/actions/runs/52374592342) erfolgreich. Der übergebene Prüfumfang umfasst fünf UI-Schnappschüsse, sieben Zieldateien und synthetische DOM-Prüfungen. | ci_green gilt ausschließlich für dieses Delta. Vollständiges Schul-/Testpaket, echte Bedienung und neuer Deploy sind damit nicht abgenommen. Der Web-Fachstand meldet 929 aktive Dateien gegenüber 284 im release.json. Vollständigen Umfang versionsgebunden abgleichen. |
| GC-DESIGN-05 | Bestehende öffentliche Homepage und Zugänge laut bisherigen Release-Nachweisen vorhanden. Neuer UI-Stand b78a3b40 auf beiden lokalen Quellständen laut Übergabe gesichtet. | Bestehende Klassenfunktionen der Testseite bewahren. Lokale Sichtung belegt weder gemeinsame Integration noch aktuellen öffentlichen Betrieb dieses UI-Stands. |
| GC-CLASSROOM-01 | Übergeben sind lokale Pakete für individuelle +5 Minuten, ein technisches Ende mit gesichertem Stand und Freigabe zur Wiederaufnahme sowie genehmigte Zusatzzeit je lernender Person. G3 für kombinierte Klassen-/Einzelhilfe ist laut ergänzender Fachübergabe am privaten PostgreSQL-Teststand ausgewählt geprüft. | Der ausgewählte G3-Nachweis gilt für diesen Testumfang. Keine Diagnose- oder Notenautomatik. Produktintegration, tatsächlicher Erhalt des Prüfungsstands und Freigabe-/Wiederaufnahmeverhalten im gemeinsamen Kandidaten unabhängig prüfen. |
| GC-AI-ROUTING-02 | Internes Unterrichtsprogramm für erste Aufgaben in Mathematik, Deutsch und Englisch übergeben. Bei der lokalen Editorprüfung wurden fiktive Modellantworten verwendet. Bestehende Routingnachweise auf main bleiben in ihrem ursprünglichen Umfang gültig. [PR484](https://github.com/HerrLoeffler/Hausaufgabe/pull/484) ist ein verwandter offener Entwurf zu interaktiven Fragetypen unter GC-EXTENDED-QUESTION-TYPES-01. | Aufgabenidentität und tatsächlicher KI-Betrieb sind gesondert nachzuweisen. Echte KI-Verbindung und Freigabe sind durch die Editorprüfung nicht belegt. Dauerhafte echte KI über den bestehenden Dienst bleibt offen. |
| GC-BILLING-PLAN-01 | Bestellkomponenten sowie Kündigung/Widerruf lokal in Prüfung. [PR481](https://github.com/HerrLoeffler/Hausaufgabe/pull/481) ist offen und als Entwurf markiert. | Bekanntes Vertragsrisiko bei Schuljahresgrenzen und Mehrfachberechnung ist laut Fachübergabe in Prüfung. Regulärer Zugang und echte Zahlungen sind weiterhin aus. Vertrags-/Bedienprüfung und technische Anbindung an einen exakten Kandidaten binden. |
| GC-LAUNCH-CONTROLS-01-PRIVACY | [PR480](https://github.com/HerrLoeffler/Hausaufgabe/pull/480) bleibt offener Entwurf. Isolierter Supabase-Anmeldeversuch laut Übergabe mit fiktivem Zugang, zwei Anmeldungen, Verlängerung, Abmeldung und abschließend null Sitzungen. Der Datenschutz-Fachstand dokumentiert den Hetzner-AVV einschließlich Webhosting-Zuordnung. | Der AVV belegt keine allgemeine Freigabe der Datenflüsse. Schulvereinbarungen, konkreter Auftragsumfang, Betriebsnachweise und externe Abnahme bleiben gesondert zu prüfen. Aus dem isolierten Anmeldeversuch folgt keine aktivierte Benutzerübernahme oder Betriebsmigration. |
| GC-BRAIN-01 | Eigene Mac-Zentrale 1.0.1 Build 5 lokal installiert und zuvor geprüft. Eigener Code auf [17514be2](https://github.com/HerrLoeffler/Hausaufgabe/commit/17514be2497f1e45bf0f6a1b21de1d096cb04301), Dokumentationsstand auf [3b97ca7c](https://github.com/HerrLoeffler/Hausaufgabe/commit/3b97ca7cef5309600143e94a43a89345c532e91c). | Lokaler App-Stand und gespeicherte Release-Anzeigen sind kein Funktionstest der Website und keine gemeinsame Auslieferung aller Fachpakete. |

[PR482](https://github.com/HerrLoeffler/Hausaufgabe/pull/482) und [PR483](https://github.com/HerrLoeffler/Hausaufgabe/pull/483) sind offene Sprachentwürfe. Ihre Existenz hebt die Zurückstellung zusätzlicher Sprachen nicht auf. PR480–484 wurden für diese Zusammenfassung lesend als offene Entwürfe bestätigt. Daraus wird keine Release-Stufe abgeleitet.

## Website, Testumgebung und lokale Zentrale

Der bereits vorhandene Metadatenstand vom 28.12. um 19:57 UTC unterscheidet gradecrew.de mit gemeldetem Hosting-Commit 37f7bbc1 von der separaten Testumgebung mit ea5f4cf6. Diese Angaben stammen aus gespeicherten Release-Anzeigen. In diesem Dokumentationsauftrag wurden keine Endpunkte, Apps oder Dienste aufgerufen oder gestartet. Hosting-Metadaten belegen keine vollständige Dateiübereinstimmung, Funktionen, Rules oder Geräteabnahme.

Der lokale Stand der Zentrale ist gesondert vom Website-Stand zu führen. Frühere erfolgreiche GitHub- und Projektchat-Abgleiche bestätigen gelesene Quellen, keine gemeinsame Produktintegration.

## Prüfung und Wiederaufnahme

Betroffen sind die Nachvollziehbarkeit der Releasebelege und die sparsame Veröffentlichung von Metadaten. Die SEC-/PRIV-Kataloge bleiben die führenden Kontrolllisten. Hier werden keine Produktkontrollen als erfüllt oder Rechtsfragen als freigegeben markiert. Der unabhängige Review prüft den Dokumentationsumfang und die tatsächlich betroffenen Gates des späteren Kandidaten.

Für eine Aktualisierung nennt die Fachübergabe Task, Komponente, unveränderlichen Commit, Umgebung, tatsächlichen Test, Ergebnis, Grenze und nächste Aktion. Frühere Ergebnisse und Versuchshistorie bleiben erhalten. Unklare laufende Vorgänge vor Wiederholung abgleichen.

Der nächste Schritt ist die unabhängige Prüfung dieses Dokumentationspatches gegen den dann aktuellen main. Danach kann der zuständige Integrationswriter die geprüften Ergänzungen übernehmen. Neue Fachstände werden erst nach gesonderter Übergabe ergänzt. Dieser Entwurf wurde lokal gesichert und weder gepusht noch als PR veröffentlicht.

## 29.12.2026 · Koordinierter Stand 09:50 UTC

Dieser Nachtrag führt die vorhandenen Task-IDs fort. Grundlage ist der bestehende Dokumentationszweig docs/gc-brain-project-handoff-20261228 auf 108e4b1e, main 4e09043c und der von der Zentrale bestätigte grüne Devstatus 52470836435. Die frühere Tabelle bleibt zeitlich historische Übergabe. Die folgenden Stufen stammen aus der heutigen Koordination und den benannten Belegen; sie ersetzen keine allgemeine Produktfreigabe.

| Task | Belegter aktueller Umfang | Offene Grenze / nächste Stufe |
|---|---|---|
| GC-CLASSROOM-01 | Akzeptierter lokaler Nachabgleich des 529-Dateien-Pins; getrennte ausführbare PostgreSQL-Persistenzprüfung für Arbeitsstand und Frist über Store-/Verbindungsneustart bereitgestellt. | Die eigene read-only Nachprobe ist ausgeführt. Der gesonderte Persistenzlauf wurde dort nicht ausgeführt; er ist keine vollständige Supabase-/Klassen-/Geräteabnahme. Optional fehlender Klassen-Smoke bleibt als konkrete Prüflücke benannt. |
| GC-RELEASE-06 | Staging 716669b6909066a0: einzige gemeldete Änderung Papierkorrektur. Separates vorbereitetes Design b022f5d2 mit unabhängigem Nachtest, Reviewpin d3ba0217. | Aus dem Designpin keinen Deploy ableiten. Kein Productionwechsel. |
| GC-BILLING-PLAN-01 | Rechnung nach Vollzahlung lokal repariert, Pin 23fe7115. Beleganzeige und PDF-Abruf sind getrennte Schritte. Sandbox im Browser erreichbar, Hetzner-Fenster inaktiv. | Aktivierung offen. Eigenständiger lokaler PDF-Folgepin 0f5675ec: 179 HTTP-Anfragen, 88 Ablehnungen, fiktive Zahlungen und private Testdateien geprüft; noch nicht ausgerollt. Keine reale Zahlungsfreigabe. |
| GC-AI-ROUTING-02 | Auf regulärem Staging genau ein Remy-Auftrag zur Prozentrechnung; durch Emmi zu Freitext geändert und gespeichert. | Begrenzter tatsächlicher Stagingbeleg, kein Nachweis dauerhaften KI-Betriebs im deutschen Serverbetrieb. Keine neue Modellrunde durch diesen Dokumentationsauftrag. |
| GC-LAUNCH-CONTROLS-01-PRIVACY | Isolierte deutsche Serverumgebung: 532-Dateien-Stand 64d6861ff92cc7ca6a5e8a2e66e21d3dbf3e9738 einschließlich Design 7dddb104 um 09:49:55 UTC installiert, alle Hashes und unveränderte Bestandsdienste bestätigt. Um 09:50:16 UTC PostgreSQL 17.6, Supabase GoTrue 2.200.0, 137 Funktionen und 422 Webdateien bestätigt. | Getrennter Betriebsstand; keine Migration bestehender Konten oder Produktivumschaltung. Keine allgemeine Datenfluss-/Rechtsfreigabe daraus. |

Die Betreiberbelege pg28/joined29/deploy.json und pg28/joined29/probe.json bestätigen im isolierten deutschen Betrieb Registrierung, interne Postfachbestätigung, Anmeldung, Ablehnung eines fremden Geräts, Abmeldung und null Rest-Sitzungen. GET-Hashvergleich für app.js, Workspace, Klassenarbeitszeit und beide Designdateien grün. Das Programm bleibt dauerhaft eingerichtet; flüchtige Prüfprozesse und Testdaten wurden laut Betreiber entfernt. Keine Konto-, Vergleichs- oder Testidentitäten werden in dieser Übergabe veröffentlicht.

Nächste Schritte bleiben taskgebunden: vollständige Klassen-/Geräte-/Persistenzabnahme ergänzen, den noch lokalen PDF-Pin gesondert übernehmen, KI-Dauerbetrieb getrennt belegen und jede Kontenmigration beziehungsweise Produktionsumschaltung ausdrücklich bestätigen. Diese Dokumentation startet weder CI noch Dienste, Anmeldung, Modelle, Zahlungen oder Deployment. Frühere Belege bleiben erhalten.

### Ergänzung bis 09:51:29 UTC

Regulärer echter Staging-Versuch: Remy erstellte eine fiktive Mathematikaufgabe, Emmi überarbeitete sie zu Freitext, die sichere Schüleransicht speicherte genau eine fiktive Lösung. Danach wurde die Freigabe wieder geschlossen. Wilma lieferte einen echten begründeten Vorschlag von 2/2. Kein tatsächlicher Bewertungseintrag wurde übernommen; Kosten sind nicht belegt. Dies ist ausdrücklich kein KI-Betriebsnachweis für Deutschland und ändert keinen Produktionsstatus.
