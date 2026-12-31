# Schwierige Fachfragen gezielt prüfen

Dieses Verfahren gilt für die Forschung und den versionierten Wissensfundus. Es ist keine aktivierte automatische Weiterleitung aus dem GradeCrew-Produkt.

## Die erste Einordnung

Ein ungewohnter Fall ist noch kein schwieriger Fall. Der erste Sol-Prüfauftrag ergänzt den erforderlichen Kontext, prüft den Bewertungsvertrag und liest die geeigneten Quellen. Ein kurzer Ergebnisvermerk hält fest, was geklärt wurde oder welche konkrete Frage offenbleibt.

| Befund | Weiterer Umgang |
|---|---|
| Auftrag, Rubrik oder genehmigte Bedingungen fehlen | Kontext fehlt. Nötige Angabe benennen. |
| Originaltext ist nicht zugänglich | Zugangslücke. Nur durch den vorhandenen Ausschnitt gedeckte Aussagen verwenden. |
| Fehler lässt sich nachrechnen oder am vollständigen Kontext klären | Sol-Klärung mit Korrekturvermerk. |
| Gleiche Begriffe bezeichnen unterschiedliche Populationen, Modelle oder Ziele | Unterschied ausdrücklich erläutern. Verbleibende gemeinsame Behauptung prüfen. |
| Fachlich wichtige Frage bleibt trotz vollständiger Angaben ungelöst | Einen begründeten Astra-Vorschlag anlegen. |
| Schulische Zuständigkeit oder individuelle Bewilligung ist entscheidend | Die zuständige Stelle entscheidet. Astra ersetzt den Bescheid nicht. |

## Kriterien für einen Astra-Vorschlag

Jeder Vorschlag braucht eine konkrete Frage, ihre mögliche Auswirkung, vollständigen nötigen Kontext, überprüfbare Belege und mindestens einen dokumentierten ungelösten Sol-Versuch.

Zusätzlich muss einer dieser Anlässe vorliegen.

- Zwei geeignete Quellen stützen nach Kontextabgleich unvereinbare Antworten auf dieselbe relevante Frage.
- Zwei unabhängige fachliche Bewertungen führen zu unterschiedlichen Punkten oder Entscheidungen.
- Zwei anwendbare Regeln haben unvereinbare Folgen für denselben vollständigen Fall.

Unterschiedliche Formulierungen bei gleichen Punkten reichen nicht. Eine unsichere Behauptung ohne Beleg reicht ebenfalls nicht. Bei einer ungewöhnlich großen markierten Menge werden zuerst Daten, Rubrik und Auswahlkriterien geprüft. Es gibt keine künstliche Mindest- oder Höchstquote.

## Datensatz und Zustand

Der Datensatz enthält `id`, `anlass`, `frage`, `auswirkung`, `kontext`, `kontext_vollstaendig`, `sol_versuche` und `belege`. Bewertungsabweichungen erhalten zusätzlich die kurzen `urteile` mit Entscheidung und Kriterienvektor. Regelkonflikte erhalten die betroffenen `regeln`.

Die formale Funktion `astra_eligible` in `../vertiefung.py` prüft diese Mindestangaben. Ob der Konflikt fachlich echt und wichtig ist, bleibt Inhalt der Prüfung. Die Funktion bestätigt keine Richtigkeit und startet keinen Modellaufruf.

Mögliche Zustände sind `sol_klaerung`, `kontext_fehlt`, `zugangsluecke`, `astra_pruefen`, `astra_geklaert` und `fachentscheidung_offen`. Nach Astra bleiben Eingabe und frühere Urteile erhalten. Angefordert und tatsächlich beobachtetes Modell beziehungsweise Reasoning werden getrennt dokumentiert. Ein bloßer Modellname im Auftrag ist kein unabhängiger Laufzeitnachweis.

## Auftrag an Astra

Astra erhält ausschließlich den strittigen Kontext, die Rubrik, die konkreten kurzen Gegenurteile und relevanten Quellenstellen. Es entscheidet, ob die Frage geklärt werden kann, nur unter einer Bedingung beantwortbar ist oder offenbleibt. Eine prüfbare Ergebnisbegründung und die nötigen nächsten Belege werden gespeichert. Private Denkprotokolle werden nicht angefordert.

Auch unmarkierte Fälle werden stichprobenartig geprüft, damit gemeinsame Sol-Fehler sichtbar werden können. In dieser Forschungsrunde gab es einen Quellenaudit und eine Inhaltsabnahme aller neuen Fälle. Die Kandidatenlisten blieben nach Klärungen leer. Deshalb wurde kein Astra-Auftrag gestartet. Das ist keine Garantie, dass es keine unbekannten schwierigen Fälle gibt.
