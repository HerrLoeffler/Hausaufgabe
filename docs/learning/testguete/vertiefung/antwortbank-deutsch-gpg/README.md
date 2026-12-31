# Synthetische Antwortbank Deutsch und GPG

**GC-PEDAGOGY-KB-01 · REFERENZENTWURF · 31.12.2026**

Diese Wissensbank enthält zehn eigene Aufgabenfamilien und 103 synthetische Antwortfälle für die Prüfung von Wilmas kriterienbezogenen Bewertungsvorschlägen. Sämtliche Materialien, Texte, Quellenstimmen, Orte, Personen, Daten und Antworten sind für diesen Auftrag erfunden. Die Bank ist keine fertige Schulprobe und vermittelt keine historischen Fakten über reale Orte oder Personen. Jahrgang 8/9 ist eine Entwurfszielgruppe; ein Unterrichtsbeleg liegt nicht vor.

| Familie | Beobachtbare Teilkompetenz | Kriterien | Antworten |
|---|---|---:|---:|
| DE01 | Alte und gültige Textinformation, Annahmegrenze und Grund unterscheiden | 4 | 10 |
| DE02 | Literarische Deutung mit Handlung und Belegdeutung stützen | 3 | 10 |
| DE03 | Beleg und unbelegte Gesamtaussage unterscheiden | 3 | 10 |
| DE04 | Verbzeitfehler auffinden, verlangte Form bilden und erklären | 3 | 12 |
| DE05 | Empfehlung mit Pro, Contra und ausdrücklicher Abwägung entwickeln | 4 | 11 |
| GP01 | Quelleninteresse, zeitlich passende Quellenkollision und Einzelperspektive prüfen | 3 | 10 |
| GP02 | Gruppeninteressen und ungleich verteilte Planfolgen verknüpfen | 3 | 10 |
| GP03 | Geographische Anteilsänderungen, Messvergleich und Kausalgrenze prüfen | 4 | 10 |
| GP04 | Kosten/Budget und Zugang vergleichen, Urteil begründen, Prognose einordnen | 4 | 10 |
| GP05 | Beschluss, Plan und Durchführung sowie Teilnahme und Zugang unterscheiden | 4 | 10 |

Die Antworten prüfen kurze und längere Paraphrasen, verständliche Schreibfehler, andere richtige Belege, Teilbelege, Negation, vertauschte Zeit- und Gruppenbezüge, Meinungen, fehlende Begründung und unbelegte Verallgemeinerungen. Bei DE05 und GP04 erhalten verschieden begründete Positionen dieselben Kriterienpunkte. DE04 prüft ausdrücklich die verlangte Sprachform und erlaubt deshalb keinen beliebigen Verbtausch als gleichwertigen Ersatz.

`familien.json` ist ein Array mit vollständigem Originalkontext, Auftrag, Rubrik und Punktevertrag je Familie. Die Erwartungsvektoren folgen der Rubrikreihenfolge. Jedes Kriterium ist mit 0 oder 1 getrennt bepunktbar. Das bezeichnet keine statistische Unabhängigkeit. Unterschiedliche Kriterienvektoren bei gleicher Summe bleiben unterschiedliche Ergebnisse. Unaufgelöste Gegenbehauptungen betreffen nach dem Vertrag das jeweils sachlich betroffene Kriterium; eine ausdrücklich zurückgenommene Aussage wird anders behandelt.

Alle Antworten gelten als unverändert und vollständig übermittelte synthetische Originale, sofern `eingangsstatus` nichts anderes festlegt. WB-DE04-11 ist der einzige abweichende technische Kontrollfall: Die sichtbare Fassung wurde automatisch normalisiert, das Original fehlt. Darum sind Vektor und Summe offen. Das Zusatzfeld `eingangsstatus` muss in einem Prüfpaket erhalten bleiben. Die identische sichtbare Fassung von WB-DE04-01 ist dort dagegen als unverändertes Original bestätigt. Dies ist ein gezieltes Eingangspaar und kein doppelt gezählter fachlicher Textbeleg.

- `vertragspruefung.json`: Eigenprüfung am vollständigen Vertrag, 16 kritische Ergebnisbegründungen und vorgenommene Klarstellungen. Angefordert Sol/high; tatsächliches Laufzeitmodell/Aufwand unbekannt. Kein separater Providerlauf und keine unabhängige Gegenprüfung behauptet.
- `kandidaten.json`: zurzeit leeres Array. Der Eigenabgleich ergab keine wichtige fachlich ungelöste Frage mit unabhängig belegter Bewertungsdifferenz. Neue abweichende Urteile sind erst nach ihrer tatsächlichen Gegenprüfung aufzunehmen.
- `quellenverwendung.json`: Verweise auf 11 bestehende Quellen-IDs samt Fundstelle und Transfergrenze; keine neuen Quellen oder erfundenen Primärstudien.
- `pruefen.py` und `validierung.json`: reproduzierbare Struktur-, Fremdschlüssel-, Vektor-, Summen- und Protokollbindung; keine automatische semantische Korrekturprüfung.
- `CHECKPOINT.md`: Scope, Sicherungszuständigkeit, Prüfstand und genau nächster Schritt.

Reproduktion aus dem Repository:

```sh
python3 docs/learning/testguete/vertiefung/antwortbank-deutsch-gpg/pruefen.py
```

Die Prüfung schreibt ausschließlich `validierung.json` in diesem Verzeichnis und startet weder Git noch Netz- oder Modellzugriffe. Fachprofile SB02/SB03 und Regel-/Quellen-IDs bleiben im bestehenden Fundus.

Die Schlüsselfassung ist durch SHA-256 im Prüfprotokoll gebunden. Vor einer unabhängigen Prüfung muss der Elternchat eigene Pakete ohne Erwartungsvektoren, Summen, Kurzbelege und die Ergebnisdateien einfrieren. Material, Auftrag, Vertrag und der gegebenenfalls besondere Eingangsstatus bleiben vollständig erhalten. Die Teilung erfolgt nach Material-/Aufgabenfamilie. Bekannte Familien oder ihre Paraphrasen dürfen nicht nachträglich als unbekannte unabhängige Prüfmenge ausgegeben werden.

Erzeugung und Eigenprüfung erlauben keine Erfolgsquote, Sicherheitswahrscheinlichkeit oder Aussage über Wilmas Modellleistung. Schulische Sprachbewertung, Lehrkraftreferenz, konkrete Unterrichtsvorbereitung, reale Schwierigkeit und Lernwirkung sind gesondert offen. Die Bank ändert weder Runtime noch Staging oder Production.
