# GC-PEDAGOGY-KB-01 · Antwortbank Englisch und Wirtschaft/Beruf

Stand 2026-12-31T00:15:03.822880+00:00. **ReferenzENTWURF; lokal zur Integration und getrennten Gegenprüfung bereit.** Verantwortlich: delegierter Fachauftrag `/root/antwortbank_englisch_wib`; Chat-Link unbekannt. Wissensbranch/PR laut Hauptauftrag: `docs/testguete-20261230`, PR 487, Stufe `branch_only`. Letzter vom Hauptchat gemeldeter gesicherter Remote-Stand: `b87a17b6`; dies ist keine eigene neue Remote-Prüfung. Das Committen/Pushen der jetzigen lokalen Dateien, aktuelle PR-/CI-Nachweise und gemeinsame TODO-/Workstream-Pflege liegen beim Hauptchat. Ein Text-Checkpoint sichert diese lokalen Dateien nicht in Git.

## Erledigter Umfang

Schreibscope ausschließlich `docs/learning/testguete/vertiefung/antwortbank-englisch-wib/`. Zehn verschiedene Aufgabenfamilien EN01–EN05 und WI01–WI05, 113 einzeln formulierte Antwortvarianten, 419 Kriterienwerte, davon ein tatsächlich ungeklärter Wert. Die Varianten sind verwandte Entwicklungsbeispiele derselben zehn Aufgaben, keine unabhängigen neuen Schülerleistungen.

Alle Familien enthalten vollständiges fiktives Material, Auftrag, beobachtbares Lernziel, Jahrgangsbereich mit offener Unterrichts-/Klassenzuggrenze, 2–4 getrennt bepunktbare Kriterien à 1 Punkt, Alternative, lokale Widerspruchsregel, Folgefehlerregel und Sprachgrenze. Englischlesen wird nicht nach schönem Deutsch beurteilt; gezielte Sprachrichtigkeit steht nur in EN03/K4 und EN04 im Raster. WiB erlaubt unterschiedliche begründete Ziele und Präferenzen; Zahlen/Preise/Betriebe/Personen sind erfunden. Es wird kein Hören, keine Aussprache und keine reale praktische Durchführung aus Text behauptet.

WB-EN04-11 hält die technisch fehlende C-Zeile mit `null` und offener Gesamtsumme von drei bestätigt leeren Originaltexten auseinander. Alle anderen inhaltlich fehlerhaften oder widersprüchlichen Beispiele sind durch den jeweiligen vollständigen Punktevertrag entscheidbar und erhalten gewöhnliche 0/1-Vektoren. Die bewusste Differenz zwischen methodischem Folgefehlerpunkt und richtiger Sachentscheidung ist in WI01/WI03 ausdrücklich begrenzt.

Dateien: `familien.json`, `README.md`, `nachpruefung.json`, `kandidaten.json`, `pruefen.py`, `validierung.json`, dieser Checkpoint. Keine Änderung an gemeinsamen Stammdateien, Produktcode, Runtime, Pool, Quellenregistern oder `sources/`. Keine Git-/Provider-/Deployaktion, keine Delegation und keine echten Schülerdaten in diesem Teilauftrag.

## Modell und Budget

Angefordert: `gpt-6.1-sol` / `high`, begründet durch Trennung von Sprach-/Fachbewertung, lokale Widersprüche, gültige Alternativwege und kriterienspezifische Folgefehler. Beobachtetes tatsächliches Runtime-Modell/Effort: `unknown`. Usage/Kosten und tatsächliche Laufzeit des Gesamtauftrags: `unknown`. Keine neuen Reservierungen, externen Request-IDs oder kostenpflichtigen Starts. Es wird keine 16-Stunden-Arbeit aus der Budgetfreigabe abgeleitet.

## Gelesene Grundlagen

Aktuelles GitHub-main: START_HERE, AGENTS, GRADECREW_STATE, TODO und workstreams/README. Lokal: AGENTS, CHAT_CONTRACT, CHAT_RECOVERY, ARBEITSPLAN, NUTZUNGSVERTRAG, Assurance-Einstieg und beide Rollenbriefs, Aufgabenprinzipien und relevante Katalogeinträge, Fachprofile SB04/SB06 und passende SF-/KW-/K-Regeln. Der Live Development Status und die tatsächliche Git-/PR-Sicherung werden vom Hauptchat geführt, da dieser Fachscope keine Git-Aktionen vorsieht. Kein eigenständiger zweiter Projektstand oder Deploymentnachweis aus den gelesenen historischen Runtime-Einträgen.

Verwendete Fachprofile: SB04 und SB06. Verwendete Quellen-IDs: S03, S05, S08, W01, W05, W07, W16, W18. Die konkreten Punkteverträge sind eigene Entwürfe. Der vorhandene Quellenzugang und Transfergrenzen werden übernommen; kein neuer Originalvolltextaudit. W05/W07 betreffen andere Fächer/Länder und begründen hier nur die Vorabklärung von Alternativwegen und Methodenpunkten, keinen amtlichen Mittelschulschlüssel. Regel-IDs (30 vorhandene Kennungen): K01, K02, K03, K04, K05, K06, K07, K08, K09, K12, KW01, KW02, KW03, KW04, KW06, KW07, KW09, KW11, KW14, KW22, KW24, R12, SF01, SF04, SF05, SF06, SF07, SF11, SF13, SF14. Passende Aufgabenanregung: VIS10 Textbeleg für EN02 und VIS12 Tabelle für die wirtschaftlichen Datenvergleiche; es wird kein neuer Renderer oder UI-Weg gebaut. Der tatsächliche Antwortweg ist freier Text.

