# Vertiefter Wissensfundus für digitale Leistungsnachweise

GC-PEDAGOGY-KB-01, Fassung 2026-12-31.2. Die Vertiefung ergänzt den bisherigen Fundus um fachbezogene Anforderungen, Formatprofile, Quellenprüfungen und konkrete Gegenfälle. Sämtliche Aufgaben, Antworten und Zahlenbeispiele sind eigene synthetische Entwürfe. Ihre fachliche Erprobung ist von einer Messung der Produktqualität und einer schulischen Abnahme zu unterscheiden.

Der Bestand enthält 170 Quellenkarten, 160 ausdrücklich fallgestützte Regeln, 20 Formate und sechs Fachprofile. Die 692 neuen Fälle bestehen aus 158 offen geschlüsselten Gegenpaaren mit 316 Varianten, 40 neuen Einzelbeispielen und 336 weiteren Antwortvarianten aus 30 Aufgabenfamilien. Die 30 historischen T-Fälle bleiben zusätzlich erhalten. Verwandte Antworten derselben Aufgabe sind keine unabhängigen neuen Schülerleistungen.

## Was zuerst lesen

| Anliegen | Einstieg |
|---|---|
| Ergebnis und Grenzen der Vertiefung verstehen | [Abnahme des Wissensstands](ABNAHME.md) |
| Einen Test vorbereiten | [Lernziele, Belege und Punktverteilung](../praxis.md), danach das passende [Fachprofil](faecher/faecher.json) |
| Ein digitales Format auswählen | [20 Formatprofile](formate/formate.json) und [Begründungen](formate/vertiefung.md) |
| Zuverlässigkeit und Notengrenzen verstehen | [Vertiefung zur Messung](messung/vertiefung.md) |
| Teilpunkte und Freitext korrigieren | [Korrekturgrundlagen](korrektur/vertiefung.md) und [Evaluationsprotokoll](korrektur/evaluationsprotokoll.md) |
| Eine Regel hinterfragen | [Entwicklungsgegenpaare](pruefung/regelgegenpaare.json), [Vertiefungsgegenpaare](pruefung/spezialgegenpaare.json) und Quellenkarten |
| Gegenprüfungen nachvollziehen | [Prüfprotokoll](pruefung/PRUEFPROTOKOLL.md), [Ergebnisse](pruefung/ergebnisse.json), [Quellenaudit](audit/audit.md) und [Fallabnahme](fallabnahme/audit.md) |
| Fachliche Antwortvarianten prüfen | [30 Aufgabenfamilien und sechs getrennte Gegenprüfungen](pruefung/antwortprobe-1/README.md) mit unveränderten Schlüsseln und dokumentierter Referenzberichtigung |
| Schwierige Fälle einordnen | [Auswahlverfahren](ASTRA_VERFAHREN.md) und [aktuelle Liste](pruefung/schwierige-faelle.json) |
| Künftige Figuren anschließen | [Nutzungsvertrag](NUTZUNGSVERTRAG.md) und der lokale Builder `../vertiefung.py` |

## Vom gewünschten Können zur auswertbaren Antwort

Eine Lehrkraft legt zuerst fest, welche Handlung unter welchen Bedingungen gezeigt werden soll. „Mathematik, Prozentrechnung“ genügt noch nicht. „Den ursprünglichen Preis aus einem Rabattpreis bestimmen und den Ansatz erklären“ benennt eine beobachtbare Anforderung. Der Punktevertrag beschreibt anschließend, welche Belege die Antwort dafür enthalten muss. Wer nur den richtigen Betrag nennt, zeigt dadurch nicht automatisch einen Rechenweg.

Die Prüfung braucht dazu passende Inhalte, eine begründete Auswahl von Aufgaben und einen zulässigen Schluss aus den Ergebnissen. In GPG kann eine Quelleninterpretation oder ein Urteil nötig sein. In Mathematik kann das fachliche Begründen selbst Teil des Ziels sein. In Englisch unterscheidet sich das Entnehmen einer Information vom selbstständigen Sprechen. Die sechs [Fachprofile](faecher/faecher.json) führen eigene Beispiele und Grenzen aus. Ihre Punktvorschläge sind keine amtlichen Notenschlüssel.

