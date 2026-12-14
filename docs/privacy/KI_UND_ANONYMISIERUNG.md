# GradeCrew mit externer KI, anonymem Lernfundus und anonymer Statistik

**Produktentscheidung vom 14.12.2026 · GC-LAUNCH-CONTROLS-01-PRIVACY · Konzept, keine Umsetzung oder Freigabe.**

Externe KI bleibt für Aufgaben, Assistenz, Handschrifterkennung und Vorkorrektur vorgesehen. Bestätigte Bewertungen sollen den gemeinsamen Lernfundus verbessern. Nutzungsstatistiken bleiben erhalten. Für beide langfristigen Zwecke werden ausschließlich hinreichend anonymisierte Ergebnisse angestrebt. Den manuellen Sperrentwurf [#471](https://github.com/HerrLoeffler/Hausaufgabe/pull/471) und den zugehörigen Scan-Umbau aus #472 in dieser Form nicht integrieren. Die früheren Tests belegen ausschließlich Verhalten des alten Entwurfs.

## Ein Aufsatz, drei verschiedene Zwecke

| Zweck | Erforderliche Angaben | Ergebnis und Grenze |
|---|---|---|
| Korrektur der einzelnen Arbeit | Den nötigen Ausschnitt der Seite für die Abschrift, anschließend Aufgabenstellung, Raster und notwendiger Text für die Bewertung. | Die Lehrkraft vergleicht Original und Abschrift und entscheidet über die Punkte. Die Zuordnung zum Kind bleibt im schulischen Bereich. Auch ohne Namen kann die Arbeit personenbezogen sein. |
| Verbesserung des Lernfundus | Im geschützten Bereich je Kriterium die Abweichung zwischen KI-Vorschlag und bestätigter Bewertung in eine fachliche Kategorie überführen. | Nur ausreichend breit bestätigte, verallgemeinerte Regeln und neu erfundene Beispiele in den gemeinsamen Fundus aufnehmen. Die ursprüngliche Arbeit bleibt getrennt. |
| Produktstatistik | Vordefinierte Zähler wie Seiten erfolgreich erkannt, Abschrift korrigiert, Vorschlag bestätigt, Punkte geändert oder Verarbeitung fehlgeschlagen. | Nur zusammengefasste Kennzahlen ohne Nutzerverlauf freigeben. Direkte Betriebsdaten für Rechnung, Fehler oder Rückfragen haben eigene Zwecke und Löschfristen. |

**Beispiel.** Wilma gibt für den Schluss einer Bildergeschichte 2 von 2 Punkten. Die Lehrkraft gibt 1 Punkt, weil der Konflikt ungelöst bleibt. Die Korrektur zählt im geschützten Bereich zum Muster „Schluss vorhanden, Auflösung fehlt“. Stimmen unabhängige Bewertungen bei vergleichbaren Rastern überein, entsteht ein Prüfvorschlag für genau dieses Raster. Ein neues fiktives Textpaar zeigt den Unterschied. Die Regel darf keine andere Punkteverteilung erzwingen. Der Originalsatz, das Foto und die Note des Kindes gehören nicht in die gemeinsame Sammlung.

## 1 · Weiterhin externe KI einsetzen

- **Remy, Emmi und Coco.** Bei der Aufgabenerstellung genügen oft Fach, Lernziel, Jahrgangsband, Schwierigkeit und gewünschtes Format. Bei Überarbeitung nur den ausgewählten Teil und nötigen Zusammenhang senden. Material, Chatverlauf und frühere Arbeiten nicht automatisch anhängen. Freitexte, Adressangaben und Dateinamen vor dem Versand prüfen.
- **Handschrift und Wilma.** Namensfelder und Bildränder möglichst schon auf dem Gerät entfernen, Metadaten verwerfen und persönliche Angaben im erkannten Text vor dem nächsten Dienst ersetzen. Jede Seite vor externer Erkennung gesondert beurteilen. Geschwärzte Stellen im Original für die Lehrkraft nachvollziehbar halten. Grammatik, Rechtschreibfehler und bewertungsrelevante Absätze erhalten. Bei unsicherer Erkennung oder inhaltlich wichtiger Schwärzung prüft die Lehrkraft die betroffene Stelle.
- **Anbieterwahl.** Für jeden Zweck die erlaubten Dienste, Modelle, Endpunkte, Datenarten, Verarbeitungsorte, Protokollierung, Aufbewahrung, Unterauftragnehmer und Weiterverwendung vertraglich und technisch belegen. Ersatzanbieter und Zweitprüfung brauchen denselben Nachweis. Keine unbemerkte Übertragung an einen unvereinbarten Dienst. Der Rückweg nutzt eine kurzlebige Vorgangskennung. Auch die temporäre Zuordnung bleibt geschützte Verarbeitung.
- **Zwei Prüfungen unterscheiden.** Eine Arbeit kann trotz Schwärzung erkennbar bleiben. Für solche Aufträge muss der konkrete personenbezogene Datenweg zulässig sein. Ist nur anonyme Verarbeitung erlaubt, benötigt der einzelne Auftrag dafür einen belastbaren Nachweis oder eine alternative Verarbeitung. Ein EU-Endpunkt und die Option `store:false` allein belegen keine vollständige Löschung. Der gemeinsame Fundus ist unabhängig vom Modelltraining eines Anbieters.

## 2 · Aus bestätigten Bewertungen lernen

Im [geprüften Fundus](https://github.com/HerrLoeffler/Hausaufgabe/blob/e82f8a3c23c316cede1149f34721badd7a1b1132/functions/lib/wilma/fundus.mjs) stehen unter anderem Test-, Fragen- und Abgabe-ID. Der Eintrag ist im Ursprungskontext überprüfbar. Diesen Abgleich als eigenen, befristeten schulischen Vorgang behandeln. Für den anonymen Bestand ist eine getrennte Ableitung nötig.

1. Erst eine bestätigte Lehrkraftentscheidung zählt. Rücknahmen und Änderungen vor der Zusammenfassung verrechnen. Pro Arbeit und Kriterium nur einmal zählen. Die Herkunft bis dahin geschützt und mit Löschfrist halten.
2. Aufgabe und Raster in eine standardisierte Kategorie überführen. Nur Kategorien wie Kriterium, Fehlertyp, Richtung der Korrektur und grobe Punktstufe weiterverarbeiten. Keine Originaltexte, Bilder, Einzelnotenfolgen, eindeutigen Rasterkennungen, Antwort-Hashes oder Verweise auf einzelne Abgaben übernehmen.
3. Über mehrere ausreichend große, unabhängige Gruppen verdichten. Eine einzige Klasse, Lehrkraft oder Schule darf das Ergebnis nicht dominieren. Bei kleinen Gruppen, seltenen Kombinationen oder widersprüchlichen Bewertungen keine gemeinsame Regel veröffentlichen. Solche Fälle können bis zum festgelegten Zweckende im geschützten Bereich zur späteren Verdichtung beitragen.
4. Vor Freigabe prüfen, ob eine Person herausgegriffen, mit anderen Quellen verknüpft oder eine persönliche Eigenschaft erschlossen werden kann. Wiederholte Veröffentlichungen und Vergleiche benachbarter Zeitfenster einbeziehen. Gruppengröße allein genügt nicht. Bei möglicher Rückführbarkeit bleibt das Ergebnis geschützt.
5. Regelentwürfe mit unabhängigen fachlichen Prüfungen und neuen Gegenbeispielen abnehmen. Auf getrennten Fällen prüfen, ob Fehlbewertungen sinken. Versionen und Rücknahme einer unbrauchbaren Regel vorsehen. Nach echter Anonymisierung darf keine Zuordnungstabelle zur Arbeit zurückbleiben. Spätere Änderungen qualifizieren die allgemeine Regel neu.

## 3 · Welche Zahlen die Firmenzentrale zeigen kann

| Kennzahl | Berechnung aus freigegebenen Summen |
|---|---|
| Anteil unverändert übernommener Vorschläge | Unverändert bestätigte Vorschläge geteilt durch alle abschließend geprüften Vorschläge. Offene Fälle separat ausweisen. |
| Abweichung der KI je Kriterium | Zu hoch und zu niedrig vorgeschlagene Punkte getrennt als Häufigkeiten ausweisen. |
| Nutzen des Fundus | Bestätigte passende Fundusvorschläge ohne neuen Modellaufruf pro abschließend geprüftem Fall. Kostenersparnis nur als Modellrechnung kennzeichnen. |
| Scanqualität | Seiten mit bestätigter Korrektur der Abschrift pro geprüfter Seite. Echte Erkennungsgenauigkeit braucht separate Referenztexte. |
| Betrieb | Anzahl erstellter Tests und Abgaben, Fehlerquote und grobe Laufzeitbereiche. Aktive Personen lassen sich aus anonymen Ereigniszählern allein nicht zuverlässig zählen. |

Die [Crew-Metriken](https://github.com/HerrLoeffler/Hausaufgabe/blob/e82f8a3c23c316cede1149f34721badd7a1b1132/functions/lib/crew-telemetry.js) nutzen einen Nutzerhash, der [PostHog-Entwurf](https://github.com/HerrLoeffler/Hausaufgabe/blob/e82f8a3c23c316cede1149f34721badd7a1b1132/functions/lib/posthog-telemetry.js) eine Tageskennung. Im Zielbild zählt GradeCrew serverseitig möglichst direkt beim Vorgang. Nur freigegebene Summen verlassen den geschützten Bereich. Keine individuellen Trackingkennungen, Rohtexte, IP-Adressen, genauen Zeitpunkte oder Sitzungsaufzeichnungen im Statistikbestand. Netzwerk- und Plattformprotokolle separat prüfen. Feste Zeitfenster, begrenzte Filter, Unterdrückung kleiner Gruppen und ergänzender Summen verhindern Rückrechnung. Für häufige Abfragen zusätzlich statistische Schutzverfahren prüfen.

## 4 · Vier konkrete Arbeitspakete vor dem Schulbetrieb

| Wer | Was ausarbeiten | Woran die Abnahme erkennbar ist |
|---|---|---|
| Schulleitung, Datenschutzbeauftragte und Betreiber | Zweck und Rechtsgrundlage für Prüfung, KI-Verarbeitung, Ableitung des Fundus und Statistik jeweils bestimmen. Eigene Produktverbesserung gesondert einordnen. Verantwortliche, Auftragsverarbeiter, gegebenenfalls weitere Rollen, AV-Verträge nach Art. 28, technische Maßnahmen, Unterauftragnehmer, Drittlandgrundlagen und transparente Informationen je Zweck festhalten. | Die Schule erhält eine nachvollziehbare Entscheidungsvorlage und führt den konkreten Dienst für den zugelassenen Umfang ein. Die Befugnis zur Anonymisierung wird vor Verarbeitung geklärt. |
| Betrieb und Schule | Vorhandene Bestände in Test- und Echtumgebung anhand von Metadaten abgleichen. Je Bestand Zweck, Fristbeginn, Speicherort, Zugriff, Empfänger, Rückgabe, Sperrgrund und Löschbeleg definieren. Später zuerst eine Vorschau ohne Löschung testen. | Schulisches Original, App-Kopie, Offline-Entwurf, Foto, Abschrift, Bewertungsbeleg, Adresszuordnung, Anbieterprotokoll und Backup werden getrennt nachgewiesen. Wiederherstellung reaktiviert keine gelöschten Arbeitskopien. |
| Verantwortliche Stelle mit Datenschutzbeauftragten | DSFA für den vollständigen Ablauf vorbereiten. Erforderlichkeit, Alternativen, Auswirkungen auf Kinder, identifizierbare Aufsätze, Fehlkorrekturen, Zugriffe auf geteilten Geräten, Rückschlüsse aus den Aggregaten und verbleibende Risiken beurteilen. KI-Verordnung zur Bewertung von Lernleistungen separat einordnen. | Dokumentierte Entscheidung und bei voraussichtlich hohem Risiko abgeschlossene DSFA vor Verarbeitung. Bei verbleibendem hohem Risiko vorherige Konsultation prüfen. Lehrkraft kann die Bewertung erklären, ändern und berichtigen. |
| Technik und Betreiber | Pro Firebase-Projekt Hosting, Authentication, Firestore, Storage, Functions, Warteschlangen, Protokolle, Support, Sicherungen und externe Ziele in einer Datenflussliste erfassen. Behauptete Regionen mit tatsächlichen Einstellungen und Verträgen abgleichen. | Für jeden Weg gibt es Datenfelder, Empfänger, Land, Zweck, Aufbewahrung, Löschweg und überprüfbaren Beleg. Für Firebase Authentication US-Verarbeitung gesondert beurteilen. Bei einer EU-Vorgabe alternative Anmeldung prüfen. |

**Fristen in Bayern.** Bei schriftlichen Leistungsnachweisen grundsätzlich zwei Jahre ab Ablauf des Schuljahres der Anfertigung nach § 40 BaySchO, Ausnahmen und Aufbewahrung im Einzelfall prüfen. Für Kopien, KI-Aufträge und Betriebsdaten jeweils eigenständige Erforderlichkeit bestimmen. Eine erfolgreiche schulische Übernahme muss vor dem Entfernen benötigter Kopien feststehen.

## 5 · Erste Feld- und Empfängermatrix mit fiktiven Fällen

Die Fristen sind Vorschläge zur Prüfung. Sie sind keine zugesagten Löschfristen eines Anbieters.

| Fall und Empfänger | Eingabe und Ergebnis | Grenze und Dauer |
|---|---|---|
| Aufsatz · Gerät und schulischer Speicher | Drei Seiten, Reihenfolge, Prüfungszuordnung und Original. Vorschau ohne Namenszeile, Seitenrand und Bildmetadaten für die OCR. | Original von der Arbeitskopie trennen. Lokale Kopie erst nach bestätigter Übertragung und sicherer Wiederaufnahme entfernen. Original nach schulischer Aufbewahrungsvorgabe. |
| Aufsatz · freigegebener OCR-Dienst | Je nötiger Ausschnitt, Sprache und einmalige Seitenkennung. Ausgabe mit unveränderter Schreibweise, Absätzen und unsicheren Stellen. | Keine Klassenliste, kein Profil, keine Gesamtnote. Auch ein handschriftlicher Satz kann identifizieren. Namen im Fließtext können schon beim OCR-Dienst sichtbar sein. Bei ungeklärtem Datenweg eine lokale Texterkennung einsetzen, vor Ort schwärzen oder einen für diese Daten zugelassenen Dienst wählen. Transportkopie nach bestätigter Übernahme entfernen. |
| Aufsatz · freigegebener Bewertungsdienst | Aufgabenstellung, Raster und bereinigte Abschrift. Aus „Lena färt nach Hause“ wird „[Person] färt nach Hause“. Bei relevantem Namen nur durch die Lehrkraft am Original bewerten. | Schreibfehler erhalten. Originalbild nur bei eigenständig freigegebenem Bedarf. Zuordnung zum Kind verbleibt in GradeCrew. Dienstseitige Speicherung, Protokolle und Löschung vorab belegen. |
| Prozentaufgabe · schulische Auswertung oder freigegebene KI | „15 % von 80 €“ mit Rechenweg „80 : 100 = 0,8, dann 0,8 × 15 = 10“. Der Ansatz ist korrekt, die Multiplikation falsch. Eindeutige Zahlen lokal prüfen, offene Begründungen bei Bedarf per KI. | Für die KI genügen Rechenweg, Aufgabe und Teilpunkteraster. Nur die Lehrkraft bestätigt endgültig. Nachweis der Einzelentscheidung mit der Arbeit verwalten. |
| Beide Fälle · gemeinsamer Fundus | Viele bestätigte Einzelentscheidungen ergeben eine Regel für vergleichbare Raster. Bei einem Zweipunkteraster mit je einem Punkt für Ansatz und Ergebnis bleibt der Ansatzpunkt bei einem reinen Rechenfehler erhalten. | Erst nach Anonymitäts- und Fachprüfung übernehmen. Kein einzelner Rechenweg oder Originalsatz im gemeinsamen Bestand. Überprüfbare Regelversionen nach fachlicher Gültigkeit pflegen. |
| Beide Fälle · Firmenzentrale | Summen über geprüfte Seiten, geänderte Punkte und bestätigte Vorschläge. | Bei kleinen Gruppen Zeitraum vergrößern oder Werte unterdrücken. Nie einzelne Aktivitäten anhand von Uhrzeit und Testcode rekonstruierbar machen. |

**Abnahmefragen für eine spätere Umsetzung.** Bleibt der Schreibfehler erhalten? Zählt eine später geänderte Bewertung nur einmal? Kann der externe Dienst den Auftrag mit einem früheren Kind verknüpfen? Lässt sich aus zwei Statistikansichten die Einzelentscheidung ableiten? Was geschieht bei Dienstwechsel oder ausstehender Löschung? Diese Fragen mit fiktiven Datensätzen getrennt prüfen.

## 6 · Aufwand und Reihenfolge für eine Pilotschule

Arbeitsannahmen für einen ersten Betrieb in Bayern. Geplant sind dieselbe Produktversion für mehrere Schulen und je Schule ein eigener Satz an Freigaben, Empfängern und Fristen. Die Aufwandsspannen dienen der Planung. Es liegt kein Angebot vor.

| Reihenfolge | Aufwand im Team | Externe Rechtsprüfung | Ergebnis für die Entscheidung |
|---|---:|---:|---|
| 1 · Firebase und KI | 24–40 h | 2–4 h | Für die beiden fiktiven Fälle aus Abschnitt 5 je Dienst den realen Empfänger, die Einstellungen, Regionen, Vertragsbedingungen, Löschwege und Kosten pro Vorgang dokumentieren. Gesonderte Liste bestehender Testbestände mit Entscheidung zu Rückgabe, Sicherung oder Löschung. |
| 2 · Schulfreigabe und AVV | 12–20 h | 3–6 h | Versioniertes Grundpaket mit vertraglichen Anlagen, Maßnahmen, Dienstleisterliste, Hinweisen für Familien und Änderungsverlauf. Im Schulanhang Verantwortliche, zugelassene Funktionen, Fristen, Ansprechpartner und Entscheidung dokumentieren. |
| 3 · DSFA und KI-Verordnung | 16–24 h | 3–6 h | Vorbefüllte Risikobeurteilung mit Prüfbelegen und offenen schulischen Entscheidungen. Für Wilma Zweck und tatsächlichen Einfluss auf Punkte und Noten gesondert beurteilen. |
| 4 · Löschautomatik | 40–68 h | in 1–3 | Vorschau, überprüfbarer Export, Ausnahmen, automatischer Löschlauf, Fehlermeldungen, Wiederholung, Abschlusskontrolle und Wiederherstellungstest. |
| Querschnitt · Lernfundus und Statistik | 36–60 h | in 1–3 | Ableitung und Prüfung allgemeiner Bewertungsmuster sowie anonymer Zähler. Einzeldaten, Rohtexte und Verknüpfungen bleiben aus dem gemeinsamen Bestand heraus. |
| Gesamt | 128–212 h | 8–16 h | Zusätzlich 8–16 Stunden unabhängige technische Prüfung einplanen. |

**Erste Entscheidung.** Anhand der Datenwege und konkreten Vertragsunterlagen zunächst drei bis fünf der kalkulierten Rechtsstunden für Rollen, Zulässigkeit der Ableitung anonymer Muster, Übermittlungen und Wilmas Einordnung einsetzen. Größere Migrationen, ein etwaiges vollständiges Konformitätsverfahren nach der KI-Verordnung und die Arbeitszeit der Schule sind gesondert zu kalkulieren.

**Firebase gezielt beurteilen.** Bei einer Schule mit reiner EU-Vorgabe zuerst den Anmeldeweg beurteilen. Falls nötig eine zulässige alternative Anmeldung samt Prüfung aller nachfolgenden Identitätsdienste kalkulieren. Vor einem Wechsel der Datenbank den Grund je Dienst belegen. [Firestore-TTL](https://firebase.google.com/docs/firestore/ttl) entfernt keine Unterkollektionen. Dateien, Unterkollektionen, Protokolle und Sicherungen haben eigene Löschwege. Eine fiktive Arbeit mit abgelaufener Frist muss verschwinden, eine gesperrte erhalten bleiben. Nach einer Rücksicherung dieselben Bedingungen erneut prüfen.

**Kosten und Qualität.** Mit derselben Serie erfundener Arbeiten Zeitbedarf und abgerechneten Verbrauch je Modell, OCR-Seiten, Wiederholungen, Speicher, Serveraufrufe und Betreuung getrennt erfassen. Bei 0, 20 und 100 Prozent Zweitprüfung den zusätzlichen Aufwand mit vermiedenen Fehlbewertungen vergleichen. Aufsätze und kurze Rechenaufgaben getrennt auswerten. Kosten pro Schule und pro Abgabe neben den gemeinsamen Betriebskosten ausweisen. Keine Produktentscheidung allein aus Listenpreisen ableiten.

Weitere Prüfhilfen sind die [bayerischen DSFA-Unterlagen](https://www.datenschutz-bayern.de/nav/1801.html), die [Vertragsklauseln für die Auftragsverarbeitung](https://eur-lex.europa.eu/eli/dec_impl/2021/915/oj/deu) und die [KI-Verordnung, Art. 6 und Anhang III Nr. 3](https://eur-lex.europa.eu/eli/reg/2024/1689/oj/deu).

## Quellen und Grenzen

- [DSGVO, insbesondere Erwägungsgrund 26 und Art. 5, 6, 25, 28, 35–36, 44 ff.](https://eur-lex.europa.eu/eli/reg/2016/679/oj/deu) und [Europäischer Datenschutzausschuss zur Anonymisierung](https://www.edpb.europa.eu/topics/ai-and-technology/anonymisation-pseudonymisation_en).
- [BaySchO § 40](https://www.gesetze-bayern.de/Content/Document/BaySchO2016-40), [digitale Leistungsnachweise in Bayern](https://www.km.bayern.de/gestalten/digitalisierung/durchfuehrung-und-speicherung-von-digitalen-leistungsnachweisen) und [KI-Leitfaden](https://www.km.bayern.de/download/4-25-11/Handlungsleitfaden-KI-in-der-p%C3%A4dagogischen-Praxis-%28Stand-28.11.2025%29.pdf).
- [Firebase-Datenverarbeitung](https://firebase.google.com/support/privacy) und [OpenAI-Datenkontrollen](https://developers.openai.com/api/docs/guides/your-data). Keine Prüfung konkreter Verträge, Kontoeinstellungen, Live-Daten oder tatsächlicher Anonymität in diesem Planungsschritt.
