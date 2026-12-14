# Eingabevertrag: bewusst ausgewählte lokale Statusdatei (Version1)

GC-BRAIN-01. Kein Hintergrundzugriff auf Dateien, Chats, Web, Anbieter oder andere Apps.
Der Browser liest ausschließlich die Datei, die ausdrücklich im Dateifeld ausgewählt wurde.
„Vorschau prüfen“ sendet ihren Text nur an den eigenen lokalen Vorschauprozess. Erst der
zusätzliche Bestätigungshaken und „Vorschau übernehmen“ speichern etwas.

## Ablauf für Martin

1. Auf Heute „Aktuellen Stand aus Statusdatei übernehmen“ öffnen.
2. Entweder eine vorhandene passende Statusdatei auswählen oder im gewünschten Vorgang
   eine Vorlage mit dessen Kennung herunterladen und in einem Texteditor pflegen.
3. „Vorschau prüfen“: Quelle, Quellenzeit, Zuordnung, betroffene Versionen und Stufen ansehen.
4. Falls ein gleichnamiger Vorgang besteht, Ziel ausdrücklich auswählen und erneut Vorschau prüfen.
5. Bestätigungshaken setzen, dann „Vorschau übernehmen“.
6. In „Aktuell eingelesen“ den bestehenden Vorgang öffnen. Spätere Dateien mit derselben
   sourceId und key landen wieder dort. Keine neue Kopie je Export.

Keine Datei wird automatisch geöffnet, überwacht, erneut eingelesen oder versandt. Eine Navigation/
Neuladen vor der Übernahme verwirft die Dateiauswahl; der gespeicherte Bestand bleibt erhalten.

## Format und Größen

UTF8-JSON, höchstens48000Bytes,1bis50records, keine doppelten JSON-Feldnamen und keine unbekannten
Felder. Je Vorgang höchstens12Umgebungen. Alle Zeitangaben als ISO8601 mit ausdrücklicher Zeitzone,
z.B. `2026-12-14T08:00:00Z`. Keine zukünftigen Quellenzeiten; Nachweiszeit≤Umgebungszeit≤Quellenzeit.
Es werden keine Pfade, URLs, Anhänge oder Dokumente geöffnet. Referenzen sind ausschließlich Text.

Top-Level (alle erforderlich):

| Feld | Vertrag |
|---|---|
| schemaVersion | Ganzzahl1 |
| sourceId | dauerhafte Quellenkennung; `[a-z0-9][a-z0-9._-]{0,79}` |
| sourceLabel | verständlicher Quellenname,1–100Zeichen |
| capturedAt | tatsächlicher Erstellungs-/Exportzeitpunkt des Statusstands mit Zeitzone |
| fictional | Boolean; Beispiele immertrue. false macht den Inhalt nicht unabhängig verifiziert |
| records | Array mit1–50Vorgängen; partieller Export, keine Löschliste |

Die Kombination `sourceId + records[].key` ist die dauerhafte Identität einer Quellmeldung.
Nicht für jeden Export neu erzeugen. Unterschiedliche Quellenkennungen werden nicht nach ähnlichem
Titel stillschweigend zusammengelegt.

record:

| Feld | Vertrag |
|---|---|
| key | dauerhafte Vorgangskennung in dieser Quelle; gleiche Syntax wie sourceId |
| caseId | optional: UUID eines **hier vorhandenen** Vorgangs. Vorlagen aus einer Akte füllen sie aus |
| title |1–160Zeichen; bei bestehenden Akten nur Quelltitel, kein Überschreiben des eigenen Titels |
| domainId | optional, vorhandene Domäne; Standardcentral |
| responsible | optionales Team/Rolle als Quellenangabe,1–100Zeichen; keine automatische Fachchatzuordnung |
| next | nächster Schritt aus der Quelle,1–2000Zeichen; eigene nächste Schritte bleiben gesondert |
| work | optional `{state, at, summary}`; stateopen/working/blocked/done, datierte ausdrückliche Quellmeldung, summary1–2000Zeichen |
| environments | Array mit0–12Umgebungen; nicht vorhandene Nachweise werden nicht erfunden |

Eine vorhandene caseId muss hier existieren. Nach erster bestätigter Übernahme ist die Quellenkennung
fest an diese Akte gebunden; ein späterer stiller Wechsel wird blockiert. Bei unklarer Zuordnung
in der Vorschau einen vorhandenen Vorgang oder bewusst „neu“ wählen und erneut prüfen.

Umgebung:

| Feld | Vertrag |
|---|---|
| kind | local, test oder public |
| target | dauerhafte, datensparsame Kennung, gleiche Syntax wie sourceId; **keine URL** |
| version | exakte Versions-/Commit-/Paketbezeichnung dieser Umgebung,1–160Zeichen |
| observedAt | Zeitpunkt des gemeldeten Umgebungsstands |
| stages | passende, nicht doppelte Nachweisstufen |

Gleiche kind/target-Kombination darf im selben record nur einmal vorkommen.
Versionen je Umgebung dürfen unterschiedlich sein. Ein lokaler Test vonv2 qualifiziert nicht die
Testseite mitv1 oder den öffentlichen Stand mitv0.

## Die vier getrennten Nachweisstufen

| kind | stage | Anzeige |
|---|---|---|
| local | local_checked | Lokal geprüft |
| test | test_deployed | Auf der Testseite bereitgestellt |
| test | test_tried | Auf der Testseite ausprobiert |
| public | public | Öffentlich |

Eine Stufe besteht aus `{stage,status}`. statusistunknown/passed/failed/withdrawn.
unknown enthält **nur** diese beiden Felder. Für die anderen Status sind zusätzlich erforderlich:

