# GradeCrew Firmenzentrale

Die Firmenübersicht im Stil der Bildungsbibliothek bündelt 24 Vorhaben in elf Bereichen. In dieser Ausgabe wurden drei der sieben Prüfmeldungen vom 14.12.2026 mit bestehenden Vorgängen verknüpft und vier neue Vorgänge angelegt. Der GitHub-Auszug und die Prüfmeldungen stammen vom 14.12., das Projektregister vom 02.12.2026. Einzelne Fragen sind älter. Die Prüfung mit fiktiven Testpersonen deckt nur die beschriebenen Abläufe ab. Die Übersicht ist kein Live-Monitor.

Wähle „Blockiert“ und öffne „Freigabe der Startseite“. Grund, nächster Schritt, Verantwortung, Nachweise und Verlauf gehören zur selben Akte. Unter „Bereiche“ führt der Bereichsname zu seinen Vorhaben. Suche und Filter wirken zusammen. „Testbar“ erfordert einen aktuellen Testweg, den du direkt im Vorgang unter „Prüfnachweise“ aufklappen kannst. Nach 14 Tagen wird ein Testbeleg historisch. Eine bekannte alte Blockade bleibt als „Zuletzt blockiert“ zu prüfen.

Unter „Anfragen“ lassen sich E-Mail, Telefon, Formular und Sonstiges manuell erfassen. Bitte nur fiktive Angaben verwenden. Wähle die Priorität und gib den zuständigen Bereich und den nächsten Schritt an. In der Anfrage selbst kannst du „Wartet auf Antwort“ oder „Erledigt“ mit Begründung speichern und sie wieder öffnen. Die Zahl am Reiter zählt nur unerledigte, manuell erfasste Anfragen. Es gibt keinen Postfachabruf und keinen Versand.

Unter „Weitere Ansichten“ findest du Betrieb, Veröffentlichungen, Kosten, Änderungen, Verlauf, Datenquellen und die bisherigen Werkzeuge. „Gesehen“ quittiert nur den erfassten Vorfall. Neue Fehler bleiben sichtbar. „Plan bearbeiten“ hält Zuständigkeit, Termin, Priorität und nächsten Schritt fest. Der Balken zählt Planschritte. Eine Freigabe erfordert einen eigenen Nachweis.

„Tests & Import“ unter Arbeitsplatz führt zu den bisherigen Testabläufen und dem Statusimport. „Vollständige Akte öffnen“ führt zum bisherigen Vorgang mit Detailverlauf, Kosten und Tests. „Lagebericht“ erstellt lokal einen datierten Bericht. Der Versand bleibt dir überlassen.

Diese Mac-Vorschau speichert Änderungen ausschließlich in ihrem eigenen Ordner. „Aktualisieren“ liest den eigenen Bestand. Sie öffnet keine externen Verbindungen. In der separaten HTML-Fassung kann man unter „Datenquellen“ öffentliche GitHub-Meldungen abgleichen und eine private Sicherung exportieren. Die Arbeitsstände der Datei und der Mac-Vorschau werden getrennt geführt.

## Arbeitsauftrag aus einem Vorhaben

„Auftrag vorbereiten“ stellt Ziel, Zuständigkeit, nächsten Schritt und offene Punkte als editierbaren Text zusammen. Kopieren und Download sind lokal. Private Verlaufsnotizen werden ausgelassen. Bei einem freigegebenen, zugeordneten Vorgang in der verbundenen Fassung kann man den Text als Entwurf in die zugehörige Akte übernehmen. Lokale Vorgänge bleiben getrennt. Ein vorhandener Entwurf bleibt erhalten. Der Versand erfordert eine eigene Aktion. Laufende Aufträge und Rückfragen führen zurück zum ursprünglichen Antwortkanal.

## Bisherige Funktionen

### Gemeinsame Tagesübersicht

Diese getrennte Entwicklungsvorschau verwendet den vorhandenen Aufgabenbestand.
Entscheidungen, Blocker, mögliche Tests, lokale Abschlüsse und gemeldete Arbeit sind
Filter auf dieselben Vorgänge. Ein Vorgang bleibt einmal gespeichert, mit derselben Kennung
und demselben Verlauf in allen Ansichten.

