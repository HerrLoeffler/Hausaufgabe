# GradeCrew · Aufgabenfundus, Remy und Wilma auf Staging

GC-AI-ROUTING-02 · GC-PEDAGOGY-KB-01 · 14. Dezember 2026  
Arbeitsplan und Abnahmevertrag zu #468 und #469. Umsetzung und Belege werden getrennt geführt. Entscheidungen in diesem Plan sind Ziele, keine Deploybestätigung.

## 1. Was die Lehrkraft am Ende erleben soll

1. Lehrkraft bestellt in Remy eine Probe und wählt Fach, Jahrgang, Stoff und Umfang. Ein Modellname muss nie ausgewählt werden.
2. GradeCrew prüft die Anforderungen. Kann eine lokale Vorlage den vollständigen Auftrag erfüllen, wird sie bevorzugt. Eine bloße Ähnlichkeit im Titel reicht nicht. Medien, Ausgangsmaterial, individuelle Vorgaben und Testvarianten bleiben verbindlich.
3. Der Server sichert einen privaten Entwurf, bevor ein externer Dienst gebraucht wird. Die Lehrkraft erhält nach Möglichkeit alle Aufgaben samt Punkten und überprüfbaren Lösungen. Sie erkennt, welche Stellen noch offen sind.
4. Eine ausdrückliche Ablehnung wirkt für diese Lehrkraft beim nächsten Auftrag auch nach erneuter Anmeldung. Eine Zustimmung ist ein positives Signal. Bloße Verwendung sagt etwas über Nachfrage, nicht über fachliche Richtigkeit.
5. Bei Freitexten zeigt Wilma pro Kriterium beide Vorschläge mit überprüfbaren Textstellen oder einen nachvollziehbaren Prüfhinweis. Die Lehrkraft bleibt für die endgültige Entscheidung zuständig.

## 2. Umfang und Grenzen der ersten Auslieferung

Die erste vollständige Teststrecke ist Mathematik 7, Prozentrechnung, 6 Zahlenaufgaben für 15 Punkte. Sechs Lernziele sind Anteil, Grundwert, Prozentsatz, Rabatt, Erhöhung und Brutto. Jede Position hat eine eigene Reserve. Ein Testauftrag mit einem anderen Lernziel darf niemals durch diesen Test ersetzt werden. Außerhalb des nachweislich beherrschten Profils bleibt der bestehende Remy-Weg erhalten. Ein allgemein einsetzbarer Generator für beliebige Texte und Materialien ist ein eigener Ausbau.

Wilma erhält eine zweite, getrennt geprüfte Perspektive zunächst an fiktiven Aufsätzen. Keine Wiederholung der früheren vier abgerechneten Jobs. Kein Modell erhält Schülerdaten aufgrund dieses Arbeitsplans. Eine ungeprüfte Abschrift, unleserliche Stellen und nur am Original erkennbare Kriterien bleiben der Lehrkraft vorbehalten.

## 3. Ausgangslage vor dem ersten Codewechsel

- Koordination main 4e09043c, Development Status 49306028392 / Job 151710595731. #468 basiert auf dem Gateway ad621a31. #469 führt die Übergabe. #25 und #26 bleiben getrennt. Der frühere Projektstatus ist keine aktuelle Deployquelle.
- Der Integrationsbranch 5e45e9df ist älter als die vorliegenden Dienstpakete. Der vorhandene Functions-Workflow verlangt den aktuellen Integrationsstand und akzeptiert keinen frei gewählten Einzelworker aus dem Labor. Vor jedem Release die Quelle des tatsächlichen Staging-Dienstes neu feststellen.
- Lokale Remy-Quelle ist der selektive Kandidat mit ZIP-SHA256 70f529c82d38f3055dbb39cd40e8680cab8bc1cf6e9532b1716fb1defdff554e. Wilmas Kriterienvertrag stammt aus dem isolierten assessment-lab vom 14.12. Keine Gleichheit mit laufenden Diensten unterstellen.
- Produktionsprojekt bleibt unangetastet. Änderungen auf eigenem Branch, keine gemeinsamen Pakete überschreiben. Keine Änderungen an Abgabe, Zugriffsregeln, Quoten oder Zahlungslogik.

