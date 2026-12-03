> Aktueller Stand: e82f8a3 vollständig CI-grün, Stage veröffentlicht/abgenommen, enges Livepaket unabhängig geprüft; Livefreigabe noch offen. [Aktueller Abschlussbericht](REPORT.md). Die folgenden Zwischenstände bleiben als Historie erhalten.

# Wilma-Typmatrix – gesicherter Zwischenstand 02.12.2026

Task GC-PEDAGOGY-KB-01 / GC-WEB-REPAIR-20261007, bestehende PR438. **Unfertiger Quellkandidat, branch_only. Kein neuer Stage-/Live-Release.** Ausgangs-Live6c094856, Function00008-cax, Hostingee2dc478ddb9c4c8 bleibt unverändert. Neue Productionfreigabe liegt nicht vor.

## Tatsächlich vorhandene Vertragsfamilien

| Familie | Typen/Unterformate | Bisheriger Einsatz | Neuer Adapterstand / offene Abnahme |
|---|---|---|---|
| Normal | single, multi, dropdown, truefalse, number, text, gapfill, matching, ordering, grouping, markwords | Kern-Live; bisher Wilmapfad nur text/gapfill/ordering | Gemeinsamer typisierter Capability-/Antwort-/Regelvertrag für alle11 lokal implementiert; Core/Queue/Scoring/Fundus/Lernen/Snapshot eingebunden. Gesamtabnahme noch offen. |
| Visual | hotspot, labeling, scale, angle, grid, chart, connections, coordinate, evidence, range, table, correction, timeline, sequence | Eigene Remy-/Visual-Stage;8Formate im normalen Wähler, weitere validierbar/früher geprüft. Kein bestehender Kern-Live-Rollout. | Bestehende reine Visualengine/Validator aus4895648 wiederverwendet,14Adaptertests Lösung/leer/fehlend/ungültig grün. Keine Behauptung neuer Stage-/Liveverfügbarkeit. |
| Visual-Rechenweg | table mit trainingPolicy relation-v1/relation-choice-v1, trainingRelation, numericForm, Feldmodi numeric/text/operation, Dreisatzlayout | Vorhandenes Mehrfeld-Training/Labor | Vorhandenen rationalen Rechenweg-Prüfer eingebunden; Policy/Relation snapshotgebunden. Zusätzliche Alternativweg-/Rundungsabnahme offen. |
| Labor | diagram (chain/branch, number/text/choice), recipe (sources/maze/music), rhythm, pitch | Private Mehrfeldentwürfe und remyMehrfeld30Review, keine normale Schülerabgabe/Wilmaansicht | Reine vorhandene Punktverträge als Adapter angebunden; normale/laborbezogene Host-/Speicher-/UI-Endabnahme noch offen. Keine automatische neue Produktintegration aller Labore. |
| Nicht benotbar | notice (clarify/decline) | Laborhinweis/Rückfrage | Explizit not_assessment; kein erfundener0-Punktevorschlag. |
| Noch nicht implementiert | Langtext/Handschrift/OCR | Plan, kein vorhandener vollständiger Antwortvertrag | Kein erfundener Typ-/Qualitätsnachweis. Separater Plan bleibt. |

## Freie Eingaben und Unsicherheit

Freitext `text` erhält einen Vorschlag, bleibt grundsätzlich lehrkraftprüfpflichtig; vorhandene ausdrücklich bestätigte Entscheidungen und bereits abgeschlossene alte Regelzustände bleiben erhalten. Auch freie Texteingaben in diagram-Textfeldern und Visual-table/correction mit Textmodus werden erkannt: Referenztreffer erzeugt prüfpflichtigen Regelvorschlag, unbekannter nichtleerer Text braucht semantische Prüfung. Auswahl-/Beschriftungstexte sind keine freien Eingaben. Modellunsicherheit muss mit Grund sichtbar bleiben; technische fehlende/ungültige Daten erhalten keinen erfundenen Score.

Alle11Normaltypen unterscheiden vorhanden-leer, fehlend, ungültig und Kontext unvollständig; Index0 bleibt von leer getrennt. Bestehende normalisierte Indizes, Paare, Gruppen, Farben, Originalfelder, Einheiten/Toleranzen und Visual-/Laborpolicies werden snapshotgebunden. Kein automatischer Notenschreibvorgang aus Vorschlägen. Offener eigener Fundus bleibt ein Vorschlag.

## Konkreter Altfall – nur berechtigt gelesen