## Startweg auf dem Mac

1. ZIP `GradeCrew-Firmenzentrale-Mac.zip` in einen eigenen Ordner entpacken.
2. In diesem Ordner `tools/start_firmenzentrale_preview.command` doppelklicken.
3. `http://127.0.0.1:8922/#/heute` öffnen. Das Terminal offen lassen.

Python ab 3.9 genügt; keine Paketinstallation. Beenden mit Ctrl+C im zugehörigen Terminal.
Wenn die Vorschau bereits läuft, direkt die Adresse öffnen. Bei belegtem Port wird kein anderer Prozess beendet.
Die früheren Vorschauen auf8894/8895/8897/8898/8899 und die installierte Mac-App auf8796 bleiben getrennt. Es wird kein vorhandener Datenbestand migriert.

## Optionale Kostenakte am selben Vorgang

Die Vorschau verwendet Port 8922. Frühere Vorschauen bleiben unberührt;
keine Daten werden von dort übernommen. Der sichere exklusive Starter bleibt erhalten.

1. Einen Vorgang öffnen und „Kostenrahmen und Istkosten (optional)“ aufklappen.
2. Einen getrennten Bereich, etwa Google Cloud oder OpenAI-API, und EUR oder USD wählen.
3. Umfang/Begrenzung, Meldungsstand und Grund dokumentieren.
4. Beträge getrennt als angefragt, dokumentiert freigegeben, belegt angefallen oder Reservierung vermerkt
   eintragen. Zu jeder bekannten Zahl einschließlich0 gehören Belegkennung und Datum. Leer ist unbekannt.
5. Fehlt ein Nachweis, dies mit eigener Notiz und optional unklarem Betrag markieren. Der unklare Betrag
   wird nicht zu belegten Istkosten addiert; ein belastbarer Rest bleibt offen.
6. Änderungen mit neuem Grund speichern. Datum/Umfang/alte Beträge bleiben im gemeinsamen Verlauf
   derselben Akte lesbar. Bereich und Währung eines bestehenden Vermerks bleiben fest.

Der „Rechnerische Rest“ wird nur für **diesen** Bereich/diese Währung aus dokumentiertem Rahmen minus
belegtem Betrag minus Vormerkung berechnet, wenn alle Werte bekannt und keine Belege offen sind.
Er ist keine Kreditzusage oder tatsächliche Freigabe. Bereits belegte Überschreitungen oder Ausschöpfung
bleiben auch bei weiterem unklarem Rest sichtbar. Zwischen Bereichen oder EUR/USD wird nichts addiert
und nichts umgerechnet. In der Tagesansicht steht nur eine kurze Einordnung, keine Gesamtsumme.

Alte EUR-Meldungen bleiben unverändert als historisch/unzugeordnet erkennbar, auch0. Neue Kostenakten
überschreiben weder diese alten Meldungen noch Sachentscheidungen, Statusimport, Tests oder Freigaben.
Nur fiktive Beträge/Belegkennungen verwenden; Belege werden nicht abgefragt oder unabhängig geprüft.
**Lokal protokolliert ist keine wirksame externe Freigabe und startet nie etwas.**

## Erhaltener Nachtrag: Start und Tagesfilter

Dieser Nachtrag verändert die laufende Statusimportlieferung auf8897 nicht.
Beim neuen Offline-Starter wird zuerst die Adresse exklusiv gebunden und der Datenbestand gesperrt.
Bei belegter Adresse oder bereits laufendem Bestand wird kein Verzeichnis angelegt und keine bestehende
Sperrdatei geleert. Die Adresse wird erst nach erfolgreicher Startprüfung ausgegeben.
Es gibt keinen automatischen Prozessabbruch, Portwechsel oder Datenimport.

Unter „Tests & Import“ bleiben „Jetzt testbar“ und „Hängt fest“ Filter auf dieselben Akten.
Version, Ort, tatsächlicher Nachweis-/Quellenzeitpunkt und nächster Schritt stehen direkt in der Übersicht.
„Sortieren nach“ bietet Dringlichkeit, neueste/älteste Nachweiszeit oder Titel. Testabläufe lassen sich
in derselben Übersicht aufklappen. Ein aktueller bekannter Fehlschlag verhindert die positive
Gesamteinordnung eines älteren Erfolgs; der alte Teilbeleg bleibt historisch sichtbar.
Eine gemeldete Testseitenbereitstellung wird nur mit aktuellem Nachweis und Wiederholungsablauf
als Testpfad eingeordnet, ohne daraus einen öffentlichen Stand oder eine Freigabe abzuleiten.