## 4. Qualitätsziel operationalisieren

| Messung | Definition | Entscheidung |
|---|---|---|
| Fachlich akzeptiert | Ohne fachliche Überarbeitung eindeutig lösbar, richtige Lösung, zulässige Angaben, Jahrgang und Lernziel passend | Mindestens 90 % als Einstieg für die Fachprüfung, Verbesserung Richtung 95 und 99 % |
| Kritische Fehler | Falsche Lösung, verratene Lösung, falsche Bepunktung, falsche Textbindung, unzulässige Übertragung | Betroffene Version sperren, auch bei guter Durchschnittsquote |
| Verfügbarkeit | Anteil der Aufträge mit wieder ladbarem Entwurf, getrennt vom Anteil vollständiger Tests | Kein Verlust bereits erzeugter Aufgaben wegen einer externen Störung |
| Vollständigkeit | Anzahl, Lernziele, Medien, Summe und Hinweise stimmen | Offene Lücken zählen nicht als vollständiger Test |
| Wilma | Abweichung zur unabhängigen Lehrerbewertung, falsche Nullpunkte, fehlende Belege und übersehene Streitfälle je Kriterium | Keine automatische Note, keine Zusammenführung durch Mittelwert |
| Wirtschaftlichkeit | Belastete Kosten einschließlich Fehlversuchen pro brauchbarer Aufgabe und Nacharbeit je Probe | Erst nach bestandenem Fachvergleich optimieren |

Eine Aufgabe zählt pro unabhängiger Referenz genau einmal. Doppelte Nutzung, dieselbe Aufgabe mit minimal abweichenden Zahlen und wiederholte Modellläufe sind keine zusätzlichen unabhängigen Belege. Entwicklungssatz, Kalibrierung und zurückgehaltener Auswertungssatz bleiben getrennt. Die Bewertung erfolgt ohne sichtbare Modellnamen, im Zweifel durch zwei Fachpersonen mit dokumentierter Klärung. Pro Profil vorab Zahl der Vergleiche, Stichprobenumfang und Stoppregel festlegen. Bei einem einzelnen vorab festgelegten Vergleich genügen 29 von 29 bestandene unabhängige Fälle für eine einseitige 95-%-Untergrenze von über 90 %. Für 99 % wären es 299 von 299. Mehrere Profile brauchen eine gemeinsame Fehlerkontrolle. Diese Rechnung ist keine automatische Freigabe. Zusätzlich alle endlichen Rezeptkombinationen deterministisch prüfen, dann ganze Proben auf Dopplungen, Zeit, Lösungsverrat und Schwierigkeit prüfen.

## 5. Dauerhafter Fundus

### 5.1 Herkunft und Bindung

Rezepte, Textbausteine, Zahlenräume, Erzeugungsregeln, korrekte Lösungen, Gültigkeitsbereich und Versionskennung werden getrennt von bloßer Beliebtheit behandelt. Nur eigene oder ausdrücklich freigegebene Inhalte übernehmen. Keine Schülertexte, hochgeladenen Buchseiten, internen Kommentare oder Musterlösungen in den gemeinsamen Fundus kopieren. Die Version an Format, Lernziel, Sprache und Validator binden.

### 5.2 Lehrkraft und Rückmeldung

Den vorhandenen Feedbackpfad beibehalten. Die Zuordnung zu den Aufgaben entsteht serverseitig aus der erzeugten Frage und ihrer Version. Test, Aufgabe, Eigentümer, gespeicherter Inhalt und Rückmeldung müssen zusammenpassen. Eine Änderung am Aufgabentext macht die alte Zuordnung unbrauchbar. Doppelte Ereignisse dürfen die Statistik nicht erhöhen. Eine spätere Korrektur ersetzt für dieselbe Frage das alte Urteil. Zurückgewiesene Fehlalarme nicht als Ablehnung verwenden. Unbekannte Formate führen zu keiner Übernahme.

Persönliche Präferenzen von globaler Fachfreigabe trennen. Die eigene Ablehnung verhindert im unterstützten Bereich die Wiederholung der betroffenen Vorlage. Eine positive Rückmeldung kann die Rangfolge beeinflussen, aber keine Sperre oder Regel aufheben. Eine globale Veröffentlichung verlangt zusätzlich Rechtefreigabe und unabhängige Evidenz. Versionswechsel starten die zugehörige Qualitätsmessung neu.

