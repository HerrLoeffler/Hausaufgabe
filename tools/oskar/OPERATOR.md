# GC-EXTENDED-QUESTION-TYPES-01 · Oskar auf Staging
14.12.2026 · interner Auftrag für den bestehenden Betreiber. PR #474 · Basis #456. Release branch_only. Keine Produktionsfreigabe. Kein anderer Chat startet parallel eine Veröffentlichung.

## Einziger aktueller Stand für OSKAR-0b9f576c · 14.12.2026 um 23:18 MEZ

Martin hat die interne Übergabe an den bisherigen Staging-Betreiber und insgesamt bis zu 3 EUR zusätzlich für diese eine Auslieferung, den Rückweg und einen fiktiven KI-Test bestätigt. Die Zentrale koordiniert denselben Vorgang. Nur der bestehende Betreiber prüft und veröffentlicht auf gradecrew-staging-2026 in europe-west1. Keine zweite Ausführung, kein Nachtbetrieb, keine Produktion. Diese Fassung ersetzt alle älteren Versionsangaben. Versandversuche aus dem Fachchat endeten mit -32000 ohne Zustellbeleg. Ihre Wirkung ist ungeklärt.

**Letzter Abgleich um 23:18 MEZ.** Die beiden Oskar-Pfade liegen laut Staging-Karte von 23:16 MEZ noch in ihrer vorherigen Fassung vor. Nach der Paketbasis 95e68de7 hat sich ausschließlich die Arbeitsblattvorschau geändert. Für 1fbc8e6b3aaf049e ist die Bedingung für den selektiven Abgleich erfüllt. Die neuere Vorschau bleibt auch beim Rückweg erhalten. Die aktuelle Karte direkt vor der Auslieferung als LIVE_MAP lesen und mit dem folgenden rein lesenden Aufruf gegen die Paketbasis prüfen.

```sh
node tools/oskar/hosting-plan.cjs "$TGT/95e68de7" "$SITE/hosting/after.json" "$LIVE_MAP"
```

Bei already_present nur die Dienste und den vorhandenen Lauf prüfen. Bei previous zuerst die Versions-, Kosten- und Freigabenachweise unten prüfen. Teilstände und Überschneidungen sperren den automatischen Vergleich. Die beim Vergleich ausgegebene Version muss beim Ausführen noch aktiv sein. Die bedingten Ersetzungen sind je Pfad an die jeweilige Quellprüfsumme gebunden.

### Vorgehen

