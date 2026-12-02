# Wilma: Satzglieder und direkte Punkteingabe – Live-Nachweis vom 02.12.2026

## Ergebnis und Quelle

Die ausdrücklich freigegebene enge Korrektur ist auf `https://gradecrew.de/` und der bisherigen Firebase-Adresse veröffentlicht und anschließend mit fiktiven Daten geprüft. Quelle **6c09485637955520f7673cf1120d564392974cd1**, Tree **f62180547d9d8700b52d846092057f4a1eec855b**, bestehende PR438. Exakter vollständiger CI-Lauf [46952625846](https://github.com/HerrLoeffler/Hausaufgabe/actions/runs/46952625846) erfolgreich; Node- und Browserjob einschließlich vollständiger Tutorialmatrix grün. Unabhängiger enger Review ohne offene P0–P2-Befunde. Das ist ein belegter Release aus dem bestehenden Quellbranch; **kein Runtime-Merge in den Koordinations-main** und kein neuer nativer App-Build.

## Ursachen und Verhalten

Der bisherige KI-Pfad unterstützte Text/Lückentext, aber nicht die hier benötigte Ordering-Antwort. Die enge Erweiterung bindet Originalbausteine, Indexpermutation und Kriterien an den veröffentlichten Snapshot. Identische Wörter bleiben über ihre Originalindizes unterscheidbar. Eine mögliche alternative Satzstellung muss am konkreten Auftrag beurteilt werden: Die gemeldete Originalaufgabe verlangt ausdrücklich Subjekt–Prädikat–Zeit–Akkusativobjekt. Eine grammatisch mögliche Umstellung erfüllt diese feste Vorgabe nicht. Veröffentlichte Aufgabe und Raster wurden nicht rückwirkend geändert.

Bei offenen unterstützten Ordering-Antworten ist „KI-Vorschlag erstellen“ sichtbar. Öffnen der Übersicht startet bei Ordering keine bezahlte Erstprüfung. Vorhandene Belege und bestätigter eigener Fundus werden zuerst kostenlos gelesen. Lehrkraftbestätigung bleibt maßgeblich.

Punktefelder erlauben direktes Tippen einschließlich 0, Komma oder Punkt als Dezimaltrenner. Leer bleibt unbewertet; 0 bleibt ein tatsächlicher Wert. Eine Hintergrundaktualisierung ersetzt ein gerade bearbeitetes Feld nicht. Ungültige Werte, negative Werte und Werte über dem Maximum werden abgewiesen; Halbpunktschritte bleiben bindend. Bestehende kompakte Oberfläche erhalten.

## Tatsächliche Stage-Abnahme

Stage: `reviewwilmaanswers-00013-yak` ACTIVE; Hosting `2b656feaf8940a97`, ausschließlich Wilma-Pfad und zwei isolierte Stage-Prüfdateien. 100 andere Funktionen, ganze Servicekonfiguration/IAM, 662 andere Hostinghashes und vollständige Hostingkonfiguration einschließlich Root/Classroom erhalten. Alle 216 Manifestdateien öffentlich hashgleich.

Zwei neue echte kleine Providerrequests ausschließlich mit fiktiven Daten:

- Strenges ausdrücklich vorgegebenes Raster: passende Grundstellung **2/2**, grammatisch mögliche, aber auftragswidrige Umstellung **0/2**, unzulässige Stellung **0/2**, jeweils passende Begründung. Drei Antworten in einem Request über dieselbe normale Reviewkomponente/Serverpipeline auf isolierter QA-Oberfläche gebündelt. Echte gespeicherte Belege nach Reload kostenlos wiederverwendet.
- Im normalen veröffentlichten Lehrkraftablauf sichtbaren Einzelknopf geklickt: verständlicher Satz ohne Bewertungsraster **2/2 als unsicherer Vorschlag**, mit Hinweis auf fehlendes Raster. Derselbe Einzelbeleg erschien nach vollständigem Reload in der normalen Oberfläche wieder, bevor gezielte manuelle Punktetests erfolgten.

**Beleggrenze:** Der strenge Dreierbatch hat eine andere Anfrageidentität als der normale Einzelabruf. Deshalb fehlt dessen Batchvorschlag erwartbar bei der ungeprüften strengen Einzelantwort. Dort ging kein zuvor in der normalen Oberfläche angezeigter Vorschlag verloren. Nur für den tatsächlich normal erzeugten Einzelbeleg ist der normale Einzel-Reload belegt. Keine pauschale Batch-zu-Einzel-Persistenzbehauptung.

Tatsächliche Eingabe, Bestätigung und vollständiger Reload in normalen Punktenfeldern: **0, 0,5, 1, 1,5 und 0.5**. Fünf fiktive Entscheidungsschreibvorgänge; unbewertete Kontrollantwort bleibt leer. Die bewusst gesetzten technischen Eingabewerte sind keine fachlichen KI-Ergebnisse. Lokale fokussierte Browserfälle decken Feldfokus, Hintergrunderneuerung und Kontextwechsel zusätzlich ab.

Stagezähler **16→18**, beide Requests Versuch1 abgeschlossen und abgerechnet. Zusammen **79.251 MikroEUR** konservative Reserve innerhalb maximal 100.000 MikroEUR Arbeitsgrenze, **4.224 MikroEUR (= 0,004224 €)** tatsächliche Usagebuchung, offene Reserve **0**. Das bestehende Monatsbudget, Stageanteil und die Historie wurden nicht zurückgesetzt oder erhöht. Keine Wiederholung der früheren fünf bezahlten Tests.

## Selektive Live-Veröffentlichung und normale UI-Abnahme

Live: nur `reviewWilmaAnswers` auf **reviewwilmaanswers-00008-cax** ACTIVE aktualisiert; das tatsächlich bereitgestellte Quellarchiv stimmt bytegenau mit dem komponierten Kandidaten überein. Sechs erforderliche Bibliotheksdateien geändert, 141 andere Archivdateien unverändert. Ganze Servicekonfiguration einschließlich Ressourcen und Secretbindungen sowie IAM erhalten; **61 andere Funktionen unverändert**.

Hosting **ee2dc478ddb9c4c8**: nur `app.js`, die drei Wilma-Reviewmodule und das Release-Manifest ersetzt. **219 Pfade erhalten, 214 andere Hashes und gesamte Konfiguration unverändert.** Keine Stage-QA-Dateien auf Live. Beide bisherigen Origins: je **216/216**, zusammen **432/432** öffentliche Manifesthashes passend. Alte Links und bestehende Konten nicht migriert.

Im bereits angemeldeten vorhandenen aktiven Test-Lehrkraftkonto wurde ausschließlich unser neu angelegter fiktiver Live-Test geöffnet. Der anfänglich andere Fixtureowner wurde nach Nur-Lese-Kontoabgleich per Änderungszeitvorbedingung ausschließlich für diesen eigenen fiktiven Test angepasst, unabhängig eng geprüft; keine echte Aufgabe oder Rolle geändert.

Normale Ordering-Knöpfe vor Bewertung sichtbar und bedienbar, ohne sie für einen weiteren bezahlten Fall auszulösen. Direkt **0** und **0,5** getippt, jeweils Bestätigen geklickt, vollständiger Reload, denselben Test/Wilma erneut geöffnet: **0 und 0.5 bestätigt gespeichert**. Serverleseprüfung bestätigt genau zwei fiktive Entscheidungsrevisionen. Eine identische dritte fiktive Antwort zeigt kostenlos **„Aus deinem Fundus · 0/2“** als weiterhin unbestätigten Vorschlag. Das ist Wiederverwendung einer ausdrücklich bestätigten eigenen Bewertung, keine automatische Sammelbestätigung.

Livezähler vor/nach unverändert **162**, gesamter Live-Monatsledger unverändert, **0 neue Live-Providerstarts**, **0 echte Schülernotenänderungen**. Keine echte Klasse für diese Abnahme neu geöffnet oder automatisch neu geprüft.

## Grenzen und Wiederaufnahme

Wenige fiktive Fachfälle belegen keine allgemeine KI-Genauigkeit. Physische Handy-/iPad-Abnahme bleibt separat; dieselbe Webquelle hat die automatisierten Chromium/WebKit-Phone-/Tablet-Prüfungen bestanden. Kein neuer nativer Secure-Build aus diesem Auftrag. Der weitergehende Wunsch „ein Klick für alle“ und automatische Sammelübernahme bleiben separat in TODO; bestehende Fundusvorschläge sind keine neue automatische Bewertungsfreigabe.

Die belegte Korrektur ist live abgeschlossen. Keine weiteren Providerwiederholungen erforderlich. Bei einer neuen Meldung tatsächlichen Snapshot, vorhandenen Einzel-/Batchbeleg und Konto zuerst kostenlos prüfen. Produktcode bleibt auf PR438; Koordinations-main erhält ausschließlich Status und öffentliche, anonymisierte Nachweise. Private Rohmetadaten, Kontokennungen und Originalantworten werden nicht veröffentlicht.

Nachweise: `receipt.json`, `stage-model-proof.json`, `stage-acceptance.json`, `live-ui-proof.json`, die jeweiligen Function-/Hosting-/Public-Belege. Lokaler tatsächlicher Live-Screenshot: `/private/tmp/wilma-live-points-reloaded-20261202.jpg`.