### 5.3 Speichern und Wiederaufnahme

Nur autorisierte serverseitige Schreiber. Identische Auftragskennungen liefern dasselbe Ergebnis. Die Datenbanktransaktion legt vor dem ersten Anbieteraufruf den privaten Grundentwurf und den Bearbeitungszustand an. Kein Netzwerkaufruf in wiederholbaren Datenbanktransaktionen. Die Fertigstellung prüft die Bindung an Auftrag und Version erneut. Bei Prozessabbruch bleibt mindestens der lokale Entwurf erhalten. Bei unklarer Abrechnung zuerst Beleg abgleichen, keine automatische Wiederholung. Eine ausgefallene Datenbank erlaubt keine Behauptung, dass dauerhaft gespeichert wurde.

## 6. Remy im laufenden Auftrag

1. Umgebung, Konto, bestehende Berechtigungen und Auftragsart prüfen. Freigabeschalter nur serverseitig, getrennt von Production. Ein Testkonto darf keinen Modell- oder Budgetschalter selbst setzen.
2. Den Auftrag gegen exakt passende Vorlagen und Sperren abgleichen. Lernziel, Format, Punktzahl, vorhandene Ausnahmen und Medien sind feste Bedingungen. Bei Nichtübereinstimmung den bisherigen Weg unverändert lassen.
3. Alle lokal passenden Positionen ausfüllen und mit dem vorhandenen Remy-Validator prüfen. Bei gültigen lokalen Aufgaben kein Anbieteraufruf. Für den ersten Mathepilot werden keine kostenpflichtigen Zufallszahlen benötigt.
4. Restbedarf nach Funktion bündeln. Nur Anbieter mit passender freigegebener Modellversion, Datenklasse, Region, Fähigkeiten, Preisstand, verfügbarem Budget und gültiger Evidenz in die Auswahl nehmen. Unter vergleichbar guten Kandidaten erwartete Kosten pro brauchbarem Ergebnis und Laufzeit berücksichtigen. Keine globale Marke bevorzugen.
5. Die Gegenprüfung erhält nur die sichtbare Aufgabe und zulässiges Begleitmaterial. Kein Lösungsschlüssel, keine Erstbegründung. Der zweite Anbieter darf nicht mit dem ersten identisch sein. Vor dem Versand Kontingent reservieren. Ohne belastbare Berechtigung lokal bleiben.
6. Bei abweichenden Ergebnissen zuerst rechnerisch auflösen. Bei fachlicher Unsicherheit unabhängige Reserve verwenden oder gezielt die betreffende Aufgabe offen markieren. Keine vollständige Neugenerierung wegen einer fehlerhaften Position. Sichere Restaufgaben bleiben erhalten.
7. Lernziel, Frageanzahl, Punkte und fehlende Positionen abschließend prüfen. Entwurf und ausstehende Lehrerprüfung klar unterscheiden. Die Lehreroberfläche muss vor einer Freigabe auf fehlende Positionen hinweisen. Kein automatisches Veröffentlichen.

## 7. Wilma und unabhängige Zweitkorrektur

- Nur bestätigte Textfassung und unveränderten Bewertungsbogen verwenden. Bogen und Text mit den bestehenden Revisionsprüfungen binden. Keine alte Zweitkorrektur übernehmen, wenn eine Revision wechselt.
- Beide Bewertenden erhalten dasselbe fachliche Material, dieselben Maxima, dieselben Ausgleichsregeln und dieselbe bestätigte Textfassung. Keine Ergebnisse, IDs oder Kommentare der ersten Korrektur an die zweite geben. Kein stiller Wechsel des Datenempfängers.
- Jede Rückgabe durch Wilmas echten Kriterienvertrag prüfen. Exakte Kriterienzuordnung, halbe Punkte, zulässige Maxima, echte Textstellen, Materiallücken und Null-Punkte-Feedback prüfen. Eine ungültige zweite Rückgabe darf die gültige erste nicht löschen.
- Jede Abweichung zeigen. Ab einem Punkt Differenz oder möglichem Notensprung besonders hervorheben. Kein erfundener Nullwert bei fehlender Rückmeldung. Unleserliches und fehlendes Originalmaterial offen lassen. Keine automatische Mittelung. Vorschläge bleiben von der endgültigen Lehrkraftbewertung getrennt.
- Bei fehlender unabhängiger Route, Budgetmangel, Zeitüberschreitung oder ungültiger Antwort bleibt die Aufgabe zur manuellen Prüfung verfügbar. Für dieselbe unveränderte Text- und Rasterversion keinen unbeabsichtigten zweiten kostenpflichtigen Versuch starten.

