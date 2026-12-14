# GC-AI-ROUTING-02 · Bedienung und Abnahme

**Entwicklungsstand auf eigenem Branch.** In diesem Schritt wird weder ein Dienst aktiviert noch ein Budget erweitert. Die nachfolgenden Shellbefehle lesen lokale Quellen und erzeugen ausschließlich lokale Dateien. Die reguläre Veröffentlichung bleibt beim bisherigen Staging-Betreiber. Die Rollenentscheidung ist serverseitig. Es gibt keinen neuen Schalter auf Schülergeräten.

## 1. Quellen und Dienste zuordnen

- Eigene Basis ist #468, Stand fd2cf895. Oskars lokale Vergleichsfassung stammt aus #474, Stand f9bdc1d8. Vor jeder Montage die drei tatsächlich aktiven Dienstquellen und eventuelle Folgeänderungen abgleichen.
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

Ohne gesetztes TMP_CREW werden die vier Tests mit privaten Quellen übersprungen. Beim vollständigen Lauf darf kein Test übersprungen sein. Für den älteren VM-Prüfstand von #468 ergänzt test-fixtures.cjs zwei Testdateien des Workers und eine Kopie des Integrationstests um die in der neuen Fassung erforderlichen Importe. Die Originalprüfungen und alle Erwartungen bleiben erhalten.

Die Montage überprüft die Quellen, schreibt manifest.json mit Einzelhashes und prüft die Syntax. Der lokale Abgleich ergab die Oskar-Bindung 8b723cb9 → 488acc0a. Eine andere Bindung verlangt einen geprüften Versionswechsel für Labor, Autorisierung, Bewertungsbelege und Worker. Auch bei deaktivierten Agenten kann eine neue Bindung alte Laborstände blockieren. Erst den bisherigen Datensatz und einen rückwärts kompatiblen Wechsel testen. Keine bestehenden Belege umwidmen. Die Manifestprüfung ersetzt keine Prüfung der laufenden Cloudrevisionen.

## 3. Vor dem ersten externen Versuch

1. Für einen einzigen künstlichen Oskar-Auftrag den genauen Dienst, die Rückkehrrevision, den autorisierten Testzugang und das gesamte genehmigte Limit festhalten. Reserven und frühere Versuche bleiben bestehen. Die getrennte Kostenerlaubnis anderer Aufgaben gilt hier nicht.
2. Prüfen, ob der Anbieter für das konkrete Projekt Modell, Beta-Header, striktes Schema, Frist und Antwortformat unterstützt. Die Laufzeit fordert gpt-6.2-sol an. Sie erwartet eine bestätigte Modellkennung, Standardtarif und eine zusammengefasste Nutzungsangabe. Unbekannte Abrechnungen bleiben offen. Ein neues Preisschema braucht zuerst einen eigenen Test.
3. Das Tages- und Monatslimit der Anwendung reserviert vor dem Start. Es begrenzt keine bereits laufende Anbieterrechnung. Eine zulässige Gesamtgrenze und aggregierte Kosten für alle Agenten sind separat zu belegen. Fehlt der Nachweis, den Versuch ausgeschaltet lassen. Für Remy gegebenenfalls spätere Fachprüfungen und Korrekturschritte im Gesamtrahmen berücksichtigen.
4. Eine geprüfte Richtlinie des bestehenden Gateways verwenden. Die Diagnoseausgabe von review.cjs scopes beschreibt ausschließlich die 24 Vergleichsanfragen. Für Dienstaufträge erstellt build(ctx, req) die exakten Daten nach serverseitiger Normalisierung. Die ID ergibt sich aus spec.profileId, Bindestrich und den ersten 20 Zeichen von spec.scope. Der vorbereitete Auftrag muss vor der Freigabe auf synthetische Inhalte geprüft werden.
5. Die über den vertrauenswürdigen Schlüssel bestätigte Richtlinie bindet actorHash, scopeDigest, promptDigest, Validator crew-v1, Text, synthetic-only, evaluation, ein Modell und genau einen Aufruf aneinander. Zusätzlich gelten die Felder aggregateUsageVerified, limitEvidence, reservationMicros, Preis je Million Tokens in Mikro-USD und Ablaufzeiten. Testwerte aus test-support.cjs sind keine Betriebsnachweise.
6. Nur im vorgesehenen Staging-Dienst sind GCLOUD_PROJECT=gradecrew-staging-2026, GC_CREW_TEAM=synthetic-only, GC_CREW_ROLES=oskar und GC_CREW_ACTOR_HASH für das Testkonto sowie GC_ROUTING_PUBLIC_KEY_FILE und GC_CREW_POLICY_FILE zur Prüfung vorgesehen. Keinen Freigabeschlüssel im Client speichern. Die vorhandenen Rollen und die bisherige manuelle Laborfreigabe bleiben Pflicht.
7. Ohne passenden Teamauftrag läuft der bisherige Pfad weiter. Der kann seinerseits kostenpflichtig sein. Vor dem Start den konkreten Fall mit configured auf eine genaue Übereinstimmung prüfen. Die getrennte Vergleichsfunktion trial lehnt fehlende Freigaben ab. Nach einem begonnenen Teamversuch folgen keine automatischen Wiederholungen durch diesen Adapter.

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