Genau eine bezeichnete offene Matchingabgabe mit5Paaren/2Punkten geprüft. Die heutige Aufgabenkennung fehlt sowohl in Antworten als auch Grading.19von20aktuellen Dokumentkennungen passen, eine frühere Antwort/Gradingkennung ist erhalten, aber nicht mehr an eine vorhandene Originalfrage gebunden. Geschützter Attempt ist submitted; gradingKey/decoder/sourceFingerprint wurden durch den bestehenden Submit-Lifecycle regulär entfernt, retained solutionSnapshot ist null. Kein beweisbarer Alias aus Originalsnapshot verfügbar. **Keine Leerabgabe festgestellt und keine Antwort aus aktueller Musterlösung/Position rekonstruiert.** Echte Noten unverändert, keine echte Providerübermittlung. Verlustfreie Wiederherstellung bleibt mangels ursprünglicher Aufgabenfassung offen; Zukunftsschutz neuer Revisionen wird gesondert implementiert/geprüft.

## Bereits ausgeführte lokale Prüfungen dieses Zwischenstands

-69gezielte Vertrags-/Typ-/Scoringtests erfolgreich (inkl14Visualformate,4Laboradapter, Textfeldpflicht).
-139bestehende Wilma-Servertests erfolgreich. Eine geteilte veränderbare Testfixture wurde isoliert, damit vorherige Lückenfälle spätere Budgettests nicht verfälschen.
-891Web-/UItests:890erfolgreich,1Statistikfixture nach Wechsel vom fiktiven nicht existierenden manual-Typ auf echten Freitext noch anzupassen; keine grüne Gesamt-CI behauptet.
-Farbmarkierungs-Teacherdecoder: neuer Verhaltenstest zuerst rot, danach3/3grün; Decoderänderung gehört zum getrennten Assessmentgate und ist nicht deployed.

Noch offen: zusammenhängende Finaltests, echte Browser-/Zoom-/Fokusprüfung, unabhängiger Diffreview, unveränderlicher öffentlicher Quellstand+CI, nötige Assessment-/Snapshotgates, isolierte Stageintegration und begrenzte echte fiktive E2E. Keine neuen Providerstarts, Reserven oder echten Notenwrites aus dieser Aufgabe. Alte Budgets/Versuche bleiben erhalten. Kein Abschluss „alle Typen fertig“ aus diesen lokalen Adapterprüfungen.

## Zweiter unfertiger lokaler Checkpoint

Originalkontext liegt für neue Attempts im bestehenden geschützten assessmentPrivate-Dokument, gebunden an Quiz/Attempt/Lauf/Revision. Die Lehrkraftoberfläche lädt ihn über den vorhandenen Wilma-Callable kostenlos und quellgebunden; keine Snapshotkopie je Submission. Neue exakte, abweichende und leere Freitextabgaben wurden im lokalen tatsächlichen Submit→Schülerergebnis→Wilma→Bestätigen→Reload-Vertrag geprüft: bis Bestätigung provisorisch. Alte bestätigte Noten bleiben erhalten.

147Wilma-Servertests und101Assessmenttests zuletzt erfolgreich;894Webtests vor dem letzten Matching-Zeilenlayout erfolgreich, dessen neue technische Anzeige anschließend gezielt berichtigt und geprüft. Ein zusätzlicher 50-Aufgaben-/Bild-/Visual-Grenzfall war zuerst rot: eingebettetes visualTask-JSON duplizierte Pixel. Jetzt werden inline Bild-/Audiowerte auch dort nur durch Digest gebunden, vorhandene URLs bleiben erhalten;50 Aufgaben bleiben unter100KB.6Snapshot- und5Klarheitstests danach grün. Gesamtlauf nach letzter Änderung noch offen.

Bild/Hörkontext: vollständiges Transkript und dekoratives Bild blockieren nicht pauschal. Tatsächlich benötigte Bilder werden ausschließlich aus bestehenden Projekt-Buckets oder Inlinequelle bounded vorbereitet und als echtes Responses-input_image übertragen. Fehlender Kontext erzeugt keinen erfundenen Score. Lokale Transport-/Budgettests sind kein echter Modell-/Stagebeweis. Große ausgelassene Medien können nur bei identischem Originaldigest aus der vorhandenen aktuellen Quelle wiederhergestellt werden; fehlt diese, bleibt die Materialgrenze sichtbar.

Offen: Browserabnahme/Review, aktuelle Gesamtläufe+CI, tatsächliche Stage-Assessmentquelle mit bestehendem Visualgrader verlustfrei zusammensetzen, Stagebereitstellung, fiktiver Modellnachweis mit tatsächlicher Budgetprüfung sowie aktive Laborhost-Anbindung. Kein neuer Cloud-/Providerlauf. Weiterhin branch_only, kein neuer Live-Release.

## Dritter unfertiger Checkpoint mit Reviewkorrekturen

