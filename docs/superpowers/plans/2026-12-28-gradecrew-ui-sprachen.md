# GradeCrew · Websprachen mit einem Klick freischalten

Planungsentwurf für Martin · GC-I18N-02 mit Bezug zu GC-I18N-03 · 28.12.2026

**Ziel** ist ein Schalter pro vorbereiteter Oberflächensprache in der GradeCrew-Verwaltung. Ein Klick gibt die geprüfte Fassung für die gewählte Umgebung frei. Beim nächsten Öffnen erscheint die Sprache auf der Startseite, bei Lehrkräften und im sicheren Schülerzugang. Die bisherige Auswahl bleibt bestehen. Wer die Sprache wählt, lädt nur das benötigte Paket. Eine laufende Prüfung behält ihre Ansicht und ihre Antworten.

**Beispiel für die Verwaltung** · Spanisch dient ausschließlich als Beispiel.

| Sprache | Stand in der Testumgebung | Mögliche Aktion |
|---|---|---|
| Deutsch | Grundsprache | Immer verfügbar |
| English | Aktiv | Vorschau |
| Español | Geprüft für diese Webversion | Freischalten |
| Français | Zwei geänderte Texte offen | Texte prüfen |

Nach dem Klick steht dort „Aktiv“ mit der Aktion „Ausblenden“. Eine Gruppe freigeben kann später dieselbe Prüfung pro Sprache nutzen. Ein Eintrag macht eine Sprache wählbar. Die Sprache aller Lehrkräfte gleichzeitig umzustellen wäre eine eigene Produktentscheidung.

**Umfang** sind Menüs, Dialoge, Fehler, Hilfen, Bedienhinweise und zugängliche Beschriftungen im Web. Eine spanische Oberfläche kann einen englischen Test zeigen. Die Abgabe heißt dann „Enviar“, die Antwortoptionen bleiben „True / False“. Der Testtitel, die Aufgaben, Bildbeschreibungen aus dem Test, Namen, Lösungen, Schülerantworten, IDs, Punkte, Notenschlüssel und die Bewertung bleiben erhalten. Die Auswahl wirkt nur in GradeCrew. Browser und ChatGPT behalten ihre Einstellungen.

**Getrennte Freigaben** gelten für neue Prüfungs- und Bewertungssprachen, regionale Schulsysteme, KI-Antworten, Sprachausgabe, CSV/PDF, native Apps und Spiele. In der Vorschau sichtbar machen, welche Bereiche unterstützt werden. Die Webfreigabe gilt nur für die geprüften Bereiche. Bestehende DE/EN-Funktionen bleiben erhalten.

## Was heute schon da ist

