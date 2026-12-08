# GC-GAMES-01 · Mobile Einstiegskontrolle 08.12.2026

- Aktualisiert: 2026-12-08, öffentliche Browserprüfung 16:35:56 UTC.
- Owner: ausführender Fachchat `games_mobile_reachable_dec08`, beauftragt durch GC · Games-Zentrale; Chat-Link unbekannt. Kein Zentralen-Ausführungsschritt.
- Vorhandene Task-ID: **GC-GAMES-01**, datierter Mobil-Unterauftrag. Der Escape-/Games-Hauptauftrag bleibt offen.
- Arbeitszustand: begrenzte Web-Bestandsprüfung abgeschlossen; keine Game-Layoutabnahme.
- Branch: `docs/games-mobile-reachable-20261208`; Basis `main@4e09043cecda5003986c6db71d16b0b2f3447b30`; Doku-Integrationsziel `main`; PR zunächst keiner.
- Angefordert: Sol/medium für Zuordnung/Diagnose; beobachtetes Runtime-Modell/Effort `unknown`. Keine Modellwechsel, Providerstarts oder Kostenreservierungen.

## Ergebnis und Umfang

Auf den geprüften normalen **öffentlichen Web-Einstiegen** ist kein eigener Games-Hub und kein eigenständiges Spiel nachgewiesen. Deshalb wurden weder unveröffentlichte Spieleprototypen geöffnet noch Game-Layoutänderungen vorgenommen. Dies ist ein begrenzter Negativbefund, **kein Nachweis, dass in allen angemeldeten oder nativen Varianten keine Spiele existieren**.

Die Startseite enthält tatsächlich eine interaktive Aufgaben-Vorschau mit zehn Aufgaben. Sie ist erreichbar und bleibt beim separat beauftragten Homepage-/Web-Owner. Ebenso bleiben zentrale Tests, Übungsfreigabe, Secure-Web und Native-Apps bei ihren bestehenden Owners. Kein paralleler Layoutpass an diesen Flächen.

## Frisch geprüfte Quellen und Versionen

