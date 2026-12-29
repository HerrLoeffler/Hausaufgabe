# GC-INSTAGRAM-01 · Instagram für GradeCrew

Stand 29.12.2026, 12:28 UTC · Fachchat Instagram · Chatlink unbekannt · Profil eingerichtet, externer Link in der Instagram-App offen.

Aufgabenbranch `docs/gc-instagram-01` ab `main` bei `4e09043cecda`, Profilstand `84edb8a5`. Ziel ist main. Kein PR. Die Übergabe liegt auf dem Dokumentationsbranch. Keine Produktänderung, kein CI- oder Deployauftrag und kein Wechsel im Release Train.

## Erledigter Auftrag

Martin hat das Hauptlogo und die Einrichtung des Markenprofils beauftragt. Die Bio hat er mit der Änderung „10 Tests ausprobieren“ freigegeben. Keine Beiträge, Nachrichten, Kosten oder Änderungen an anderen Profilen. Kontotyp und Benutzername sind unverändert. Strategie folgt separat.

[Instagram @grade_crew](https://www.instagram.com/grade_crew/) zeigt das offizielle Hauptlogo und den Anzeigenamen **GradeCrew | Digitale Tests**. Nach dem Speichern neu aufgerufen und visuell kontrolliert. Der Hut und beide Buchstaben sind im runden Ausschnitt vollständig zu sehen.

> Wir helfen Lehrkräften, Tests zu erstellen & auszuwerten<br>
> 10 Tests ausprobieren → gradecrew.de<br>
> 🐧Coco 🐘Remy 🦊Emmi 🦉Wilma #GradeCrew

Instagram zählt 133 von 150 Zeichen. In den ersten beiden Ansichten kürzte Instagram die Domain. In der finalen Fassung steht sie in Zeile zwei. Auf dem geprüften Desktop sind die Domain und alle vier Namen direkt sichtbar. Der Markenhashtag erscheint nach „Mehr“. Keine erneute Änderung ohne Abgleich mit dem aktuellen Profil.

## Grundlagen und Nachweise

- [GC-BRAND-01](brand-logo-v1.md) und `assets/gradecrew/brand-primary-v1.svg` aus der Webintegration `5e45e9df` bestätigen das Motiv des quadratischen PNG mit 1254 Pixeln Kantenlänge. Die [Crew-Bibliothek](../design/CREW_LIBRARY_PLAN.md) bestätigt Coco (Pinguin), Remy (Elefant), Emmi (Fuchs) und Wilma (Eule). Ihre Initialen ergeben CREW.
- [eduki](https://www.instagram.com/eduki_de/) und [Doodleteacher](https://www.instagram.com/doodleteacher/) nennen ihr Angebot im Profilnamen. Der [Leitfaden zur Bio](https://www.shopify.com/de/blog/instagram-bio) empfiehlt ein wiedererkennbares Profilbild und eine klare nächste Handlung. Für passende Beiträge eignen sich #GradeCrew, [#InstaLehrerzimmer](https://help.eduki.com/hc/de/articles/4402763344018-Wie-kann-ich-mich-mit-anderen-Autor-innen-austauschen) und #DigitaleTests. Keine Reichweitenzusage.
- PRIV12, Fachchat Instagram. Die [Startseite](https://gradecrew.de/) spricht Lehrkräfte aller Schulformen an und zeigt zehn interaktive Aufgaben in einer Testvorschau. Der neue Probemonat mit zehn eigenen Tests ist in GC-BILLING-PLAN-01 lokal geprüft. Eine öffentliche Freischaltung dieses Kontingents ist hier nicht bestätigt. Keine zusätzliche Gratis- oder Laufzeitaussage. Bei einem geänderten Angebot die Zahl vor Kampagnen abgleichen.
- PRIV16, Fachchat Instagram. [Impressum](https://gradecrew.de/impressum.html) und Zielseite aufgerufen. Instagram sperrt das Website-Feld am Desktop. Die Domain in der Bio ist Text. Keine rechtliche Abnahme.
- Die eigenständige lokale Profilvorschau unter `outputs/GradeCrew-Instagram/Profilvorschau.html` enthält die vier Originalfiguren und Kopierfunktionen. Layout für 360, 820 und 1708 Pixel geprüft. Keine Veröffentlichung dieser Datei.
- Das Entwicklungsaudit und die GitHub-Suche ergaben keine konkurrierende Instagram-Aufgabe. Die parallelen Arbeiten an TODO und Registry vor eventueller Integration abgleichen. Die Layoutidee liegt separat als Patch bei der Übergabe. Keine offenen externen Schreibvorgänge oder Kostenreservierungen.

## Externer Link zur Anmeldung und Registrierung

Martin möchte von Instagram direkt auf eine interaktive Seite mit beiden Kontowegen gelangen. Das Ziel ist [gradecrew.de](https://gradecrew.de/). Die Startseite bietet [Anmelden](https://gradecrew.de/workspace.html?intent=login), [Konto erstellen](https://gradecrew.de/workspace.html?intent=register) und die Testvorschau. Die beiden Links waren bei 390 Pixeln erreichbar. Der Aufgabenwechsel funktionierte live. Die Browser waren bei GradeCrew bereits angemeldet. Kein Konto abgemeldet oder angelegt und keine vollständige Erstregistrierung getestet.

Auf Instagram zeigt das erneute Laden des Profils nur den Bio-Text. Die Desktopansicht verweist beim gesperrten Website-Feld auf die mobile App. Über den Mac war die App nicht erreichbar. Kein neuer Website-Link, keine zweite Änderung von Bio oder Kontodaten. Die Abstimmung mit dem TikTok-Chat lief getrennt. Das Impressum bleibt über die Navigation der Website erreichbar.

### Lokale Vorschau und Grenzen

- Bei schmalen Bildschirmen überdeckt die Sprachauswahl auf der Live-Seite den Schülerzugang. Die letzte CSS-Regel bis 600 Pixel lässt den Bereich für den Schülerzugang aus und positioniert die Sprachauswahl absolut.
- [CSS-Vorschlag](gc-instagram-01-mobile.patch) für die öffentliche Startseite mit getrennten Zeilen, den beiden Lehreraktionen nebeneinander und vier gut lesbaren Figurennamen. Nur als Anhang zum Dokumentationsbranch gesichert. Die Ausgangsdatei `responsive-platform.css` im Stand vom 08.12.2026 hat die SHA-256 `57a9e3a4a7ba7cea3d653d4a8fcb99940db32efdbfd088037b7d1be9cbda5ce5`. Vor einer möglichen Übernahme mit dem dann aktuellen mobilen Webstand und dem separaten PR #318 abgleichen. Keine Änderung des Produktbranches oder der Live-Seite.
- Lokale Datei `outputs/GradeCrew-Instagram/GradeCrew-Einstieg.html` mit der bestehenden öffentlichen Demo, eingebetteten Originalmotiven und direkten Links zu den offiziellen Kontoseiten. Kein eigenes Passwortformular. SHA-256 `6df008c6d11fcf1c4c712277a06998e1bf01626c3bbfb915747fd0fc14445572`. Nur die lokale Datei verwendet absolute Kontolinks und verzichtet auf das Speichern von Spracheinstellungen.
- `git apply --check` gegen die CSS-Ausgangsdatei erfolgreich. Vier lokale Prüfungen in `artifacts/gc-instagram-01/test-entry.py` erfolgreich. Im integrierten Browser Kopfzeile und Klickziele bei 223, 290, 291, 320, 360, 390, 430, 600, 601, 768 und 1280 CSS-Pixeln ohne Überlagerung geprüft. Sprachwechsel und Kontolinks in beiden Sprachen kontrolliert. Tastaturfokus von Anmeldung zu Kontoerstellung geprüft. Bei 390 Pixeln alle zehn Aufgaben einzeln aufgerufen und die Beispielauswertung nach einer Antwort geöffnet. Kein Test auf einem physischen Handy.
- Kein Deploy, kein offener Testserver, kein ausgelöster CI- oder Kostenauftrag. Aktiver Arbeitsstand auf `docs/gc-instagram-01`. Der bestehende Profilstand bleibt erhalten. Bei Wiederaufnahme vor einer Änderung den aktuell sichtbaren Link abgleichen.

## Nächster Schritt

Auf @grade_crew in der [Instagram-App](https://help.instagram.com/362497417173378/) über „Profil bearbeiten“ → „Links“ → „Externen Link hinzufügen“ die URL `https://gradecrew.de/` mit dem Titel „Anmelden oder registrieren“ speichern und den Aufruf aus dem Profil prüfen.
