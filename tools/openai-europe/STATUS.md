# OpenAI für GradeCrew im Schulbetrieb

GC-LAUNCH-CONTROLS-01-PRIVACY · 26.12.2026 · Fachauftrag OpenAI · `feat/gc-openai-europe-20261226` · branch_only

## Eingang bestätigt, Freigabe offen

Einmal über [OpenAI Sales](https://openai.com/contact-sales/) eingereicht. Das Formular bestätigte den Eingang und kündigte Kontakt an. Keine Vorgangsnummer angezeigt. Keine Bestellung, kein Marketing, keine Annahme von Verträgen. Keine Beispiele aus Schülerarbeiten, Zugangsdaten oder Schlüssel übermittelt. Geschäftskontakt und Organisationszuordnung nur im Formular. Auf die Antwort an die Geschäftsadresse warten, keine doppelte Anfrage.

> GradeCrew (gradecrew.de) supports teachers in Germany. We request approval for (1) Europe data and inference residency (EEA + Switzerland), (2) Zero Data Retention, and (3) regional image inputs for scans/photos of handwritten schoolwork by minors, potentially under 13, for transcription and teacher-reviewed feedback. Please confirm eligibility, safeguards, retention exceptions and supported models for Responses (text/images) and audio, DPA/addenda, pricing, minimum spend and next steps. Only Global/US are offered. No order or changes to existing projects requested.

Im geprüften Konto war das Regionsfeld für das bestehende Projekt Global gesperrt. Der Dialog für neue Projekte bot Global und US an. Dialog abgebrochen. Weder Europa-Projekt noch Schlüssel angelegt. Eine URL allein belegt weder die Projektregion noch ZDR.

## Reihenfolge und Verantwortung

1. **Martin / OpenAI** · Schriftliche Freigaben für Region, ZDR und Bildeingabe getrennt sichern. DPA, Kosten und Mindestabnahme, Unteraufträge, Ausnahmen, Sicherheitsprüfung von Bildern, Supportzugriffe sowie Eignung für Minderjährige und schulische Vorkorrektur prüfen. Keine automatische Notenentscheidung. Offene Punkte aus der VIDIS-Prüffassung K1, K2a, K2b und K3 je Zweck nachweisen.
2. **Kontoinhaber** · Nach Freischaltung in Projects → Create → Data and Inference Residency → Europe. Getrennte Projekte für Test und Betrieb vorsehen. ZDR je Projekt verifizieren. Limits, Rollen und Modellfreigaben neu prüfen. Bestehende Inhalte und Einstellungen werden durch ein neues Projekt nicht umgezogen.
3. **Backend** · Je Umgebung eigenen eingeschränkten Schlüssel ausschließlich serverseitig binden. Region und Projekt explizit festlegen. Bei fehlender Freigabe, nicht zugelassenem Modell oder Ausfall abbrechen. Keine Weiterleitung an globale oder andere Anbieter. Speicher- und Löschwege im eigenen Backend gesondert prüfen.
4. **QA** · Je Weg fiktive Daten in der getrennten Umgebung, Ziel und Projekt ohne Inhalt belegen, Antwort und Fehlerfall einschließlich Kosten und Doppelaufrufen prüfen. Scan erst mit Bildfreigabe. Anschließend Prüfung durch die Lehrkraft.
5. **Release** · Exakte Revision, CI, Review, Staging-Nachweise und ausdrückliche Live-Freigabe abgleichen. Nur dann einzeln umstellen und kontrollieren. Bei Ausfall betroffene KI pausieren, Eingabe erhalten, manuelle Bearbeitung anbieten. Kein automatischer Rückweg auf Global.

[Regionen, Modelle und Bildfreigabe](https://developers.openai.com/api/docs/guides/data-residency) · [Datenkontrollen und Ausnahmen](https://developers.openai.com/api/docs/guides/your-data) · [Minderjährige](https://developers.openai.com/api/docs/guides/safety-checks/under-18-api-guidance). Europe umfasst EWR und Schweiz. Systemdaten sind ausgenommen. Endpunkte, Werkzeuge, Modellstände und Speicherverhalten zum Freigabezeitpunkt erneut abgleichen.

## Technische Vorbereitung · isoliert und ohne Netzaufruf

Am 26.12. die beiden Funktionsverzeichnisse aus der privaten Umzugsprüfung mit der Projektzuordnung im Register abgeglichen. Quelle sind lokale Kopien und keine aktuellen Traffic-Messungen. Kein Zugriff auf Inhalte der Schülerdatenbank. Die privaten Pakete und die laufende Umzugsarbeit bleiben unverändert.

| Nutzung | Archiv in gradecrew-staging-2026 | Ergebnis des lokalen Versuchs |
|---|---|---|
| Wilma · Vorkorrektur | reviewWilmaAnswers 70a84cca76ac | Textaufruf mit Schema |
| Remy · Probenentwurf | processAiTestJob 736a6acfcf95 | Textaufruf ohne Dateianhang |
| Emmi · Überarbeitung | reviseWholeTest 98f2dbd6657f | Textaufruf mit Schema |
| Coco · Bildbeschreibung | cocoSupport 51789bfa4630 | Bildplatzhalter ohne externe URL |
| Audio · Sprachsynthese | generateQuestionAudio 2ff3c44d26ba | MP3-Anforderung ohne echte Ausgabe |
| Scanner · Abschrift | recognizeScanPage c3ec8c7d6f36 | JPEG-Platzhalter und bereits im Quellstand vorhandene Europa-Adresse |

In den sechs Testpaketen ist der gemeinsame Client identisch und setzt nur den Schlüssel. Der Scanner überschreibt die Adresse explizit. Auch dort fehlt der Kontonachweis. Die fünf entsprechenden Pakete aus dem Produktionsverzeichnis hausaufgabe-staging haben keine fest codierte Europa-Adresse. Eine Laufzeitkonfiguration ist möglich. Der Scanner fehlt in diesem Verzeichnis.

**Vor einer umfassenden Europa-Aussage separat lösen.** Die archivierte Produktionsquelle vocabRushApi c5026f7c587b verwendet direkt die globale Responses-URL. Die Testquelle remyMehrfeld30Review f6bd02c2ee39 enthält eigene SDK-Clients und globale URLs für Decisions und Agentensitzungen. Die Erreichbarkeit dieser Varianten und tatsächlicher Verkehr sind ungeprüft. Eigene Freigabe und Anpassung oder nachgewiesene Abschaltung erforderlich. Das gilt auch für weitere Anbieter, Medienerzeugung, Dateien und zusätzliche Werkzeuge. Der Offlinebetrieb der privaten Hetzner-Kopie bleibt erhalten.

### Was die Tests aussagen

- Node 24.22.3 und das bereits lokal vorhandene OpenAI-SDK 7.23.0. Mit auf dieses SDK zeigendem NODE_PATH im Projektstamm ausführen.
- `node --permission --allow-fs-read='*' --test --test-isolation=none tools/openai-europe/client.test.cjs` · 13/13 bestanden, einschließlich abweichender globaler Umgebungswerte, fehlender Freigaben, 307, 403, 429 und 503. Ein erster Start aus dem Unterordner fand den Testpfad nicht, korrigiert im Projektstamm.
- `node --permission --allow-fs-read='*' tools/openai-europe/replay.cjs <gradecrew-staging-2026.sources.json> <entpacktes-sources-Verzeichnis>` · 6/6 bestanden. Der erste Lauf trennte ein Semikolon in einer Zeichenkette falsch, korrigiert durch Entfernen ausschließlich des Abschlusszeichens. Die Datei-Hashes sind festgehalten. Bei Änderung der Quellfassung erneut prüfen.
- Der Test übernimmt jeweils den SDK-Aufruf aus dem geprüften Quelltext. Daten, Hilfsfunktionen, Freigaben, Schlüssel und API-Antworten sind simuliert. Jede Anfrage endet vor dem Netzwerk. Geprüft sind Ziel, Projektbindung und zugelassene Aufrufformen. Keine Bewertung der Ausgabequalität, Laufzeit, Berechtigungen oder echten Verfügbarkeit in Europa.

### Einbau nach Freigabe

Der Kandidat in client.cjs ist von den produktiven Imports getrennt. Beim Einbau im geprüften Backend den bisherigen Singleton durch createEuropeClient mit dem serverseitigen SDK, einem ausschließlich an das Zielprojekt gebundenen Schlüssel und einer überprüften Richtlinie je Dienst ersetzen. Keine Richtlinie aus Nutzereingaben. In der Testumgebung nur die entsprechende Projekt-ID und genau freigegebene Modellnamen zulassen. Fehlendes ZDR oder fehlende Bildfreigabe darf nicht durch einen Testwert im Betrieb ersetzt werden. Vor der Umschaltung anfordern und dokumentieren, welche Modelle, Endpunkte und tatsächlichen Kontoeinstellungen abgedeckt sind.

Die [Regionaltabelle](https://developers.openai.com/api/docs/guides/data-residency) nennt gpt-5.6-luna für Responses. Für die verwendete Sprachausgabe ist gpt-4o-mini-tts dort nicht ausdrücklich aufgeführt. Audio bis zur Bestätigung oder Abnahme eines geeigneten Ersatzes offenlassen. Keine stille Modelländerung. Bei Bildern kann bei Verdacht auf Missbrauchsmaterial trotz ZDR eine Aufbewahrung zur manuellen Prüfung erfolgen. [Ausnahmen für Bild- und Dateieingaben](https://developers.openai.com/api/docs/guides/your-data). Eigene Logs, Medien, Diagnose, Unterrichtsarchiv und Backups getrennt bewerten.

**Offene Kontrollen.** Backend verantwortet SEC01 und SEC05 für Schlüsselbindung und Transport, SEC14 und SEC16 für Eingaben, Bildprüfung und Größenlimits vor dem Client. Die Formatprüfung im Client ersetzt keine Bildvalidierung. Datenschutz und Betrieb verantworten PRIV07, PRIV08, PRIV17 und PRIV20 für Datenminimierung, Anbieter, Minderjährige und Löschung. Kein Nachweis dieser Kontrollen für einen laufenden Dienst aus den Offline-Tests.