Die Startgrenzen werden mit eigenen belegten Testports in wegwerfbaren fiktiven Paketen geprüft.
Die bestehende Dateiauswahl-Bedienprobe bleibt unangetastet und weiterhin ohne bestätigten Abschluss.
Keine echte App-, Datei- oder Bestandsmigration gehört zu diesem Nachtrag.

## Aktuellen Stand bewusst einlesen

Unter „Tests & Import“ „Aktuellen Stand aus Statusdatei übernehmen“ öffnen → eigene JSON-Datei auswählen →
„Vorschau prüfen“ → Zuordnung/Quellenzeit/Umgebungen ansehen → Bestätigungshaken → „Vorschau übernehmen“.
Für einen bestehenden Vorgang dort eine Vorlage mit seiner Kennung herunterladen und lokal pflegen.
Derselbe sourceId/key landet später wieder in derselben Akte. Eigene Entscheidungen bleiben erhalten.

Der genaue Vertrag steht in `docs/prototypes/firmenzentrale/STATUSDATEI.md`; vier ausdrücklich fiktive
Verläufe liegen unter `docs/prototypes/firmenzentrale/examples/`. Zum Erproben zuerst01, dann02 wählen.
03 erzeugt einen Widerspruch bei gleicher Quellenzeit,04 eine ältere Meldung. Keiner dieser Beispiele
belegt einen echten Produkt-, Hosting- oder Livefortschritt. Aktuelle Quellstände stehen im Filter
„Aktuell eingelesen“, alte Nachweise bleiben datiert und werden nicht durch frischen Import erneuert.

**Prüfgrenze14.12.2026:** Die lokale API-Kette für Vorschau/Übernahme/Update/Widerspruch/Einordnung ist
mit repräsentativen fiktiven Dateien geprüft. Die automatisierte normale Browser-Dateiauswahl blieb
bei einer ausstehenden Bedienbestätigung ohne bestätigtes Ergebnis stehen und wurde nicht wiederholt.
Deshalb ist der vollständige manuelle Dateiauswahl-zu-Übernahme-Ablauf noch von Martin zu bestätigen.
Die Formularansicht öffnete sich; aus dieser Beobachtung wird keine vollständige Browserabnahme abgeleitet.
Es gibt keinen automatischen Dateizugriff und keinen Ersatzweg, der die Dateiauswahl umgeht.

## Benutzen

- **Tests & Import** Alle vorhandenen Vorgänge oder einen der fünf Arbeitsfilter wählen.
  „In Arbeit“ setzt eine datierte ausdrückliche lokale Meldung voraus. Fehlende aktuelle
  Nachweise führen zu keinem erfundenen Abschluss oder laufenden Chatstatus.
- **Eigenen Vorgang:** „+ Eigener Vorgang“ wählen. Titel, verantwortliches Team/Rolle,
  Ziel, nächsten Schritt und eindeutige lokale Versionsbezeichnung eingeben.
- **Pflegen:** Im Vorgang „Angaben und Entscheidung bearbeiten“ öffnen.
  Bei einer getroffenen Entscheidung Antwort und Grund festhalten. Kosten werden separat im optionalen Kostenabschnitt gepflegt; historische Meldungen werden dort nur gelesen.
- **Arbeit melden:** Arbeitsstand „In Arbeit“ und tatsächlich bearbeiteten Schritt eintragen.
  Das ist eine Selbstauskunft im lokalen Vorgang, kein Beleg eines laufenden Fachchats.
- **Tests aktualisieren:** „Lokalen Testnachweis hinzufügen“ öffnen. Getestete Version,
  Testname, tatsächlichen Zeitpunkt, Ergebnis, Wiederholungsablauf und konkrete Prüfausgabe eintragen.
  Nur selbst ausgeführte lokale Tests eintragen. Das Formular startet nichts.