Neue Anwendungssituationen können fachlich passende Transferaufgaben sein. Es ist zu prüfen, ob die nötigen Verfahren und Lerngelegenheiten vorbereitet wurden. Eine Aufgabe braucht keine wortgleiche Übungsvorlage. Neue Methode, neues Format und neuer Sachkontext sind unterschiedliche Änderungen.

## Was eine Vorprüfung tatsächlich leisten kann

Vor der Durchführung lässt sich prüfen, ob Angaben fehlen, der Antwortweg die verlangte Handlung zeigen kann, Hilfen die Lösung verraten und der Punktevertrag nachvollziehbar ist. Eine unabhängige Lösung und konkrete Gegenbeispiele machen solche Mängel sichtbar.

Empirische Zuverlässigkeit entsteht nicht durch das Abhaken von Regeln. Sie hängt unter anderem von Aufgaben, Zielgruppe, Bewertungen und dem beabsichtigten Vergleich ab. Die [Messungsvertiefung](messung/vertiefung.md) erläutert, weshalb Rangstabilität, Fehler in Punkten und Entscheidungen an festen Grenzen getrennt untersucht werden.

Das ISB empfiehlt für schriftliche Leistungsnachweise mindestens 20 Teilpunkte. Dieser Hinweis ist als Empfehlung einer konkreten [Handreichung](https://www.isb.bayern.de/fileadmin/user_upload/Mittelschule/Faecheruebergreifendes/Leitfaden_Kompetenzorientierter_Unterricht_MS_2019.pdf) eingeordnet. Viele Gewichtspunkte allein schaffen keine vielen unabhängigen Beobachtungen. Eine kurze Diagnose im Fundus ist zudem kein vollständiger Entwurf einer benoteten Schulprobe.

## Was in einen digitalen Bewertungsvertrag gehört

- Der fachlich zu speichernde Antwortwert muss klar sein. Ein Punkt auf einem Bild kann eine relative Bildkoordinate brauchen, während ein Wert auf einer Zahlenachse eine Zahl repräsentiert.
- Zulässige Einheiten, Schreibweisen, Grenzwerte und Rundung richten sich nach dem Auftrag. Eine pauschale Softwaretoleranz darf den Fachwert nicht ändern.
- Mehrfachauswahl braucht eine vollständige Prüfung aller kleinen Auswahlmengen. Der Fall „alles angekreuzt“ zeigt, ob der Vertrag die verlangte Unterscheidung überhaupt verlangt.
- Hilfen, Transkripte, Autokorrektur und Rückmeldungen müssen zum jeweils geprüften Merkmal passen.
- Technisch fehlende Antworten und defekte Aufnahmen brauchen einen eigenen Zustand. Sie belegen für sich keine falsche Fachantwort.
- Gerätewechsel, Navigation und Wiederaufnahme dürfen die Bedeutung einer vorhandenen Antwort nicht unbemerkt verändern.

Diese Punkte werden in den [Formatprofilen](formate/formate.json) mit geeigneten Aufgaben, Gegenentwürfen, Bewertungsbeispielen und Zugänglichkeit ausgeführt. Eine technische Funktionsprüfung und eine fachliche Gültigkeitsbegründung haben jeweils eigene Belege.

## Was sich für Wilma verbessert

Ein Kriterienvektor erhält sichtbar, wofür Punkte vergeben werden. Die Vektoren [1,0] und [0,1] haben dieselbe Summe. Ihre Rückmeldungen und die gezeigten Teilfähigkeiten unterscheiden sich. Der neue Vergleich prüft deshalb Einzelkriterien und Gesamtsumme getrennt.

Ungeklärt wird als `null` gespeichert. Das ist kein null Punkte wertender Fachfehler. In vier der offenen Korrekturvarianten ist ein Kriterium beurteilbar und ein anderes nicht. Eine Gesamtsumme bleibt dann offen. Ebenso dürfen ein fachlich richtiger Alternativweg, eine Negation oder eine richtig angegebene Beziehung nicht an einem bloßen Schlüsselwort scheitern.

Unsicherheitswerte und wiederholte Einigkeit werden am konkreten Auftrag geprüft. Die Quellenarbeit unterscheidet echte menschliche Nachprüfung von einer Studie, die vorhandene Menschenurteile nur rechnerisch einsetzt. Die [Korrekturvertiefung](korrektur/vertiefung.md) und die [nachgeprüften Originalquellen](volltext-korrektur/nachpruefung.json) zeigen die jeweiligen Grenzen.

## Was die Gegenprüfung belegt

Die zwei getrennten Sol-Aufträge erhielten nur die 40 neuen Eingaben und keinen Schlüssel oder lösungsverratende Kapitel. Beide stimmen bei 40 Handlungskategorien, 24 vollständigen Kriterienvektoren und 56 Einzelkriterien mit dem vorher festgelegten Referenzentwurf überein. Für Emmi sind geeignete Entwürfe, mangelhafte Entwürfe und fehlender Kontext mit je vier Fällen vertreten. Ständiges „Ändern“ träfe deshalb vier von zwölf Kategorien.

Die eigens angefertigten Referenzen sind fachliche Entwürfe des Fachchats. Eine unabhängig vorab angefertigte Lehrkraftreferenz fehlt weiterhin. Alle 356 neuen Varianten wurden zusätzlich mit offenem Schlüssel inhaltlich gelesen. Drei Präzisierungen an Entwicklungsbeispielen wurden übernommen. Diese Inhaltsabnahme ist keine weitere verdeckte Erfolgsquote.

Die anschließenden 30 Aufgabenfamilien haben je zwei getrennte Prüfungen ihrer 336 Antworten erhalten. Pro Durchgang sind das 1.151 Kriterienentscheidungen, davon 1.143 numerische und acht offene. Gegen den eingefrorenen Entwurf stimmen jeweils 335 vollständige Vektoren und 1.142 numerische Kriterien überein. Alle Handlungskategorien und offenen Kriterien stimmen überein. Die einzige Abweichung ist derselbe Referenzfehler in WB-GP04-09. Beide Prüfer erkannten „Prognose“ als richtige knappe Erkenntnisbezeichnung. Eine anschließende Klärung am vollständigen Vertrag bestätigt diesen Punkt. Die aktuelle Referenz enthält [0,0,0,1], der historische Schlüssel behält [0,0,0,0]. Die ursprünglichen Vergleichswerte werden dadurch nicht rückwirkend erhöht. [Protokoll, Nenner und Berichtigung](pruefung/antwortprobe-1/README.md).

Diese Prüfung verwendet vollständige bekannte Bewertungsverträge, die gleiche angeforderte Modellfamilie und künstlich entworfene Antwortausprägungen. Sie kann weder gemeinsame Modellfehler ausschließen noch Schwierigkeit, Notengrenzen oder Fairness in einer Schulklasse messen. Eine Lehrkraftreferenz und die anschließende Erprobung sind eigenständige nächste Nachweise.

Für den nächsten Praxisschritt ist ein kleines geeignetes Pilotdesign vorbereitet. Dabei werden Erzeugung, Überarbeitung, Korrektur und menschliche Kontrolle jeweils an der beobachteten Aufgabe geprüft. Zahlen aus synthetischen Fällen werden nicht als Schulgenauigkeit ausgegeben.

## Nachvollziehbare Quellenstände

Die 111 ursprünglichen Quellenkarten bleiben im Stammregister erhalten. Die Erweiterungen liegen in den vier Fachverzeichnissen, ergänzende Nachprüfungen in eigenen Dateien. Alternative Zugangsadressen werden demselben Werk zugeordnet. Ein Abstract, ein indexierter Abschnitt und eine gezielte Originalvolltextprüfung sind kenntlich gemacht.

Der neue SQLite-Export führt die aktuellen fachlichen Präzisierungen in `quelle_aktuell` und `herkunft_aktuell`. Die ursprünglichen Felder bleiben für die Historie in `quelle` erhalten. Für neue fachliche Auskünfte werden die aktuellen Sichten verwendet. Offene Zugänge bleiben als Zugangslücken dokumentiert.

Der Fundus ist auf einem eigenen Wissensbranch gesichert. Eine automatische Einbindung in Remy, Emmi, Wilma oder den freigegebenen Laufzeitpool ist damit noch nicht erfolgt.