Unabhängiger Review: persistierte Client-Kontextfelder konnten die serverseitige Neuberechnung verfälschen; jetzt ignoriert der Server sie vollständig und die Client-Datenbankaufnahme entfernt sie vor autorisierter Kontextauflösung (RED/GREEN tatsächlicher Decisionvertrag). Kostenlose Kontextabfragen teilen ausschließlich explizite Größenablehnungen adaptiv bis einzeln auf; andere gültige Abgaben bleiben lesbar. Abweichende Originalrevisionen zeigen nun auch Originalraster/Punkte/Hörtext/Bild. Neue snapshotgebundene Freitexte bleiben trotz veraltetem needsReview=false offen; echte Bestätigungen und abgeschlossene Altregeln bleiben erhalten.

Unversionierte externe Bild-URLs werden nicht als unveränderliches Original ausgegeben: nur nachgewiesene Generation bzw Bytehash wird akzeptiert, geänderte Bytes bleiben ohne Score. Inlineoriginale sind digestgebunden. Fehlender Originalkontext ist eine Daten-/Materialgrenze, kein behaupteter fachlicher Modellfehler. Expliziter Erststart nach kostenlos bestätigtem cache_miss ist nach wiederhergestelltem Kontext wieder erreichbar; bestehende Providerfehler/Zähler werden nicht zurückgesetzt.

898Root-/UItests zuletzt erfolgreich.16Chromium/WebKit-Szenarien für Vergleich/Zoom/Fokus/Undo erfolgreich; zusätzlich8Browserkonfigurationen ×25Normal-/Visualformate sichtbar/bedienbar und40fiktive lokale Punkteingabe→Speichern→Reload-Fälle erfolgreich (0,0,5,1,1,5,0.5). Browserbelege sind lokale Fixtures ohne echten Provider/Cloudspeicherung. Diese Läufe ersetzen weder eine vollständige neue CI noch den echten Stage-/Modellnachweis.

Laborabgrenzung unabhängig bestätigt: diagram/recipe/rhythm/pitch sind bestehende Lehrkräfte-Probe-/Generierungsfeedbackaufgaben (server action=score liefert Punkte, reviewer-Store speichert Lehrkrafturteile), kein vorhandener Schülerabgabe-/Wilmahost. Adapter sind als Referenz abgedeckt; es wird kein neuer Lab→Schülerabgabehost erfunden. Tatsächlicher Schülerabgabenscope ist11Normaltypen plus14Visualformate und deren freie Eingaben.

Frische Stagequellen lesend gesichert: normaler Wilma-Stand noch reviewwilmaanswers-00013-yak/Hosting2b656feaf8940a97;101Functions. Start/Submit-Archive zeigen unterschiedliche vorhandene Visual-/Mehrfeldstände. Daher wird die enge Snapshot-/Freitextänderung auf diese Quellen komponiert, statt einen alten Gesamtgrader darüberzuschreiben. Diese Komposition, Finalreview/CI und isolierte Stageabnahme sind noch offen. Keine neue Cloudmutation/Provideranfrage.

## Paket-/Reviewnachprüfung nach2af4681

Weitere enge Reviewbefunde korrigiert: Ein einzelner fehlender Originalsnapshot wird als Zeilenfehler zurückgegeben und verwirft nicht andere valide Abgaben. Die Oberfläche zeigt externe Bildbytes nicht ungeprüft als Originalabbildung; Inlinevorschauen bleiben sichtbar. Anzeigehilfen werden vor Provider/Quote entfernt, damit keine Base64-Doppelübermittlung im Text entsteht.

CI des unfertigen2af-Checkpoints fand einen echten Paketfehler: interne CJS-Abhängigkeiten des generierten Visualbundles wurden als öffentliche Dateireferenzen interpretiert. Der Generator verwendet jetzt geschlossene interne Modul-IDs; Originalquellen/Grader bleiben unverändert. Ein weiterer Browserharness musste den tatsächlich verwendeten Kontext-Helfer importieren. Beide Ursachen sind lokal behoben:22Paket-/Vertragstests sowie12zusätzliche Klassenübersicht/Benotungs-Browserszenarien grün. Letzte volle lokale Runde898Web/UI und254Server/Assessment/Pakettests grün. Kein pauschales CI-PASS behauptet; neuer exakter CI-Lauf erforderlich.

Kompositionswerkzeug tools/wilma-compose-assessment.py wendet nur den eigenen Snapshot-/Decoder-/Freitextdelta auf gesicherte vorhandene Stagearchive an, erhält alle unbeteiligten Dateien und vorhandenen Visualgrader.35tatsächliche Start/Submit/Schülerreceipt/Wilma/Bestätigen-Tests wurden gegen den komponierten tatsächlichen normalen Stage-Submit-Quellstand lokal erfolgreich ausgeführt. Weitere Varianten und eigentliche Cloud-/Modellabnahme noch offen.

