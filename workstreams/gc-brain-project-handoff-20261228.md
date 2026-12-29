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

## 29.12.2026 · Bestätigter Stufenwechsel 09:53:48 UTC

Diese Fortschreibung aktualisiert ausschließlich Staging-Design und die isolierte Klassen-Persistenzprobe. Die Angaben „vorbereitet / nicht ausgerollt“ zum Design sowie „Persistenzlauf offen“ in den Abschnitten von 09:50 UTC sind damit für genau diese Teilumfänge historisch; andere Stufen und Grenzen bleiben unverändert.

- **GC-RELEASE-06:** Staging-Hosting 9772a635a3cf8b13 aus UI-Teilpin b022f5d2ea70cde42f68bd65f544f4793838f9d8 seit 09:53:48.098 UTC bestätigt. Alle 931 Map-Hashes und die drei öffentlichen Einzeldateihashes geprüft; 928 weitere Dateien einschließlich paper-check sowie Konfiguration und Initialisierung erhalten. Kein weiterer Dienst berührt. Vorgänger 716669b6909066a0 bleibt als Rückwegbezug dokumentiert. Dies ist ein Hosting-Stufenwechsel auf Staging, keine Production-Promotion.
- **GC-CLASSROOM-01:** Die zuvor getrennt bereitgestellte isolierte Klassenprobe wurde laut koordinierter Nachmeldung inzwischen ausgeführt: Arbeitsstand und Frist aus 600 Sekunden Grundzeit + 120 Sekunden Vorgabe + 300 Sekunden manueller Zusatzzeit bleiben über PostgreSQL-Verbindungsneustart erhalten. Der begrenzte Persistenznachweis ersetzt keine vollständige Browser-/Geräte-/Anmelde- oder reale Klassenbetriebsabnahme.

Hostingbelege: artifacts/gc-release-gradecrew-web-20261228/staging-ui-release-20261229/RELEASE-RECEIPT.json (SHA256 fb674198a7e3f478ed44ca9ad7addd6fed198504035c687e8adcb094a1165c1d) und VERIFIED.json (SHA256 3b9702a1ec39f7822cebc55b1fccc8745f0fb49c1ddcd0b5c61881c386d46082). Beide Metadaten wurden für diese Fortschreibung lokal gelesen. Die Klassenprobe wird als koordinierter Nachbeleg geführt; kein zusätzlicher Testlauf durch diesen Dokumentationsauftrag. Keine Zugangsinformationen, Identitäten oder Codes aufgenommen. Kein main-, CI-, PR- oder Deploymentstart durch den Dokumentationswriter.

## 29.12.2026 · Privater Betriebsstand und begrenzte Oskar-Prüfung

Koordinierte Fortschreibung auf dem bestehenden Dokumentationsstand 09050d3c. Bezugsstand bleibt main 4e09043c; der gemeldete Devstatus 52470836435 ist grün. Dieser Nachtrag ergänzt nur die folgenden Metadaten. Die Fachprüfungen wurden durch den Dokumentationswriter nicht erneut ausgeführt; bestätigte spätere Einsätze werden gesondert fortgeschrieben.

