# GC-AI-ROUTING-02 · Bedienung und Abnahme

**Entwicklungsstand auf eigenem Branch.** In diesem Schritt wird weder ein Dienst aktiviert noch ein Budget erweitert. Die nachfolgenden Shellbefehle lesen lokale Quellen und erzeugen ausschließlich lokale Dateien. Die reguläre Veröffentlichung bleibt beim bisherigen Staging-Betreiber. Die Rollenentscheidung ist serverseitig. Es gibt keinen neuen Schalter auf Schülergeräten.

## Oskar zuerst · Stand 14.12.2026

**Ein Vorgang, ein Kostenrahmen.** OSKAR-0b9f576c aus [#474](https://github.com/HerrLoeffler/Hausaufgabe/blob/ee98a9db440666a7dfe67b92ceda7fad160083bb/tools/oskar/OPERATOR.md) umfasst die einmalige Staging-Maßnahme, ihren Rückweg und einen fiktiven KI-Test für insgesamt höchstens 3 EUR zusätzlich. #475 erhält daraus keinen zweiten Betrag. Bestehende Vorgänge, Vormerkungen und Rechnungen zuerst abgleichen. Eine erneute Freigabefrage entfällt, wenn Zweck, Betrag und Rest schon geklärt sind. Eine fehlende Serverkonfiguration ist technisch zu klären. Der Vergleich mit 24 Anfragen, der Nachtbetrieb und Wilmas eigener Monatsrahmen sind getrennt.

Verantwortlich bleibt der bereits zuständige Betreiber. Der Auftragsstatus ist offen. Eine neue Zustellung kann den alten Auftrag verdoppeln. Im Projektordner liegt die private Ergänzung unter `artifacts/crew-team-20261214/OPERATOR.md`. Die geprüfte Auswahl verwendet #474 mit dem Eingangsmanifest 31204927. Der integrierte Einstieg aus #474 und die separate Korrektur des Aufgabenimports sind in der folgenden letzten Montage berücksichtigt.

| Bezug vor Übernahme | Ausgangsstand | Ziel der Montage |
| --- | --- | --- |
| Labor | remyMehrfeld30Review 00029-leg | Nur Oskar als Team, kein Zeitplan. Archiv 5bcf4154 |
| Aufgabenerstellung | processAiTestJob 00016-tiz | Bewertungskriterien erhalten. Nur freigegebene Methoden übernehmen. Archiv c94472fc. Keine Erweiterung zur Preisrechnung |
| Hosting | bdd76419576adc3b | /lab-entry.mjs und /remy-labor/pilot.mjs. 856 andere Pfade unverändert |

**Für den aktuellen Stand beide Schritte ausführen.** Das Ergebnis von `stage_oskar.py` ist ein Zwischenstand auf 00015-wuh. Erst `compose_oskar.py` erhält die neuere Reparatur und verknüpft den Adminbereich. Der vollständige Labor- und Worker-Vergleich aus Abschnitt 2 dient nur zum lokalen Gegencheck. P bezeichnet das private Wurzelverzeichnis der geprüften #474-Montage mit dem Unterordner artifacts. A und U sind die archivierten Originalquellen der beiden zugehörigen Dienste. Die Montage stoppt bei geänderten Eingängen. Vor Einsatz muss der Betreiber nachweisen, dass die aktuellen Dienste zu den Quellen passen.

```sh
python3 -B tools/crew-team/stage_oskar_test.py
python3 -B tools/crew-team/stage_oskar.py "$P" "$A" "$U" "$PRIVATE/neu"
python3 -B tools/crew-team/compose_oskar.py "$PRIVATE/neu" "$CREW_WORKSPACE" "$A" "$U" "$ACTIVE_WORKER" "$ACTIVE_HOSTING" "$PRIVATE/zusammen"
```

CREW_WORKSPACE bezeichnet die geprüfte Ausgabe von #474 mit workspace-release.json bbd625e4. ACTIVE_WORKER ist das bei 00016-tiz bestätigte Archiv f70881e4. ACTIVE_HOSTING ist die aktuelle Hostingkarte nach der separaten Korrektur. Das geprüfte Ergebnis steht in composition.json aa9722a2. Die Ausgabe enthält keine Websitevollkopie. Alle anderen Hostingpfade und die Konfiguration auf Basis des aktuellen Stands erhalten. Vor jedem Einsatz Revision, Verkehr und Kartenstand anhand des Staging-Nachweises erneut vergleichen. Auf eine fremde neuere Revision niemals das ältere Archiv legen.

Im Test über die bestehende Administration führt der Weg über „Oskars Kreativlabor“ zu „10 Ideen mit KI erstellen“. Beim Öffnen wird nur gelesen. Nach der Klickbestätigung stehen tatsächlich gelieferte Ideen, Anbieterbeleg und die Auswahl von 10 oder 20 Varianten bereit. Im Labor zeigt „Mein Fundus“ die Zahl bestätigter Teilantworten. Keine neue Startfreigabe aus einem leeren übergeordneten Datenbankdokument ableiten.

Der Dienst benötigt die bestehende, auf den tatsächlichen Auftrag ausgestellte Konfiguration aus Abschnitt 3. Im privaten Betreiberprozess, mit der echten Testidentität, dem Admin-Datenbankobjekt für Staging und dem geprüften entpackten Labor, kann die folgende Prüfung lesen, ohne Daten zu ändern. Sie ruft keinen Anbieter auf. Ein fehlender Berechtigungsnachweis wird nie aus einer Testdatei erzeugt.

```js
const {inspectOskar} = require('./tools/crew-team/inspect-oskar.cjs');
const status = await inspectOskar({db, uid, labDir});
```

| Ergebnis | Bedeutung und nächster Schritt |
| --- | --- |
| checks_passed | Die lesbaren technischen Bedingungen stimmen. Auftragseingang, Altfälle, Anbietergrenze, Technik und Rückweg separat innerhalb des vorhandenen Rahmens abgleichen. Der echte Start prüft in einer Transaktion erneut. |
| already_recorded, reconcile, review_history | Vorhandenen Beleg, Vormerkung oder älteren Laborstand abgleichen. Kein Neustart. |
| configuration, lab_configuration, version, account, wrong_project, check_unavailable | Betriebskonfiguration, Version, Testzugang und Verfügbarkeit korrigieren. Diese Meldungen belegen kein ausgeschöpftes Geldlimit. |
| lab_limit, period_limit | Rest und Buchungen im passenden Labor- oder Tages-/Monatsrahmen prüfen. Kein automatischer Wechsel auf einen anderen Kostentopf. |

Erster fiktiver Test mit leerem Auftrag im unveränderten Labor. `generateTen`, Profil `crew-generateTen-team-b482fe90fe1345328d0c`. Bei einem Modellwechsel ändert sich die Signaturgrundlage. Ein früherer Versuch derselben Aufgabe blockiert unabhängig vom Modell den erneuten Start. Der Versuch gilt als technischer Teamnachweis, wenn „Mein Fundus → KI und Verbrauch“ bestätigte Teilantworten meldet und Anbieterbeleg, Verbrauch und ein brauchbares Ergebnis vorliegen. Eine Behauptung des Hauptagenten genügt nicht. Die 12 Vergleichspaare bleiben ein eigener späterer Qualitätstest.

## 1. Quellen für die getrennte lokale Vergleichsmontage

- Eigene Basis ist #468, Stand fd2cf895. Oskars aktuelle Vergleichsfassung stammt aus #474, Stand 6f0d3daa. Vor jeder Montage die drei tatsächlich aktiven Dienstquellen und eventuelle Folgeänderungen abgleichen.
- LAB ist die private Testquelle für remyMehrfeld30Review aus Oskars Build. WORKER ist die bestehende, separat entpackte Quelle von processAiTestJob mit dem dazugehörenden Overlay von #474, einschließlich main.js für reviseWholeTest. Ein abweichender Hash stoppt die Montage. Der Entwurf für den Fundus aus #468 wird dabei in den Worker übernommen. Dessen separate Freigabebedingungen bleiben wirksam.
- Für Wilmas separaten Prozess die Montage von #468 auf demselben Checkout mit aktualisiertem tools/assessment-pilot/wilma.mjs verwenden. Die Prüfleiste bleibt an den Kriterien und zeigt für den ersten Blick eine Zusammenfassung im Hinweis. Das Array reviewQueue.order ist eine zusätzliche Sortierhilfe. Die Rubrik behält ihre gespeicherte Reihenfolge.
- Ausschließlich das passende Manifest prüfen. Keine privaten Quellen, Konten, Verträge, Modellantworten oder fremde Warteschlangen in Git übernehmen. Die Verzeichnisse sind Arbeitskopien. Niemals einen kompletten Ordner ungeprüft veröffentlichen.

## 2. Lokal prüfen

Getestet mit Node 24, jsdom 26 und den Abhängigkeiten der privaten Dienste einschließlich des vorhandenen OpenAI-SDK. LAB, WORKER und ein neues, privates Ausgabeverzeichnis angeben. Bereits vorhandene Ziele bleiben unangetastet.

```sh
export CREW_LAB="$LAB" CREW_WORKER="$WORKER"
export TMP_CREW="$(mktemp -d)"
node --test tools/crew-team/*.test.*
node tools/crew-team/assemble.cjs "$CREW_LAB" "$CREW_WORKER" "$TMP_CREW/result"
node tools/crew-team/review.cjs scopes
```

Für die privaten Tests ist TMP_CREW erforderlich. CREW_RELEASE_LAB verweist auf das ausgepackte Oskar-Labor einschließlich tools und ai-gateway. Nur mit diesem Pfad laufen auch die beiden lesenden Betreiberprüfungen. CREW_WORKSPACE ergänzt den Test des echten Adminmoduls mit simuliertem Transport. Beim vollständigen Lauf darf kein Test übersprungen sein. Für den älteren VM-Prüfstand von #468 ergänzt test-fixtures.cjs zwei Testdateien des Workers und eine Kopie des Integrationstests um die in der neuen Fassung erforderlichen Importe. Die Originalprüfungen und alle Erwartungen bleiben erhalten.

Die Montage überprüft die Quellen, schreibt manifest.json mit Einzelhashes und prüft die Syntax. Die Oskar-Montage für Astra hat die Bindung c1239df1. Eine andere Bindung verlangt einen geprüften Versionswechsel für Labor, Autorisierung, Bewertungsbelege und Worker. Auch bei deaktivierten Agenten kann eine neue Bindung alte Laborstände blockieren. Erst den bisherigen Datensatz und einen rückwärts kompatiblen Wechsel testen. Keine bestehenden Belege umwidmen. Die Manifestprüfung ersetzt keine Prüfung der laufenden Cloudrevisionen.

## 3. Vor dem ersten externen Versuch

1. Für einen einzigen künstlichen Oskar-Auftrag den genauen Dienst, die Rückkehrrevision, den autorisierten Testzugang und das gesamte genehmigte Limit festhalten. Reserven und frühere Versuche bleiben bestehen. Die getrennte Kostenerlaubnis anderer Aufgaben gilt hier nicht.
2. Prüfen, ob der Anbieter für das konkrete Projekt Modell, Beta-Header, striktes Schema, Frist und Antwortformat unterstützt. Für Oskar ist gpt-6.3-astra vorgesehen. Die separaten Remy- und Emmi-Tests verwenden weiterhin gpt-6.2-sol. Sie erwartet eine bestätigte Modellkennung, Standardtarif und eine zusammengefasste Nutzungsangabe. Unbekannte Abrechnungen bleiben offen. Ein neues Preisschema braucht zuerst einen eigenen Test.
3. Das Tages- und Monatslimit der Anwendung reserviert vor dem Start. Es begrenzt keine bereits laufende Anbieterrechnung. Eine zulässige Gesamtgrenze und aggregierte Kosten für alle Agenten sind separat zu belegen. Fehlt der Nachweis, den Versuch ausgeschaltet lassen. Für Remy gegebenenfalls spätere Fachprüfungen und Korrekturschritte im Gesamtrahmen berücksichtigen.
4. Eine geprüfte Richtlinie des bestehenden Gateways verwenden. Die Diagnoseausgabe von review.cjs scopes beschreibt ausschließlich die 24 Vergleichsanfragen. Für Dienstaufträge erstellt build(ctx, req) die exakten Daten nach serverseitiger Normalisierung. Die ID ergibt sich aus spec.profileId, Bindestrich und den ersten 20 Zeichen von spec.scope. Der vorbereitete Auftrag muss vor der Freigabe auf synthetische Inhalte geprüft werden.
5. Die über den vertrauenswürdigen Schlüssel bestätigte Richtlinie bindet actorHash, scopeDigest, promptDigest, Validator crew-v1, Text, synthetic-only, evaluation, ein Modell und genau einen Aufruf aneinander. Zusätzlich gelten die Felder aggregateUsageVerified, limitEvidence, reservationMicros, Preis je Million Tokens in Mikro-USD und Ablaufzeiten. Testwerte aus test-support.cjs sind keine Betriebsnachweise.
6. Nur im vorgesehenen Staging-Dienst sind GCLOUD_PROJECT=gradecrew-staging-2026, GC_CREW_TEAM=synthetic-only, GC_CREW_ROLES=oskar und GC_CREW_ACTOR_HASH für das Testkonto sowie GC_ROUTING_PUBLIC_KEY_FILE und GC_CREW_POLICY_FILE zur Prüfung vorgesehen. Keinen Freigabeschlüssel im Client speichern. Die vorhandenen Rollen und die bisherige manuelle Laborfreigabe bleiben Pflicht.
7. Für das aktivierte Oskar-Testkonto bricht ein unpassender Auftrag zum Erfinden oder Forschen vor der Reservierung ab. Außerhalb des eingeschalteten Pilots gilt der bisherige, unter Umständen kostenpflichtige Weg. Vor dem Start den konkreten Fall mit configured auf eine genaue Übereinstimmung prüfen. Die getrennte Vergleichsfunktion trial lehnt fehlende Freigaben ab. Nach einem begonnenen Teamversuch folgen keine automatischen Wiederholungen durch diesen Adapter.

## 4. Einzelversuch und verdeckter Vergleich

Ein einzelner technischer Versuch prüft die Anbindung. Der vollständige Versuch erfordert eine eigenständige Erlaubnis für zwölf Paare. Das Modul löst selbst keine Serie aus. Den Aufruf nur im bestehenden serverseitigen Prüfprozess über dessen zugelassenen Client, Datenbank und bestätigtes Testkonto einsetzen.

```js
const {trial} = require('./tools/crew-team/experiment.cjs');
const row = await trial('M1', 'team', {uid, client, db, signal});
```

Jede Zeile unmittelbar in einem geschützten Versuchsspeicher sichern. Bei einem Abbruch das bestehende Abrechnungsprotokoll nachsehen. Keine Wiederholung auf Verdacht. Die 24 Zeilen ergeben ein JSON-Array. Erst danach die verdeckte Prüfung generieren. Identische Reservierung, Modell, Preis, Zeitrahmen und Testkonto sind je Paar Pflicht. Der Prüfbogen enthält nur zufällig zugeordnete Kennungen, Material, Entwurf und den beim Entwurf zurückgehaltenen Transfer. Vor der Weitergabe auf inhaltliche Hinweise zur Herkunft achten.

```sh
node tools/crew-team/review.cjs new-key "$PRIVATE/review.key"
node tools/crew-team/review.cjs form "$PRIVATE/rows.json" "$PRIVATE/review.key" "$PRIVATE/Pruefbogen.html"
node tools/crew-team/review.cjs report "$PRIVATE/rows.json" "$PRIVATE/review.key" "$PRIVATE/marks.json"
```

Nur den Prüfbogen fachlich prüfen lassen. Der Zuordnungsschlüssel bleibt privat. Pro Fall sechs Antworten sowie Minuten für Nacharbeit eintragen. Im Formular den Ergebnistext als marks.json sichern. Der Bericht weist fehlgeschlagene Läufe, fehlende Delegation, kritische Fehler, identische Methoden und unbekannte Kosten aus. Kosten zählen auch bei fachlicher Ablehnung. Bei unklarer Abrechnung oder null akzeptierten Entwürfen fehlen die Stückkosten ausdrücklich. Die Ausgabe release bleibt immer false.

## 5. Freigabe und Rückweg

Mit dem Betreiber Anbieterbeleg, Abrechnungsprotokoll, tatsächliche Revision, Rolle, Dauer, Aufrufzahl, Modell, Beobachtung der Delegation und Verhalten im Browser prüfen. Bei Oskar gehören Laborbeleg und gemeinsame Reservierung zu demselben Aufruf. Sie dürfen nicht als zwei Rechnungen addiert werden. Wenn der Transfer nicht gelingt, Punkte oder Sperren verloren gehen, die Bilanz unklar bleibt oder der Auftrag über die Freigabe hinausgeht, keine neuen Teamstarts zulassen. Angefangene Vorgänge im bisherigen Protokoll abschließen oder offen erhalten. Bei Bedarf die vorherigen zusammengehörigen Revisionen einschließlich passender Laborbindung wiederherstellen und prüfen. Erst nach fachlicher Abnahme jeweils Remy und Emmi getrennt erproben. Production bleibt gesondert.