```
"at": "2026-12-14T08:00:00Z",
"evidence": {
  "reference": "FIKTIV-RUN-001",
  "summary": "Konkrete datensparsame Aussage des Nachweises",
  "steps": "Optionaler Wiederholungsablauf"
}
```

reference1–200Zeichen, summary/steps1–2000Zeichen. stepsist optional; ein aktuell gemeldeter
lokaler Erfolg wird nur mit Wiederholungsablauf unter „Jetzt testbar“ eingeordnet. Im lokalen
Nachtrag gilt das auch für eine aktuell gemeldete Testbereitstellung mit passendem Wiederholungsablauf.
Ein bekannter aktueller Fehlschlag verhindert dabei einen positiven Gesamt-Teststatus.
Keine Quellmeldung startet den beschriebenen Test. Keine Stufe impliziert die nächste.
„Bereitgestellt“ bedeutet nicht „ausprobiert“; „öffentlich gemeldet“ ist kein Auftragsabschluss.

## Aktualisierung, Widerspruch und Alter

- Vorschau schreibt nichts. Der aktuelle Stand jeder Zielakte ist an die Vorschau gebunden.
  Zwischenzeitliche eigene Änderungen verhindern eine alte Übernahme; erneut prüfen.
- Gleiche Quelle/key und gleicher Inhalt/gleiche Zeit: bereits bekannt, keine neue Akte oder Ereignisduplikate.
- Neuere Quellenzeit: derselbe Vorgang erhält den Quellstand. Nachweiszeiten werden nicht erneuert.
- Ältere Quellenzeit oder geänderter Inhalt bei identischer Quellenzeit: Meldung unter Vorbehalt,
  bisheriger Stand bleibt erhalten. Erneute identische Übernahme dupliziert auch den Vorbehalt nicht.
- Widersprüchliche Quellen für dieselbe Umgebung/Version: Vorbehalt. Positive Qualifizierung wird
  bis zur Einordnung zurückgehalten. „Bisherigen Stand behalten“ oder „Eingelesenen Stand wählen“
  erfordern einen Grund. Beide Quellmeldungen und die Einordnung bleiben im Verlauf erhalten.
- Eine Quellenwahl gilt nur für den gewählten konkreten Datensatz. Geänderter Inhalt kann eine
  erneute Einordnung benötigen; keine pauschale dauerhafte Vertrauensfreigabe.
- Älter als14Tage: erneut prüfen. Eine frische Export-/Importzeit macht einen alten Test nicht aktuell.
  Eine bewusste Einordnung setzt das Alter nicht zurück.
- Eigene lokale Version und abweichender eingelesener lokaler Nachweis bleiben als Widerspruch
  sichtbar; der Import überschreibt die eigene Version nicht.
- Neue Version einer Umgebung ersetzt die dortigen Stufen dieses Quelldatensatzes vollständig.
  Fehlende Stufen sind unknown; ältere Erfolge werden nicht geerbt. Ältere Stände bleiben im Journal.
- Weggelassene records bedeuten unverändert, nicht gelöscht oder erneut bestätigt. Der letzte
  gespeicherte Quellen-/Nachweiszeitpunkt bleibt sichtbar und altert weiter.
- Eigene Entscheidungen, Gründe, nächste Schritte, Notizen, Kosten, Tests und Veröffentlichungsfelder
  werden vom Import nicht überschrieben. Quellschritte stehen gesondert daneben.

## Repräsentative, ausdrücklich erfundene Dateien

Im Paket unter `docs/prototypes/firmenzentrale/examples/`:

1. `01-fiktiv-ausgang.json`: lokaler Test gemeldet und Testseite bereitgestellt; Testnutzung/publicnicht belegt.
2. `02-fiktiv-aktualisierung.json`: dieselbe Akte mitdemo-v2, Testnutzung gemeldet; öffentlicher Teilbeleg alt.
3. `03-fiktiv-widerspruch.json`: gleicher Quellenzeitpunkt, abweichendes Ergebnis; wird zurückgehalten.
4. `04-fiktiv-aelter.json`: ältere Meldung nach dem Update; kein Rückschritt oder Duplikat.

Diese Dateien ausschließlich als Beispiele behandeln. `fictional:true` wird sichtbar angezeigt,
auch wenn eine erfundene Stufe „passed“ enthält. Sie liefern keine echten Projekt-/Hosting-/Livebelege.

## Lokale API für reproduzierbare Prüfungen

Nur in --offline-preview, bestehende lokale Origin-/Tokenprüfung bleibt erhalten:

- POST`/api/status-import/preview`: `{text: "JSON-Dateitext", bindings?: {recordKey: vorhandeneUUID|"new"}}`
- POST`/api/status-import/apply`: derselbeText/dieselbenbindings plus`planHash`aus der Vorschau und`confirm:true`
- POST`/api/status-import/resolve`: `{id,revision,holdId,action:"keep_current"|"accept_incoming",reason}`

Kein Dateipfadparameter. Dateitext wird streng auf das obige Schema geprüft. Ein ungültiger Datensatz
blockiert die gesamte Übernahme. Änderungen werden unter denselben work_items IDs und im bisherigen
Ereignisjournal gesichert; keine zweite Aufgaben-/Freigabedatenbank.

## Grenzen

Die Zentrale prüft Format, Bindung, Chronologie und Widersprüche. Sie authentifiziert die Textquelle
nicht, ruft keine Referenzen ab und bestätigt keine reale Bereitstellung oder Nutzung. Positive
Aussagen heißen deshalb „gemeldet“. Fach-/Integrations-/Livefreigabe bleiben getrennt.
Nur datensparsame Arbeitsstände eintragen; keine realen persönlichen Daten, Konten, Schülerarbeiten,
E-Mails, Rohchats, Zugangsdaten oder kompletten technischen Übergaben.
