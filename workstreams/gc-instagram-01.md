# GC-INSTAGRAM-01 · Instagram für GradeCrew

Stand 29.12.2026, 16:55 UTC · Fachchat Instagram · Chatlinks intern im Projekt · Marketing-Zentrale eingerichtet. Automatischer Erstlauf ausstehend.

Aufgabenbranch `docs/gc-instagram-01` ab `main` bei `4e09043cecda`, Profilstand `84edb8a5`. Ziel ist main. Kein PR. Die Übergabe liegt auf dem Dokumentationsbranch. Keine Produktänderung, kein CI- oder Deployauftrag und kein Wechsel im Release Train.

## Erledigter Auftrag

Martin hat das Hauptlogo und die Einrichtung des Markenprofils beauftragt. Die Bio hat er mit der Änderung „10 Tests ausprobieren“ freigegeben. Keine Beiträge, Nachrichten, Kosten oder Änderungen an anderen Profilen. Benutzername und Login unverändert. Die spätere Marketingplanung ist separat dokumentiert.

[Instagram @grade_crew](https://www.instagram.com/grade_crew/) zeigt das offizielle Hauptlogo und den Anzeigenamen **GradeCrew | Digitale Tests**. Nach dem Speichern neu aufgerufen und visuell kontrolliert. Der Hut und beide Buchstaben sind im runden Ausschnitt vollständig zu sehen.

> Für Lehrkräfte · Tests erstellen & auswerten<br>
> 🐧 Coco · 🐘 Remy · 🦊 Emmi · 🦉 Wilma<br>
> ↓ 10 Tests ausprobieren · #GradeCrew

Die erste Bio mit 133 Zeichen enthielt die Domain als statischen Text. Nach der Einrichtung des klickbaren Profil-Links wurde die doppelte Adresse entfernt. Die gekürzte Fassung mit 120 von 150 Zeichen zeigt alle vier Namen und den Markenhashtag ohne Aufklappen. Der Pfeil weist zum echten Link. Instagram nach dem Speichern neu geladen. In der Webansicht bei 320, 375 und 1708 Pixeln geprüft, keine native App-Abnahme. Die von Instagram selbst gerenderten englischen Zähler umbrechen bei sehr schmalen Breiten. In der Bio blieb alles lesbar.

## Grundlagen und Nachweise

- [GC-BRAND-01](brand-logo-v1.md) und `assets/gradecrew/brand-primary-v1.svg` aus der Webintegration `5e45e9df` bestätigen das Motiv des quadratischen PNG mit 1254 Pixeln Kantenlänge. Die [Crew-Bibliothek](../design/CREW_LIBRARY_PLAN.md) bestätigt Coco (Pinguin), Remy (Elefant), Emmi (Fuchs) und Wilma (Eule). Ihre Initialen ergeben CREW.
- [eduki](https://www.instagram.com/eduki_de/) und [Doodleteacher](https://www.instagram.com/doodleteacher/) nennen ihr Angebot im Profilnamen. Der [Leitfaden zur Bio](https://www.shopify.com/de/blog/instagram-bio) empfiehlt ein wiedererkennbares Profilbild und eine klare nächste Handlung. Für passende Beiträge eignen sich #GradeCrew, [#InstaLehrerzimmer](https://help.eduki.com/hc/de/articles/4402763344018-Wie-kann-ich-mich-mit-anderen-Autor-innen-austauschen) und #DigitaleTests. Keine Reichweitenzusage.
- PRIV12, Fachchat Instagram. Die [Startseite](https://gradecrew.de/) spricht Lehrkräfte aller Schulformen an und zeigt zehn interaktive Aufgaben in einer Testvorschau. Der neue Probemonat mit zehn eigenen Tests ist in GC-BILLING-PLAN-01 lokal geprüft. Eine öffentliche Freischaltung dieses Kontingents ist hier nicht bestätigt. Keine zusätzliche Gratis- oder Laufzeitaussage. Bei einem geänderten Angebot die Zahl vor Kampagnen abgleichen.
- PRIV16, Fachchat Instagram. [Impressum](https://gradecrew.de/impressum.html) und Zielseite aufgerufen. Instagram sperrt das Website-Feld am Desktop. Die Domain in der Bio war zunächst nur Text. Keine rechtliche Abnahme.
- Die eigenständige lokale Profilvorschau unter `outputs/GradeCrew-Instagram/Profilvorschau.html` enthält die vier Originalfiguren und Kopierfunktionen. Auf den neuen Profilstand aktualisiert. Aktueller Layouttest bei 360, 820 und 1280 Pixeln ohne horizontales Überlaufen. Die fünf Bilder sowie der Wortlaut in Bio.txt wurden geprüft. Keine Veröffentlichung dieser Datei.
- Das Entwicklungsaudit und die GitHub-Suche ergaben keine konkurrierende Instagram-Aufgabe. Die parallelen Arbeiten an TODO und Registry vor eventueller Integration abgleichen. Die Layoutidee liegt separat als Patch bei der Übergabe. Keine offenen externen Schreibvorgänge oder Kostenreservierungen.

## Externer Link zur Anmeldung und Registrierung

Martin möchte von Instagram direkt auf eine interaktive Seite mit beiden Kontowegen gelangen. Das Ziel ist [gradecrew.de](https://gradecrew.de/). Die Startseite bietet [Anmelden](https://gradecrew.de/workspace.html?intent=login), [Konto erstellen](https://gradecrew.de/workspace.html?intent=register) und die Testvorschau. Die beiden Links waren bei 390 Pixeln erreichbar. Der Aufgabenwechsel funktionierte live. Die Browser waren bei GradeCrew bereits angemeldet. Kein Konto abgemeldet oder angelegt und keine vollständige Erstregistrierung getestet.

Martin hat den Link in der App eingerichtet. Der Fachchat hat ihn auf @grade_crew direkt angeklickt. Instagram öffnet die erwartete Domain mit beiden Kontoaktionen. Der Wechsel zu Aufgabe 3 „Wortarten“ war möglich. Das Impressum bleibt über die Navigation im Fußbereich der Website erreichbar. Der Klick wurde nach der Profilumstellung und dem Speichern der Bio erneut geprüft. Die Zielseite zeigte beide Kontowege, Demo, Datenschutz und Impressum. Keine Anmeldung ausgelöst.

## Professionelles Profil

Martin hat die Optimierung aller Profileinstellungen beauftragt. Das bereits öffentliche Konto mit null Beiträgen wurde in der Instagram-Oberfläche zum Business-Profil umgestellt. Die Kategorie „Education website“ ordnet die Website für Lehrkräfte ein. Instagram bestätigte die Umstellung und zeigt die Kategorie neben dem Profil und das professionelle Dashboard an. Die Suche außerhalb von Instagram kann öffentliche Inhalte finden. Keine privaten Kontaktdaten eingeblendet. Kein Werbeauftrag, keine Facebook-Verknüpfung und keine parallele Änderung an der Anmeldung. Die Arbeit an der Kontaktadresse bleibt getrennt. Instagram bestätigte die Speicherung für „Display contact info“ aus. Nach Neuladen waren die Kontaktfelder leer und die Anzeige weiterhin aus. Die bestehende Supportseite verwendet noch persönliche Kontaktdaten. Nichts davon wurde in das Instagram-Profil übernommen.

### Erreichbarkeit und Moderation

- „Limits to your reach“ meldet am Prüftag keine Einschränkung. Empfehlungen für Nicht-Follower sind möglich. Profilvorschläge, öffentliche Sichtbarkeit und Suchmaschinensichtbarkeit sind aktiv. Keine Reichweitengarantie.
- Alle können kommentieren, erwähnen, auf Storys antworten und Nachrichten anfragen. Nur gefolgte Konten und bestehende Gesprächspartner dürfen GradeCrew zu Gruppenchats hinzufügen. Beide Nachrichteneinstellungen nach dem Neuladen bestätigt.
- Der normale Kommentarfilter war aktiv. Erweiterten Kommentarfilter und Ausblenden verdächtiger Nachrichtenanfragen eingeschaltet und nach dem Neuladen kontrolliert. Laut Instagram ist der Anfragenfilter im Web eingeschränkt. Keine eigenen Sperrwortlisten, keine Nachrichten versendet.
- Markierte Inhalte brauchen die manuelle Freigabe vor Anzeige im Profil. Privates Story-Archiv für spätere Highlights eingeschaltet. Beide Schalter nach Neuladen geprüft. Keine Story, kein Highlight und kein Beitrag veröffentlicht. Keine neue Erlaubnis zur automatischen Werbenutzung erteilt.
- Informationsquellen von Instagram sind die [Beschreibung der professionellen Profile](https://srt.facebook.com/help/instagram/138925576505882) und die [Hinweise zu Filtern](https://srt.facebook.com/help/instagram/700284123459336/). Die konkreten Ergebnisse wurden am Konto selbst geprüft.

### Lokale Vorschau und Grenzen

- Bei schmalen Bildschirmen überdeckt die Sprachauswahl auf der Live-Seite den Schülerzugang. Die letzte CSS-Regel bis 600 Pixel lässt den Bereich für den Schülerzugang aus und positioniert die Sprachauswahl absolut.
- [CSS-Vorschlag](gc-instagram-01-mobile.patch) für die öffentliche Startseite mit getrennten Zeilen, den beiden Lehreraktionen nebeneinander und vier gut lesbaren Figurennamen. Nur als Anhang zum Dokumentationsbranch gesichert. Die Ausgangsdatei `responsive-platform.css` im Stand vom 08.12.2026 hat die SHA-256 `57a9e3a4a7ba7cea3d653d4a8fcb99940db32efdbfd088037b7d1be9cbda5ce5`. Vor einer möglichen Übernahme mit dem dann aktuellen mobilen Webstand und dem separaten PR #318 abgleichen. Keine Änderung des Produktbranches oder der Live-Seite.
- Lokale Datei `outputs/GradeCrew-Instagram/GradeCrew-Einstieg.html` mit der bestehenden öffentlichen Demo, eingebetteten Originalmotiven und direkten Links zu den offiziellen Kontoseiten. Kein eigenes Passwortformular. SHA-256 `6df008c6d11fcf1c4c712277a06998e1bf01626c3bbfb915747fd0fc14445572`. Nur die lokale Datei verwendet absolute Kontolinks und verzichtet auf das Speichern von Spracheinstellungen.
- `git apply --check` gegen die CSS-Ausgangsdatei erfolgreich. Vier lokale Prüfungen in `artifacts/gc-instagram-01/test-entry.py` erfolgreich. Im integrierten Browser Kopfzeile und Klickziele bei 223, 290, 291, 320, 360, 390, 430, 600, 601, 768 und 1280 CSS-Pixeln ohne Überlagerung geprüft. Sprachwechsel und Kontolinks in beiden Sprachen kontrolliert. Tastaturfokus von Anmeldung zu Kontoerstellung geprüft. Bei 390 Pixeln alle zehn Aufgaben einzeln aufgerufen und die Beispielauswertung nach einer Antwort geöffnet. Kein Test auf einem physischen Handy.
- Kein Deploy, kein offener Testserver, kein ausgelöster CI- oder Kostenauftrag. Aktiver Arbeitsstand auf `docs/gc-instagram-01`. Der bestehende Profilstand bleibt erhalten. Bei Wiederaufnahme vor einer Änderung den aktuell sichtbaren Link abgleichen.

## Übergabe und nächster Schritt

GC-INSTAGRAM-01 ist für die beauftragte Profileinrichtung abgeschlossen. Dokumentiert auf `docs/gc-instagram-01` ab Zwischenstand `ecc8a72d` für das Business-Profil. Der Aufgabenbranch ist nicht integriert. Keine offenen externen Vorgänge oder Kostenreservierungen. Keine Änderung der Website oder am Release Train. Die Sicherung enthält nur die Übergabe und die zugehörige TODO-Zeile. Die Einstellungen sind direkt bei Instagram gespeichert.

Vor dem ersten Kampagnenbeitrag die Freischaltung von zehn eigenen Tests für neue Konten vom zuständigen Produktchat belegen lassen. Der geprüfte lokale Stand zum Probemonat ist als unveröffentlicht ausgewiesen. Die öffentliche Testvorschau enthält zehn Aufgaben.

## Anschlussauftrag zur Marketingstrategie

Martin möchte die vorhandenen Kanäle mit weiteren Vertriebswegen vergleichen und die Organisation der Fachchats klären. Der bestehende Fachchat arbeitet ab `89b4c8f5` weiter. Abgleich mit der TikTok-Übergabe `a190bf86`, der Messkonzeption aus PR 263 und dem vorhandenen VIDIS-Prüfbogen. Die vorliegende Planung ändert weder Konten noch den Produktstand. Keine Ansprache, Kontaktimporte, Werbeausgaben, Freigaben, laufenden Kampagnen oder neuen Chat-Aufträge. Betroffen sind die eigene TODO-Ergänzung und diese Übergabe.

Die längere [Hausordnung von r/lehrerzimmer](https://www.reddit.com/r/lehrerzimmer/wiki/regeln/) schließt Eigenwerbung und Umfragen aus. [Lehrerforen](https://www.lehrerforen.de/wcf/nutzungsbedingungen/) verlangt für Werbung schriftliche Erlaubnis. Die Regeln vor jedem konkreten Vorhaben erneut prüfen. Keine Vermischung von Newsletter-Einwilligung und Antworten auf Fragen. Die Details des Entwurfs bleiben bei Martin im Projekt.

### Ergebnis der Planung

Im Fachchat ab dem gesicherten Zwischenstand `0cf7896b` auf `docs/gc-instagram-01` Zielgruppen, Quellen und Gegenargumente geprüft. Komplexe Recherche mit Quellenauswertung, angefordertes Profil nach Projektvorgabe Sol/medium, tatsächliche Laufzeitwerte `unknown`. Kein zusätzlicher Agent. Die Ergebnisse sind Empfehlungen. Eine Validierung mit Lehrkräften steht aus.

Lokale Dateien im Projekt unter `outputs/GradeCrew-Marketing/`. Private Planung, Medien und Generator bleiben außerhalb des öffentlichen Repositorys.

- `GradeCrew-Strategie.html` · SHA-256 `62f6af4397aa3422e7c615724bae624124a7cc62d205e93db3406f317a01d6df`. 38 Quellenverweise, 100 begründete Einzelurteile, 100 Gewichtungen derselben Noten. Keine empirischen Ergebnisse. Lokale Rechen- und Eingabeprüfungen, Navigation auf schmalem und breitem Bildschirm, Schieberegler, Kanalwechsel, Video, Beispieldaten und Rücksetzen im integrierten Browser geprüft.
- `Koordinaten-Gegenprobe.html` · SHA-256 `86e04be4aa6443f2f7609aad4c3c420af7459b8e0dba90fe6424d3f5cef05e90`. Eigenes Papierbeispiel nach VIS08 und VIS13 mit Originalmotiv. Einheiten, Grafik und Musterlösung kontrolliert. Lösung ein- und ausgeblendet. Enthält die Lösung lokal, ohne Bewertungslogik, Abgabe oder Testpool. Kein Druck- oder Unterrichtsnachweis.

Nur Dokumentationsbranch, kein Produktcode, kein PR, kein CI-Lauf für das lokale Material. Keine Integration in main, keine Änderung von Staging-Hosting, Functions, Rules, Production oder Releasezustand. Lokale Testvorschau beendet. Keine laufenden Vorgänge, Kontenänderungen, Nachrichten, Einladungen, Automatisierungen oder Ausgaben aus dieser Planung.

**Nächster Schritt vor einer Kampagne** · Den tatsächlichen Erstzugang für neue Konten mit dem zuständigen Produktchat abgleichen, insbesondere die Aussage „10 Tests“. Die belegbare öffentliche Vorschau zeigt zehn Aufgaben.

## Einrichtung der Marketing-Zentrale

Martin beauftragt die Koordination im bestehenden Projekt inklusive der Fachchats Instagram und TikTok. Fortsetzung von GC-INSTAGRAM-01 ab `44b51a78`, ohne zusätzlichen Produktauftrag. Zuständig für diese Einrichtung und die Dokumentation ist der Instagram-Fachchat. Fachchat TikTok bleibt bei GC-TIKTOK-01, zuletzt `a190bf86`. Gemeinsame Angaben zu den Chats und interne Entwürfe verbleiben im Projekt. Die Zentrale koordiniert ausschließlich über die verfügbaren Schnittstellen, ohne Shell, Dateiänderungen, Veröffentlichung oder Kontoverwaltung. Die Fachchats arbeiten weiter getrennt. Keine Änderungen an Logins, öffentlichem Auftritt, Kostengrenzen oder Produkt.

Geprüft sind aktuelles main `4e09043c`, Vertrag, Registry, Entwicklungsstatus und bestehende Übergaben. Die eigenen Dateien sind TODO.md und diese Übergabe auf `docs/gc-instagram-01`. Andere Änderungen an TODO.md und der Registry bleiben auf ihren Branches. Kein PR oder Release. SEC05 und PRIV07 gelten für sparsame interne Übergaben, PRIV12 für belegbare Produktangaben. Kontaktdaten, Rohdaten und Zugangsdaten sind für den Abgleich unnötig. Der lokale Chatstatus meldet für den bestehenden Fachchat Astra 6.3/max, in diesem Turn kein Modellwechsel. Für die mehrstufige Koordination ist Sol 6.1/medium vorgesehen.

### Bestätigte Einrichtung

Die interne Koordination ist ab dem gesicherten Stand `b561de22` eingerichtet. Im bestehenden Codex-Projekt liegen die neue Marketing-Zentrale und die beiden ursprünglichen Fachchats zusammen im Bereich GC · Marketing. Chatzuordnung mit Projekt-ID und Reihenfolge geprüft. Die Zentrale las beide Verläufe und erstellte das erste gemeinsame Briefing. Beide Fachchats lasen es und meldeten den jeweiligen Entwurfsstand im eigenen Verlauf zurück. Die Zentrale konnte anschließend beide Ergebnisse unterscheiden und enthält den gemeinsamen Wegweiser. Es gibt keinen fortlaufenden Nachrichtenabgleich.

Zwei lokale Wochentermine für Planung und Auswertung sind aktiv. Geprüft sind Zielchat, beide Quellchats, Wochenrhythmus, Uhrzeiten und Status. Ein zunächst im falschen Chat angelegter Eintrag wurde vor dem ersten Lauf entfernt. Die beiden gültigen Termine wurden im Zentralenchat angelegt. Noch kein zeitgesteuerter Lauf nachgewiesen. Interne Ablage im Projekt unter `outputs/GradeCrew-Marketing/Marketing-Zentrale.md`, SHA-256 `94ca1bfde4fdb52152f3cb3618217fdb446d8ceed3a36f005860c5ed7f513f52`. Prüfdaten unter `artifacts/gc-instagram-01/zentrale-nachweis.json`. Lokale Dateien und IDs nicht im Repository. Die internen Abläufe verwenden keine Anmeldedaten oder Daten von Lernenden. PRIV12 bleibt hinsichtlich der Aussage zum Neukontingent offen.

Für Startbriefing und Terminkoordination Sol 6.1/medium angefordert und in der App beobachtet. Für die routinemäßige TikTok-Rückmeldung und den abschließenden Wegweiser Luna/medium angefordert und beobachtet. Tatsächlicher Verbrauch unbekannt. Die laufende Arbeit betrifft nur die lokalen Termine. Keine Kontoveränderungen, Kontaktaufnahmen außerhalb der Fachchats, Veröffentlichungen oder Kampagnenausgaben. Keine neue Integration, keine Produkt-CI, kein Staging, kein Nutzertest oder Production-Release. Projektübergabe und eigene TODO-Zeile auf `docs/gc-instagram-01`, kein PR.

**Nächster Schritt** · Bei der ersten automatischen Bilanz den tatsächlichen Eingang in der Marketing-Zentrale mit den Rückmeldungen beider Kanäle abgleichen. Vor Kampagnen bleibt der oben genannte Produktbeleg erforderlich.