1. Vor dem Versionswechsel frühere Aufträge, Reservierungen, verbleibende Mittel, Nutzerfreigabe und Nachweise zu d24108f, b3adf74, OSKAR-0b9f576c sowie parallele Veröffentlichungen abgleichen. Bereits gestartete Aufträge nur nachverfolgen. Bei ungeklärtem Ergebnis kein neuer Aufruf. Vorhandene Belege mit dem jeweils passenden Laborstand auswerten. Vorhandene Daten und Limits unverändert lassen.
2. Die Eingaben zum Staging-Stand, beide Dienstarchive, die Freigabe und den Rückweg nochmals mit den aktiven Versionen und Prüfsummen abgleichen. Unabhängige Prüfung und CI für den konkreten Stand sowie den gemeinsamen Kostenrahmen einschließlich aller Agenten verifizieren. Bei zwischenzeitlichen Änderungen ausschließlich die betroffenen Pfade neu abgleichen. Den Vollbuild des älteren Arbeitszweiges mit 209 Dateien niemals über den aktuellen Bestand schreiben.
3. Der private Kandidat liegt ab Projektwurzel unter `artifacts/oskar-transfer-20261214/admin-integration/95e68de7`. In der Hostingkarte nur `/lab-entry.mjs` und `/remy-labor/pilot.mjs` ersetzen. Bestehende Konfiguration und die übrigen 857 Dateien einschließlich Kamera, Vorschau und app.js erhalten. Die Dienständerungen beschränken sich auf remyMehrfeld30Review und processAiTestJob. Das vorhandene Rücksetzverfahren muss fremde Änderungen erhalten.
4. Den bestehenden Serverzugang mit der signierten Richtlinie aus [#475, Abschnitt 3](https://github.com/HerrLoeffler/Hausaufgabe/blob/8398bf20df5844d7d5973b839d7fbf5e86e36b56/tools/crew-team/OPERATIONS.md) für genau das vorgesehene Testkonto und den unveränderten Auftragsumfang prüfen. Die neue Laborbindung gilt in beiden Diensten und in der Administration. Keine Simulation als Freigabe verwenden. Bei abweichendem oder ungeklärtem altem Stand vor der Umstellung die Kompatibilität klären. Der alte Helfer inspectOskar von #475 prüft die frühere Bindung. Für diese Version im privaten Betreiberkontext mit dem tatsächlich entpackten Labor und dessen Konfiguration `await require('./tools/oskar/inspect.cjs').inspectFirst({dir,db,uid,labDir})` ausführen. Die lesende Prüfung nutzt den ausgelieferten Handler. Ausschließlich checks_passed meldet eine passende technische Konfiguration. Die Prüfung startet nichts und erteilt keine Freigabe.
5. Nach den Prüfungen und bei zweifelsfrei fehlendem Versuch in GradeCrew auf Staging unter Administration → Übersicht → Oskars Kreativlabor einmal „10 Ideen mit KI erstellen“ auslösen. Das Öffnen und „Stand prüfen“ lesen nur den Stand. Bei einer unklaren Antwort ausschließlich abgleichen. Den Anbieterbeleg, das gespeicherte Ergebnis und die zugeordnete Buchung kontrollieren. In der privaten Umgebung `await require('./tools/oskar/staging-check.cjs').reconcile({dir,revisions,account:{db,uid,labDir,providerId}})` aufrufen. providerId stammt aus der unabhängigen Anbieterprüfung. Das Ergebnis internal_match belegt nur interne Übereinstimmung. Den tatsächlichen Lauf, übernommene Anzahl, Modell, Abrechnung und eventuelle Restprobleme datensparsam zurückmelden.

### Prüfsummen und Rückweg

| Gegenstand | Geprüfte Grundlage |
| --- | --- |
| #474 · Administration und Anfrageschutz | ee4a2acae72276caa82302429ab4d26f1477b0d5 |
| #475 · Astra-Ausgangsstand | 8398bf20df5844d7d5973b839d7fbf5e86e36b56 |
| Hosting | 95e68de7d32da6ba · 859 Dateien, 857 bleiben erhalten |
| Dienste vor dem Einbau | remyMehrfeld30Review 00029-leg und processAiTestJob 00017-buj |
| composition.json | c064a60a4a0137b4dde28cba5c116cdc24e17180eee4a58566589d2452840700 |
| Laborarchiv | e2f3f094438a393c6e16665ec9276409af395487aec90ea6ed49ed40593078c6 |
| Aufgabenerstellung | 9192aa5f0339aa7b23db8dc89baaacdd2a9a5d29b77c9bdef3b544d18906192e |
| Laborbindung | e55d2a3b87e8cf13725715039588abb4c9a97f6591c5ed24df0ede0b14edce40 |
| Erster Auftrag für gpt-6.3-astra | b482fe90fe1345328d0c77c984cb5d9710e6a250d316cc1d3d67b7f4dd73f35a |

### Reproduktion ohne Veröffentlichung

Unter TGT liegt die oben genannte private admin-integration. LABOP steht für artifacts/staging-parity-20261209/lab-operation-20261214. APP verweist auf website-5b58d399-working-basis/root in LABOP. Die Vorgängerpakete und vorherigen Hostingkarten dienen nur dem Zusammenbau. Ein noch nicht belegtes Prüfverzeichnis als OUT verwenden.

```sh
export CURRENT="$LABOP/repair-bdd76419-solution"
export SITE="$LABOP/static-1490b9c9-worksheet-preview"
export APP="$LABOP/website-5b58d399-working-basis/root"
python3 -B tools/oskar/refresh.py "$TGT/current" "$LABOP/repair-16349aed-criteria" "$CURRENT" "$OUT/base"
python3 -B tools/oskar/secure-package.py "$OUT/base" "$OUT/guarded"
node tools/oskar/hosting-overlay.cjs "$OUT/guarded" "$CURRENT" "$SITE" "$OUT/ready"
node tools/oskar/staging-check.cjs "$OUT/ready" "$REV"
```

Der letzte Befehl liest öffentliche Webdateien und prüft je Dienst eine frische Datei mit dem Suffix -verified.json unter REV. Ohne Betreiberkonto bleibt der Anbieterbeleg ungeprüft. Verzeichnis und Prüfsumme sind kein Release-Nachweis. Lokale Prüfung mit `node --test tools/oskar/*.test.cjs` ergab 48/48 mit COMPOSITION im finalen Verzeichnis, SERVICE im entpackten Labor, CREW und RELEASE bei den Quellen von #475, der bestehenden WORKSPACE_HTML, STAGE, ROOT und den obigen Umgebungswerten. Zusätzlich 360/360 Tests der Aufgabenerstellung je vor und nach dem Einbau mit identischen Ergänzungen im Testkontext. Die OpenAI-Anfrage wurde vor dem Versand im Test abgefangen. Ein tatsächlicher API-Beleg und Geräteabnahmen stehen aus.

## Archiv vom 14.12. um 23:04 MEZ · frühere Zusammenstellung

### Protokoll zum selben Vorgang ab 23:04 MEZ

Der Nutzer hat ausdrücklich die Fortsetzung bis zur echten KI-Abnahme auf Staging verlangt. Die genehmigte interne Übergabe und die insgesamt höchstens 3 EUR zusätzlich für Auslieferung, Rückweg und einen Test mit erfundenen Daten gehören zu **OSKAR-0b9f576c**. Die App hat die erneute Zustellung nach 48,4 Sekunden ohne Eingangskennung mit -32000 beendet. Die Freigabe im Nutzerverlauf ist dokumentiert. Die Wirkung des Zustellversuchs ist unbekannt. Die angemeldete Übersicht zeigte um 22:48 MEZ den bisherigen Stand ohne Oskar.

Der zuständige Betreiber kann direkt an diesem Vorgang weiterarbeiten. Zuerst tatsächliche frühere Aufträge, Reservierungen, Budgetrest und die aktiven Dienste prüfen. Liegt ein Versuch vor, nur dessen Ergebnis abgleichen. Nur wenn eine Ausführung zweifelsfrei fehlt, innerhalb des vorhandenen Rahmens nach den Projektprüfungen den fehlenden Schritt durchführen. Für eine unabhängige Bestätigung die bestehende Betriebsumgebung und den Nachweis des Anbieters benutzen. Keine neue Kostenfreigabe für denselben Umfang. Kein zweiter Ausführender, keine Veröffentlichung auf Production und keine kostenpflichtige Nachtserie.

### Lesende Prüfung nach einer Unterbrechung

Für die Freigabe gilt ausschließlich die unten bezeichnete Zusammenstellung. Die Prüfung kann auch den früheren Stand zur Wiederaufnahme lesen. `tools/oskar/staging-check.cjs` und `receipt-check.cjs` sind externe Betreiberprüfungen. Ihr Einsatz erfordert keine Änderung der Dienste. Das Verzeichnis mit der bestätigten composition.json ist unten bezeichnet. REV enthält die aktuellen Dienstnachweise als remyMehrfeld30Review-verified.json und processAiTestJob-verified.json im bestehenden Betreiberformat. Der Befehl überprüft die lokalen Prüfsummen, die öffentlichen GradeCrew-Dateien über vier Lesezugriffe und die angegebenen Nachweise. Er startet keine Veröffentlichung oder Modellausführung.

```sh
node tools/oskar/staging-check.cjs "$COMPOSITION" "$REV"
```

Der Aufruf ohne Datenbank meldet den KI-Beleg als not_checked. Für die vollständige lesende Prüfung im privaten Betreiberprozess `await reconcile({dir, revisions, account: {db, uid, labDir, providerId}})` aus dem gleichen Modul verwenden. revisions enthält die beiden frischen Nachweise unter den Funktionsnamen. Die optionale providerId stammt ausschließlich aus der unabhängigen Anbieterprüfung im Betreiberprozess. Die Funktion gibt weder diese Kennung noch Konto, Aufgaben oder Antworten aus. Bei einem früheren Rückbau bleibt der Beleg unabhängig vom aktuellen Hosting prüfbar. Die Ereigniskette verfolgt bei 10er- und 20er-Serien die ursprüngliche Generierung. Fehlt eine Zuordnung oder gibt es widersprüchliche Daten, ist der Fall manuell zu klären. Selbst ein vollständig positiver Abgleich erteilt keine Startberechtigung.

### Damaliger Stand für OSKAR-0b9f576c · 14.12.2026 ab 23:04 MEZ

**Dieser Abschnitt ersetzt die älteren Versions- und Startangaben weiter unten.** Ein einziger Vorgang, kein neuer Startauftrag. Kein erneuter Versand eines Modellauftrags, keine Freigabe für Produktion oder Nachtbetrieb. Für die bestehende einmalige Maßnahme einschließlich Rückweg und einer fiktiven KI-Abnahme gilt unverändert der gemeinsame Höchstbetrag von zusätzlich 3 EUR. Der ursprüngliche Eingang, bisherige Reservierungen und Verbrauch sind ungeklärt. Vor einer Umsetzung den aktuellen Betriebsstand und die Abnahmebedingungen aus den Projektregeln abgleichen.

**Weg in der Anwendung**

In GradeCrew auf Staging unter Administration → Übersicht → Oskars Kreativlabor. Die bestehende app.js lädt lab-entry.mjs. Kontokontext, bestehende Firebase-Anmeldung und die Adminprüfung des Servers bleiben erhalten. Nur der Klick auf „10 Ideen mit KI erstellen“ löst den ersten Modellauftrag aus. Beim Öffnen und bei „Stand prüfen“ wird ausschließlich gelesen. Die Varianten und die Auswahl zum Verwerfen verwenden die gespeicherten Ideen. Das bereits vorhandene Studio öffnet sich in einem isolierten Dialog innerhalb der Administration. Keine eigenständige Webseite. Oskar-Auftragscheck.html ist ein historischer Entwurf und kein Bestandteil der Lieferung.

### Geprüfte gemeinsame Fassung

| Gegenstand | Beleg |
| --- | --- |
| #474 · Integration in die bestehende Seite | 235181febf67471c1e36e0d2adba972403a56ffc |
| #475 · Astra, Zusammenstellung, Vorabprüfung | 8398bf20df5844d7d5973b839d7fbf5e86e36b56 |
| Grundlage Hosting | c3ded0deb9bb010f · 858 Dateien, 856 unverändert |
| Grundlage Labor, Aufgabenerstellung | remyMehrfeld30Review 00029-leg und processAiTestJob 00017-buj |
| Seitenpaket | bbd625e4466100a9026e277c304785f9aa54bc20bb8713c131d9ca429d695d6f |
| Gemeinsame composition.json | 0dba9fb8975c72d76aee40d558c1c6866370c8c5ed88820aefcf833a6f4eb5f5 |
| Laborarchiv | 5bcf41540b6ec31d10f73a5f1d791c9c0e1739c8b1f40729e3e24ae9d2c4e559 |
| Aufgabenerstellung mit bestehenden Bewertungskriterien | 11a407e5dec2ab2604d74ab9015ea82d27b4cd351180c05877561bfc3b469dc4 |
| Laborbindung | c1239df1f6810e28c4fa3554f08fc8410557256ec5b8244c13ca656713bbc6e8 |
| Erster Auftrag für gpt-6.3-astra | b482fe90fe1345328d0c77c984cb5d9710e6a250d316cc1d3d67b7f4dd73f35a |

Private Ausgabe unter `artifacts/oskar-transfer-20261214/admin-integration/c3ded0de` relativ zur Projektwurzel. Beide Archive und die beiden Hosting-Dateien einzeln abgeglichen. Der Dienststand 00029-leg enthält noch keinen trainingStudio-Zweig. Der aktuelle Betrieb ist damit kein Nachweis für Oskar. Die parallelen Änderungen für Scanner, Blattansicht, Kriterien und Lösungen der Digitalisierung bleiben erhalten. Die einzige Änderung am Hosting betrifft /lab-entry.mjs und /remy-labor/pilot.mjs. Die früheren Zusammenstellungen mit 00015-wuh oder 00016-tiz sind überholt. Die lokale Änderung des regulären Builds von #456 sichert den Einstieg künftig auch dort. Diesen Gesamtbuild mit nur 209 Dateien nicht über die 858 vorhandenen Dateien ausliefern.

### Nachvollziehen und prüfen

1. Vor dem Einsatz tatsächliche Hostingkarte, laufende Vorgänge, Berechtigungen, beide Dienste, CI, unabhängige Prüfung und Rückweg abgleichen. Seit der Vorversion haben sich der Scanner, die Digitalisierung und der Worker geändert. Die Bestätigung vom 14.12. um 22:57 MEZ ist eine Basis, kein späterer Live-Beleg. Falls die Basis abweicht, erneut abgleichen. Die folgende lokale Reproduktion mit einem noch nicht vorhandenen Ziel übernimmt ausschließlich die vier Oskar-Dateien in den Worker. LABOP bezeichnet artifacts/staging-parity-20261209/lab-operation-20261214 und TGT bezeichnet artifacts/oskar-transfer-20261214/admin-integration.

   ```sh
   export CURRENT="$LABOP/repair-bdd76419-solution"
   python3 -B tools/oskar/refresh.py "$TGT/current" "$LABOP/repair-16349aed-criteria" "$CURRENT" "$OUT"
   ```

2. Für den lokalen Test SERVICE auf das entpackte Laborarchiv und CREW auf die Testhilfen im Verzeichnis tools/crew-team von #475 setzen. ROOT wie bisher für die Oskar-Testbasis, COMPOSITION auf das Verzeichnis mit der bestätigten composition.json setzen. Mit `node --test tools/oskar/*.test.cjs` müssen 43 Tests ohne übersprungene Fälle laufen. Die SDK-Prüfung ruft den tatsächlichen Firebase-onCall-Export und den originalen OpenAI-Client auf. Die Datenbank und die HTTP-Antwort sind isolierte Testdaten. Kein Testbeleg ist eine Anbieterbestätigung.
3. Die [Betriebsanleitung von #475](https://github.com/HerrLoeffler/Hausaufgabe/blob/8398bf20df5844d7d5973b839d7fbf5e86e36b56/tools/crew-team/OPERATIONS.md) beschreibt compose_oskar.py und die bestehende private Prüfung inspectOskar. Vor Freigabe des einzelnen Starts müssen tatsächliches Testkonto, aktive Konfiguration, vorherige Reservierungen und die genaue Route übereinstimmen. Ausschließlich der integrierte Einstieg über die Administration sendet direkt den geprüften leeren ersten Auftrag. Vorher kein Quellenabruf, keine freie Eingabe und kein anderes Modell. Ein Quellenabruf kann die freigegebene Anfrage verändern.
4. Eine unklare Antwort nur über Stand prüfen und den bestehenden Vorgang klären. Keine weiteren Versuche. Nach der ersten Antwort im Betreiberkontext mit bestehendem Firestore-Objekt, Testkonto und entpacktem Dienst `await checkReceipt({db,uid,labDir})` aus receipt-check.cjs aufrufen. Die Funktion vergleicht Routingvorgang, Kosten, Auftragsereignis, gespeicherte Auswahl und Fortschritt in einer einzigen lesenden Transaktion. internal_match bezeichnet ausschließlich interne Übereinstimmung. Die vom Betreiber separat bestätigte Antwortkennung kann im selben Prozess als providerId abgeglichen werden. Sie wird nie ausgegeben. Ein Abgleich beweist weder didaktische Qualität noch den Erfolg späterer Lernschritte. Für die Gegenprobe, echte Lehrerentscheidung und Übernahme in Remy gelten weiterhin die unten genannten Abnahmekriterien.
5. Sichtprüfung auf schmalem Handy, Tablet und Desktop sowie tatsächlicher Anbieteraufruf stehen aus. Die aktuelle Umgebung erlaubte weder den Start der Testbrowser noch die Verbindung zum Betreiberchat. Der reine Versions- und Statusnachtrag um 22:37 MEZ hat keine bestätigte Zustellung. Er war kein neuer Startauftrag.

## Archiv der bisherigen Versuche und Freigabe

## Ergänzung zum bereits übermittelten Vorgang vom 14.12.2026

**Kein weiterer Start.** Der einzige bisher übermittelte Auftrag OSKAR-0b9f576c bleibt bis zur Klärung seines Eingangs und seiner Kosten offen. Der frühere Abschnitt dokumentiert die zugrunde liegende Freigabe. Die folgenden Prüfsummen gehören zur späteren Fortsetzung auf #474, Code 6f0d3daa961e1c07171d03316b661557e5b9a1a2. Für diesen Stand liegt kein eigener Versand, Deploy oder Verbrauchsnachweis vor. Den früheren Vorgang weder duplizieren noch während einer laufenden Ausführung austauschen.

| Geprüfte Eingabe | SHA-256 |
| --- | --- |
| Manifest mit 16 Dateien einschließlich worker/lib/oskar/planner.cjs | `31204927a55709535d83b996b92febaab9cf7eeeeb8355a2cac4b3701094b07a` |
| Laborbindung vor eventueller Team-Montage | `0e633d603693a870d502d70ca9cac0bf21e1e43a184fd15de5d7eea74f87c3d7` |
| studio-service.cjs | `c1beca146b1a25561aed6fd5cdb886341de756a6d04504229ba83d50b71128ef` |
| Worker vor Team-Montage | `183a1464f32387ceffba90844c2b7ead9b77978a277b5d0fa975d87daef7cdbb` |
| Worker mit OSKAR_BINDING als Platzhalter | `d4223b1db39a99e425614d17bc64eb88d5aa32c8d696b194ccffa1fdb9151383` |

Der eigenständige lokale Aufbau verwendet ROOT auf einem getrennten Arbeitsverzeichnis. Die Eingangsarchive entsprechen der vorherigen Montage. Nur die 16 im Manifest genannten Änderungen gehören zur Auswahl. Die private Ausgabe der Fortsetzung liegt unter `artifacts/oskar-transfer-20261214/artifacts/oskar-20261214` der Projektwurzel. Erstellungswerkzeug, Quelldateien und Tests stehen im PR. Private Archive, vollständige Funktionsquellen und die lokale Vorschau gehören nicht in die Veröffentlichung. Die Version der Prüfsummen vor einer gemeinsamen Montage neu abgleichen. #475 bei 0656d33d akzeptiert im aktuellen Paar noch b1374956 und 24e7b8f8. In einer getrennten Kopie mit den obigen zwei neuen Werten und unveränderten Prüfungen bestehen alle neun Integrationstests. Diese Anpassung ist in #475 separat zu prüfen. Nach einer Kombination gelten neue Prüfsummen.

### Nachweis für die tatsächliche Abnahme

1. Zuerst Status, alte Reservierungen und aktive Revisionen abgleichen. Nur innerhalb des bereits freigegebenen einmaligen Umfangs fortfahren. Keine fiktiven Kontingente, Freigaben oder Belege einspielen. Der unten beschriebene erste Anbieteraufruf reicht für die Abnahme des gesamten Kreislaufs allein nicht aus.
2. Unter „Mein Fundus“ die Herkunft jedes Durchgangs prüfen. API-Antwort und Verbrauch anhand des vorhandenen Betreiberbelegs zuordnen. Die gekürzten Prüfsummen dienen dem Vergleich. Ein Hash lässt keine Aussage über die fachliche Qualität zu. Eine eigenständige Kennung der Gegenprobe ist für die Bestätigung erforderlich.
3. In einer offenen Prozentprobe prüfen, ob eine vorherige sechsfache automatische Tabellenplanung bis auf den ersten Platz geöffnet wurde und alle ursprünglichen Punkte erhalten sind. Individuelle Vorgaben, Materialaufträge und Varianten gesondert vergleichen. Zählhinweise zu Häufungen sind Forschungsfragen. Die Oberfläche zeigt getrennt, was geplant und im Ergebnis erkannt wurde.
4. Bei einer tatsächlich erprobten Freigabe die Forschung, Ideen, zwei Gegenfälle je Serie und den neuen Entwurf getrennt abgleichen. Die letzte Forschungsfrage wird über den Bezug der ausgewählten Serie verknüpft. Prüfen, ob die Aufgabe nach der Fachprüfung an der ausgewiesenen Position vorliegt, keine Einwände hat und das verlangte Denken tatsächlich erfordert. Textmerkmale sind ein technischer Hinweis. Beim Zurückziehen oder bei eindeutiger negativer Lehrkraftrückmeldung muss der Hinweis beim nächsten passenden Abruf verschwinden.
5. Die separat erzeugte Datei Oskar-Auftragscheck.html enthält fiktive Freigaben und eine feste Beispielprobe. Sie belegt keine Anbieterantwort, keine Veröffentlichung und keine Verbesserung des Modells. Die Nachtplanung bleibt aus.

## Ursprüngliche Übergabe für OSKAR-0b9f576c

Martin hat die interne Übergabe und **zusätzlich maximal 3 EUR insgesamt** für den einmaligen Staging-Vorgang einschließlich Rückweg und einer echten fiktiven KI-Abnahme freigegeben. Keine Mehrfachausführung, keine Erneuerung älterer Kontingente. Vor Ausführung den Status von d24108f, b3adf74, Labor- und Remy-Jobs sowie den laufenden gemeinsamen Batch prüfen. Nur die abgestimmte neueste Änderung auf die aktive Version übertragen. Kein Zeitplan oder Dauerbudget durch diese Freigabe. Bei unbekanntem Eingang einer Anforderung erst Belege prüfen. Für eine technische Veröffentlichung, die sich mit laufenden Aufträgen überschneidet, gilt ein gemeinsamer Vorgang.

### Frühere Basis und Abgleich
Ausschließlich gradecrew-staging-2026 in europe-west1. Geprüfter Quellstand f9bdc1d8 (Studio b3adf74, Bindung 8b723cb9), private Ausgabe artifacts/oskar-20261214/manifest.json. Grundlagen sind archivierte Quellen, kein aktueller Cloud-Beleg. Die Montage im privaten Projekt über ROOT auf Projektwurzel und NODE_PATH mit bestehenden Testabhängigkeiten, danach im Zweig python3 tools/oskar/assemble.py. Sie prüft die ursprüngliche Sechser-Montage und die Worker-Quelle d8c0d0b1. 15 Dateien in artifacts/oskar-20261214/atlas/studio/admin/build/overlay. Die Werkzeuge aus PR 468 und der parallele Crew-Aufbau sind separate Schritte. Vor Nutzung einer kombinierten Fassung deren endgültige Bindung und neue Hashes prüfen. Alte Fassung e1f63bc0 verworfen. Die Quelle unter build/test-source ist KEIN vollständiges Release.

1. Hosting-Inventar, Function-Generationen, Rollen, Quoten und gesicherte Rückversionen erneut prüfen. Ausgangspunkte 15938eb9bc4f520d, remyMehrfeld30Review 00029-leg, Worker-Index 095e1e1d. Bei Abweichung die wenigen Änderungen neu auf die tatsächlichen Quellen montieren. Keine ältere Website oder vollständige Branchkopie ausrollen. Bestehende Prüfungs- und Laborstände unverändert sichern.
2. Bestehende Rollen und direkte Client-Sperre der privaten Adminbereiche samt Unterpfaden bestätigen. Keine Regelaufweichung. Berechtigung und Budget gemäß bisheriger Laborübergabe. Eigene Freigabe je Fassung, keine Änderung alter Verbrauchs-/Reservierungswerte. Keine echten Schülerdaten. Bei bestehendem board oder progress mit anderer Bindung nur geprüfte Migration samt Rückweg. Der Server lehnt ungeprüfte Übernahmen ab. Die Berechnung verwendet die vorhandenen Preisannahmen in Mikro-USD. Vor Freigabe Modellzugriff, aktuelle Preise, Währung und Gesamtkosten prüfen. Keine echten Antworten, Nutzerdaten oder Reservierungen als Testkopien verwenden.
3. Nur selektive Änderung remyMehrfeld30Review (service), processAiTestJob (worker) und /remy-labor/pilot.mjs (hosting), bisherige Funktionen unberührt lassen. Nicht oskarResearchNight veröffentlichen oder aktivieren. Vor Freigabe versionsgebundene CI und unabhängige Prüfung nachholen. Staging-Belege je Dienst separat. Bei Rücknahme zuerst neue Zuordnungen pausieren, laufende Versuche abrechnen und archivieren, dann vorherige Hosting-, Worker- und Laborversion wiederherstellen.
4. Über /remy-labor/#oskar mit bestehendem Admin testen. Der Testzugang hat eine gesonderte, befristete Zuordnung als reviewer wie beim Studio. Für gesonderten fiktiven Lehrkraft-Remy-Test nur über taskLearningAdminLimits/{uid}/studio/author mit purpose oskar-author-v1, uid, owner (aktiver Admin), binding, active und until. Der Admin nutzt seinen eigenen Fundus. Kein Zugriff für echte Klassen. Private Belegpfade liegen unter taskLearningAdminCycles/{owner}/studio/board mit events und oskar/progress, oskar/usage. Keine manuelle Einspeisung von Reife oder Scheinerfolgen.
5. Als eine begrenzte Abnahme mit fiktiven Daten den echten API-Weg nachweisen. Nur innerhalb des Gesamtlimits samt Rückweg und bestätigter technischer Grundlage. Ein manueller Start für eine Zehnerauswahl, echte Antwortkennung beim Anbieter, Verbrauch, spielbare Auswahl, eindeutige Aufgaben und Abbruchfall verifizieren. Für weitere Stufen echte Lehrkraftentscheidung und echte Gegenproben abwarten. Öffentlichkeits- oder Schulfreigabe entfällt. Bei unklarer Abrechnung kein Retry. Belege ohne persönliche Daten, aktive Hashes, Kosten und nächsten Schritt melden.

## Abnahmekriterien
Die Oberfläche des Adminlabors hat zehn Ideenplätze, 10/20 Varianten, Forschungsfrage und Fundus. Weniger als zehn belastbare Pläne als solche kennzeichnen. Kritische Befunde entziehen die Freigabe. Versionen sammeln neue Belege. Ein positives Muster hat mindestens drei unterschiedliche, fachlich bestätigte Situationen, je eine unabhängige Gegenprüfung und Erfahrungen aus dem getrennten Testzugang, zwei Denkaufträge und bei Methoden mindestens zwei Fachbereiche. Die Stufen sind eine erste betriebliche Regel, keine nachgewiesene Lernwirksamkeit.
Ein neuer passender normaler Remy-Auftrag muss die freigegebene Methode, deren Eingrenzung und einen nach Prüfung erhaltenen Positionsbeleg liefern. Kein erzwungener Methodeneinsatz in unpassenden Aufträgen. Test ohne Freigabe, Rücknahme, persönliches negatives Lehrerfeedback und erneute Erstellung vergleichen. Kontowechsel, Testzugang und schmale Ansicht prüfen. Synthetische Hilfsprüfungen zählen nicht als echter Betrieb.

## Separater Nachtbetrieb
Standard aus. Der Code setzt eine eigene überprüfte Bereitstellung, ein zugeordnetes Administrationskonto, einen zusätzlichen aktiven, ablaufenden und versionsgebundenen Kostendeckel oskar-night-v1 und die gesonderte Betreiberfreigabe voraus. Der Prüfauftrag oben erteilt diese nicht. Der Nachtlauf wählt nur Kandidaten zur Prüfung aus. Keine automatische Produktänderung. Das Modell wird nicht nachtrainiert.