- **Lokaler Abschluss:** Ein erfolgreicher Test der aktuellen Version, ein prüfbares Ergebnis
  und geklärte offene Entscheidungen/Rückfragen sind erforderlich. Keine Fach- oder Livefreigabe.
- **Neue Version:** Versionsbezeichnung ändern und speichern. Der Vorgang wird wieder offen;
  alte Ergebnisse bleiben historisch nachlesbar und zählen nicht für die neue Version.
- **Regression:** Ein neuerer fehlgeschlagener Test derselben Version hebt den lokalen Abschluss auf.
  Alle Tests bleiben mit Vorgangskennung, Version, Test-/Eintragszeit und SHA256 der Prüfausgabe erhalten.

Die Testzeit entscheidet über die Reihenfolge; eine später eingetragene alte Prüfung überstimmt keinen
neueren tatsächlichen Test. Nach14Tagen gelten Testnachweise als erneut zu prüfen. Filter sind
Mehrfachzuordnungen, deshalb addieren sich ihre Zahlen nicht zwingend zur Gesamtzahl.

## Kurzer eigener Abnahmelauf

Nur fiktive Angaben nutzen. Einen Vorgang mit Version `fiktiv-v1` anlegen, „In Arbeit“ melden,
eine Entscheidung mit Grund speichern und neu laden. Unter „Tests & Import“ über „In Arbeit gemeldet“
denselben Vorgang öffnen. Einen lokalen Test dokumentieren, dann dessen Ergebnis und lokalen
Abschluss speichern. Neu laden und unter „Zuletzt abgeschlossen“ denselben Verlauf öffnen.
Version in `fiktiv-v2` ändern: Der alte Test bleibt sichtbar, qualifiziert die neue Version aber nicht.

## Speichern und Aktualisieren

Alle Vorgänge/Verläufe liegen in **diesem** entpackten Ordner unter `.preview/runtime/central.sqlite`.
Neuladen und Neustart erhalten den Bestand. Die Browserfelder halten noch ungespeicherte Entwürfe
in diesem Browser bereit; sie sind kein Ersatz für „speichern“.

Vor einem Ordnerwechsel die Vorschau beenden und den gesamten eigenen Vorschauordner einschließlich
`.preview` als private Sicherung kopieren. Für einen späteren Programmwechsel ausschließlich den
**eigenen Vorschaubestand** bei gestopptem Dienst übernehmen und zuerst an einer Sicherung prüfen.
Es gibt keinen automatischen Import, Zusammenführen oder Rückweg in die installierte Mac-App.
Die gepflegten Testberichte benötigen keine Codeänderung und keinen neuen Paketbau.

## Quellen und eindeutige Grenzen

Sechs feste bereinigte Quellenauszüge zu Aufgabenlabor, Handschrift und Zentrale stehen
unter „Fachlicher Quellenstand“. Alter, fehlende Nachweise und abgelaufene Kanäle bleiben sichtbar.
Das ist kein aktueller vollständiger Überblick über alle Projektchats.

Das ZIP enthält keine SQLite-Daten, privaten Chatverläufe, Konten, Tokens oder Schülerarbeiten.
Nur fiktive Notizen verwenden. Die aktive Mac-App und ihr Originaldatenbestand werden weder
geöffnet noch ersetzt. Offline-Vorschau erzwingt einen eigenen `.preview`-Speicher und sperrt8796.

Kein Codex-/Desktop-/Provideranschluss, keine neuen Modelle, keine automatische Chatbearbeitung,
kein externer Quellenabruf, keine Automatisierung, kein Deployment und keine Ausgaben.
Bestehende Standard-Verbindungswege sind im Code erhalten, in der Vorschau aber gesperrt.
Eine manuell eingetragene Prüfausgabe wird nicht unabhängig verifiziert; ihre SHA256 belegt
nur den gespeicherten Text. Fach-/Integrations-/Nutzerabnahme und Livefreigabe bleiben gesondert.

`MANIFEST.json` enthält die SHA256-Prüfsummen aller Paketdateien und den lokalen Codecommit.
Das Paket ist eine lokale Browserentwicklungskopie, keine aktualisierte oder notarisiert verteilte Mac-App.
