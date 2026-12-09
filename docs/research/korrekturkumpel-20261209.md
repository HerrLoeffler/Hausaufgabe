# KorrekturKumpel: Praxisuntersuchung für GradeCrew
Stand: 09.12.2026 · GC-PEDAGOGY-KB-01 / GC-EXTENDED-QUESTION-TYPES-01

## Auftrag und Nachweisgrenze
Angemeldete Erkundung von Aufgabeneditor, Anforderungshorizont, KI-Leistungsstufen, Schülerabgabe, Lehrkraftkorrektur, Feedbackfreigabe, Vorlagen, Übungen, Klassen/Fächern und Zeugnisgenerator. Nur eigens erzeugte fiktive Testinhalte, keine echten Schülerdaten. Beobachtet in Chrome auf Desktop; keine physische Tablet-/Handyabnahme, kein Backend-/Sicherheitsaudit. Keine GradeCrew-Produktänderung und kein Deploy aus dieser Recherche. SEB bleibt zurückgestellt.

## Direkt erprobte Funktionen und Beobachtungen
- Textaufgabe in Arbeitsblatt mit 30-Punkte-Bogen erstellt. Komponentenauswahl: Textaufgabe, Multiple Choice, Textmaterial, Bildmaterial.
- Editor zeigt links Vorschau, rechts ausgewählte Aufgabe. Globale Navigation wird im Editor zur schmalen Symbolleiste. Aufgabenbeschreibung hat umfangreiche Formatierwerkzeuge; Antwortbereich für Druck mit 2–25 Zeilen, Linien optional.
- Anforderungen haben einen schülergerechten Text und getrennte interne Bewertungskriterien. Pro Kriterium Punkte und Leistungsstufen, manuell oder mit KI. Gesamtstatus nennt Anzahl, Punkte und fehlende Stufen.
- Negativprobe: Ein manuell zusammengefasstes 22-Punkte-Kriterium mit Unterpunkten 3/15/4 erzeugte 12 vermischte Stufen, mehrere mit identischen Punkten; höchste Stufe nur 15. UI warnte vor fehlender Maximalstufe, zeigte zugleich KI-bewertbar. Kein Allgemeinurteil über alle Rubriken, aber konkrete nötige Validierung.
- Anschließende vollständige KI-Rubrik mit ausdrücklicher Lehrkraftanweisung erzeugte korrekt sechs unabhängige Kriterien: Einleitung 3, Hauptteil 15, Schluss 4, Schreibplan 1/6/1, Summe 30. Kein bepunktetes Sprach-/Rechtschreibkriterium. Ein eigener0-Punkte-Feedbackpfad wurde noch nicht bestätigt.
- Eigene Geschichte: 6.716 Zeichen, 1.049 Wörter mit Schreibplan und Schlussmarker. Entwurf über Reload erhalten. Nach Abgabe und Feedbackfreigabe stimmt der vollständige Schülertext bei ignorierten Leerraumunterschieden mit der Quelle überein; kein beobachteter4.000-Zeichen-Abbruch.
- KI-Ergebnis zuerst30/30. Alle sechs Kriterien mit Begründung und Empfehlung; zentrale zusammenfassende Rückmeldung. In laufender Korrektur erschien zwischenzeitlich14/14 für erst vier Ergebnisse, später vollständig 30/30. Zwischensumme und vereinbartes Maximum sollten getrennt angezeigt werden.
- Kriterienwahl hebt Textstellen farbig hervor. Beim Hauptteil wurden zunächst besonders die Stichpunkte des Schreibplans markiert; in der freigegebenen Ansicht existieren zusätzlich Markierungen aus dem Fließtext. Bloße Zitat-Existenz ersetzt keine fachliche Zuordnung.
- Hauptteil über Punkteregler auf 14,5/15 geändert. Halbpunkt-Schritte bestätigt. Nach Speichern und Freigabe zeigen Schüleransicht und neu geladene Lehrkraftansicht 29,5/30. Die lokale Lehrkraftansicht zeigte zwischenzeitlich noch 30/30: kein belegter dauerhafter Datenverlust, aber verwirrender Aktualisierungszustand.
- Korrekturarbeitsplatz: linke Schüler-/Aufgabenleiste, mittlerer Text, rechts Tabs Aufgabe/Feedback/Bewertung; Bestätigung unter dem Text, Speicherleiste bei Entwurfsänderungen. Tastaturhinweise für Schüler-/Aufgabenwechsel und Bestätigung.
- Übungseinstellungen: Anforderungen anzeigen, Sofortfeedback, Punkte anzeigen, Start/Ende, Klassenstufe, Fach. Feedbacklänge Minimal/Kurz/Mittel/Lang; Sprache von Fachsprache bis einfacher Sprache/Jugendsprache; Ton von kritisch-direkt bis anerkennend.
- QR-Dialog bündelt Link kopieren und QR-Download. Vorlagen wiederverwendbar. Eine gespeicherte Vorlage wurde in der Auswahl mit 0 Aufgaben angezeigt, obwohl die daraus erstellte Übung eine Textaufgabe enthielt.
- Handschrift auf Startseite als bald verfügbar angekündigt; an der Übung im vorhandenen Konto Schullizenz nötig. Schülereditor zeigt außerdem Foto auslesen. Keine Datei hochgeladen, keine OCR-/Handschrifterkennung als getestet behauptet.
- Bericht führt zu Zeugnistexten, nicht zum Aufsatz-Ergebnisbericht. Generator mit Curriculum links/Bewertung rechts und eigenen Kompetenzen. Bei Klasse 4 waren noch keine Curriculumdaten vorhanden; UI erklärt Import als nächsten Schritt. Hinweis auf Platzhalter statt echtem Schülernamen sichtbar; technische Datenschutzwirkung nicht geprüft.
- Weitere Grenzen: Mehrfachversuche als kommt bald markiert. Die beiden fiktiven Abgaben verbrauchten zusammen zwei Korrekturen des verfügbaren Probekontingents. Keine neue Zahlung/kein Upgrade.