| Task | Gesicherter Teilstand | Ausdrückliche Grenze |
|---|---|---|
| GC-RELEASE-06 | Privater deutscher Stand 8ac3b218e60c7618dd151adc5c85f6b23717427a um 09:56:09 UTC installiert, 536/536 Dateien bestätigt. PostgreSQL-/Supabase-Anmeldung und Abmeldung, Gerätebindung sowie Tunneltest laut Betreiber geprüft; Starter c26ed28. | Zeitlich begrenzte QA in isolierter Umgebung, keine Produktionsumschaltung oder neue allgemeine Betriebsfreigabe. |
| GC-EXTENDED-QUESTION-TYPES-01 / OSKAR-0b9f576c | PR485 auf 1bd4e432 wurde unabhängig auf exakt diesen 536-Dateien-Stand gesetzt. Der Oskar-Prüfstand umfasst 550 Dateien, 200 Varianten einer bestehenden Reihe und 25 Zusatzfälle. | Separater geprüfter Kandidat; die 550 Dateien sind kein Beleg einer zusätzlichen Auslieferung. Kein KI- oder Neuheitsnachweis aus den Varianten und Zusatzfällen. |
| GC-AI-ROUTING-02 | Der zuvor dokumentierte echte reguläre Stagingversuch bleibt in seinem begrenzten Umfang gültig. Im privaten 536-Dateien-Stand sind Belegabruf mit fiktiven Zahlungsdaten, Rechenpunkt-Prüfwerkzeug und deaktivierter KI-Socket enthalten. | Kein neuer Modellstart und kein KI-Dauerbetriebsnachweis für Deutschland; der deaktivierte Socket belegt keinen verfügbaren KI-Betrieb. |

Ein separater Privatzugang mit dauerhafter Speicherung auf einem 535-Dateien-Stand befindet sich im Aufbau und ist noch nicht live. Er ist weder mit dem installierten 536-Dateien-Stand noch mit dem Oskar-Kandidaten gleichzusetzen.

Der selektive Abgleich mit geänderten Quellbeständen und sieben alten Leselücken ist weiter gesondert zu führen. Eine Extraktion neuer Objekte ist ausschließlich verschlüsselt vorgesehen; daraus folgt kein aktueller vollständiger Migrationsbeleg. Keine Lehrer-/Schülerdaten, Konto- oder Testkennungen, internen Serverpfade oder Inhalte einer Datenübertragung werden hier aufgenommen. Keine Echtzahlungen, neuen OCR-Tabellenimporte, Kontenmigrationen oder Produktionsfreigaben aus diesen Teilständen ableiten.

Nächste Stufen: den tatsächlichen Einsatz des Oskar-Kandidaten separat belegen, den Aufbau des 535-Dateien-Zugangs erst nach eigenem Betriebsnachweis umstufen und den Bestandsabgleich einschließlich der sieben Leselücken mit einem eigenen vollständigen Nachweis abschließen. Bestehende Zuständigkeiten und frühere Belege bleiben erhalten. Nur Dokumentation; keine Main-, PR-, CI- oder Deploymentaktion.

## 29.12.2026 · Bestätigte private Teilstufen 10:19–10:20 UTC

Diese Fortschreibung aktualisiert nur die nachfolgend bestätigten Teilumfänge. Der zuvor als „im Aufbau, nicht live“ geführte 535-Dateien-Privatzugang ist nun als eigene dauerhafte Privatversion installiert; dies ersetzt weder eine Anmeldung noch den Nachweis einer allgemeinen Bestandsübernahme. Der ältere 536-Dateien-QA-Stand bleibt als gesonderte zeitlich begrenzte Probe dokumentiert.

- **GC-RELEASE-06:** Dauerhafte Privatversion c26905652a57 mit 535 Dateien und 137 Funktionen installiert. Die Supabase-Loginseite war um 10:19:08 UTC über den geschützten Zugang erreichbar (Betreiberbeleg private31/deploy.json). Keine simulierte Anmeldung, keine allgemeine Registrierung und keine daraus abgeleitete Übernahme von Altentwürfen; alte Bestände bleiben getrennt.
- **GC-LAUNCH-CONTROLS-01-PRIVACY:** Um 10:20:08 UTC wurden 544 Dokumentänderungen, 35 neue Dateien und 21 Entfallvermerke gesperrt abgelegt und nach dem Einspielen unabhängig gelesen (Betreiberbeleg private31/sealed-import-102008.json). Zum Quellstand 10:11:34 UTC sind 120 von 127 Dateien vorhanden oder versiegelt; sieben Staging-Scans bleiben geschützt. Gesperrte Ablage und unabhängiges Nachlesen bedeuten keine allgemeine Freischaltung, Löschung oder vollständige zugängliche Migration. Keine Inhalte der Übertragung, Kontokennungen oder Personenangaben werden hier veröffentlicht.
- **GC-EXTENDED-QUESTION-TYPES-01 / OSKAR-0b9f576c:** Der getrennte PR485-QA-Stand ist um 10:20:22 UTC mit 550/550 bestätigten Dateien installiert. Ein aktiver Betriebstest ist noch nicht belegt; die frühere Variantenprüfung bleibt in ihrem eigenen Umfang gültig und belegt weder KI-Erzeugung noch Neuheit.
- **GC-PEDAGOGY-KB-01 / GC-AI-ROUTING-02:** Zwölf pädagogische Regeln sind separat gesichert, ohne Laufzeitanbindung. Kein KI- oder Stripe-Dauerbetrieb und keine öffentliche Umschaltung aus diesen Ständen ableiten.

