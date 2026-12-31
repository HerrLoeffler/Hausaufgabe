# Synthetische Antwortbank Mathematik und Natur und Technik

**ReferenzENTWURF für Wilma, GC-PEDAGOGY-KB-01.** Zehn eigene Aufgabenfamilien und 120 gezielt entworfene Antworten. Dies ist eine Sammlung von Bewertungsfällen, keine fertige Klassenarbeit und kein Nachweis der Korrekturqualität des Produkts.

Alle benötigten Sachregeln, Formeln und Daten stehen im jeweiligen Material. Die Jahrgänge sind begründete Entwurfszuordnungen für die bayerische Mittelschule, keine geprüfte Unterrichtsvorbereitung oder amtliche Jahrgangsfreigabe. Die Aufgaben sind absichtlich materialgebunden und teilweise stark gestützt. Sie belegen daher nur die jeweils genannte enge Handlung.

| Familie | Beobachtbare Anforderung | Kriterien | Antworten |
|---|---|---:|---:|
| MA01 | Volumen umrechnen, Reserve abziehen, volle Portionen | 3 | 12 |
| MA02 | Fläche und Umfang unterscheiden, Gegenbeispiel prüfen | 3 | 12 |
| MA03 | Einheitspreis, direkte Proportionalität und Zwischenwert | 3 | 12 |
| MA04 | Mittel/Median und veränderten Randwert unterscheiden | 4 | 12 |
| MA05 | Lineare Formel umstellen, Ergebnis und Probe trennen | 3 | 12 |
| NT01 | Abkühlungsdaten vergleichen und Schluss begrenzen | 3 | 12 |
| NT02 | Stoffwege in einem Filtermodell und Reinheitsbegriff | 3 | 11 |
| NT03 | Konfundierung erkennen und fairen Vergleich planen | 3 | 13 |
| NT04 | Kraft-Masse-Modell anwenden, Realübertragung begrenzen | 3 | 12 |
| NT05 | Beobachtete Beziehung von Ursache unterscheiden | 3 | 12 |

Die Antworten decken kurze tragfähige Lösungen, alternative Wege, Teilbelege, falsche Beziehungsrichtungen, Negation, lokale Widersprüche, richtige Endzahlen ohne Verfahren, explizite Folgefehler, lange falsche Antworten und begrenzte Modellschlüsse ab. Die Zahl zwölf war keine Qualitätsquote: In NT02 wurde ein künstlicher Formulierungsunterschied entfernt, in NT03 ein eigenständiger Leerabgabefall ergänzt. Reine Zahlen- oder Schreibvarianten zählen nicht als zusätzliche Aufgabenfamilien.

Die Kriterien sind **getrennt bepunktbar**, können statistisch dennoch abhängig sein. Manche Kriterien bilden eine zusammengehörige vollständige Handlung ab, etwa beide Abnahmen für den Temperaturvergleich oder die vollständige Passierergruppe im Filtermodell. Das ist im einzelnen Vertrag festgelegt. Eine gemeinsame Punktzahl schafft keine zusätzliche unabhängige Beobachtung. Alle Kriterien haben höchstens einen Punkt; es gibt keinen universellen Mindestscore und keinen Notenschlüssel.

Ein vorab gesetzter lokaler Widerspruchsvertrag vergibt beim unaufgelösten Widerspruch null **Punkte** im betroffenen Kriterium, also den JSON-Wert `0`. Er verlangt keine automatische Null für andere Kriterien. Der JSON-Wert `null` ist dagegen Übertragungsunsicherheit vorbehalten: Das Originalfoto fehlt ganz oder nur die allgemeine Formel ist abgeschnitten. Bei bekannt richtigen anderen Kriterien bleiben deren Punkte erhalten, die Gesamtsumme bleibt `null` und die Handlung `Offen`. Die bestätigt leere Abgabe ist davon verschieden und erhält bewertbare Nullen. Diese Entwurfsentscheidungen sind keine allgemeine Schulvorschrift.

`familien.json` enthält vollständige Materialien, Aufträge, Rubriken, Punkteverträge und erwartete Kriterienvektoren. `quellenbezug.json` verbindet die vorhandenen Fundus-IDs mit ihrer konkreten Verwendung und ihren Grenzen. Kein neues Quellenregister und keine neuen Regel-IDs werden eingeführt. SB01 und SB05 dienen als Fachprofile; Quellen begründen das Vorgehen, nicht automatisch die fachliche Richtigkeit jedes eigenen Entwurfs.

`fachpruefung.json` dokumentiert die vollständige Selbstprüfung und kritische Klärungen mit kurzen überprüfbaren Ergebnisbegründungen. Angefordert war Sol/high; tatsächliches Runtime-Modell und Aufwand sind unbekannt. Es gab keinen separaten belegten Sol-/Astra-/Providerlauf. `kandidaten.json` ist leer, weil nach Vertragsklärung keine konkrete ungelöste wichtige Frage verblieb. Das schließt unbekannte Fehler nicht aus. Eine unabhängige Prüfung und menschliche schulische Abnahme stehen aus.

`gegenpaare.json` benennt zehn gezielte fachliche Gegenpaare. Sie stammen aus derselben bekannten Sammlung. Ihre Kriterienunterschiede können reproduzierbar geprüft werden, ergeben aber keine unabhängige Trefferquote. Beim späteren Vergleich Antworten **und** Familien getrennt zählen; Gesamtpunkte und exakte Kriterienvektoren getrennt auswerten. Vor einer unbekannten Gegenprüfung durch den Hauptchat die Eingaben ohne Erwartungsschlüssel einfrieren. Prüfende dürfen diese Lesefassung und die lösungsverratenden Regeln/Beispiele nicht vorher erhalten, soweit damit dieselben Familien verraten würden.

Die lokale Kontrolle benötigt nur Python 3 und liest den bestehenden Fundus; sie schreibt ausschließlich `validierung.json` in diesem Verzeichnis:

```sh
python3 -B docs/learning/testguete/vertiefung/antwortbank-mathe-nt/pruefen.py
```

Sie prüft Schema, bestehende Referenzen, IDs, Vektoren, Summen, Offenlassen, Gegenpaarlokalität und konkrete Rechenwerte. Sie ist kein semantischer Vollbeweis und keine Wilma-Messung. `erstellen.py` bildet die nachvollziehbare ursprüngliche Erzeugung ab; bei einer späteren redaktionellen Änderung die JSON-Datei und diesen Erzeugungsstand gemeinsam pflegen oder den Generator ausdrücklich historisch markieren.

Nur datenfreie Wissensarbeit im eigenen Dokumentationsverzeichnis. Keine echten Schülerantworten, keine Produkt-/Provideränderung, kein Import, keine Integration oder Bereitstellung. Git-Sicherung, Hauptübergabe und späteres Einfrieren liegen beim Hauptchat.