## 8. Test- und Freigabeplan

| Teil | Gegenprobe | Erwartung |
|---|---|---|
| Fundus | Neustart, identische Meldung, neue Entscheidung, anderes Konto, Versionswechsel | Nur passende aktuelle Rückmeldungen zählen |
| Remy | Alle zulässigen Parameter, beide Vorlagen, Ausfälle, Sperren, falscher Jahrgang | Vollständiger passender Entwurf oder sichtbare Lücke |
| Modellwahl | Abgelaufene Freigabe, fehlendes Budget, Anbieter fällt aus, gleiche Anbieterfamilie | Keine unzulässige oder doppelte Anfrage |
| Wilma | Übereinstimmung, abweichende Punkte, fehlender Beleg, Roh-OCR, fremde Revision, Ausfall | Original bleibt erhalten, Entscheidung offen |
| Speicher | Gleichzeitiger Doppelstart, Abbruch nach Grundentwurf, erneutes Lesen | Höchstens eine Ausführung, kein Überschreiben des gesicherten Standes |
| Oberfläche | Desktop, Tablet, Telefon, Druck, Aktualisieren, Lehrkraftwechsel | Prüfhinweise sichtbar und keine Lösung in der Schüleransicht |
| Betrieb | Dienstrevision, echte Loginprüfung, reale Anbieterbelege, Kostenabgleich, Abschaltung | Nachweise für den konkret ausgelieferten Stand |

## 9. Reihenfolge auf Staging und Rückweg

1. Aktuellen Stand der einzelnen Staging-Dienste, Hosting-Dateien, laufenden Deployments, Eigentümer und freigegebenen Releasepfad abgleichen. Abweichungen zwischen Git und Dienstpaketen auflösen. Nur betroffene Änderungen übernehmen. Keine pauschale Rückkehr zum älteren Git-Stand.
2. Neue Logik zunächst ausgeschaltet bereitstellen. Exakt getestete Quellen, Prüfsummen, bestehende Datenbankrechte und eindeutige Rückkehrrevision dokumentieren. Deployment, CI und tatsächlicher Nutzertest bleiben verschiedene Stufen.
3. Nur ein freigeschaltetes Lehrerkonto und fiktive Inhalte. Zuerst lokale Generierung. Nach Anmeldung an einem zweiten Gerät dieselbe Rückmeldung und Wiederaufnahme prüfen. Dann kontrollierte Ausfälle und Zweitprüfung auslösen. Keine automatische Ausgabe an Schüler.
4. Vor echten Modellversuchen vorhandene kostenpflichtige Läufe, Dienstberechtigungen, Datenfreigaben und verbleibende Budgets prüfen. Erst ein begrenzter Fall pro Rolle. Bei unklarem Beleg stoppen und vorhandene Antwort prüfen. Keine echten Schülerantworten für diese technische Erprobung.
5. Nur nach dokumentierter Abnahme weitere Fächer, andere Formate und echte Korrekturfälle aufnehmen. Bei Fehlern den betroffenen Schalter deaktivieren, gespeicherte Entwürfe bewahren, gegebenenfalls betroffene Staging-Revision zurücksetzen. Kein Production-Deploy.

## 10. Entscheidungsprotokoll

Der Endnachweis muss getrennt aufführen, welche Module tatsächlich geschrieben, getestet, integriert, bereitgestellt und mit realen Anbietern bzw. Geräten geprüft wurden. Ein Plan, ein lokaler Test oder die Anzahl simulierter Varianten sind weder ein Beleg für 90 % Qualität noch für einen laufenden Staging-Dienst.