Quelle ist die koordinierte bestätigte Betreiberübergabe; kein neuer Betriebs-, Daten-, Anmelde-, Rollen- oder Modellvorgang durch diesen Dokumentationswriter. Die noch offenen aktiven Betriebs-/Zugangs- und vollständigen Migrationsnachweise bleiben eigenständige nächste Stufen. Frühere Belege und der Main-/Devstatus-Bezug bleiben unverändert.

## 29.12.2026 · Begrenzte Oskar-Aktivierung 10:35:32 UTC

**GC-EXTENDED-QUESTION-TYPES-01 / OSKAR-0b9f576c / GC-RELEASE-06:** Der koordinierte Betreiberbeleg oskar31/ACTIVE.json bestätigt die Aktivierung des 550-Dateien-Stands auf dem bestehenden dauerhaften Privatdienst um 10:35:32 UTC. Kein neuer Dienst wurde dafür eingerichtet. Die geschützte Route verweigert den abgemeldeten Zugriff; der bestehende Login bleibt der Zugangsweg. Dies belegt die Aktivierung und die anonyme Zugriffssperre, noch keine angemeldete Bedienung und keinen KI-Betrieb.

Die Oskar-Änderungen sind fenstergebunden. Eigene Tests bleiben laut Übergabe dauerhaft; bisherige Alttests werden getrennt geführt. Eine neue angemeldete Bedien- oder Persistenzprüfung wurde durch diesen Dokumentationsnachtrag nicht ausgeführt. Andere offene Betriebs-/Migrationsgrenzen bleiben erhalten. Keine Kontodetails, Mailadressen, neue Infrastruktur oder Datenübertragung in dieser Fortschreibung; keine öffentliche Umschaltung.

## 29.12.2026 · Lesende Altansicht 10:41:38 UTC

**GC-RELEASE-06:** Die koordinierte Betreiberübergabe bestätigt die Altansicht am bestehenden dauerhaften Privatdienst um 10:41:38 UTC. Abschlussbezug 18e836d2ff39949f7b658fab595da7cd3847345b; Belege owner32/READ.json, owner32/ACTIVE.json, owner32/HANDOFF.md und private31/transport-104138.json. Die Ansicht umfasst ausschließlich eigene Titel, Fach, Status, Fragenanzahl und verfügbare Fragetexte. Medien, Optionen und Bearbeitung sind nicht enthalten. In dieser Dokumentation werden nur diese Funktionsgrenzen, keine tatsächlichen Titel oder Fragetexte veröffentlicht.

Keine persönliche Anmeldung wurde imitiert. Der Lesezugriff auf sieben Scans wird weiterhin verweigert; eine Löschung wird nicht behauptet. Die begrenzte lesende Altansicht ist kein Beleg für Bearbeitbarkeit, allgemeine Medienübernahme oder eine vollständige Migration. Keine KI-, Billing- oder Production-Aktivierung und kein weiterer Betriebs-/Datenvorgang durch diesen Dokumentationsnachtrag. Andere Stufen und frühere Belege bleiben unverändert.
