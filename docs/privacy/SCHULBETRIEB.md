# GradeCrew im Schulbetrieb · Entscheidungsblatt Bayern

> **Überholter Entwurf vom 14.12.2026.** Die nachfolgende manuelle Variante und die darin enthaltenen Ausschlüsse entsprechen nicht der Produktentscheidung. Nicht ausrollen oder als Schulunterlage verwenden. Maßgeblich für die weitere Planung ist [Externe KI, anonymer Lernfundus und anonyme Statistik](KI_UND_ANONYMISIERUNG.md).

**14. Dezember 2026 · Für echte Schülerarbeiten ist die Freigabe offen.** Die technische Erprobung ist mit erfundenen Testdaten möglich. Die Änderungen sind Entwürfe. Der veröffentlichte Dienst, seine Verträge und die bisher gespeicherten Daten bleiben unverändert.

[Arbeitsunterlagen für Schule und Betrieb](SCHULUNTERLAGEN.md) · [Functions-Entwurf #471](https://github.com/HerrLoeffler/Hausaufgabe/pull/471) · [Übergabe](../../workstreams/privacy-controls-integration-20261010.md) · [Vorprüfung #366](https://github.com/HerrLoeffler/Hausaufgabe/pull/366)

## Was zuerst zu klären ist

1. **Bestehende Testbestände abgrenzen.** Der Betreiber prüft mit der zuständigen Stelle, ob echte oder rückbeziehbare Arbeiten auf der Testplattform liegen. Zunächst nur Projekt, Zeitfenster, Anzahl, Speicherorte, Empfänger und bestehende Verarbeitungsbelege verwenden. Keine neuen Modellläufe oder Wiederholungen. Pseudonyme, Handschrift und freie Erzählungen können eine Zuordnung ermöglichen. Die Schule entscheidet über Einschränkung, Sicherung, Rückgabe und zulässige Löschung. Keine Prüfdaten oder Kennungen in öffentliche Tickets kopieren.
2. **Etwaigen Vorfall gesondert beurteilen.** Bei Anzeichen unbefugter Offenlegung oder unbefugten Zugriffs sofort den Verantwortlichen einbeziehen, Umfang und Zeitpunkt der Kenntnis festhalten und weitere Offenlegung unterbinden. Ob eine Datenschutzverletzung vorliegt, ist offen. Der Auftragsverarbeiter meldet dem Verantwortlichen unverzüglich. Dieser bewertet bei einer Verletzung das Risiko, dokumentiert die Entscheidung und meldet erforderlichenfalls unverzüglich, möglichst binnen 72 Stunden nach Kenntnis an die Aufsicht. Bei voraussichtlich hohem Risiko zusätzlich Art. 34 prüfen. Keine eigenmächtige Benachrichtigung ohne geklärte Zuständigkeit.
3. **Schulischen Einsatz festlegen.** Die Schule entscheidet über konkretes Verfahren, Rechtsgrundlage, Einführung, Speicherbereiche, Berechtigte, Archiv, Löschfristen und Datenschutz-Folgenabschätzung. Ein Testcode oder ein Klick zur Texterkennung belegt diese Voraussetzungen nicht. Für die Kombination aus Kindern, Leistungsbewertung, Volltext, Aufnahmen und neuer Technik empfiehlt sich vor dem Pilot eine vollständige Folgenabschätzung. Beide Varianten mit und ohne KI getrennt bewerten.
4. **Technische Abnahme isolieren.** Nur eine leere, getrennte Testumgebung verwenden. Keine parallelen Prüfungen, alten Warteschlangen, offenen OCR-Aufträge, unklaren Kostenreservierungen oder nutzenden Geräte beim Wechsel. Der bestehende Testdienst ist keine dedizierte Schulinstanz.

## Datenwege und Grenzen

| Verarbeitung | Was der Entwurf verändert | Welcher Nachweis noch fehlt |
|---|---|---|
| Anmeldung, Lehrkraftkonto, Tests | Firebase bleibt eingebunden. Der Schulmodus ändert keine Identitäten. | Vertragsparteien, tatsächliche Regionen pro Dienst, Protokolle, Supportzugriffe, Unterauftragnehmer und Rechtsgrundlage jedes Drittlandtransfers prüfen. |
| Teilnahme, Abgabe, Note | Originalaufgabe und manuelle Bewertung bleiben möglich. Entscheidung und Korrekturverlauf werden weiter verarbeitet. | Eindeutige schulische Zuordnung, beschränkte Einsicht, Originaltreue, Wiederherstellung, wirksamer Nutzerwechsel bei geteilten Geräten. Der [bekannte Schulrechner-Fall](https://github.com/HerrLoeffler/Hausaufgabe/commit/4e09043cecda5003986c6db71d16b0b2f3447b30) bleibt ein eigener Freigabepunkt. |
| Wilma | Keine neue externe Vorkorrektur. Keine neuen Einträge aus Entscheidungen im Antwortfundus. Automatische Abfragen, auch Cache-Anfragen, werden abgelehnt. | Vorhandene Belege, Fundus, Kopien und ältere Builds bleiben. Lehrkraftablauf ohne automatische Abrufe am Gerät prüfen. |
| Seitenfoto / PDF | Im separaten manuellen Scanentwurf wird eine neue Seite zur manuellen Abschrift markiert. Der Erkennungsdienst enthält keinen KI-Aufruf. | Das Original kann weiterhin in Firebase gespeichert werden. PDF, Bildmetadaten, lokale Dateien, Backups, alle Abruf- und Löschwege und tatsächliche Rollen prüfen. Nur Ansicht unterstützt keine neue manuelle Abschrift. |
| Remy, Emmi, Coco, Medien | Die erfassten Erstellungs-, Chat-, Bild-, Tonausgabe- und Materialwege sind im Schulprofil gesperrt. Coco kann bestehende Erinnerungen lesen und zurücksetzen. | Frühere Uploads und clientseitige Übertragungen an Firebase sind möglich. Eine künftige freigegebene Aufgabenerstellung braucht einen eigenen minimierten Eingabevertrag und eine neue Prüfung. |
| Nutzungsstatistik, Feedback | Keine neuen Crew-Metriken aus dem geprüften Modul und kein zugehöriger PostHog-Export. | Browser, Systemprotokolle, Fehlermeldungen, Feedbackbilder und andere Statistikdienste getrennt erfassen. Vorhandene Einträge bleiben. |
| Weitere Oberflächen | Kein Eingriff in native Apps, Spiele, externe OCR-Vergleiche, alternative KI-Router oder lokale Übungswerkzeuge. | Vor Einbezug jeweils Datenfluss und Vertrag prüfen. Besondere Beachtung für [#466](https://github.com/HerrLoeffler/Hausaufgabe/pull/466), [#468](https://github.com/HerrLoeffler/Hausaufgabe/pull/468) und [#470](https://github.com/HerrLoeffler/Hausaufgabe/pull/470). |

## Einbau und Rückweg für die Technik

**Öffentliche Functions.** [7d1b3131](https://github.com/HerrLoeffler/Hausaufgabe/commit/7d1b3131382f604ce7c17110e8eceaa06a76b54e) basiert auf der [belegten Wilma-Stufe](../evidence/wilma-all-types-20261202/REPORT.md). Ohne Konfiguration ist das Schulprofil aktiv. Nur der exakte Serverwert `GRADECREW_DATA_MODE=synthetic-lab` zusammen mit passender Projektidentität von gradecrew-staging-2026 kann die alten Laborwege aktivieren. Dieser Schalter prüft den Dateninhalt nicht. Keinesfalls für gemischte Datenbestände setzen. Er ist pro Dienst zu prüfen. Das Profil gilt für die gesamte jeweilige Funktionsversion. Bei Übernahme ohne Konfiguration entfällt die bisherige KI auch für Lehrkräfte. Ein schon eingereihter Auftrag würde als fehlgeschlagen abgeschlossen. Deshalb Warteschlangen und offene Vorgänge vor jeder Umstellung abgleichen.

**Private Dezemberstände.** Der [lokale Generator](../../tools/school-privacy/assemble.mjs) erzeugt für zwei durch Prüfsummen gebundene Quellkombinationen je drei separate Dateien. Er wird mit privaten Quellverzeichnissen ausgeführt. Er berührt keine Cloud. Die Eingänge sind in folgender Reihenfolge anzugeben.

| Kombination | Scan | OCR | Wilma |
|---|---|---|---|
| Ausgangsstand | wilma-student-scan-20261214/baseline/scan | wilma-student-scan-20261214/baseline/ocr | wilma-student-scan-20261214/baseline/current/reviewWilmaAnswers |
| Folgeentwurf | wilma-handwriting-manual-state-20261214/tests/scan | wilma-handwriting-manual-state-20261214/tests/ocr | wilma-student-scan-20261214/candidate/wilma-source |

Die Pfade beziehen sich auf den privaten Arbeitsbereich unter `artifacts/`. Nur vertrauenswürdige lokale Testkopien verwenden. Beispiele mit gesetzten lokalen Pfadvariablen folgen.

```bash
SCHOOL_TEST_MODULES="$MODULES" bash tools/school-privacy/verify-local.sh "$SCAN" "$OCR" "$WILMA"
node tools/school-privacy/assemble.mjs "$SCAN" "$OCR" "$WILMA" "$NEW_PRIVATE_DIRECTORY"
```

Der zweite Befehl erzeugt ausschließlich private Änderungen mit Prüfsummen. Kein vollständiges Deploypaket. Keine Dateien daraus in das öffentliche Repository aufnehmen. Der private Wilma-Eingriff ersetzt ausschließlich die Runtime der gebundenen Fassung, unterbindet dort auch geteilte Kriterien und Lernhinweise und ist unabhängig vom Laborschalter. Die öffentliche Wilma-Runtime darf diese neuere Fassung nicht überschreiben. Andere private KI-Dienste sind hier nicht umgestellt. Der OCR-Trigger tut in dieser Variante nichts. Er bearbeitet daher auch keine alten Aufträge. Der bestehende Löschhandler bleibt unverändert. Alte Fälle in Bearbeitung, Altgeräte und Warteschlangen vorher einzeln abgleichen.

**Abnahme.** Quelle jeder tatsächlich installierten Funktion, Region, Konfiguration, Warteschlange und Rückweg getrennt festhalten. Exakte CI und unabhängige Prüfung einholen. Danach in einer isolierten Testinstanz mit fiktiven Arbeiten Aufnahme, Mehrseitenfolge, manuelle Abschrift, Originalvergleich, Bewertung, Neuladen, Kontowechsel, Export, Widerspruch und Löschlauf einschließlich abgebrochener Übertragung prüfen. Ausgehende Modellaufrufe und neue Statistikereignisse müssen in allen getesteten Fällen null bleiben. Fehlermeldungen und Bildschirmtexte auf den manuellen Ablauf abstimmen. Bei Abweichung Zugang zur Erprobung schließen und die geprüfte Vorversion nur ohne echte Daten wiederherstellen. Kein automatischer Rückfall auf externe KI.

## Maßgebliche Quellen

- [DSGVO](https://eur-lex.europa.eu/legal-content/DE/TXT/PDF/?uri=CELEX%3A32016R0679), insbesondere Art. 5, 6, 12–22, 24–25, 28, 30, 32–36 und 44 ff.
- [Art. 85 BayEUG](https://www.gesetze-bayern.de/Content/Document/BayEUG-85), BaySchO [§ 37](https://www.gesetze-bayern.de/Content/Document/BaySchO2016-37), [§ 38](https://www.gesetze-bayern.de/Content/Document/BaySchO2016-38), [§ 40](https://www.gesetze-bayern.de/Content/Document/BaySchO2016-40), [§ 46](https://www.gesetze-bayern.de/Content/Document/BaySchO2016-46) und [Anlage 1](https://www.gesetze-bayern.de/Content/Document/BaySchO2016-ANL_1). Zuordnung zum konkreten Verfahren bleibt schulisch zu klären.
- [Bayerisches Kultusministerium zu digitalen Leistungsnachweisen](https://www.km.bayern.de/gestalten/digitalisierung/durchfuehrung-und-speicherung-von-digitalen-leistungsnachweisen) und [Leitfaden KI in der pädagogischen Praxis](https://www.km.bayern.de/download/4-25-11/Handlungsleitfaden-KI-in-der-p%C3%A4dagogischen-Praxis-%28Stand-28.11.2025%29.pdf).
- [Firebase-Datenschutz](https://firebase.google.com/support/privacy) und [OpenAI-Datenkontrollen](https://developers.openai.com/api/docs/guides/your-data). Anbieterangaben ersetzen keine Konto- oder Vertragsprüfung. Auch store=false allein schließt Sicherheitsprotokolle nicht aus.