## Zweite Gegenprobe: kein Schreibplan, keine Auflösung
Die eigene Vorlage wurde in einer zweiten Übung wiederverwendet. Eingabe: 43 Wörter, eine einzige kurze Geschichte ohne gesonderten Schreibplan:

> Das Tor
>
> Ich war im Garten. Da war ein Tor und ich ging durch. Dahinter war ein Vogel. Ich wollte ihm helfen. Dann war ein Bach und ich hatte Angst. Dann kam ein Turm. Plötzlich hörte ich ein Geräusch und wusste nicht weiter.

Abgeschlossener KI-Vorschlag, noch nicht von der Lehrkraft bestätigt:

| Kriterium | Vorschlag |
|---|---:|
| Einleitung Geschichte | 1/3 |
| Hauptteil Geschichte | 10/15 |
| Schluss Geschichte | 1/4 |
| Schreibplan: Einleitung | 1/1 |
| Schreibplan: drei Ereignisse | 4/6 |
| Schreibplan: Schluss | 0/1 |
| Gesamt | 17/30 |

Die KI vergibt5/8 Planpunkte, obwohl gar kein Plan abgegeben wurde. Ihre Begründung beschreibt Vogel, Bach und Turm aus dem Fließtext als Planereignisse. Auch das Gesamtfeedback behauptet eine vorhandene Planung. Das ist ein konkret beobachteter Zuordnungsfehler und eine Doppelanrechnung desselben Textmaterials. Der gute Langtext und das Fragment werden zwar insgesamt unterschieden, aber der Unterschied allein belegt keine fachlich verlässliche Bewertung.

Die schwache Gegenprobe blieb absichtlich im Zustand Feedback prüfen. Schüleransicht nach Reload: Rückmeldung noch nicht bereit, keine Freigabe. Dort wurden jedoch0/0 Punkte und Keine Punkte statt eines neutralen Ausstehend-Status angezeigt. Die Freigabegrenze hielt im beobachteten Ablauf; ihre Darstellung kann verbessert werden.

Bei der ersten Abgabe lautet das endgültige manuell bestätigte Ergebnis29,5/30, bei der zweiten bleibt 17/30 nur ein ungeprüfter KI-Vorschlag. Die Halbpunktänderung diente ausschließlich der Bedienprobe, nicht einer fachlich begründeten Neubewertung des guten Textes. Jede Abgabe wurde einmal zur Korrektur eingereicht; keine Bewertung wurde neu generiert. Zusätzlich wurden zwei Rubrikaktionen ausgelöst. Die tatsächliche Zahl interner Provideraufrufe ist unbekannt.

