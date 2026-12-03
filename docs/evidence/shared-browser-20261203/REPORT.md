# Gemeinsamer Schulrechner – begrenzter A/B-Nachweis

Task **GC-WEB-REPAIR-20261007**, 03.12.2026. **Diagnose und Regression, kein Produktfix.** Isolierter vorhandener Release-Checkout, lokaler Branch `docs/shared-browser-proof-20261203`, Basis `f723e71b1f91c17e39bb96f9e3eae4c6d5c9a450`. Wilma-e82-Checkout/Branch und vorbereitetes Release unverändert.

## Ergebnis

**B bekommt beim normalen Weg mit demselben Testcode wieder As gespeicherte Abgabe, keine eigene neue Teilnahme.**

A hat eine bestätigte Abgabe. „Neuen Test starten“ öffnet die Code-/Namenseingabe, erhält aber bewusst den dauerhaften Versuchsschlüssel. Gibt B denselben Code und einen anderen Namen ein, bevorzugt `restoreOrShowIntro` den gespeicherten Namen und setzt A fort. Der neue Name wird nicht zu einer eigenen Teilnahme. Der vorhandene Button löst den Wechsel zu einem anderen Testcode; er ist keine Aktion „Nächste Person am selben Test“.

Die eigentliche Schutzgrenze funktioniert: Direkter Start „B“ mit As Versuchsschlüssel wird vom unveränderten Handler abgewiesen. Frische getrennte Zufallskennung kann in der reinen Simulation B an derselben IP beginnen; A bleibt unverändert, Bs Token erhält keinen Zugang zu A. Das bestehende gemeinsame IP-Limit zählt beide Starts regulär. **Kein Limit, Authvertrag oder Wiederholungsschutz wurde geändert.**

## Quellenbindung

[Source-Bindung](source-binding.json): startup.js, secure-student.js/html, secure-assessment-client.js, secure-draft-persistence.js und student-attempt-guard.js sind bytegleich zwischen f723e71, späterem belegten Schul-Webstand6c094856 und vorbereitetem Wilma-e82. Ihre SHA256 stimmen außerdem mit dem zuvor gesicherten tatsächlichen Live-Release-Manifest6c094856 überein. Kein neuer Cloud-/Liveabruf für diesen Auftrag.

Fünf zugehörige Handler-/Graderdateien einschließlich tatsächlich exportiertem secure-lifecycle sind zwischen f723e71 und6c094856 ebenfalls bytegleich. Die heutige Cloudfunktion wurde hier nicht neu gestartet oder live ausgeführt.

Prüfstellen in f723e71:

- `secure-assessment-client.js:18–27`: ein dauerhafter Slot je normalisiertem Testcode.
- `secure-assessment-client.js:186–198`: bestätigtes Submit behält Versuch und Schlüssel als submitted.
- `secure-student.js:734–741`: nächster Test führt nur zum Einstieg, keine Rotation.
- `secure-student.js:790–805`: vorhandene Attempt-ID bevorzugt A gegenüber Bs neuer Namensübergabe und lädt As Beleg.
- `secure-student.js:884–896`: neue Code-/Namensübergabe, aber keine neue Teilnahmeidentität.
- `assessment-functions/lib/secure-lifecycle.js:40,615–619`: gemeinsames IP-Limit250/Tag und Bindung an bisherigen Namen/Token unverändert.
- `secure-draft-persistence.js:28–33`: Antwortentwürfe sind bereits test-/attemptbezogen; kein globales Löschen vorschlagen.

## Lokal ausgeführter Nachweis

Zweiteiliger ausdrücklich synthetischer Nachweis; kein Cloud-E2E oder echter Schulrechnertest:

