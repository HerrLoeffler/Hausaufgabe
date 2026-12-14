# Firmenzentrale lokal ausprobieren

Diese Entwicklungsvorschau zeigt den bezeugten Stand, Blocker und testbare Abläufe.
Aufgabenlabor, Korrektur/Handschrift und die Firmenzentrale sind mit festen Quellen verbunden.
Weitere vorhandene Vorgänge und Bereiche bleiben aufklappbar erhalten.

## Öffnen

1. Das ZIP in einen eigenen Ordner entpacken.
2. Unter `tools` die Datei `start_firmenzentrale_preview.command` doppelklicken.
3. Die angezeigte Adresse `http://127.0.0.1:8894` im Browser öffnen. Das Terminal offen lassen.

Voraussetzung ist Python ab 3.9 auf dem Mac; auf dem geprüften Mac vorhanden.
Es werden keine Pakete installiert. Zum Beenden im zugehörigen Terminal Ctrl+C drücken.
Falls die Vorschau bereits läuft, direkt die Adresse öffnen. Eine Portbelegung wird nicht durch Prozessabbruch gelöst.

## In zwei Minuten prüfen

1. „Jetzt testbar“ wählen. Nur der qualifizierte lokale Ablauf der Firmenzentrale bleibt sichtbar.
2. „Vorgang öffnen“ wählen. Unter „Lokale Arbeitsnotizen“ eine fiktive Rückfrage speichern.
3. Seite neu laden: die Frage bleibt erhalten. Eine fiktive Antwort speichern.
4. Unter „Später fortsetzen“ einen nächsten Schritt vormerken. Neu laden und wieder aufnehmen.
5. Eine Ergebnisnotiz speichern, neu laden und über „Heute“ zur Übersicht zurückkehren.
6. Beim Aufgabenlabor „Quelle, Stand und Grenzen“ öffnen. Belegdatum, Umgebung, Quellenauszug
   und Prüfsumme sind getrennt sichtbar. Der alte visual255-Kanal wird als historisch gezeigt.

Eine lokale Notiz ist keine Nachricht an einen Fachchat, kein ausgeführter Labortest und keine Fachfreigabe.
Beim Aufgabenlabor und bei Handschrift bleiben aktuelle Fachzuordnung und fachliche Abnahmen offen.
Es werden keine neuen Erfolgsquoten oder Produktabschlüsse aus den alten Berichten errechnet.

## Daten und Grenzen

Nur fiktive Notizen verwenden. Der eigene Speicher entsteht unter `.preview/runtime` im entpackten Ordner.
Das Paket enthält keine SQLite-Daten, Konten, privaten Chatverläufe, Tokens oder Schülerarbeiten. Die aktive Mac-App
und ihr Datenbestand werden weder gelesen noch ersetzt. Port8796 der installierten App ist in diesem Modus gesperrt.

Der Vorschaumodus baut keine Codex-/Desktop-/Providerverbindung auf. Quellen sind feste datensparsame
Auszüge, keine vollständige aktuelle Projektinventur. „Stand prüfen“, Quellenabruf und Versand sind
im Vorschaumodus gesperrt; lokale Notizen und Vormerken sind nutzbar. Es gibt keine automatische Veröffentlichung.

`MANIFEST.json` beschreibt sämtliche Paketdateien und ihre SHA256-Prüfsummen.
`docs/prototypes/firmenzentrale/evidence/source-manifest.json` bindet die Quellenauszüge
an die gelesenen Quellstände. Das ZIP enthält eine Entwicklungskopie, keine notarisiert verteilte Mac-App.