## Abdeckung und Grenzen
| Bereich | Tatsächlich untersucht | Grenze |
|---|---|---|
| Start und Navigation | Seitenstruktur, Sidebar, Einstieg, Roadmaphinweise | Kein vollständiger Accessibility-Audit |
| Arbeitsblatteditor | Eigene Textaufgabe, Vorschau, Titel, Druckzeilen/Linien, Werkzeugleiste | MC/Text-/Bildmaterial nur als verfügbare Komponenten gesehen |
| Bewertungsbogen | Manuelle Anforderung, Kriterium und KI-Stufen; vollständige KI-Rubrik mit Lehrkrafthinweisen | Keine generelle Gütequote,0-Punkte-Feedbackkriterium nicht separat getestet |
| Digitale Abgabe | Zwei eigene Testabgaben, Pseudonym, Langtextentwurf/Reload, Abgabe | Keine echten Klassen, keine Mehrgeräte-/Lastprüfung |
| Aufsatzkorrektur | Starker Langtext und schwaches Fragment, alle Einzelpunkte, Begründungen, Empfehlungen, Markierungen | Zwei Fälle reichen nicht zur allgemeinen Modellbewertung |
| Lehrkraftentscheidung | Halbpunkt ändern, speichern, bestätigen, Reload, Schülerfeedback | Undo und spätere Rubrikrevision nicht praktisch getestet |
| Übungsverwaltung | Übersicht/Abgaben, Suche/Status-/Spaltensortierangebote, QR-Linkdialog | Keine große Klassenliste; Such-/Sortierqualität nicht systematisch getestet |
| Vorlagen | Eigene Vorlage speichern und erneut verwenden | Aufgabenanzeige 0 widersprach realer Aufgabe |
| Export | Echte PDF-Vorschau eines Arbeitsblatts mit Kopfzeile, Aufgabe, Punkten und Antwortbereich | Kein Korrektur-/Klassen-PDF exportiert; keine Exportvollständigkeit behauptet |
| Klassen/Fächer | Verwaltungsansichten und Klasse-anlegen-Dialog | Keine echten Schüler oder neue Klasse angelegt |
| Zeugnisberichte | Generator, leeres Curriculum Klasse 4, eigener Kompetenzdialog | Kein Zeugnis erzeugt oder gespeichert |
| Handschrift | Lizenzgrenze und Foto-auslesen-Einstieg sichtbar | Keine Uploads, OCR- oder Handschriftqualitätsprobe |
| Darstellung | Tatsächlicher Desktop im vorhandenen dunklen Modus | Kein physisches iPad/Handy und keine responsive Abnahme |

Die zweite Übung wurde als SYSTEMTEST · Torfragment · fiktiv gekennzeichnet. Die erste Übung und die eigene Vorlage haben teilweise den automatisch vergebenen Arbeitsblatt-Titel; die Aufgabe und beide fiktiven Teilnahmen sind als SYSTEMTEST bezeichnet. Bestehende fremde Inhalte blieben erhalten. Keine Löschungen, Einstellungen am Konto oder neue Abos.

## Empfohlene GradeCrew-Konsequenzen
1. Breiter Lesebereich und kompakte Kriterienleiste, Textbelege per Klick; Details aufgeklappt nur für das aktuelle Kriterium.
2. Aufgabe, Originalbogen und Rückmeldung zusammen erreichbar halten. Kleine kompakte Wilma-Eingabe direkt am betroffenen Kriterium.
3. Schülergerechte Ziele von internen Bewertungshinweisen trennen; Bogen vor Durchführung versionieren.
4. Eine eindeutige Speicher-/Freigabehandlung mit aktueller Gesamtsumme. Änderungen dürfen nicht unbemerkt am alten bestätigten Stand vorbeigehen.
5. Rubrik vor Freigabe auf Summen, Maximalstufe, doppelte Stufen und vermischte Teilkriterien prüfen. KI-Ausgabe zunächst Vorschlag.
6. Fehlender Schreibplan, fehlender Schluss und nicht vorliegendes Material getrennt behandeln; keine erfundene Leistung aus anderem Textteil.
7. Rückmeldung mit konkretem nächsten Lernschritt; Sprache und Länge ruhig vorbelegen statt vier große Einstellungsblöcke im Korrekturfluss.
8. Vorlagen bewahren Aufgabe plus Rubrik. Veröffentlichungen als kompakte Liste mit klaren Aktionen; keine riesigen Vorschaukarten als alleinige Übersicht.
9. Bildmaterial, Originalhandschrift und bestätigte Abschrift unterscheiden; vorhandene Produktarbeit dazu nicht erneut implementieren.

## Konkrete Platzierung als Entwurf für GradeCrew
Diese Anordnung ist eine Empfehlung, noch keine gebaute oder abgenommene Oberfläche.

