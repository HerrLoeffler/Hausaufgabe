# Wann die GradeCrew im Team arbeitet

14. Dezember 2026 · GC-AI-ROUTING-02 · Anschluss an GC-EXTENDED-QUESTION-TYPES-01 und GC-PEDAGOGY-KB-01

## Ziel für die Lehrkraft

„Erstelle eine Probe zu Prozentrechnung mit einem Diagramm, zwei typischen Denkfehlern und einer begründeten Kaufentscheidung.“ Remy erhält einen Auftrag und liefert einen bearbeitbaren Entwurf. Die Lehrkraft wählt weder das Modell noch die Zahl der Agenten. Im Hintergrund entscheidet GradeCrew anhand des Auftrags, welche Arbeitsweise in Frage kommt. Ohne belegte Freigabe bleibt der bisherige Dienst zuständig. Für einen Versuch dienen ausschließlich vorher festgelegte fiktive Eingaben.

Ein einzelner Zahlenwert, eine kurze Rückfrage oder eine Formulierungskorrektur braucht kein Team. Eine teurere Arbeitsweise muss Zeit bei der Nacharbeit sparen oder zusätzliche fachlich brauchbare Ergebnisse liefern. Das wird vor einer breiteren Nutzung gemessen.

## 1. Zuständigkeiten und Grenzen

| Figur | Wann ein Team helfen soll | Was das Team liefert | Wer danach prüft |
| --- | --- | --- | --- |
| Oskar | Neue Methoden, Übertragung zwischen Fächern, Erklärung eines Fehlschlags | Zehn vielfältige Entwürfe im bestehenden Format oder eine überprüfbare Hypothese aus dem Quellenauftrag | Vorhandene Bauprüfung, verdeckter Lösungsversuch, Testzugang und fachliche Bestätigung |
| Remy | Mehrere Lernziele, anspruchsvoller Transfer oder eine komplexe Variante innerhalb eines abgeschlossenen Aufgabenblocks | Einen strukturierten Entwurf mit Aufgaben, Materialbezug und Punkten im bisherigen Format | Vorhandene Validierung, Fachprüfung und gesonderte Lösungsprobe |
| Emmi | Mehrere veränderbare Aufgaben einer ganzen Probe mit übergreifendem Änderungsauftrag | Eine Fassung zur Vorschau mit konsistenten Anweisungen und Aufgaben | Bestehende Sperren, Punktebindung und Vorschau mit Entscheidung durch die Lehrkraft |
| Wilma | Widersprüchliche Bewertungsbelege | Die vorhandenen unabhängigen Urteile werden lokal nach Prüfbedarf sortiert | Lehrkraft entscheidet je Kriterium. Keine automatische Note |
| Coco | Navigation, Bedienung und kurze Fragen | Bisherige direkte Hilfe | Bisherige Aktionsregeln |

