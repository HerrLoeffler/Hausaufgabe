# GC-LAUNCH-CONTROLS-01-PRIVACY — qualifizierte Integration vorbereiten

Datum10.10.2026. Integrationsowner GC · Automatisierung & Integration; Fachauthor privacy_fairness_role_setup. Originale Taskfamilie und Quellübergabe erhalten; kein neuer Audit/Fix-/Deployauftrag hier.

## Tatsächlicher Kandidat

[Draft-PR191](https://github.com/HerrLoeffler/Hausaufgabe/pull/191), Sourcebranch fix/gc-privacy-controls-20261010, exakter Head `bb1c6bee97ee42fe3981905d9c89123dc96d26bf`; Ziel feature/gradecrew-app-integration, frischer Zielhead `c3a5fdcfb949bc0de23295a549388c23cf7655e6`. Neun geänderte Dateien: neues Coco-Settingsmodul und Test, index.html, explizite Builddateiliste sowie eigene Audit-/Evidenz-/Workstreamdateien. Kein Backend/Auth/Rules-/Memoryschemawechsel laut Sourcehandoff.

Codecheckpoint e114cc56265d2f566b88b79db17dc857cb16fece → final bb1c6bee: GitHub-Compare zeigt ausschließlich drei Audit-/Evidenz-/Handoffdateien, kein neuer Runtimecode. Der Sourcebericht/JSON am finalen SHA dokumentiert19 lokale Tests (6DOM/10Backend/3Entry), Peerreview und synthetische Keyboard-UI; bestehender Entry-TeardownconsoleReferenceError benannt. Hier nicht erneut ausgeführt; keine vollständige Account-/API-/Geräte-/Rechtsprüfung aus dieser Dokumentation ableiten.

## Tatsächlich verifizierte GitHub-CI

[Run38065021884](https://github.com/HerrLoeffler/Hausaufgabe/actions/runs/38065021884), Workflow **Admin test-account controls**, Job114250805131, completed/success auf genau bb1c6bee. Schritte: Browsermodulsyntax, Admincontrols-Vertrag, Stagingbuild. Vorhandener Joblog belegt6Tests/6Pass/0Fail und132Dateien/gc32. Das sind nicht die behaupteten19 lokalen Tests und **keine Combined-CI**. Kein Build/Test/Workflow in diesem Auftrag neu gestartet.

GitHub-Reviewliste aktuell leer; native Peerreview ist im Sourcehandoff dokumentiert, keine formale GitHubapproval erfinden. Source19Tests/Peerreview nur mit ihrem benannten Code-/Belegumfang verwenden; tatsächlicher Full-CI-Nachweis und Zielabgleich bleiben Gate vor Integration.

## Bestehende parallele Arbeit und Paketgrenzen

PR186@70f420498c26f26ad2920bc061cce78d9b0f75a2 entfernt Chat-Memoryeditor, Ziel derselbe Webbranch; PR191 fügt außerhalb Chat bewusst auslösbare Accountverwaltung hinzu. Dateiliste186 und191 hat **keine Dateiüberschneidung**. Das belegt keine semantische Abnahme ihrer Kombination. PR186/187, Security-WIP, Games, Hooks und gemeinsame Assurance-Quellen nicht blind mit übernehmen. Keine Parallel-Doppelarbeit oder fremde aktive Turns starten/abbrechen.

20-ID-Privacyledger im Sourceprüfbericht erhalten, fehlende Betreiber-/Schul-/AVV-/Standort-/Retention-/Mail-/Lizenz-/Gerätefacts weiterhin offen. Nicht Durchschnitts-Sicherheitsnote oder vollständige rechtliche Freigabe melden. Keine Kontoinhalte gelesen/verändert, kein Kunde/Provider angesprochen.

## Nächster autorisierter Integrationsschritt, hier nur vorbereitet

1. Frischen Main-Einstieg/Release-Train, PR191-Head, Zielhead und Source-/Peerbelege erneut abgleichen. Bei Zieländerung bestehende Arbeit bewusst erhalten.
2. Genau den bestehenden Kandidaten bzw. qualifizierten bewussten Konflikt-/Paketkandidaten vollständig durch bestehende Node22-/Java21-Combined-CI/Reviewgates prüfen. Keinen gleichzeitigen/unklaren Lauf duplizieren; keine Wiederholung des gestoppten Securityscans.
3. Nach belegten Gates nur beauftragtes Privacy-Paket normal integrieren; Integration/Staging/Funktions-/Rules-/Gerätestufen separat nachweisen. Ein Deploy braucht eigenen tatsächlichen Scope/Gates; in diesem Auftrag kein Merge/Deploy.

Aktuelle Stufe: **branch_only**, Admincheck vorhanden, FullCombinedCI fehlt. Registry/STATE ordnen den Workstream zu, keine Freigabe daraus ableiten.

Genau nächster Schritt: Zentrale erhält diese begrenzte Gatevorlage und entscheidet/beauftragt den echten nächsten Integrationslauf; bis dahin keine Runtimeänderung, keinen Test-/Scan-/Deploy-Retry oder neue bezahlte Runde starten.

## 14.12.2026 · GC-LAUNCH-CONTROLS-01-PRIVACY · Schulbetrieb

Fachchat Datenschutz „mache gradecrew DSGVO“, Link unbekannt, aktiv ab 16:36 UTC. Folgeauftrag unabhängig von der weiterhin offenen Coco-Kontoverwaltung #191. Requested/actual Modell und Aufwand unbekannt, kein Wechsel, keine bezahlten Aufrufe, Reserven/Versuche unverändert.

- main 4e09043c, Projektregeln und Release-Train geprüft. git fetch --all --prune lokal DNS-Fehler, Development Status mit lokalen Refs, GitHub-API für main, Ziele, PRs und Dateilisten ergänzt. 36 potenzielle parallele Überschneidungen im lokalen Stand, Teilcheckout kann fehlende Pfade melden. #191 bb1c6bee +2/-119 gegenüber Web 5e45e9df, offen, konfligiert, keine Übernahme. #366 dokumentiert Schulprüfung. #468, #466 und #470 haben getrennte KI-/OCR-/Kamerapfade. #462 und #466 ebenfalls TODO-Änderungen in getrennten PRs.
- Basis für diese Functions: #438 e82f8a3c23c316cede1149f34721badd7a1b1132 (+20/-0 zu 12b38768), Stage-Beleg in docs/evidence/wilma-all-types-20261202/REPORT.md und PR, abweichender Livebeleg 6c094856. Eigener Folgebranch feat/gc-school-privacy-20261214 auf #438, Koordination docs/gc-privacy-school-20261214 auf main. Überschneidung Wilma bewusst auf dem bestehenden Head, kein Umschreiben des Quell-PR. Keine Aussage über private neuere Builds.
- Ziel: standardmäßig keine externe KI/optionale Crew-Statistik und keine lernende Übernahme von Bewertungen im Functions-Schulprofil, manuelle Entscheidungen erhalten. Scope functions/{index,main,wilma-review-callables}.js, lib, Tests, zugehörige Datenschutzunterlagen. Keine Änderungen an Auth, Regeln, Abgaben, Budget, Produktions- oder Stagingkonfiguration. PRIV01/04/07/08/12/17/20 und SEC05/07/14/17 betroffen, unabhängige Prüfung und Betreiber-/Schulnachweise offen. Keine neue Gesamtprüfung der übrigen Kontrollen.
- Checkpoint vor Umsetzung. Nächster Schritt: synthetische Tests für Sperre vor Kosten und Weiterverwendung sowie manuelle Notenentscheidung ausführen.

### 16:47 UTC · Technischer Zwischenstand

- Code [#471](https://github.com/HerrLoeffler/Hausaufgabe/pull/471) 7d1b3131382f604ce7c17110e8eceaa06a76b54e, Tree 79f84a07c354c78a7e52b830ea02d4a4ddbdd43b lokal und remote identisch. Nur branch_only. Node 24.22.3, synthetische Tests zunächst rot, anschließend 538/538 unter functions und 103/103 unter assessment-functions. Isolierte VM-Tests benötigten die neue Lab-Abhängigkeit, separater Schulfall für wartenden Auftrag. Keine GitHub-CI auf dem Code-SHA beobachtet. Keine Integrations-, Hosting-, Functions-, Rules-, Geräte- oder Production-Aktion. Kein echtes Konto und kein Provideraufruf.
- Getrenntes Werkzeug tools/school-privacy auf diesem Koordinationsbranch. Nur lokale Ableitung für zwei exakt gebundene private Kombinationen vom 14.12. Keine privaten Quellen einchecken. Zwei lokale Durchläufe verify-local.sh bestanden mit synthetischen Modultests, Ausschluss von Lernhinweisen, manueller Bestätigung und 1,5 Punkten, je drei Syntaxprüfungen, Löschhandler identisch, unbekannte Quelle und vorhandenes Ziel abgewiesen. Keine vollständige Kamera-, Upload- oder Emulatorkette getestet. Korrektur von bereits gestarteten Arbeiten, laufenden Reservierungen bzw. Uploads nicht enthalten.
- Öffentliche Dezemberquelle, private Fassung und tatsächlich laufende Dienste bleiben getrennt. OFF-Schalter des separaten synthetischen Scan-Piloten nicht umstellen. Kein automatischer Rollout. Weiter mit Schul-/Betreiberunterlagen und Nachweis der offenen Datenwege.

### Abschluss dieser Arbeitsphase · 14.12.2026 16:50 UTC

- Kontrolle des Development Status [49306028392](https://github.com/HerrLoeffler/Hausaufgabe/actions/runs/49306028392) erfolgreich. Lokale Teilcheckout-Fehlmeldungen nach Nachladen der sechs Handoffs von main aufgelöst. Die GitHub-API bestätigt unveränderte Zielköpfe main 4e09043c und #438 e82f8a3c. #471 ist Draft. Einsatz von Node 24 statt CI-Node 22 wegen lokalem Bestand. Abschließend in beiden Verzeichnissen npm run check und node --test grün. Keine Aussage zu Gesamt-CI. Private Ableitung ad42acc0 im Koordinationszweig, lokale Quellen und Tests beschrieben im [Entscheidungsblatt](../docs/privacy/SCHULBETRIEB.md). [Arbeitsunterlagen](../docs/privacy/SCHULUNTERLAGEN.md) intern ausfüllen.
- Status zur Übernahme bereit, branch_only. Verantwortlich für technischen Entwurf Fachchat Datenschutz, unabhängiger Reviewer offen. PRIV07/08 und SEC05/14/17 offen für Gesamtumfang, eingegrenzte Belege nur aus lokalen Modultests. PRIV01/04/12/17/20 offen für Betreiber, Schule und Datenschutzbeauftragte, keine geprüften Verträge, Fristen, tatsächliche Löschung oder Rechtsfreigabe. SEC07 im Schulbetrieb offen, Geräteübergabe und tatsächliche Rollen gesondert nachweisen. Unveränderte Apps und weitere Dienste nicht geprüft.
- Keine eigenen offenen externen Requests oder Budgetreservierungen. Alte Versuche und Fremdvorgänge nicht ändern. Vor Wiederholung Remote-Branches, PRs, CI, genaue Dienstquellen und Auftragsstatus erneut abgleichen. Nur in Git gesicherter Stand maßgeblich. Temporäre private Ableitungen über verify-local.sh reproduzieren.
- **Genau nächster Schritt** · Betreiber und schulisch Verantwortliche prüfen datensparsam die bereits vorhandenen Testbestände und Empfänger anhand des ersten Abschnitts des Entscheidungsblatts, bevor neue Echtdaten verarbeitet werden.

## 14.12.2026 · Produktentscheidung nach #471 und #472 · ausschließlich Planung

**Der vorangegangene Sperrentwurf ist überholt.** Externe KI einschließlich OCR bleibt vorgesehen. Bestätigte Bewertungen sollen anonymisiert in den Lernfundus einfließen. Anonyme Nutzungsstatistiken bleiben Produktziel. [Plan für die vier offenen Arbeitspakete](../docs/privacy/KI_UND_ANONYMISIERUNG.md). Die früheren manuellen Unterlagen kennzeichnen einen zurückgestellten Vorschlag. Keinen Sperrentwurf übernehmen. Die bisherigen Tests sind kein Nachweis für dieses neue Konzept.

Fachchat Datenschutz, Link unbekannt. main 4e09043c, offene Drafts #471 bei 7d1b3131 und #472 bisher 777e2225. Development Status 49340141708 und Übergabecheck 49340141691 grün auf der bisherigen Dokumentation. Kein Runtime-CI- oder Deploybeleg für #471. Codeabgleich Fundus und Statistik auf #438 e82f8a3c, Abgleich mit #468. Bestehende Belegzuordnung und gehashte Kennungen erlauben keine Zusicherung der Anonymität. PRIV01/07/08/12/17/20 bleiben fachlich offen. Nur Markdown fortgeschrieben. Keine Implementierung, Integrations- oder Cloudaktion, keine Tests mit Arbeiten oder KI-Modellaufrufe und keine Änderung von Versuchen, Budget oder Release-Stufen. Erste Feld- und Empfängermatrix für Aufsatz und Prozentaufgabe ausgearbeitet. Nächster Schritt ist der Abgleich der vorgesehenen Empfänger mit tatsächlichen Anbietervereinbarungen und Konfigurationen.

### 14.12.2026 · GC-LAUNCH-CONTROLS-01-PRIVACY · Pilotkosten und Reihenfolge

Fachchat Datenschutz, Link unbekannt. Dokumentationsbranch docs/gc-privacy-school-20261214, Draft #472. Ausgangsstand 1c41fde7, main 4e09043c. Development Status 49343227407 und Übergabecheck 49343227236 erfolgreich am Ausgangsstand. [Abschnitt 6](../docs/privacy/KI_UND_ANONYMISIERUNG.md) ergänzt. Schätzungen für die vier Arbeitspakete und den gemeinsamen Lernfundus mit Statistik getrennt von laufenden Kosten ausweisen. Externe KI und OCR weiter eingeplant. Ersatz einzelner Dienste erst nach Prüfung tatsächlicher Datenwege. Keine Betriebs- oder Preisentscheidung, kein Umsetzungsauftrag. Separates Rechenbeispiel für 1, 2, 10 und 50 Schulen einschließlich Modellwechsel, Zweitkorrektur und Rücksetzen rechnerisch geprüft. Keine echten Abrechnungsdaten oder Schulbestände geprüft, keine Änderungen an Anwendung, Cloud, Budget, Versuchen oder Release-Stand.

**Nächster Schritt** · Für beide fiktiven Fälle die Empfänger- und Vertragsliste mit den tatsächlich konfigurierten Diensten abgleichen, einschließlich vorhandener Testbestände anhand ihrer Metadaten.