| Stelle | Inhalt | Verhalten |
|---|---|---|
| Schmale Kopfzeile | Name/Pseudonym, Aufgabe, Prüfstatus, zurück/weiter | Fester Orientierungspunkt, kein großer Hero-Bereich |
| Hauptfläche links, etwa zwei Drittel | Vollständiger Aufsatz, lesbare Zeilenbreite, Absätze, optional Original/Abschrift | Aktuelles Kriterium zeigt seine Belege; Textposition bei Wechsel erhalten |
| Rechte Leiste, etwa ein Drittel | Kompakte Zeilen Inhalt/Aufbau, Schreibplan, Sprache; Punkte rechts | Nur gewähltes Kriterium mit Begründung und nächstem Lernschritt öffnen |
| Direkt am Kriterium | Kleine Zeile Korrekturhinweis an Wilma | Ein Textfeld, kein neues großes Formular; Bogenänderung ausdrücklich als Entwurf zeigen |
| Unterer Aktionsbereich | Aktuelle Summe, offene Kriterien, Bestätigen und weiter | Einheitlicher Speicher-/Freigabestand; konkurrierende Aktionen während Speicherung sperren |
| Nebeneinstellungen | Aufgabe/Bogen ansehen, Feedbackstil, Export | In sekundärem Menü; Export ein Einstieg mit gezielter Auswahl |
| Schmale Darstellung | Zwischen Aufsatz und Bewertung wechseln | Aktuelle Textposition/Kriterium erhalten; getrennt auf echten Geräten prüfen |

Kein starres Dreispaltenraster für alle Breiten. In der Konkurrenz nehmen die zusätzliche linke Navigation, mehrere verschachtelte Karten und zwei Scrollbereiche viel Raum ein. Übernommen werden die Nähe von Text und Kriterium sowie die gezielte Detailansicht; die konkrete Gestaltung bleibt GradeCrew-eigen.

## Konkrete fachliche Prüffälle für unsere bestehende Aufsatzarbeit
- Schreibplan ausschließlich als eigener Antwortteil oder bestätigter Materialabschnitt. Ohne Plan keine aus dem Fließtext erfundenen Planpunkte. Ob dann 0 Punkte oder offen erforderlich ist, hängt von gesichert vollständig fehlend versus nicht vorliegend ab.
- Kurzer Plan ohne ausformulierten Hauptteil darf nicht als vollständiger Hauptteil bewertet werden; umgekehrten Gegenfall genauso prüfen.
- Offener letzter Satz ist keine schlüssige Auflösung. Bewertungsregel soll kreative offene Enden von abgebrochenem Text unterscheiden.
- Feedback mit 0 Punkten bleibt Rückmeldung ohne Auswirkung auf Nenner/Note.
- Pro Kriterium echte Textbelege, fachlich aus dem richtigen Antwortteil; bloßes Vorhandensein im Gesamttext genügt nicht.
- Teilweise verfügbare KI-Ergebnisse ändern das vereinbarte Maximum von 30 Punkten nicht. Offen, falsch, nicht lesbar und noch nicht geprüft sind verschiedene Zustände.
- Aktuelle Punktsumme muss nach manueller Änderung unmittelbar und nach Reload gleich sein; Vorschlag, Entwurf und bestätigte Entscheidung unterscheiden.
- Rubrikgenerator: Summe, erreichbare Maximalpunkte, widersprüchliche Stufen, zerlegte Teilkriterien und nicht eingereichte Materialien prüfen, bevor Bestätigen angeboten wird.
- Langtext bis zum Schluss über Entwurf/Reload/Abgabe/Lehrkraft/Export prüfen. Die erfolgreiche6.716-Zeichen-Konkurrenzprobe ersetzt keinen GradeCrew-Test des eigenen 20.000-Zeichen-Vertrags.
- Vorhandene private Essay-/Wilma-/Remy-/Scanarbeit gezielt ergänzen. Keine zweite Implementierung und kein neuer Deploy allein aus diesem Bericht.

## Wettbewerbseinordnung
**8/10 als Layoutvorbild für den Aufsatz-Arbeitsplatz.** Begründung: Nähe von Text und Kriterium, sichtbare Belege, getrennte Begründung/Empfehlung und schneller Aufgaben-/Schülerwechsel sind direkt nützlich. Abzüge wegen großer verschachtelter Karten, geteilter Speicher-/Freigabebedienung und missverständlicher Zwischenwerte. Die Einschätzung betrifft diesen Desktop-Arbeitsplatz, nicht das gesamte Produkt oder seine Lernwirksamkeit.