Bei Wilma bleibt der getrennte Zweitanbieter aus [#468](https://github.com/HerrLoeffler/Hausaufgabe/pull/468) erhalten. Der zweite Durchgang bekommt die erste Einschätzung nicht. Die Anwendung zeigt fehlende Belege, mögliche Notensprünge und Abweichungen ab einem Punkt gesondert an. Auch bei Einigkeit bleibt die Freigabe bei der Lehrkraft. Coco und die Firmenzentrale bekommen keine zusätzlichen Aufrufrechte. Die Zentrale kann für den Pilotversuch mit dem aggregierten Prüfbericht arbeiten. Eine eigenständige Analyse von Betriebsdaten wäre ein anderer Datenzweck.

## 2. Oskar erforscht eine Methode

Eine Idee beginnt mit einer Denkhandlung wie „eine Aussage durch einen Beleg stützen“. Der Erfinder schlägt eine neue Verbindung von Darstellungen, Eingaben und Handlung vor. Die Didaktik prüft, welche fachliche Leistung wirklich nötig ist. Der Transfer sucht andere Fächer und Grenzen der Methode. Die Schülerperspektive probiert Fehlwege. Die Prüfungsrolle sucht unbeabsichtigte Hilfen. Die Bewertungsrolle prüft Teilpunkte und gleichwertige Alternativen. Diese sechs Perspektiven werden in drei Arbeitsaufträge gebündelt. Die Ausführung weist aus, ob Mitarbeit tatsächlich beobachtet wurde.

| Situation | Handlung | Was eine schlechte Aufgabe wäre |
| --- | --- | --- |
| Deutsch | Textstelle auswählen und die Absicht einer Figur begründen | Das einzige fett markierte Wort verrät die Antwort |
| GPG | Zwei Berichte vergleichen und einen Widerspruch belegen | Der Text verrät in der Überschrift, welcher Bericht gilt |
| Mathematik | Eine Werbeaussage anhand von zwei Prozentwerten prüfen | Ein farbiger Balken verrät den besseren Kauf ohne Bezug zur Menge |
| NT | Messwerte zu einer Vermutung auswählen und die Grenze der Messung nennen | Das Eingabefeld akzeptiert ausschließlich den richtigen Messwert |

Oskar erzeugt mehrere Vorschläge, die jede für sich geprüft werden. Der Erfolg einer Methode folgt aus unterschiedlichen, bestätigten Situationen. Ein Agentenurteil, mehrmaliges Öffnen und zehn Varianten derselben Idee erhöhen ihn nicht. Die vorhandene Oskar-Fassung verlangt je Baustein drei Situationen und mindestens zwei Denkaufträge, bei Methoden zusätzlich zwei Fächer. Das sind Pilotregeln. Neue Fassungen sammeln eigene Belege. Ein kritischer Befund kann die weitere Verwendung sperren. Freigabe und Rücknahme bleiben im bestehenden Fundus.

## 3. Technische Umsetzung in überprüfbaren Schritten

1. **Rollen.** In `roles.cjs` erst Testfälle für einfache und komplexe Aufträge schreiben. Aus dem serverseitig bestimmten Arbeitsgang und der tatsächlichen Aufgabenstruktur die zulässige Rolle ableiten. Kein Schalter in einem Schüler- oder Lehrkraftformular. Oskars verdeckte Prüfung, Remys Reparatur und Wilmas Bewertung bleiben getrennt.
2. **Modellaufruf.** In `responses.cjs` genau eine Anfrage je Versuch aufbauen. HTTP-Beta für Responses, höchstens drei gleichzeitige Unteragenten, Speicherung aus, keine externen Werkzeuge, zugelassenes Modell und vorhandenes Antwortschema. Das Endergebnis kommt ausschließlich aus der finalen Nachricht von /root. Zwischenmeldungen und interne Nachrichten verlassen die Verarbeitung nicht. Der Anbieter entscheidet, welche Delegation tatsächlich erfolgt.
3. **Erlaubnis und Kosten.** In `runtime.cjs` die bestehende signierte Richtlinie, das freigegebene synthetische Eingabemuster, das Testkonto, Fristen, Modell, Preisdaten und den gemeinsamen Tages- und Monatsrahmen vor jeder Ausführung prüfen. Eine Reservierung umfasst das ganze Team. Gleichzeitige Doppelstarts abweisen. Bei unbekannter Antwort oder Kostenlage den Betrag zurückhalten und den Vorgang klären. Der Parallelitätswert ist keine Ausgabengrenze. Eine echte Erprobung setzt eine überprüfte Begrenzung für den vollständigen Aufruf voraus.
4. **Anbindung.** In `assemble.cjs` neue Dienstkopien aus den vorhandenen Quellen erzeugen. Oskars Entdecken und Quellenprüfung mit dem bisherigen Verlauf verknüpfen. Remys generierten Block und Emmis Gesamtüberarbeitung gezielt anbinden. Vorhandene Prüfungen im Anschluss erhalten. Bei anderer Quellfassung anhalten. Private Archive, eingebaute Modellantworten und Betreiberdaten bleiben außerhalb des Repositorys.
5. **Konflikte.** In Wilmas vorhandenem Pilotmodul Kriterien nach offenem Nachweis, Punktdifferenz und Notenschwelle zusammenstellen. Identitäten und Reihenfolge der Kriterien erhalten. Kein weiterer kostenpflichtiger Aufruf. Prüfen, dass ein einzelner fehlender Nachweis, ein halber Punkt an der Notengrenze und gleiche Bewertungen unterschiedlich behandelt werden.
6. **Vergleich.** In `experiment.cjs` zwölf fiktive Paare für die drei Fachbereiche vorbereiten. Eine Vergleichshälfte arbeitet einzeln, die andere als Team. Beide erhalten dasselbe Material und dieselbe Aufgabe. Erst nach fachlicher Blindbewertung die Zuordnung offenlegen. Die Aufgaben für den anschließenden Transfer bleiben während der Erstellung zurückgehalten.
7. **Abnahme.** Zuerst Tests mit lokalen Ersatzantworten, echten Funktionsbausteinen und kontrollierten Fehlern. Zusätzliche Prüfung des HTTP-Formats über einen lokalen Empfänger. Dann unabhängige Prüfung und Quellabgleich beim Betreiber. Ein bezahlter Versuch erfordert einen eigenen bestätigten Rahmen. Ein erfolgreicher Versuch belegt die Technik dieses Falls. Er entscheidet keine allgemeine Qualitätsfrage.

## 4. Was der Versuch beantworten soll

Vier Aufträge pro Bereich aus Mathematik 7, Deutsch und GPG. Das Ausgangsmaterial ist erfunden. Die zwölf Paarungen erhalten je einen neuen Anwendungsfall. Lehrkräfte bewerten die Ergebnisse in verdeckter Reihenfolge. Die persönliche Zuordnung ist getrennt von den Prüfaufträgen aufzubewahren. Maßgeblich sind fachliche Richtigkeit, eigenständige Leistung, faire Teilpunkte, Neuartigkeit und Transfer. Ein Lösungshinweis oder schwerer Fachfehler schließt eine Version aus. Eine technisch fehlgeschlagene oder tatsächlich nicht delegierte Sitzung muss als solche im Ergebnis erscheinen.

Für jede Arbeitsweise getrennt erfassen wir die Zahl vollständiger, fachlich akzeptierter und übertragbarer Methoden, Fehlversuche, unbekannte Ausgaben, Dauer, Nacharbeit und Kosten je akzeptiertem Ergebnis. Kosten der verworfenen Ergebnisse zählen mit. Es gibt keine Freigabe aufgrund eines Mehrheitsurteils. Zwölf Fälle sind eine erste Orientierung. Ein neuer verdeckter Satz und spätere Lehrerentscheidungen müssen das Ergebnis bestätigen. Bei gleichem Nutzen bleibt der bisherige einfachere Weg.

## 5. Auslieferung und Rückweg

Die fachliche Grundlage ist [Oskars Workstream](https://github.com/HerrLoeffler/Hausaufgabe/blob/c7d5ba128fa139b560c4c6e9c0a1357342496792/workstreams/oskar-20261214.md). Codeziel ist eine Ergänzung zu #468. Der Dokumentationszweig baut auf #469 auf. Vor einer selektiven Bereitstellung die echten Staging-Revisionen von remyMehrfeld30Review, processAiTestJob und reviseWholeTest abgleichen. Nur neue oder geänderte Module in die jeweils zugehörige Quelle übernehmen. Wilmas eigener Pilot bleibt separat. Für abweichende Revisionen den Abgleich und die Tests wiederholen. Keine Veröffentlichung des privaten Quellenpakets.

Für Staging nach Abnahme zuerst nur Oskar bei einem freigegebenen fiktiven Auftrag, anschließend jeweils einzeln Remy und Emmi. Dienstkonten, Datenzugriffe, bestehende Reserven, Rückweg und Kosten vor dem Start prüfen. Anschließend die tatsächlich aktive Revision, Aufrufzahl, Modellkennung, Ausgaben, Ergebnis und sichtbare Bedienung belegen. Bei Problemen neue Teamaufträge deaktivieren, laufende Vorgänge klären und gegebenenfalls die vorherigen Dienstrevisionen wiederherstellen. Keine Aufzeichnungen löschen oder Versuchszähler neu beginnen. Production braucht eine eigene Freigabe.

[OpenAI Responses Multi-Agent](https://developers.openai.com/api/docs/guides/responses-multi-agent) · [Modellinformationen zu GPT-6.2 Sol](https://developers.openai.com/api/docs/models/gpt-6.2-sol) · [Preisgrundlage vor Versuch erneut prüfen](https://developers.openai.com/api/docs/pricing)
