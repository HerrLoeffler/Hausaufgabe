# Oskars Werkbank im Staging-Studio

GC-EXTENDED-QUESTION-TYPES-01 · OSKAR-0b9f576c · 28.12.2026 · `feature/oskar-werkbank-20261228`

Die Montage erzeugt einen privaten Kandidaten. Sie installiert nichts, startet keinen API-Auftrag und ändert weder Konten noch Bewertungen, Freigaben oder Budget. Sie enthält keinen Zugang für Schüler. Keine Produktionsfreigabe. Prüfrahmen aus dem Projekt sind SEC06/07/14/15/17 und PRIV07/10/12/15.

## Änderung

- Bestehendes Studio unter `/remy-labor/studio/`. In der Werkstatt erscheint außerhalb von Demo und Wartezustand ein Link auf `./werkbank/index.html`. Das Bild bleibt unter `/remy-labor/studio/oskar-oktopus.webp`. Das Webpaket umfasst nur die geänderte `oskar-werkstatt.mjs`, HTML, CSS, App, zwei Bedienmodule und `remote.mjs`. Es ist ein Delta und keine vollständige Website.
- Die Brücke nutzt nur `https://gradecrew-staging-2026.web.app`, die bestehende Firebase-Anmeldung und die Callable `remyMehrfeld30Review` in `europe-west1`. Ein Kontowechsel verwirft ausstehende Antworten. Statische Dateien enthalten keine Bewertungsschlüssel. Die Zugriffskontrolle liegt im Dienst.
- Die neue Aktion `{action:"oskarWerkbank",request}` kommt nach den bisherigen Zugangsprüfungen. Zusätzlich liest der Adapter Profil, Freigabe und abgeschlossenes Pilotprojekt in einer schreibgeschützten Transaktion. Nur die aktive Lehrkraft mit persönlicher Freigabe und passendem Werkstattprojekt darf den Kern aufrufen. Ein reiner Laborzugang oder eine Adminrolle genügt nicht.
- Der Kern bekommt ausschließlich `request`. `op` ist `list` oder `check` ohne Zusatzfelder, `open` mit `id` und `seed` von 0 bis 19 oder `score` zusätzlich mit `revision` und `answer` von höchstens 4096 Byte JSON. Der neue Pfad liest keine Schülerantworten aus dem Bestand, schreibt nichts und ruft keine KI auf. Er erteilt keine Remy-Freigabe.
- Das Dienstarchiv ergänzt `author.cjs`, `kern.mjs`, `aufsicht.mjs`, `raum.mjs`, `probe.mjs`, `ziel.mjs` und beide separaten Gegenprüfer und erweitert `server.cjs`. Optional ersetzt `--repair` zusätzlich genau `workshop.cjs` und `workshop-ai.cjs` aus der gesonderten Uhrenkorrektur. Dann die neue Werkstattbindung prüfen. Bestehende Urteile gelten ausschließlich für ihre ursprüngliche Fassung.

## Lokal nachprüfen

Ab der Wurzel des gemeinsamen Worktrees mit Python 3 und Node ausführen. Die drei privaten Eingaben bleiben außerhalb des Repositories.

```bash
pkg=tools/oskar-werkbank/integration
args=(
  --archive ../../artifacts/staging-parity-20261209/lab-operation-20261214/pendel-59058578-dienst-5e68381dcb98c31d/remyMehrfeld30Review.private.zip
  --workshop ../../artifacts/oskar-prozess-20261217/pendel-web-20261217/candidate/remy-labor/studio/oskar-werkstatt.mjs
  --inventory ../../artifacts/GC-EXTENDED-QUESTION-TYPES-01-20261228/hosting5/after.json
)
node --test "$pkg/author.test.mjs"
python3 -B "$pkg/verify.py" "${args[@]}"
python3 -B "$pkg/verify.py" "${args[@]}" --repair
```

Der Dienst ist an die private Grundlage `00055-huq` mit SHA-256 `e755832e3e2e77c34435b479df855da3038f8fba8796de78b7e2964001c2379f` gebunden. Geprüft wurde die Studioquelle mit SHA-256 `8298eb56d297bc4dbcb95316014b9dc2fa488ac2b45387a012afe513845fe147` gegen die Dateiliste von Hostingversion `7393697a6359d78f`. Bei abweichendem Dienst, geänderter Werkstatt oder bereits belegtem Zielpfad bricht die Montage ab.

Am 28.12. liefen fünf Adaptertests einschließlich 200 Varianten, Teilpunkten und abgelösten Signaturen. Beide Montagen waren jeweils zweimal identisch. 716 vorhandene Dateien im Dienst blieben inhaltlich unverändert, mit Uhrenkorrektur 714. Der Test lädt aus dem Kandidaten den echten Einstieg, beide bisherigen Zugangsprüfungen, den Adapter und die Modelle. Er ersetzt Firebase, Nutzerprofile und ungenutzte Abhängigkeiten durch lokale Testdaten. Kein Test mit echten Konten oder Geräten.

Ein bleibender lokaler Kandidat ist bei Bedarf mit `python3 -B "$pkg/montage.py" "${args[@]}" --out "${PRIVATE_NEW_DIR:?}"` möglich. Dafür muss das Ziel ein neuer privater Ordner außerhalb von Git und Hosting sein. Für den kombinierten Kandidaten `--repair` ergänzen. `report.json` enthält die genauen Prüfsummen dieses Laufs. Archiv und Bericht privat behalten.

Vor einer gesonderten Staging-Bereitstellung aktive Revision, Hostingbestand und laufende Vorgänge erneut abgleichen. Nur das Webdelta in den aktuellen Bestand übernehmen und alle übrigen Pfade erhalten. Danach Anmeldung, Kontowechsel, Ausschluss unberechtigter Konten, Punkte und Bedienung auf Telefon und Desktop im echten Studio nachweisen. Die lokale Prüfung ersetzt keinen solchen Nachweis.
