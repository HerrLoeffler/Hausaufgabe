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

## 26.12.2026 · GC-LAUNCH-CONTROLS-01-PRIVACY · OpenAI

Fachchat OpenAI, direkter Auftrag von Martin. [Anfrage und Ablauf](../tools/openai-europe/STATUS.md). Eingang bestätigt, drei Entscheidungen offen. Dieser Zusatz ist unabhängig von PR191. Grundlage main 4e09043c, Abgleich #472 (externe KI bleibt vorgesehen, #471 überholt), #470 Scanner und #468/#475 KI-Varianten. Development Status 26.12. 00:52 UTC, 36 Überschneidungen, Web +1203/−777, Privacy +2/−119. PR-Abgleich separat per GitHub. Kein Übernehmen fremder Laufzeitstände. Gemeinsame Änderungen an TODO, Status und dieser Übergabe vor Integration abgleichen. Eigenständige Vorbereitung in tools/openai-europe, keine externe Modellanfrage, kein Budgetverbrauch, keine Änderung bestehender Auslieferungen. Modell geerbt, tatsächlicher Aufwand unbekannt.

Zwischenstand im GitHub-Zweig 3c5bfc09. Lokaler Versuch mit getrenntem Client, 13 Transporttests und sechs versionsgebundenen SDK-Aufrufen bestanden. Freigabe und Projektbindung, Audio-Modell, globale Direktaufrufe und Bildausnahmen bleiben offen. Keine Schlüssel erzeugt. Nächster Schritt ist der Abgleich der Antwort von OpenAI mit den sechs Wegen, anschließend erst Konto und getrennte Umgebung einrichten. [Nachweise](../tools/openai-europe/STATUS.md).