Für die allgemeine Bewertungszuverlässigkeit ist nach zwei eigenen Fällen keine belastbare Gesamtnote möglich. Der konkret beobachtete5/8 Planpunkte-Fehler muss im eigenen Qualitätslabor ein harter Gegenfall sein. KorrekturKumpel ist funktional ein direkter Wettbewerber im gemeinsamen Ablauf Aufgabe → Kriterien → Abgabe → Vorkorrektur → Lehrkraftentscheidung → Rückmeldung. Ein bloßes Versprechen einer KI-Aufsatzauswertung reicht GradeCrew als Differenzierung nicht.

## Ergänzende öffentliche Quellen und Widersprüche
- [Produktseite](https://korrekturkumpel.de/): Die gezeigte Produktgeschichte erklärt den kompletten Ablauf in sechs aufeinanderfolgenden Schritten. Eigene Empfehlung: GradeCrew ebenfalls über eine kurze echte Beispielsituation zeigen. Beworbene Zeitersparnis oder Objektivität wurde hier nicht gemessen.
- [Einführung](https://kumpeltipps.korrekturkumpel.de/guide/intro/), [Bewertungsschema](https://kumpeltipps.korrekturkumpel.de/guide/scheme/), [Korrektur](https://kumpeltipps.korrekturkumpel.de/guide/correct/), [Rückmeldung](https://kumpeltipps.korrekturkumpel.de/guide/feedback/): Hilfen erläutern den konzeptionellen Ablauf. Teilweise weichen Begriffe und Bedienfolgen vom real untersuchten Editor ab.
- [Abgabenhilfe](https://kumpeltipps.korrekturkumpel.de/guide/collect/): Beschreibt Fotozuordnung per QR und Sammelupload, nennt digitale Verteilung noch ein künftiges Feature. Digitale Abgabe funktionierte im eigenen Test bereits. Die Hilfe ist daher kein verlässlicher aktueller Verfügbarkeitsnachweis für jede Funktion.
- [Technikeinstieg](https://kumpeltipps.korrekturkumpel.de/technical/intro/): Technische Selbstdarstellung ersetzt keinen Nachweis aktueller Modelle oder gemessener Unsicherheitskalibrierung. Keine neue GradeCrew-Modellarchitektur daraus beschlossen.
- [Preisseite](https://korrekturkumpel.de/pricing/): Zeigt 9,99 EUR/Monat bzw. 99 EUR/Jahr mit einer bis Mai 2026 befristeten Einführungsangabe. [AGB](https://korrekturkumpel.de/agb/) nennen dagegen 19,90 EUR/Monat bzw. 199 EUR/Jahr. Am 09.12.2026 widersprüchlich; kein bestätigter aktueller Verkaufspreis abgeleitet. Keine Kauf-/Checkoutaktion.
- Die AGB beschreiben KI-Vorschläge und eine von der Lehrkraft veranlasste Rückmeldung. Dies passt zum beobachteten Freigabeablauf bei ausgeschaltetem Sofortfeedback. Keine rechtliche Zertifizierung oder Prüfung sämtlicher Vertrags-/Datenschutzbehauptungen.

## Nachweis und nächster Schritt
Projektzuordnung: bestehende Tasks GC-PEDAGOGY-KB-01 / GC-EXTENDED-QUESTION-TYPES-01, bestehende [Aufgabenübergabe](../../workstreams/classtime-analysis-20261208.md), Dokumentationsbranch docs/classtime-analysis-20261208 / PR 462. Nur Forschung und Dokumentation; GradeCrew-Code, CI-/Release-Stufe und Deployment werden durch diese Beobachtungen nicht verändert.

Nächster ausführbarer Schritt: Die bestehende Aufsatz-/Wilma-Facharbeit ergänzt den Gegenfall fehlender Schreibplan und einen kompakten Text/Kriterien-Entwurf auf ihrer aktuellen privaten Quelle; vorhandene Originalsnapshot-/Bestätigungs-/Textverlustschutzregeln erhalten. Stagingfreigabe und tatsächliche responsive Geräteabnahme bleiben eigene Schritte.

Alle App-Befunde wurden direkt in Chrome im angemeldeten Produkt am 09.12.2026 beobachtet. Öffentlich dokumentiert werden nur eigene fiktive Versuchsbeschreibungen, Funktionseinordnung und eigene Empfehlungen; keine Kontodaten, QR-Codes, internen Zugangsdaten oder kopierten Produktassets. Quellenstand, Beobachtung und Schlussfolgerung sind getrennt.