1. [Wiederverwendete Diagnose](diagnose.cjs) aus dem vorhandenen [50a0a2e-Nachweis](https://github.com/HerrLoeffler/Hausaufgabe/blob/50a0a2e7637a9ccfab9d952113082ee976ff3646/docs/evidence/shared-browser-20261118/diagnose.cjs). Unveränderter echter Client und echte exportierte Handler mit dem bestehenden In-Memory-Adminadapter: A startet/gibt tatsächlich im Modell ab; erneute Clientinstanz erhält A; B mit A-Schlüssel abgewiesen; Gegenprobe mit neuer Kennung trennt B; A unverändert, Token und gemeinsames Limit korrekt. **8Eigenschaften PASS**. Bestehende clear()-API wird ausschließlich als isolierte Gegenprobe genutzt, niemals als neuer UI-Fix.
2. [Normaler UI-Pfad](same-code-browser.cjs) erweitert die bestehende Ergebnisaktionsfixture: bestätigter A-Beleg wird ausdrücklich simuliert, dann echte unveränderte UI „Neuen Test starten → gleicher Code → Name B“. **8/8Fälle**: Chromium/WebKit × DE/EN ×390/1180px, jeweils derselbe simulierte Browserkontext und Speicher während A→B. Ergebnis zeigt wieder A;0B-Startaufrufe und0Submitaufrufe. Alle gstatic-SDK-Anfragen lokal beantwortet, sämtliche sonstigen externen Browseranfragen gesperrt. [Fallprotokoll](browser-verification.json).
3. [Offene/ungewisse Zustände](pending-states.cjs): laufender A-Versuch, Warteraum, offline Resume mit unverändertem Schlüssel/Entwurf sowie serverseitig gespeichertes Submit mit verlorener Response. Danach Resume desselben A-Belegs ohne zweite Abgabe oder Rotation. **4/4 PASS**. [Ergebnis](pending-states.json).
4. Bestehende Client-/Routentests **9/9 PASS**. Ein zusätzlicher Legacyguard-Testdateiaufruf scheiterte am lokal fehlenden jsdom-Paket; keine Pakete installiert und kein Bestehen dieses Tests behauptet. Der erste Browserlauf konnte im eingeschränkten Prozess keinen lokalen Port öffnen; derselbe unveränderte Harness lief anschließend mit freigegebenem rein lokalen Server erfolgreich.

Node24.22.3, vorhandene Playwrightinstallation. Reproduktion aus dem Checkout: `node docs/evidence/shared-browser-20261203/diagnose.cjs`; `node docs/evidence/shared-browser-20261203/pending-states.cjs`; Browserharness benötigt vorhandenes Playwright und localhost-Portfreigabe. Screenshots lokal gesichert, nur fiktive Daten. Keine echte Browserprofil-/Kontodatennutzung, keine physische Geräteabnahme.

## Kleinster sauberer Lösungsvorschlag – weiterhin nicht implementiert

Der [vorhandene Schülerwechsel-Plan50a0a2e](https://github.com/HerrLoeffler/Hausaufgabe/blob/50a0a2e7637a9ccfab9d952113082ee976ff3646/docs/superpowers/plans/2026-11-18-shared-browser-and-navigation.md) bleibt maßgeblich; keine zweite Zuständigkeit/Parallelumsetzung.

| Zustand A | Sicherer nächster Schritt |
|---|---|
| Laufend oder Warteraum | A fortsetzen; kein Personenwechsel, Schlüssel/Entwurf/Timer erhalten. |
| Offline, Submit läuft oder Ausgang ungewiss | Nicht zurücksetzen. Gleiches Attempt per Status/Resume klären; bei verlorenem Response vorhandenen serverseitigen Beleg nutzen. |
| Frisch serverseitig bestätigte Abgabe | Eigene Aktion **„Nächste Person“**, gleichen Test erhalten, Namen leeren und erst nach Bs eigener Eingabe starten. Vorher zusätzlich echtes öffentliches Offen-Sein prüfen; getInfo-Belegfallback allein genügt nicht. |

Die Aktion braucht atomare geprüfte Rotation auf neue kryptografische Kennungen, Tab-/Generationsbindung und Serialisierung. Alte Tabs/verspätete Antworten dürfen B nicht übernehmen oder überschreiben. Nur As exakt zugeordnete Entwürfe/Übergabename/Ergebnisansicht bereinigen; kein localStorage.clear, Cachelöschen, Lehrerlogout oder Auth-/Quotenumbau. As Abgabe bleibt bei der Lehrkraft; danach kein lokaler Rückweg zu As persönlichem Ergebnis. Speicherfehler/fehlende sichere Tabsperre müssen den Wechsel erhalten/abweisen statt halb zurückzusetzen.

Namen sind keine geprüften Identitäten. Der Ablauf darf bestehende Zugangs-/Fristen-/Runden-/Wiederholungsregeln nicht umgehen und kann ohne gesonderten Teilnehmervertrag nicht beweisen, dass wirklich eine andere Person sitzt. Native Secure, Seitenleiste und individuelle Einmalteilnahme sind hier kein Umsetzungsauftrag.

## Sicherung und Grenze

Nur Diagnose-/Testbelege und bestehende Übergabe/TODO ergänzt. **0Produktänderungen,0Cloudstarts/-writes,0Provideranfragen,0Authänderungen,0Deploys,0echte Schülerdaten.** Feature bleibt offen; kein „Schülerwechsel behoben“. SEC06/07/11/14/17 und PRIV07/20 sind für einen zukünftigen Fix weiterhin separat abzunehmen. Nächster Schritt beim bestehenden Web-/Assessmentowner: konkreten Wechselumfang freigeben lassen und erst dann den vorhandenen Plan mit Tab-/Retry-Gates umsetzen.