- Auf aktuellem GitHub-main gelesen: START_HERE, AGENTS, GRADECREW_STATE, TODO, workstreams/README, Registry, CHAT_CONTRACT, Skill-Zuordnung, Assurance-Einstieg und Games-Assetqualitätsregel. main ist Koordinationsstand, nicht Live-Webruntime.
- Git-Fetch `main` und `feature/gradecrew-app-integration` erfolgreich. App-Integration beobachtet bei `5e45e9d` (nur Kontext; kein Livegleichheitsbeweis).
- Development Status: [Run48088888928](https://github.com/HerrLoeffler/Hausaufgabe/actions/runs/48088888928), Job147556839093 success, 08.12.2026 15:04 UTC, Quelle `41a6b13300b798f280f9ae935fb18a0a134e72c3`/PR459. Protokoll frisch gelesen: viele offene Games-Draft-PRs und331 unklassifizierte Remote-Branches; kein Integrations-/Livebeweis. Nur Dokumentation in diesem Branch, keine gemeinsamen Runtime-Dateien.
- Öffentliche Live-Version: [release.json](https://gradecrew.de/release.json), Projekt `hausaufgabe-staging`, Umgebung `production`, Versionslabel `2.3.1-gc45-rc1`, Manifestcommit **`a066f56fe514001a96a338af86e85a05f45d50e0`**, **223 Pfade**. Das Label allein datiert den Build nicht zuverlässig; Commit und Hashes sind maßgeblich.
- Manifest beschreibt ein zusammengesetztes Release: teacherLive neun Pfade aus a066f56 über Basissource `6c09485637955520f7673cf1120d564392974cd1`, Basis-Hostingversion `ee2dc478ddb9c4c8`. Keine Behauptung, alle223 Dateien stammen aus einem einheitlichen a066f56-Tree.
- Acht geprüfte Live-Dateien mit HTTP200 und **8/8 SHA256-Übereinstimmungen** zum Manifest: index.html, workspace.html, secure-student.html, homepage/app.js, homepage/entry-route.js, startup.js, app.js, secure-student.js. Nicht alle223 Dateien separat heruntergeladen/gehasht.
- Legacy-Origin `hausaufgabe-staging.web.app`: gleicher Manifestcommit,223 Pfade. Kanonisches Staging `gradecrew-staging-2026.web.app`: gleicher Manifestcommit,260 Pfade. Bei beiden keine Games-Kandidaten im Dateimanifest; keine zusätzliche Browser-/Geräteabnahme dieser Origins.

## Einstiegsmatrix

| Einstieg | Tatsächlicher Beleg | Games-Abgrenzung |
| --- | --- | --- |
| `https://gradecrew.de/` | Chrome, anonym,390×844, Touch-Emulation: Schülerzugang, Anmelden, Konto erstellen und Rechts-/Supportlinks; DOM und Screenshot gesichert | Kein Gameslink. Interaktive Aufgaben-Vorschau ist bestehender Webscope, nicht als fehlend bezeichnet |
| `/workspace.html?intent=login` | HTTP200, echtes Authformular ohne Anmeldung; DOM/Screenshot | Angemeldete Klicknavigation **nicht geprüft**. Öffentlich gelieferte workspace/app/startup-Hauptquellen enthalten keine genannten Hub-/Gamespfade |
| `/secure-student.html` | HTTP200, Testcode/Name, „Zum Test“; DOM/Screenshot; kein Code eingegeben | Zentraler Test-/Übungszugang beim Secure-Web-Owner; keine Schülerdaten gelesen, kein Attempt begonnen |
| Legacy-Testlink `?test=…` | Gelieferte startup.js Zeilen75ff leitet öffentliche Testcodes auf secure-student.html; kein echter Testlink ausgelöst | Zentraler Testpfad, kein nachgewiesener Gamespfad |
| `/learning.html`, `/games/`, `/games/fast-quiz/`, `/games/vocab-rush/`, `/games/fehlerjagd/` | Öffentliche HEAD-Abfragen jeweils **404** | Zusätzlicher Kandidatenbeleg; nicht alleiniger Negativnachweis und keine vollständige Pfad-Enumeration |
| Native-App / Store-/TestFlight-Build | Tatsächlich ausgelieferter aktueller Build und Startziel-URLs **unbekannt** | Offener Abgleich beim bestehenden Native-Owner; alter Secure-Prototyp im App-Integrationsbranch ist ausdrücklich kein Storebeweis |
| Alte Games-Branches/Previewlinks | Registry/State enthalten isolierte Games- und Unreal-Prototypen, u.a. Escape nur isolierter Preview | Nicht als heutiger Produktpfad behandelt; keine abgelaufenen Oktober-Previews nachgebaut oder neu integriert |

Manifestpfadsuche: `games/`, `learning.html`, `fast-quiz`, `vocab-rush`, `fehlerjagd`, `wissensreise`, `test-rallye`, `escape-room`, `lerninsel`, `pizzeria`; keine Treffer. Zusätzlich Navigation/Quelltext der acht Hauptdateien geprüft. „Escape“ als Tastatur-/CSS-API und „Übung“ im normalen Testmodus sind keine Gamesintegration.

## Nachweise und Grenzen

Im Repo-Verzeichnis `docs/evidence/games-mobile-reachable-20261208/`: live-release.json, public-check.json (Hashes, sichtbarer Text, Links), candidate-paths.json, other-origins.json Die drei anonymen Screenshots wurden visuell geöffnet und bleiben ausschließlich lokal unter `/Users/martin/.codex/.chatgpt-projects/g-p-6ab1877c30108191b2aabf44e8bf23e4/artifacts/games-mobile-reachable-20261208/`: public.png, workspace-auth.png, secure-entry.png. Sie belegen Einstiege, keinen Layout-PASS.

Browser: vorhandenes lokales Chrome über Playwright, isolierter frischer Context,390×844/isMobile/hasTouch, keine Anmeldung, keine Formulareingabe. Erste Browserstart-Anfrage scheiterte am nicht installierten Playwright-Standardbrowser; anschließend vorhandenes Chrome erfolgreich verwendet. Keine Browserinstallation. Ein breit angelegter Git-Manifestgrep wurde nach fehlenden Partialclone-Objekten abgebrochen (Exit130); kein daraus abgeleiteter Erfolg. Initial geratenes `/hosting-manifest.json` lieferte404; maßgeblich ist das danach gefundene `/release.json`.

Phone/Tablet/Querformat/Touch-Inhalte-Layoutabnahme für eigenständige Games: **nicht geprüft, weil in diesem Webscope keine konkrete erreichbare Gamesfläche festgelegt werden konnte**. Keine pauschale Erfolgsmarkierung. Physische Geräte, angemeldete Runtime-Klickpfade und Nativebuild bleiben offen. Homepage-Vorschau und zentrale Testflächen wurden ausschließlich zur Zuständigkeitsabgrenzung angesehen; deren Funktions-/Layoutprüfung gehört in die parallelen Aufträge.

Assurance: read-only Einstiegskontrolle, keine neuen Datenflüsse/Auth-/Bewertungsänderungen. Die für einen UI-Fix vorgesehenen SEC01/03/15/16/18/20 und PRIV04/08/12–15/19 wurden mangels Game-Diff nicht als erfüllt markiert. Kein40er-Audit, keine Sicherheits-/Rechts-/Gerätefreigabe. img2threejs fachlich nicht relevant: keine Asset-/3D-Arbeit, nur HTTP-/DOM-/Quellenvergleich.

## Gesicherter Zustand und Wiederaufnahme

Nur diese Übergabe, öffentliche Nachweis-Metadaten, ein gezielter TODO-Zusatz und Registry-Zuordnung werden gesichert. Heruntergeladener Runtime-Quelltext und lokale Prüfskripte bleiben außerhalb des PRs. Kein Produktcode, keine Quellen öffentlich übertragen, keine neuen Providercalls, Auth-/Rulesänderungen, Builds, Deployments oder Storefreigaben. Release-Stufe des Produkts unverändert; Dokumentation zunächst `branch_only`, nach Push separat referenzieren.

Keine laufenden externen Vorgänge. Vor Wiederaufnahme Manifestcommit/Dateihashes und tatsächliche Ownerzuständigkeit frisch prüfen, statt diese Momentaufnahme zu verlängern.

**Genau nächster Schritt:** Zentrale gleicht beim bestehenden Native-/Web-Owner den tatsächlich ausgelieferten Nativebuild und gegebenenfalls einen normalen angemeldeten Games-Einstieg ab. Nur wenn daraus eine konkrete heutige Gamesfläche belegt wird, erhält deren Owner einen begrenzten Phone-/Tablet-/Querformat-/Touch-Fixauftrag. Der allgemeine GC-GAMES-01-Hauptauftrag wird durch diese Prüfung nicht abgeschlossen.

Sicherung: lokaler Erstcommit1b56a58 enthielt auch anonyme Screens. Shell-Push scheiterte vor Upload an fehlendem Credentialhelper. Remote wird stattdessen ein eigener reiner Text-/Metadatencommit über den vorhandenen GitHubconnector gesichert; dessen SHA steht im PR. Screens bleiben lokal, kein HTML/JS im PR.
