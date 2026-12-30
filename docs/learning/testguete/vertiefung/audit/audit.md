# Unabhängiger Fachaudit der Vertiefung

GC-PEDAGOGY-KB-01 · 30.12.2026, 23:30 UTC · Fachauftrag `/root/fachaudit`.
Angefordert: `gpt-6.1-sol/high`. Tatsächlich verwendetes Runtime-Modell und Aufwand: `unknown`; im Auftrag genannt, hier nicht unabhängig beobachtbar. Kein Modellwechsel, kein Astra-Aufruf, keine Delegation und keine bezahlten Provideraufrufe.

## Ergebnis und Umfang

Die gezielte Stichprobe bestätigt die wesentlichen Grenzen der untersuchten Aussagen. Kein nach vollständigem Kontext ungeklärter wichtiger Quellen-, Bewertungs- oder Regelkonflikt wurde festgestellt. `kandidaten.json` ist deshalb leer. Dies ist keine Vollprüfung aller 170 Quellenkarten und kein Produktnachweis.

Geprüft wurden MB19, MB25 und die Unterscheidung zwischen Rangordnung und Grenzentscheidung, C02/C03/C09, ausgewählte Bewertungsverträge der 20 Formatprofile, Barrierefreiheits- und Konstruktgrenzen sowie die sechs Fachprofile. Die Prüfung umfasst tatsächlich abgerufene Originaltexte und eigene Gegenrechnungen; Fundstellen und Zugangsart stehen in `befundpruefung.json`.

## Tragende Befunde

