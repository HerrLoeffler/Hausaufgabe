# GC-I18N-02 · Sprachpakete für die Weboberfläche

Die 38 Kandidaten in `shared/i18n/ui-locales.mjs` sind Planungsvorschläge. DE und EN bleiben eingebaut. Ein Paket im Manifest ist zunächst unsichtbar. Übersetzungen sind öffentliche Textdaten. Keine Namen, Aufgaben, Kontoinhalte oder Zugangsdaten eintragen.

## Vorbereitung vor der Freigabe

1. Im Web-Checkout mit Node 22 eine Vorlage erzeugen. Das Beispiel wählt keine Pilotsprache aus.
   ```sh
   node tools/i18n/packs.mjs export fr-FR > /tmp/gradecrew-fr.json
   ```
2. Je Eintrag nur `text` ausfüllen. Platzhalter wie `$1` und `{name}` beibehalten, bei Bedarf umstellen. Die Spalte `plural` bezeichnet die Mengenform für die Zielsprache. Bei Änderungen am Quelltext die frühere ausgefüllte Vorlage als weiteres Argument übergeben und in eine neue Datei schreiben. Unveränderte Zeilen bleiben ausgefüllt.
   ```sh
   node tools/i18n/packs.mjs export fr-FR /tmp/gradecrew-fr.json > /tmp/gradecrew-fr-neu.json
   ```
3. Übersetzungen im Kontext prüfen. Nach fachlicher Prüfung lokal vorbereiten und den Build testen.
   ```sh
   node tools/i18n/packs.mjs prepare /tmp/gradecrew-fr.json
   node tools/i18n/packs.mjs check
   node --test tools/ui/ui-packs.test.mjs functions/test/ui-packs.test.js student-content-locale.test.mjs
   node tools/build-staging.mjs /tmp/gradecrew-ui-build staging
   ```
   Der Zielordner muss leer sein. Für den optionalen Chrome-Test mit lokal verfügbarem Playwright `node tools/ui/ui-packs.chrome.mjs /tmp/gradecrew-ui-build` ausführen. Die Probe simuliert die Daten im Browser. Sie lädt die Startseite sowie den Sprach-Bootstrap der beiden anderen Seiten ohne Anmeldung und weitere Anwendungsskripte.
4. Generierte JSON-Datei und `functions/lib/ui-manifest.mjs` zusammen prüfen. Der Build weist unvollständige, manipulierte und veraltete Pakete zurück. Bei geändertem Katalog müssen alle betroffenen Sprachen erneuert werden. Kompatible ältere Versionen bleiben für die Rücknahme verfügbar. Bei einer inkompatiblen Änderung vorher die Freigabe der alten Fassung in der jeweiligen Umgebung klären.
5. Web und die beiden Callables `getUiPackState` und `setUiPackEnabled` im üblichen geprüften Release derselben Umgebung bereitstellen. Die Aktivierung ist ein eigener Schritt. Kein automatischer Wechsel von Staging nach Live.

## Freigabe und Rücknahme

Unter Verwaltung → Übersicht → Sprachen der Oberfläche Umgebung und Versionskennung kontrollieren. Die Vorschau zeigt Stichproben. Ein Klick auf „Freischalten“ prüft die Datei und setzt die geprüfte Fassung für diese Umgebung. „Ausblenden“ nimmt sie zurück. Die Verwaltung liest die aktive Version erneut und meldet das Ergebnis. Bei einem Konflikt die Sektion schließen und erneut öffnen. Die Auswahl in einem zweiten, frischen Browserprofil prüfen.

Bereits geöffnete Prüfungen werden nicht neu geladen. Beim nächsten Start dienen DE und EN als Rückfall. Die Freigabe einer Sprache erlaubt ihre Auswahl. Ein Browser mit dieser Gerätesprache lädt allein deswegen kein Zusatzpaket. Keine Änderung an Test-, Korrektur- oder KI-Sprache.

## Grenzen

953 Basiseinträge zum Zeitpunkt dieses PRs, zusätzlich sprachabhängige Mengenformen. Die Zahl erfasst die angebundenen Kataloge und festen Startseitentexte. Sie ist kein Nachweis vollständiger Übersetzung aller Ansichten. Vor einer echten Freigabe besonders auf Dialoge aus separaten Erweiterungen, Servermeldungen, Texte in Grafiken, schmale Displays, Fokus und Schreibrichtung achten. Öffentliche Rechtstexte, Audio, Demoaufgaben und Exporte sind gesonderte Inhalte. Die Aktivierung schützt keine vertraulichen Daten. Bereits bereitgestellte Paketdateien sind öffentlich.
