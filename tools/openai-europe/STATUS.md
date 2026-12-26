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