- **MB25:** Die Gegenrechnung mit Reliabilität 0,64 und Außenkorrelation 0,80 stimmt. Die Replik V11 formuliert die Schranke unscharf. Unter den dokumentierten klassischen Fehlerannahmen ist die quadrierte Beziehung richtig. Dies ist eine geklärte Einschränkung der Quelle, kein verbliebener Konflikt. [V11](https://link.springer.com/article/10.1007/s10648-025-10023-5)
- **MB19:** Lee behandelt illustrative beobachtete Grenzwerte zur Berechnung als wahre Grenzen. Der Fundus unterscheidet daher zu Recht Modellgenauigkeit von unabhängig belegter Wahrheit. [V06, S. 6–7](https://education.uiowa.edu/sites/education.uiowa.edu/files/2026-04/casma-research-report-27-archived.pdf)
- **C02/C03/C09:** Die dokumentierten Beschränkungen zu selektiver Auswertung, Parserersatz und simulierter Menschenprüfung sind am Original nachvollziehbar. Aus diesen Arbeiten folgt weder ein universeller Konfidenzwert noch eine heutige Wilma-Genauigkeit. [C02](https://aclanthology.org/2024.bea-1.11.pdf), [C03](https://aclanthology.org/2024.bea-1.25.pdf), [C09](https://www.mdpi.com/2504-4990/8/3/74)
- **Formate:** F02 und F08 stimmen in allen 16 beziehungsweise sechs endlichen Antwortmustern. F01/F03 grenzen blindes Raten richtig als Modellannahme ein. F09/F10/F14 trennen technische Zugänglichkeit von fachlicher Gleichwertigkeit. Der H5P-Bericht gilt nur für seinen genannten Produktumfang. [WCAG 2.2](https://www.w3.org/TR/WCAG22/), [H5P-ACR](https://h5p.com/pdfs/h5p-vpat-april-2026.pdf)
- **Fächer:** Lehrplanprofile begründen die beschriebenen fachlichen Zielhandlungen, jedoch keine drei- oder vierteiligen verbindlichen Punkteschlüssel. Die ISB-Empfehlung zu 20 Teilpunkten ist korrekt wiedergegeben; sie ist keine empirische Reliabilitätsschwelle. [ISB-Leitfaden, S. 12](https://www.isb.bayern.de/fileadmin/user_upload/Mittelschule/Faecheruebergreifendes/Leitfaden_Kompetenzorientierter_Unterricht_MS_2019.pdf)
- **A04:** Bestehende Quellen-ID beibehalten. In den sechs geprüften Quellenregistern stehen 170 Datensätze mit 170 verschiedenen IDs und ohne identische, am Ende um `/` bereinigte URLs. A04 kommt als Quellenkarte genau einmal vor. Die Nachprüfung ist keine neue Quelle. Titel-/DOI-Dubletten mit verschiedenen URLs wurden damit noch nicht vollständig ausgeschlossen.

## Redaktionelle Präzisierungen und verworfene Verdachtsfälle

F06 nennt die Infinitive und das Präteritum bereits im Feld `passendes_beispiel`. Nach vollständigem Lesen besteht deshalb kein fachlicher Widerspruch. Für eine einzeln herausgelöste Nutzung des Feldes `punktevertrag` sollten diese Angaben dort wiederholt werden. Die erste isolierte Vermutung eines zu engen Schlüssels wird ausdrücklich nicht als bestätigter Fehler geführt.

F20 nennt einen Probepunkt im Raster. Wenn dieses Raster den Lernenden zugänglich ist, ist das Kriterium transparent. Zur eigenständigen Verwendung des kurzen Aufgabentexts sollte dort zusätzlich „und überprüfe dein Ergebnis durch eine Probe“ stehen. Dies ist eine klare redaktionelle Verbesserung; ohne Behauptung, dass im realen Unterricht ein verborgenes Kriterium vorlag. Der ISB-Leitfaden erlaubt die Transparenz über Aufgabenstellung oder Raster. [S09, S. 8](https://www.isb.bayern.de/fileadmin/user_upload/Mittelschule/Faecheruebergreifendes/Leitfaden_Kompetenzorientierter_Unterricht_MS_2019.pdf)

## Grenzen und Übertragung

Die wissenschaftlichen Studien und Methodenbeiträge sind für Prüfpläne und Fehleranalysen geeignet. Hochschulstichproben, Benchmarks und modellierte Grenzen liefern keine lokale Güte für bayerische Mittelschulklassen. LehrplanPLUS hat für fachliche Ziele dieser Schulart hohe unmittelbare Relevanz; KMK-Abschlussstandards ersetzen keinen Jahrgangs- und Unterrichtsnachweis. Anbieterberichte und technische Dokumentation belegen Eigenschaften fremder Systeme, keine GradeCrew-Funktion oder Konformität.

Der direkte PMC-Zugang zu I03 war durch eine Browserprüfung gesperrt; indexierte Originalabschnitte zum Plus/Minus-Verfahren waren lesbar. Diese Grenze war im Fundus bereits vermerkt und wird nicht in eine neue Volltextbestätigung umetikettiert. Weitere im Fundus als Abstract oder eingeschränkt gekennzeichnete Texte wurden hier nicht pauschal aufgewertet. Einzelfallentscheidungen zu Nachteilsausgleich, Notenschutz und Ersatzdarstellungen bleiben beim zuständigen schulischen Verfahren.

START_HERE.md und die verlinkten Arbeitsregeln wurden vom aktuellen main abgerufen, lokale AGENTS/CHAT_CONTRACT gelesen. Der Hauptchat hält die gemeinsame Branch-/PR-/Übergabesicherung. Dieser Unterauftrag schreibt ausschließlich hier unter `audit/`, führt keine Git-, Produkt- oder Deployaktion aus und verarbeitet keine echten Schülerdaten. Die Artefakte sind lokale Dokumentation; ein Commit, eine Integration oder Produktivfreigabe wird dadurch nicht behauptet.

Nächster ausführbarer Schritt: Hauptchat übernimmt gegebenenfalls die zwei redaktionellen Präzisierungen und integriert diese Audit-Artefakte mit seinem bestehenden Checkpoint.
