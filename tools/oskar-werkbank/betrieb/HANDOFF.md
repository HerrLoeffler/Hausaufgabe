# GC-EXTENDED-QUESTION-TYPES-01 / OSKAR-0b9f576c

Stand 28.12.2026. Nur der private Kandidat für den Teamdienst und die vorhandene Teamseite. Kein Deployment, keine Anmeldung, keine Zahlung, keine Änderung an Testify, Firestore, Traffic oder Production.

## Belegte Basis

- Dienst `remyMehrfeld30Review` in `gradecrew-staging-2026`, Region `europe-west1`. Das private Archiv von `00056-pof` hat 723 Dateien, darunter sechs außerhalb von `legacy/`. SHA-256 `f6bd02c2ee39699be0c634d5281baf2c236a8e657f4aec2d659387facfcb87c9`.
- Die letzte vorliegende Betreiberquittung `tag-finish.json` belegt Generation 59 mit `00056-pof` als Standard. Die getrennte, getaggte Revision `gcai281` muss bei 0 Prozent weiter erreichbar bleiben. `gcprior281` und `gcguard281` sind stillgelegt. Die neueste erzeugte Revision ist deshalb keine zuverlässige Quelle des Standarddienstes.
- `hosting8/after.json` belegt Hostingversion `716669b6909066a0` mit 929 Dateien. Die Montage liest für die gesamte Bedienkette nur Quellen mit jeweils passender komprimierter Prüfsumme. Sie ändert genau `/remy-labor/studio/modellteam.mjs` und `/remy-labor/studio/remy-reader.mjs`. Der Reader akzeptiert die zusätzliche Operation ausschließlich für die gebundene Mission V2.
- Die Archivänderung beschränkt sich auf den Verteiler `legacy/tools/remy-mehrfeld30/hybrid/cloud.cjs` und acht neue Teamdateien. 722 ursprüngliche Dateien bleiben unverändert, auch die sechs äußeren Dateien und der bisherige Einmalauftrag. Der Bericht enthält die konkrete Auftragsbindung `missionBinding`. Der Test vergleicht sie mit dem Wert des montierten Dienstes. Jede Änderung am Auftrag, Fundus oder einem der gebundenen Module erfordert einen neuen Abgleich.

## Lokal nachprüfen

Aus dem Worktree mit den vorhandenen privaten Belegen und der lokalen jsdom-Installation ausführen. Die Tests brauchen keinen Netzzugang.

```sh
OSKAR_ARTIFACTS="$PWD/../../artifacts" node --test tools/oskar-werkbank/betrieb/preflight.test.cjs
JSDOM_PATH="$PWD/../../gradecrew-pocock-web-runtime/tools/ui/node_modules/jsdom" python3 -B tools/oskar-werkbank/betrieb/verify.py --artifacts ../../artifacts
```

Die Prüfung montiert zweimal unabhängig, vergleicht Archiv und Webseiten und testet die verbundenen Module in einer simulierten Firebase- und DOM-Umgebung. Sie verwendet synthetische Nutzer, Betreiberzuordnungen und Rundenergebnisse. Sie prüft den bestehenden Archivzugang, verweigerte und abgelaufene Aufträge, Kontowechsel, Abbruch, eine einmal bestätigte Folge mit zwei Reparaturen sowie das erneute Öffnen eines früheren Entwurfs. Die echte Teamansicht ruft über den Reader und den montierten Cloud-Verteiler die fachliche Prüfung des Messversuchs und der Füllung mit Nachlauf auf. Die Tests treffen keine Aussage über den aktuell angemeldeten Menschen oder reale Kosten.

Die Lehrkraft bearbeitet den früheren Messversuch im Zahlenfeld und zwei weitere Entwürfe mit den unterstützten Änderungswünschen. Bei einem Startwert von 50 statt 40 steigt die richtige Vorhersage von 39 auf 49. Vier statt drei Nachlaufschritte verlangen einen Stopp bei 210 statt 220 ml, beim zweiten Versuch bei 280 statt 300 ml. Die Prüfung erwartet für richtig angepasste Antworten je drei Punkte. Eine alte Antwort würde unter der neuen Fassung beim Messversuch zwei und beim Nachlauf null Punkte erhalten. Der Dienst weist veraltete Anfragen ab. Bei der Rücknahme erhalten die ursprünglichen Werte Fassung 2. Die Tests erlauben ausschließlich Schreibzugriffe auf den persönlichen Entwurf der gewählten Runde und prüfen, dass die Freigabe ausbleibt.

Bei Bedarf erzeugt der folgende Aufruf ein privates, neues Verzeichnis mit Dienstarchiv, zwei Website-Dateien, ihren komprimierten Fassungen und Prüfsummen. Kein Upload. Private Ausgaben bleiben außerhalb von Git.

```sh
python3 -B tools/oskar-werkbank/betrieb/montage.py --artifacts ../../artifacts --out ../../artifacts/oskar-team-privat-20261228
```

## Betreiberprüfung

Nur aus der berechtigten lokalen Firebase-Umgebung gibt der folgende explizite Aufruf einen lesenden Live-Abgleich der Infrastrukturmetadaten aus. Er benutzt den vorhandenen, per Prüfsumme gebundenen Helfer und gibt keine Zugangsdaten aus.

```sh
node tools/oskar-werkbank/betrieb/preflight.cjs --read-staging "$PWD/../../artifacts/wilma-ordering-release-20261202/common.cjs"
```

Bei einer abweichenden Grundlage zuerst die neuen Betreiberbelege sichern und die Änderung darauf erneut montieren. Die Metadatenprüfung ersetzt weder die Prüfung laufender Teamaufträge und ihrer Reservierungen noch die persönliche, zeitlich und finanziell begrenzte Betreiberzuordnung. Vor jedem Einsatz diese Zuordnung, die aktuelle Fassung der Mission und den belegten Vorverbrauch gemeinsam prüfen. Die bestehende Freigabe und Historie bleiben getrennt. Für einen späteren Rollout den parallelen Testdienst einschließlich seiner Adresse und die aktuelle Hostingkonfiguration erhalten. Keine ungezielte Veröffentlichung aus diesem Worktree.
