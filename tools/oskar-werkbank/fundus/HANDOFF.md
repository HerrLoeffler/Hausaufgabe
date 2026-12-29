# Spiele und vorhandene Aufgaben vor jedem neuen Auftrag abgleichen

GC-EXTENDED-QUESTION-TYPES-01 · OSKAR-0b9f576c · 28.12.2026 · Facharbeit im Entwurf von PR 484. Kontrollen SEC01, SEC06, SEC15, PRIV07, PRIV10, PRIV14. Nur anonym abstrahierte Bedienweisen und die statische Dublettenprüfung für die Team-Montage. Keine Spieltexte, privaten Titel, Bilder, Aufnahmen, Lösungsschlüssel oder Namen in diesem Brief. Keine externe Abfrage zur Laufzeit des Abgleichs. Es wurden weder ein Spiel noch Fremdmedien eingebettet.

## Was bereits vorhanden ist

| Quelle und Stand | Beobachtung | Grenze |
|---|---|---|
| Privates Spielpaket vom Dezember. Quellen `spiel/Spiele.md`, `games.js`, `spielplatz.js`, `show.js`, `synchron.js` und `public/flitz.js`. Prüfsummen in inventar.json | 124 nummerierte Beschreibungen. In 23 Modulen statisch 124 eindeutige Formatslots einschließlich Finale, ein weiterer Eintrag in show.js. Abzüglich Finale ebenfalls 124. Zwölf redaktionelle Gruppen in inventar.json ordnen jeder Nummer einen Schwerpunkt zu. | Zeigt die dort verfügbare Fassung. Keine Behauptung, dass jede Nummer eine eigene Technik hat oder auf jedem Telefon geprüft ist. |
| Privater Aufgabenlaborzweig `konzept/testideen-20261225` auf `475e0f4d70f686a6e371b8f126dfaa9aaf8bf112`, testideen-20261225/HANDOFF.md und dortige Quellen | 15 Familien mit je 10 Aufträgen, also 150 Varianten. In Oskar-Autorenvorlagen.json genau 30 lokale Übertragungen für Passiv, Endzeiten und Angebote. | Die 150 Varianten sind vom Spielregister getrennt. Keine Onlineabnahme. Die Würfelpaare haben je nach Variante 12, 215 oder 820 gültige Kombinationen. Gleiche Punkte garantieren keine vergleichbare Schwierigkeit. |
| Studio `8dbfb12828d1d4edc103e3f72c8ff1963a134cdd` vom 17.12. · modellstudio-werkmodelle/HANDOFF.md, modellstudio-editor/HANDOFF.md | Zehn Bedienfamilien. Acht Editorwege, davon filter als Mehrfachauswahl und balance als Zahlentabelle. | Balken könnten beim Wechsel die Lösung offenlegen. Licht besitzt hier keinen gleichwertigen Editorweg. Beide nicht durch Standardfragen ersetzen. |
| Gleiches Studio · qa/formatforschung/STAGING.md, formatforschung-dienst/discovery.cjs und modellkombination-20261217/HANDOFF.md | Bereits vorhanden sind drei erprobte Spiele, sechs Forschungsfamilien, eine Auswahl aus 14 Handlungskernen und 12 Nachweisarten sowie vier lokal geprüfte Kopplungen. | Eine neue Achsenkombination allein reicht nicht. Keine Aussage über die heutige aktive Dienstfassung. |
| Gleiches Studio · qa/pendel-abnahme-20261217/HANDOFF.md | Der ältere Pendelversuch wertet zwei Zahlen und eine Begründung aus. Erkundung und bewertete Handlung sind getrennt. Die Fassung vom 25.12. ergänzt bereits Kontrollpaare. | Bei gleicher Folgeantwort muss ein wesentlicher fachlicher Unterschied der eigenen Versuchswahl erkennbar werden. |
| [GradeCrew-Katalog](../../../docs/learning/INTERACTIVE_TASK_CATALOG.md), [Escape-Adapter](https://github.com/HerrLoeffler/Hausaufgabe/blob/a7ffc382128c49b418a79c31812f88e7fe0fd3d2/lab/escape-room/gradecrew-question-adapter.js), [Expeditionssteuerung](https://github.com/HerrLoeffler/Hausaufgabe/blob/934354fce20a24fd27f47a9b69237f3d04e3a3f5/lab/escape-expedition/app.js) | VIS01–13, EXP01–05, MOD01–08. Separater Adapter für Leistungsnachweise. Touch- und Tastaturwege, Rückkehr zum vorherigen Zustand, Schutz gegen verspätete Eingaben. | Der Escape-Adapter akzeptierte an diesem Stand nur fünf Grundtypen. Die Übernahme vorhandener Technik für neue Schulprüfungen braucht eigene Nachweise. |

## Auswahl und Grenzen des Verfahrens

`brief.json` ist der kompakte Bestand für den Teamauftrag. Die Aufgabe hat Vorrang vor der Darstellung. Für den Schultest gelingen neutrale Übung und Eingabe über Tipps oder Tastatur ohne Geschwindigkeitsbonus. Für neue Entwürfe eignen sich etwa folgende **fachliche Abhängigkeiten**, sofern der Fachdienst sie wirklich ausführen kann.

- VIS08 und EXP05. Die erste Konstruktion bestimmt, welche Strahlenwege nach einer gezielten Sperre noch möglich sind. Eine zweite Erklärung muss mit der selbst gebauten Geometrie übereinstimmen. Wege als geordnete Kantenfolgen prüfen. Eine bloße Endpunktwahl ist schon bekannt.
- VIS10 und MOD08. Eine Schülerin entfernt eine Quelle. Davon hängt ab, welche weiteren Aussagen noch unabhängig belegbar sind. Ein zunächst unabhängiger Zeuge und eine bloße Abschrift dürfen nach dem Ausfall keinen gleichwertigen Beleg liefern. Schon vorhandene Quellenketten und kleinste Belegmengen im Altbestand gegenprüfen.
- EXP04. Mit einer eigenen Messung konkurrierende Erklärungen trennen und die gewählte Vorhersage auf eine unbekannte Einstellung übertragen. Dieses Muster ist in der aktuellen technischen Gegenprobe ausführbar. Eine neue Geschichte oder andere Koeffizienten ergeben noch keine weitere Mechanik.

`dublette.cjs` vergleicht normalisierte Handlung, Nachweis und Konsequenz mit den übergebenen älteren Vorschlägen. Überschrift, Fach und Zahlen sind kein neues Verfahren. Bekannte einfache Handlung-Nachweis-Paare und identische Vorschläge werden verworfen. Ähnliche Beschreibungen oder ein unklarer Mehrwert gehen in die Überprüfung. Das ist eine Heuristik. Freie Paraphrasen können durchkommen, und lexikalische Nähe kann fachlich verschiedene Fälle markieren. Keine automatische Freigabe. Der Aufrufer muss die echte Vorgeschichte übergeben und legitime Reparaturen desselben Modells gesondert kennzeichnen. `comparePath` ergänzt lokal den Abgleich bereits vorhandener Dreierfolgen aus Daten, Rechenoperation und Darstellung.

`contrast` ist eine lokale Gegenprobe mit einem eigenen vertrauenswürdigen Prüfmodul. Pro Fall variiert ausschließlich der erste Eingriff. Folgeantwort, Aufgabe und Datenbasis bleiben bestehen. Die Kontrolle wiederholt beide Fälle, deckt vorzeitig sichtbare Punkte, rein dekorative Werkzeuge und instabile Ergebnisse auf. Sie belegt keine allgemeine Unterrichtsqualität.

## Reproduktion

Im Unterordner fundus ausführen. OSKAR_GAME_OUTPUTS benennt den privaten Ausgabeordner mit spiel und Aufgabenlabor. Kein privates Archiv in dieses Repository kopieren.

```sh
node abgleich.mjs --scan "$OSKAR_GAME_OUTPUTS"
node abgleich.mjs --entry 91
node --test *.test.*
```

Stand 28.12. mit dem geprüften lokalen Quellbestand 10 von 10 Tests bestanden. Ohne Umgebungsvariable entfällt nur der private Quellenabgleich. 40 kontrollierte Vergleichspaare über zwei Wirkungsrichtungen und 20 Lagen. Die gleiche Folgeantwort erhielt nach einer trennenden Messung 3 Punkte und nach einer ungeeigneten Messung 1 Punkt für die zutreffende Prognose. Das ist der Stand des lokalen Testrezepts. Nächster Schritt ist der Abgleich mit dem tatsächlich erzeugten Versuch, Emmis fachlicher Änderung, Editor und echter Schülerabgabe. Keine Freigabe durch diesen Test.