Skill `verification-before-completion` gelesen und angewandt. `gradecrew-learning-handoff` ist nach dem Arbeitsplan für diesen Wissensauftrag nicht passend und wurde nicht angewandt. Keine Skillinstallation, Modellumschaltung oder neue Freigaberunde ausgelöst.

## Tatsächlich ausgeführte Prüfung

1. Vollständiger zweiter Lesedurchgang über alle 10 Familien und 113 Antworten mit ihren gültigen Materialien/Rubriken/Punkteverträgen.16 kritische Ergebnisprüfungen in `nachpruefung.json`. Dies ist eine Eigenprüfung des Autors, kein unabhängiger Sol-Lauf und keine Lehrkraftreferenz.
2. Reproduzierbar ausgeführt: `python3 -B docs/learning/testguete/vertiefung/antwortbank-englisch-wib/pruefen.py`. Aktuelles Ergebnis: `bestanden`, keine Fehler. Prüfung von JSON/Schema, eindeutigen IDs, vorhandenen Regel-/Quellen-/Fachprofilkennungen, Rubriken, allen Vektorlängen/Summen, echter offener Gesamtsumme, Review-Hash und Kandidatenverweisen.
3. Unabhängige Rechenoperationen im lokalen Prüfer: Budget 78/53/25/10, Grundpreise 0,80/0,75/0,70 je 100 g mit einzig zulässiger Packung B, Projektkosten 52/54, Ankunft Q 8:40/P 9:00 und frühester Planabschluss 9:50. Neun vollständige Arbeitspläne für K1–K3 nachgerechnet; andere Freitexte werden dadurch nicht automatisch semantisch benotet.
4. Zwei zunächst zu breit formulierte Kriteriumsbeschreibungen präzisiert: WI03 akzeptiert das eindeutige Betragspaar 52/54 auch ohne ausgeschriebene Differenz; WI04 verlangt keine zusätzliche Rechnung für die nicht gewählte Alternative. EN04 behält die Ausgangsverben ausdrücklich im Auftrag. Keine bestehende erwartete Wertung wurde dafür geändert. EN01 hat einen zusätzlichen sachlich anderen Rücknahme-/Korrekturfall erhalten.

Gebundene Familienfassung SHA-256: `8d7b9ed005285478ba071af711e21437f36d7d0acc4c84b43857b6adbed3fcf4`. Dieser Hash bindet Inhaltsreview und Strukturprüfung an dieselbe Datenfassung; er ist kein Commit-, CI- oder Deploybeleg.

`kandidaten.json` ist leer. Aus der Eigenprüfung blieb keine wichtige Fachfrage übrig, die nach vollständigem Kontext und geklärtem Vertrag noch Astra benötigte. Ungewöhnliche Beispiele, fehlende Lehrkraftabnahme und technische Nichtübertragung sind keine künstliche Astra-Quote. Ergibt die getrennte Gegenprüfung eine wichtige ungelöste Vektorabweichung, werden bisheriger und neuer Befund mit vollständigem Vertrag zuerst abgeglichen; danach gegebenenfalls ein konkreter Kandidat ergänzt.

## Anlassbezogene Kontrollen und Grenzen

| Kontrolle | Status im benannten Scope | Beleg und Grenze |
|---|---|---|
| SEC02 | nicht geprüft für Git-Historie | Nur eigener neu formulierter Dokumentinhalt gelesen; keine echten Schlüssel eingefügt und kein Secretzugriff erforderlich. Kein Repo-/Historyaudit oder Rotationsnachweis behauptet. Git-Sicherung beim Hauptchat. |
| PRIV07 | erfüllt für diese synthetischen Beispieldateien | Keine Schüler-/Konto-/Klassen-/Betriebsdaten importiert; Figuren und alle Zahlen im Material ausdrücklich erfunden. Keine Aussage zu Datensparsamkeit der bestehenden Runtime. |
| PRIV12 | erfüllt für die Aussagen dieser Dokumente | ReferenzENTWURF, tatsächliche Prüfungen, angefordertes/unknown Modell, fehlende unabhängige Referenz und Transfergrenzen ausdrücklich genannt. Keine Erfolgsquote aus eigener Erzeugung, keine Lernwirkungs-, Schul- oder Produktfreigabe. |

Code/Dateien: lokal. CI: in diesem Teilauftrag nicht gestartet oder beurteilt. Integration: durch Hauptchat noch zu sichern. Staging-Hosting/Functions/Rules: keine Aktion. Physisches Gerät und Lehrkraft-/Schülerpilot: nicht durchgeführt. Production: keine Aktion und unverändert. Kein Browserprozess oder UI-Test erforderlich, da keine Oberfläche geändert wurde.

## Nächster einzelner Schritt

Hauptchat prüft den vollständigen gelieferten Scope, sichert ihn im vorhandenen PR 487 und friert anschließend getrennte neue Gegenprüfungseingaben ohne Erwartungsschlüssel nach Familie ein. Diese offen geschlüsselten 113 Entwicklungsvarianten dürfen nicht als unbekannte unabhängige Prüfstichprobe ausgegeben werden. Vor Veröffentlichung bleibt die fachliche Lehrkraftreferenz offen.