[Projektübergabe](../../../workstreams/staging-closeout-20261006.md) und [Grundsatzentwurf aus PR 15](https://github.com/HerrLoeffler/Hausaufgabe/blob/dada166a965acd8f63f97b82625ee94f9710ab35/workstreams/i18n-foundation.md) beschreiben die Trennung der Sprachkontexte. Der Code von [PR 139](https://github.com/HerrLoeffler/Hausaufgabe/pull/139) ist integriert. Für den damaligen Stand sind Tests auf Geräten, mit warmem Cache und mit laufenden Versuchen in der Übergabe offen.

Am [geprüften Webstand](https://github.com/HerrLoeffler/Hausaufgabe/tree/5e45e9df2449ca7e4c4b735ae754452a6f304ab7/shared/i18n) sind DE/EN mehrfach festgelegt. Die Browserauswahl und die Sprachauflösung haben eigene Listen. Der Bootstrap importiert beide Kataloge und die englische Crew-Erweiterung direkt. Die Dokumentrichtung ist fest auf links nach rechts gesetzt. Der Staging-Build zählt die Dateien einzeln auf. Ein Integrationstest verlangt genau zwei Kataloge. Für diese Stellen reicht eine neue Übersetzungsdatei allein noch nicht.

Die Bestandsaufnahme umfasst 121 benannte Schlüssel, 686 unterschiedliche deutsche Ausgangstexte und 52 dynamische Textmuster. Grundlage sind die beiden Basiskataloge, die englische Crew-Erweiterung und die Startseiten-/Gasttexte in `gradecrew-hero-copy.mjs`. Die 859 Einträge sind eine Arbeitsliste. Außerhalb dieser Dateien erzeugte Texte, Servermeldungen und fehlende Übersetzungen lassen sich daraus nicht vollständig zählen. Sieben Wiederholungen mit identischem Englisch und ein Widerspruch sind markiert. „Weiter“ steht im selben englischen Objekt für „Next“ und „Continue“. Der spätere Wert gewinnt. Navigation und Wiederaufnahme brauchen eigene Schlüssel.

## Empfohlener Aufbau

**Einmalig** bekommt jede UI-Meldung einen stabilen Namen, Kontext und Platzhalter. Für „Noch 3 Aufgaben offen“ wird die Zahl separat übergeben. Die passende Form wählt `Intl.PluralRules`. Datum und Anzeigezahlen nutzen `Intl` für die Oberfläche. Die Auswertung von Antworten folgt weiterhin dem Prüfungsvertrag. Die bisherigen deutschen Texterkennungen bleiben während der Umstellung als gemeinsame Brücke erhalten. Sie ordnen deutsche Texte und Muster einmalig einem Schlüssel zu. Neue Sprachpakete enthalten nur Textdaten. Ausführbarer Code, Suchmuster und HTML kommen nicht aus Übersetzungen.

**Je Sprache** wird eine Vorlage mit Ausgangstext, englischer Referenz, Kontext, Platzhaltern und leerer Zielspalte erzeugt. Eine Person oder ein später separat gewähltes Übersetzungsverfahren füllt sie vorab. Nur öffentliche, fest definierte UI-Texte werden exportiert. Bei Änderungen markiert ein Vergleich von Schlüssel, Quelltext und Kontext ausschließlich neue oder veränderte Einträge. Gelöschte Einträge werden aussortiert. Für das Umschalten fällt kein Übersetzungsaufruf pro Nutzer an.

**Bei Freigabe** registriert der Build geprüfte Pakete mit Sprachkennung, Eigenname, Schreibrichtung, Textversion, Prüfsumme und passenden Webversionen. Eine getrennte, kleine Liste enthält die aktiven Paketversionen je Umgebung. Die Verwaltungsaktion kann nur bereits bereitgestellte, passende Pakete aktivieren. Vorhandene Adminrechte auf dem Server prüfen, Änderung mit Version und Zeitpunkt festhalten und den Zustand anschließend zurücklesen. Eine URL oder gespeicherte Präferenz kann keine Freigabe umgehen. Das Hochladen neuer Texte erfolgt vor dem Klick.

**Bei Ausfall** bleibt die bisherige Sprache sichtbar, bis das neue Paket vollständig geprüft und geladen ist. Beim ersten Start ohne passendes Paket bleibt Deutsch verfügbar. Beim Ausblenden werden laufende Prüfungen nicht neu geladen. Beim nächsten Start verwendet GradeCrew eine noch verfügbare Auswahl und zeigt einen verständlichen Hinweis. Vorversionen bleiben für die Rücknahme verfügbar. Bei einer neuen Webversion werden aktive Sprachen auf Kompatibilität geprüft. Ungeprüfte Änderungen ersetzen keine funktionierende Fassung.

## Umsetzung in vier überprüfbaren Schritten

Jeder Schritt beginnt mit einem Test, der die jeweilige Lücke zeigt. Nach der Änderung denselben Test und die angegebenen Regressionstests ausführen und das Ergebnis mit dem Commit sichern. Dateinamen beziehen sich auf den geprüften Webstand. Neue Module sind Vorschläge. Der konkrete Zielstand ist vor Ausführung mit der Integration abzugleichen.

### 1 · Aus DE/EN eine wiederverwendbare Textquelle machen

- [ ] In `shared/i18n/browser-runtime.test.mjs` getrennte Fälle für „Weiter“ auf einer Folgeseite und beim Fortsetzen anlegen. Ein gleichlautender Aufgabentext bleibt in beiden Fällen „Weiter“.
- [ ] In `messages-de-DE.mjs`, `messages-en-GB.mjs`, `extensions-en-GB-crew.mjs` unter `shared/i18n/` und `gradecrew-hero-copy.mjs` kontextabhängige Texte trennen. An den tatsächlichen Bedienelementen `nav.next` und `session.resume` verwenden. Alte Muster nur einmal den jeweiligen Schlüsseln zuordnen. Mehrdeutige Texte direkt am Bedienelement kennzeichnen.
- [ ] Unter `tools/i18n/` einen wiederholbaren Export und Import ergänzen. Prüfung bereits am Quelltext vor dem Erzeugen von JavaScript-Objekten, damit doppelte Schlüssel sichtbar bleiben. Fehlende, leere, veraltete, doppelte oder mit falschen Platzhaltern versehene Einträge melden. Nur Daten aus freigegebenen Quelldateien verwenden.
- [ ] Mit `node --test shared/i18n/*.test.mjs i18n-integration.test.mjs` prüfen. Zusätzlich die Hauptabläufe mit künstlich verlängerten, markierten Texten durchspielen. Unmarkierte UI-Texte als Lücken erfassen. Gemischte Inhalte und Fehlermeldungen gesondert prüfen. Ergebnis ist eine wiederverwendbare Vorlage und eine Liste verbleibender Lücken.

### 2 · Ein gemeinsames Verzeichnis und einen Paketlader bauen

- [ ] In `i18n-integration.test.mjs` die starre Zwei-Dateien-Prüfung durch zwei Zusicherungen ergänzen und dann ersetzen. Auf einer Standardinstallation erscheinen weiterhin nur DE/EN. Ein drittes künstliches Paket ist zunächst verborgen und nur nach Testfreigabe auswählbar.
- [ ] In `shared/i18n/ui-locales.mjs` das gemeinsame Verzeichnis definieren. `availableUiLocales(manifest, activeVersions, webVersion)` liefert nur geprüfte, passende Einträge. `i18n-core.mjs`, `browser-runtime.mjs`, Spracheinstellung, URL-Auswahl und `bootstrap.mjs` verwenden dieselbe Liste. Deutsch bleibt lokal verfügbar. `assessment-locale.mjs` behält seine eigenständige Liste.
- [ ] In `tools/build-staging.mjs` das Verzeichnis und die freigegebenen Dateien aus dem Build ableiten. `loadUiPack(locale, version)` lädt ausschließlich bekannte Ressourcen derselben Website. Sprachwechsel und Speichern der Auswahl erfolgen erst nach erfolgreicher Prüfung. Bei zwei schnellen Klicks gilt die letzte Auswahl.
- [ ] Den Web-Build in einen neuen temporären Ordner schreiben. Mit 40 künstlichen Paketen prüfen, dass beim Start keine 40 Dateien geladen werden. Fehlendes Paket, falsche Version, Offline-Start und alter Cache müssen bedienbar bleiben. Für längere Texte, Tastatur und für rechts nach links geschriebene Oberflächen die Richtung pro Sprache setzen. Eingefügte Aufgaben und Eigennamen separat prüfen.

### 3 · Administration und Rücknahme in der Testumgebung

- [ ] Tests für einen unberechtigten Aufruf, ein unbekanntes Paket, eine veraltete Liste, versehentliche Doppelbetätigung und einen Eingriff über Umgebungsgrenzen schreiben. Die Freigabeliste darf sich bei Fehlern nicht ändern.
- [ ] Am bestehenden Admin-Dienst des ausgewählten Webstands die Aktion `setUiPackEnabled(locale, version, enabled, expectedRevision)` ergänzen. Die Umgebung ergibt sich aus dem Dienst. Berechtigung und geprüfte Version serverseitig kontrollieren. Die Liste atomar aktualisieren, dieselbe Anfrage gefahrlos wiederholen und nur die aktive Auswahl öffentlich lesbar machen.
- [ ] In der Webverwaltung je Sprache Vorschau, offene Texte, Version, Umgebung und Aktion zeigen. Ein Klick wechselt zwischen „Freischalten“ und „Ausblenden“. Den Erfolg am zurückgelesenen Zustand und im neu geöffneten Sprachmenü prüfen.
- [ ] Freischaltung und Rücknahme in zwei getrennten Browserprofilen durchspielen. Testfreigabe gilt ausschließlich für die Testumgebung. Live-Freigaben werden separat entschieden.

### 4 · Eine echte Sprache erproben und die Wiederholbarkeit belegen

- [ ] Nach Auswahl der Pilotsprache die Vorlage übersetzen, alle dynamischen Meldungen mit Mengen 0, 1, 2 und 5 prüfen und kritische Texte zu Abgabe, Löschen, Speichern und Vorschau im Kontext gegenlesen. Geeignete Testfälle pro Sprache ergänzen.
- [ ] In `student-content-locale.test.mjs` die zusätzliche Oberfläche mit bestehenden deutschen und englischen Prüfungen kombinieren. Beide Schüleransichten, Titel mit UI-Wörtern, Eingaben, Bildlabels, Antworten, Lösungsanzeige und identische Bewertung vor und nach Wechsel prüfen. Einen alten Versuch fortsetzen. Die Lehrkraftvorschau bleibt lokal, eine echte Testabgabe wird genau einmal gespeichert.
- [ ] Anmeldung, Entwurf, Vorschau, Schülerzugang, Abgabe und Ergebnisansicht auf Desktop und kleinem Bildschirm prüfen. Alte Browserdaten und frischen Start abdecken. `node --test shared/i18n/*.test.mjs i18n-integration.test.mjs student-content-locale.test.mjs` und die reguläre CI am ausgewählten Kandidaten müssen bestehen. Geräteprüfung separat dokumentieren.
- [ ] Ein weiteres künstliches Paket mit demselben Verfahren bereitstellen. Die Freigabe und Rücknahme müssen ohne Änderung des App-Codes und ohne neuen App-Build beim Klick gelingen. Eine geänderte Meldung fordert nur deren Neuprüfung an. Erst dann schrittweise auf weitere Sprachen ausweiten.

## Übergabe und Entscheidungen

Fachchat GC · Internationalisierung, GC-I18N-02/03. Stand 28.12.2026 UTC. [main 4e09043](https://github.com/HerrLoeffler/Hausaufgabe/tree/4e09043cecda5003986c6db71d16b0b2f3447b30), [Development Status 52241611456](https://github.com/HerrLoeffler/Hausaufgabe/actions/runs/52241611456), Webstand `5e45e9df2449ca7e4c4b735ae754452a6f304ab7`. Bootstrap, Browserlaufzeit und Prüfungsgrenze wurden zusätzlich mit `2f8355c0e01520e64169b2ce2ee6222d77190949` abgeglichen. Der konkrete spätere Release kann davon abweichen. #15 ist ein Grundsatzentwurf, #137 ein Vorläufer und #140 eine alte, inzwischen widersprüchliche Übergabe. Keine dieser Änderungen für den Plan erneut integrieren.

| Frage | Art und Zuständigkeit | Ergebnis |
|---|---|---|
| Genügt eine weitere Übersetzungsdatei? | Codeprüfung durch den Fachchat | Auswahl, Bootstrap, Build und Tests setzen DE/EN voraus. Schritt 2 löst die Kopplung. |
| Was soll der Klick tun? | Vorschlag für Martin | Eine geprüfte Websprache für neue Sitzungen anbieten. Eine separate Liste ermöglicht Rücknahme ohne App-Release. |
| Welche Sprache zuerst? | Produktwahl durch Martin, vor Schritt 4 | Offen. Eine häufig nachgefragte Sprache mit verfügbarem Gegenlesen bevorzugen. Spanisch ist ein Beispiel. |

Für die spätere Umsetzung bleiben SEC06/08/15 bei Web- und Backendverantwortlichen sowie PRIV07/13/15 bei Web- und Datenschutzprüfung offen. Nachweise sind Rollenprüfung, Schutz der Freigabeliste, sichere Textausgabe, Datenminimierung, zugängliche Texte und Tastaturtests. Die unabhängige Prüfung erfolgt am späteren Kandidaten. Der reine Plan ändert keine Berechtigung und verarbeitet keine Prüfungsdaten.

Vorschlag für die gemeinsame TODO-Zeile bei GC-I18N-02 an Automatisierung & Integration — Websprachpakete vorab prüfen und je Umgebung per Klick anbieten. Planung vorliegend, Umsetzung und Sprachauswahl offen. Bisherige Stufe von GC-I18N-03, Versuche und Budgets bleiben bestehen. Keine neuen Modellaufrufe für Übersetzungen. Modellvorgabe für diese Planung, genaue Laufzeitnutzung und Kosten unbekannt.

**Nächster Schritt bei Umsetzungsauftrag** ist der DE/EN-Probelauf aus Schritt 1 mit beiden Bedeutungen von „Weiter“ und einem gleichlautenden geschützten Aufgabentext.
