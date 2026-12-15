# GC-DESIGN-05 · 20 Sekunden durch GradeCrew

Stand 14.12.2026, 23:26 UTC. Verantwortlich ist der Fachchat zur 4K-Reise, Link unbekannt. Die bisherige [Übergabe](startscreen-hero-animation-20261004.md) und die Versuche von PR 143 bleiben erhalten.

## Auftrag und Grenzen

Erkenntnisse aus [Crystal Palace](https://github.com/tamoghnakabi-wq/crystal-palace-blender) für GradeCrew ableiten, eine eigenständige Kamerareise in UHD erstellen und die Ausgabe prüfen. Gewünscht sind exakt 20 Sekunden und 3840 × 2160 Pixel. Arbeitsziel sind fünf Minuten. Bei der Abnahme Bildinhalt, Bewegungsablauf, Ton, Auflösung und Dauer prüfen und den tatsächlich verwendeten Renderer nennen.

## Gesicherter Zwischenstand

- Die neue Dokumentation läuft isoliert auf `docs/gc-design-05-film-4k-20261215` ab main `4e09043cecda5003986c6db71d16b0b2f3447b30`. Der Geltungsbereich umfasst nur diesen Eintrag und TODO.md. PR und Integration sind offen.
- [Development Status 49306028392](https://github.com/HerrLoeffler/Hausaufgabe/actions/runs/49306028392) und aktuelle PR-/Branchsuche geprüft. PR 143 liegt 16 Commits vor und 506 hinter main. Seine TODO.md überschneidet sich mit der Aufgabenliste, der Film wird separat geführt. Die aktuellen Web-Entwürfe bleiben unberührt.
- Die ältere lokale Fassung liegt in `work/gc-palace-4k/`, die 1080p-Ausgabe in `outputs/`. Die neue Fassung entsteht in `artifacts/crew4k/`. Der lokale Blender-5.2.2-Start über die Kommandozeile brach vor dem Skript ab. Eine neue 20-Sekunden-Tonspur liegt lokal vor. Produktion und Prüfung der neuen Filmdatei laufen im Fachchat.
- Stufe dieser Dokumentation ist `branch_only`. Keine Änderung am Release Train, an der Website, an Hosting, Functions, Rules oder Schülerdaten. Keine Geräteabnahme, kein neues Cloud-Budget, kein bezahlter Renderauftrag. Bisherige Freigaben bleiben unverändert. Modell und Aufwand der bestehenden Sitzung sind unbekannt.

## Fortsetzung

Vor erneutem Rendern aktive Prozesse und die neue Filmdatei prüfen. Als nächsten Schritt die fertige Datei vollständig dekodieren und die Ergebnisse im lokalen Medienpaket sichern. Das Vorhandensein der älteren Ausgabe belegt keine neue Blender-Ausgabe.

## Fortsetzung am 14.12.2026 um 23:33 UTC

Die Zuständigkeit bleibt beim Fachchat für den 4K-Film. Geprüft wurden [007adbbb](https://github.com/HerrLoeffler/Hausaufgabe/commit/007adbbb169090b6a21b69f4f9ab629ec84a38bc), der [projektweite Entwicklungsstatus](https://github.com/HerrLoeffler/Hausaufgabe/actions/runs/49417529832) und die aktuelle Branch- und PR-Liste. Der Filmstand lag einen Commit vor und keinen hinter main. Es gab keinen PR und keinen CI-Lauf für den Film. Beide lokal vorgemerkten Dateien entsprachen dem Remote-Stand. Bei der Übernahme lagen bis 23:33 UTC keine weiteren Schreibänderungen daran vor.

Der Mac-Absturzbericht vom 15.12. um 00:23:46 Uhr Ortszeit zeigt in Blender 5.2.2 den Aufruf von `supports_barycentric_whitelist` aus `MTLBackend::metal_is_supported` während `WM_init`. Das Python-Skript war noch nicht gestartet. Änderungen an der Szene oder der späteren Rendergerätewahl greifen in diesem Stadium zu spät. Die bereits gestartete Blender-App antwortet auf die Versionsabfrage. Ein aktiver Renderauftrag lässt sich daran allein nicht erkennen. Die Prozess- und Chatliste waren hier nicht zugänglich.

Nächster Schritt im Fachchat ist die Prüfung einer separaten Filmszene über die laufende App. Der frühere CLI-Start wird nicht unverändert wiederholt. Dokumentation bleibt auf `branch_only`. Produkt- und Releaseprüfungen sind für diese isolierte Mediendokumentation nicht einschlägig. Bei späterer Einbindung in die Website sind Medienrechte und Bedienbarkeit erneut zu prüfen.

## Abschluss am 15.12.2026 um 02:28 UTC

Der Fachchat hat nach der Wiederverbindung zum Mac die vorhandene Blender-Ausgabe in `work/gc-palace-4k/blender/` gefunden und die MP4 erneut vollständig dekodiert. Der Film ist lokal geprüft. Das gewünschte Zeitfenster von fünf Minuten wurde überschritten. Der frühere Zwischenstand [baca0da9](https://github.com/HerrLoeffler/Hausaufgabe/commit/baca0da9f2c62f12b590c6079a834aca2ba5606a) bleibt als Versuchshistorie erhalten.

- Die laufende App zeigt die Szene `GC Glasshouse` bei Bild 1. `proof.txt` belegt Metal in der App. `film-start.txt` belegt für die Filmfassung 2.723 Objekte und Blender Workbench. Die Szene enthält eine Kamera. 480 Einzelbilder wurden gerendert und farblich nachbearbeitet.
- Die MP4 läuft 20,00 Sekunden bei 3.840 × 2.160 Pixeln und 24 Bildern pro Sekunde. Sie enthält Video in H.264 und Stereoton in AAC bei 48 kHz. Die Projektdatei enthält den gepackten Sound „Glass & Ink“ aus `work/gc-palace-4k/audio/`. Die alternative Tonspur aus `artifacts/crew4k/` blieb ungenutzt.
- Bei der Wiederaufnahme die gespeicherte Projektdatei in der laufenden Blender-App öffnen. In diesem Kontext ist Metal nachgewiesen. Der direkte Start mit `-b` in der Umgebung ohne verfügbares Metal-Gerät bleibt ungeklärt. Eine allgemeine Reparatur der Kommandozeile ist nicht belegt. Für diesen Film ist kein weiterer Renderdurchlauf erforderlich.

Die folgenden SHA-256-Prüfsummen wurden beim Abschluss direkt am Mac neu berechnet.

| Lokale Datei | SHA-256 |
| --- | --- |
| `GradeCrew-Reise-4K.mp4` | `ddb522204fe062cc789ef4ba9f59fd0d1d628918b59d27403e6c6689bd55e6c6` |
| `GradeCrew-4K-Reise.blend` | `c28c8398e044197ac96f51ffa2f5454a9f843e4ddce4f3b3e95ecc007e5c047e` |

Die GitHub-Dokumentation bleibt auf `branch_only`. Nur die Aufgabenliste und diese Übergabe wurden aktualisiert. Kein PR, keine App-Änderung, kein bezahlter Auftrag und kein Deployment. Release Train, Staging und Production bleiben unverändert. Die persönliche Sichtung durch Martin steht aus.