## Lesbare Formate und tatsächlicher Größenablauf

Visualantworten werden mit Originalbeschriftungen (Feld, Zeile, Kategorie, Zeitpunkt, Verbindung, Koordinate) angezeigt, nicht als Roh-JSON.14Format-Anzeigeverträge geprüft; alle25Ansichten erneut in8Browserkonfigurationen samt40lokalen Punkte-Speicher-/Reloadfällen grün. Neue volle lokale Runde899Root/UI und255Server/Assessment/Paket erfolgreich.

Zusätzlicher echter lokaler Start→Submit-Größentest:50Bildaufgaben mit insgesamt2,5MBInlinequelle; alle50Aufgaben im Papier, Privatepayload unter850KB und nachSubmit unter100KB, Originalrevision bleibt erhalten, keine Pixelkopie im neuen Snapshot. Dieser Test prüft dokumentierte Speicher-/Transportgrenzen mit synthetischen Daten, keinen bezahlten Lastlauf und keine neue Geräteabnahme.

Geplanter enger echter Stage-Semantiknachweis verwendet innerhalb des bestehenden unveränderten Monatsbudgets die verlangte offene Tierfrage mit anderer richtiger und falscher Antwort sowie einen Visual-Textfeld-/Originalbildfall. Erst tatsächlichen Budgetrest/Quote prüfen, vorhandene Belege zuerst, keine echten Schülerdaten und keine Notenübernahme. Keine bisherigen bezahlten Fälle wiederholen. Neue exakte CI/Review/Stagebelege noch ausstehend.

## Sichtbarkeit bei Zoom / schmalem Fenster

Der exakte2bb-CI-Browserlauf46987944079 fand einen echten Platzverlust: defaultoffener Aufgaben-/Lösungskopf verdrängte bei590×350CSSpx die erste Antwort. Das bestehende Sichtbarkeitskriterium bleibt unverändert. Niedrige Fenster erhalten eine begrenzte, scrollbar-/tastaturlesbare zweispaltige Kontextvorschau und einen44px-Mehrknopf in der vorhandenen Navigationszeile; vollständiges Öffnen/Zurückstellen bleibt möglich, auf Handys vollständig gestapelt. Antwortschrift und Antwortfelder werden nicht verkleinert.8Chromium/WebKit-Fenster-/Zoomfälle anschließend grün, ergänzt um Expansion/Rückkehr und überlappungsfreie Navigation bei extrem schmalem Zoom. Neue volle lokale Runde900Web/UI und255Server/Assessment/Paketgrün.

Unabhängiger Ergänzungsreview fand außerdem Punkt→Komma in freien Texten des neuen Anzeigehelfers. Jetzt nur echte numerische Werte dezimalformatieren; Satzzeichen/Abkürzungen bleiben wortgetreu (Regressiontest). Kein Modell-/Cloudlauf dadurch ausgelöst.

Assurance dieses engen Kandidaten: SEC06/07/08/14 – originale Owner-/Attemptbindung, untrusted-Kontextfelder, Wert-/Formatgrenzen lokal mit Verhaltenstests geprüft; eigentlicher Stage-/Releasebeleg nochoffen. SEC15/16 – escapedText, begrenzte bestehendeBucketquellen, echte Bilddecodierung/Größenlimit und unveränderliche Medienbindung lokalgeprüft; kein pauschaler Vollscan. PRIV07/08/17 – ausschließlich fiktive neue Providerabnahme vorgesehen, Originaldaten im bestehenden geschützten Attemptpfad ohne neueCollection/Submissionskopie; bestehender Quiz-Löschpfad umfasstassessmentPrivate weiterhin, keine neueAufbewahrungs-/Schulfreigabe erfunden. PRIV12/14/15 – Typ-/Browserbelege begrenzt benannt, Unsicherheit/Freitextprüfpflicht bleibt sichtbar, Zoom/Tastatur lokalgeprüft; physischesGerät und universelleAccessibility/Modellqualität nichtbehauptet. OwnerausführungWeb/Assessment-Fachchat, unabhängigerPrüferwilma_ordering_points_review. VorStage exakteCI/Review/Archiv-/Konfigurationsbelege erneuern.

Enger letzter Anzeige-Nachfix: [Unsicherheit und Freitextprüfpflicht](UNCERTAINTY_NOTICE.md). Vorheriger32714cd-Gesamtlauf46990376054 vollständiggrün; Nachfix separat prüfen.
