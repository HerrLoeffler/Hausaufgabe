# Checkpoint KI-Korrektur

GC-PEDAGOGY-KB-01. Fachauftrag im bestehenden PR 487 und Branch docs/testguete-20261230. Schreibumfang ausschließlich dieses Verzeichnis. Hauptchat übernimmt Integration und Git-Sicherung. Der Fachauftrag hat keine gemeinsamen Dateien oder Git-Refs verändert.

## Gesicherter Umfang

START_HERE auf aktuellem GitHub-main gelesen. AGENTS, CHAT_CONTRACT, GRADECREW_STATE, TODO und workstreams/README frisch abgerufen. Bestehende korrektur.md, Quellen und Regelschema sowie methode.md und vertiefung/ARBEITSPLAN.md ausgewertet. Aktuelle Branch- und Integrationskoordination liegt im Hauptchat.

17 neue Quellenkarten C01 bis C17, davon 14 mit direkt geprüften einschlägigen Volltextabschnitten. C14 nur Abstract. C15 und C16 mit indexierten Originalvolltextabschnitten, aber gescheitertem Direktabruf. Bestehende W03, W13 und W15 wurden unter ihren bisherigen Kennungen nachgeprüft. Keine neue ID für dieselbe vorhandene Quelle.

24 Regeln KW01 bis KW24 im bestehenden Schema. Lesefassung vertiefung.md und evaluationsprotokoll.md. 16 Gegenpaare KP01 bis KP16 mit 32 Varianten, davon 15 Antwortpaare und ein Paar von Bewertungsvorschlägen bei identischer Antwort. Neun fachliche Familien. Kein Zählen der Varianten als unabhängige neue Aufgaben. Vier Varianten enthalten offene Einzelpunkte, deren Gesamtsumme null als ungeklärt bleibt. Sicher beurteilbare unabhängige Kriterien bleiben erhalten.

Keine nach Erstprüfung ungelösten vollständigen Fachkonflikte gefunden. schwierige-faelle.json enthält ein leeres Array. Quellenzugang, Metadatenprobleme und fehlender Original- oder Bewertungskontext stehen getrennt in zugangsluecken.json. Kein künstlicher Astra-Fall.

## Fachlich wichtige Grenzen

Chamieh et al. 2024 verwenden bei unlesbarem Modellausgang Zufallspunkte. Deren Modellvergleich vermischt Fachurteil und technische Auswertung. Das ist keine zulässige GradeCrew-Punktregel.

Bexte et al. 2024 finden aufgabenabhängige Ähnlichkeitsschwellen. Zur menschlichen Bewertung überwiesene Antworten werden aus der berichteten Modellgenauigkeit ausgeschlossen und definitionsgemäß als korrekt behandelt. Der Nenner bleibt entscheidend.

SURE 2026 simuliert menschliche Nachprüfung durch vorhandene Menschenurteile. Diese tragen zugleich zur Mehrheitsreferenz bei. Daraus folgt kein tatsächlich beobachteter Effekt der Arbeit mit einem KI-Vorschlag.

C10 untersucht zwei, drei und fünf semantische Kategorien. Die fünf Kategorien sind keine fünf geordneten Punktstufen. Der Befund darf nicht als Nachweis für fünfstufige analytische Teilpunktgüte übertragen werden.

C08 prüft Nachbarantworten im gemeinsamen Prompt. C17 prüft Positionen innerhalb eines Aufsatzes und findet dafür keinen eindeutigen Positionsbias. Das sind unterschiedliche Merkmale und kein nachgewiesener Quellenwiderspruch. API-Batchdateien mit unabhängigen Anfragen sind ebenfalls etwas anderes.

C11 und C12 stammen aus verwandtem Forschungsprogramm. C11 schließt kurze, nicht für gezielte Änderungen geeignete Antworten aus. C12 verwendet unterschiedliche Menschenpaare für unterschiedliche Rubriken und isoliert damit keinen kausalen menschlichen Gewichtungseffekt.

## Tatsächlich ausgeführte Prüfung

pruefen.py erfolgreich ausgeführt. VALIDIERUNG.json hält das Resultat fest. Geprüft wurden JSON, eindeutige IDs, Pflichtfelder, Quellenverweise, URL-Duplikate gegenüber dem Stammfundus, Kriteriengrenzen, Summen, null-Werte und die erfundene Kennzahlrechnung der Lesefassung. Keine Semikola in den Markdown-Lesefassungen.

Die Prüfung ist eine lokale Integritäts- und Rechenkontrolle. Sie ist keine unabhängige fachliche Abnahme, kein Quellenreview durch eine zweite Person und kein Produktnachweis. Die Gegenpaare wurden vom selben Fachauftrag entwickelt und erstmals auf Konsistenz geprüft. Eine unabhängige Gegenprüfung durch den Hauptchat steht aus.

## Grenzen und nächster Schritt

Keine Produktänderung, Runtimeprüfung, Providerwiederholung, Schülerdatenübermittlung oder Productionaktion. Keine Schulfreigabe. Zustand der Wissensarbeit im eigenen Ordner ist lokal und zur Integration übergeben, bestehender Releasezustand bleibt branch_only, solange der Hauptchat keinen anderen Nachweis liefert.

Als Nächstes sollen die Quellenkarten, neuen Regeln und Gegenpaare fachlich unabhängig geprüft und danach durch den Hauptchat integriert werden. null für einen offenen Punkt darf bei Datenbankexport nicht zu null Punkten oder einer geschlossenen Gesamtsumme werden.

Requested gpt-6.1-sol high. Actual nicht unabhängig beobachtbar. Usage und Kosten unbekannt. Keine weiteren Agenten gestartet. Keine Auslastung oder Laufzeit aus dem 16-Stunden-Höchstbudget behauptet.
