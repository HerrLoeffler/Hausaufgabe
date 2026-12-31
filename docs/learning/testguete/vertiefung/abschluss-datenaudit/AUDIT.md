# Unabhängige Kontrolle der Antwortprobe und ihres Datenimports

GC-PEDAGOGY-KB-01 · Fachauftrag `/root/abschluss_datenaudit` · ursprünglicher Abschluss 31.12.2026, 00:32 UTC; Belegaktualisierung 00:37:20 UTC. Angefordert Sol/high, tatsächliches Modell und tatsächlicher Aufwand unbekannt. Eigener Schreibumfang ausschließlich dieses Verzeichnis. Keine Git-Schreibaktionen, Produktaufrufe, Providerstarts oder Deployments. Die Korrekturen am Auswertungs- und Importcode führte der Elternauftrag aus.

**Ergebnis:** Die vorhandenen Originaldaten haben passende Nenner, vollständige Urteile und erhaltene technische Fehlzustände. Die im Review nachgewiesenen Validierungslücken sind im abschließend geprüften lokalen Code geschlossen. Zwölf gezielte Grenzproben werden jetzt mit `ValueError` abgewiesen. Die einzige fachliche Abweichung vom historischen Antwortschlüssel ist der bereits separat geklärte Referenzfehler WB-GP04-09. Es bleibt keine weitere bestätigte technische Lücke im beauftragten Prüfbereich offen.

## Fixierter Prüfbereich und Belege

Gelesen wurden der aktuelle GitHub-main-Einstieg einschließlich AGENTS, CHAT_CONTRACT, Workstreamregeln und Skillzuordnung sowie die vorhandene Aufgabenübergabe. GitHub bestätigte PR487 als offenen Entwurf von `docs/testguete-20261230` nach main, Basis `4e09043cecda5003986c6db71d16b0b2f3447b30`, zuletzt gelesener Remote-Head `b87a17b611f42e3e3fa0512d28c7364dc4376a18`. Die danach lokal parallel geänderten Dateien werden ausdrücklich über Bytehashes fixiert; der letzte Retest ist kein CI- oder Commitnachweis.

Der Skill `gradecrew-review-retro` wurde für diesen begrenzten Review verwendet. Anforderung und Standards wurden getrennt geprüft. Der Datenreview ist unabhängig von der ursprünglichen Konstruktion und den sechs fachlichen Urteilen. Dies ist ein einzelner Datenreview; es werden keine zwei unabhängigen Datenreviewer behauptet.

- [pruefen.py](pruefen.py) zählt die tatsächlich gespeicherten IDs und Kriterienkoordinaten, prüft Originale und SQLite-Rückwege, vergleicht anschließend mit der vorhandenen Auswertung und führt semantische Fehlerproben nur in temporären Kopien aus.
- [pruefbeleg.json](pruefbeleg.json) fixiert den abschließend geprüften Code, die nun 24 Dateien des Prüfverzeichnisses, die Nenner, technischen Fälle, aktuellen Referenzunterschiede und alle zwölf Grenzproben. Codehashes werden vor und nach dem Durchlauf auf Gleichheit geprüft.
- [pruefbeleg-vor-korrektur.json](pruefbeleg-vor-korrektur.json) erhält den ersten tatsächlich ausgeführten Durchlauf mit den noch akzeptierten ungültigen Werten und dem trotz veränderten Schlüssels ausgegebenen Bericht. Dieser Beleg enthält die damals geprüften Codehashes und wird nicht nachträglich zu einem Test des korrigierten Codes umgedeutet.
- [beleg-aktualisierung.json](beleg-aktualisierung.json) hält den gezielten Nachlauf fest: Neu sind ausschließlich `README.md` und `ergebnisse-original.json` im Antwortprobeverzeichnis. In `klaerungen.json` wurde `festgehalten_am` vom versehentlichen zukünftigen Zeitpunkt 00:36 auf den tatsächlichen Zeitpunkt 00:34:08 UTC korrigiert. Alle drei Codehashes, Originaleingaben, Schlüssel, Urteile, Nenner und historischen Vergleichsergebnisse sind unverändert; keine Datei wurde entfernt. Die zwölf Grenzproben weisen ihre Fehler weiterhin ab. Der Vor-Korrekturbeleg ist bytegleich erhalten. Dieser Nachlauf erweitert den Reviewumfang nicht.

Abschließende Code-SHA-256:

| Datei | SHA-256 |
| --- | --- |
| vertiefung.py | `5755619830ccdc67201e941a0e5f4141d16e158b13c5d3c7229cf0d31212e2e6` |
| auswertung.py | `5a8521e3da661b887a20c65bbe27e23bd6f71567859f5cd6c38a271a8a093041` |
| antwortprobe.py | `e0f4afaec69bab5e28987697c1f0364f0f5fd74019f242c2fbacf548058c0715` |

## Anforderungsachse: tatsächliche Daten und Nenner

Die Zählung verwendet keine vorab programmierten Trefferquoten. Sie zählt eindeutige Eingaben, Rubrikkoordinaten und numerische beziehungsweise offene Referenzwerte direkt aus den Dateien. Alle sechs Urteile haben genau die zur jeweiligen Eingabe gehörenden IDs, gültige Vektorlängen, Punktwerte und Zustände. Alle Eingabehashes in den sechs Metadateien stimmen mit den tatsächlichen eingefrorenen Bytes überein.

| Bereich | Familien | Antworten | Kriterien | numerisch | technisch offen |
| --- | ---: | ---: | ---: | ---: | ---: |
| Mathematik / Natur und Technik | 10 | 120 | 372 | 368 | 4 |
| Deutsch / GPG | 10 | 103 | 360 | 357 | 3 |
| Englisch / Wirtschaft und Beruf | 10 | 113 | 419 | 418 | 1 |
| Ein Durchgang über alle Bereiche | 30 | 336 | 1.151 | 1.143 | 8 |

Jeder der beiden Prüfdurchgänge erhält im historischen Schlüsselvergleich 336 passende Handlungszustände, 335 passende vollständige Vektoren, 1.150 passende Kriterienentscheidungen und 1.142 passende numerische Werte. Alle acht offenen Kriterien bleiben offen. Die einzige abweichende ID ist bei beiden Prüfern WB-GP04-09. Diese Zahlen beschreiben den Vergleich mit dem ursprünglichen synthetischen Schlüssel. Sie sind keine Produkt-, Modell-, Schul- oder Lernwirksamkeitsmetrik. Verwandte Antworten einer Familie sind abhängig; zwei Durchgänge machen daraus weder 60 unabhängige Familien noch 672 unabhängige reale Schülerleistungen.

Vier technische Kontrollantworten tragen zusammen die acht offenen Kriterien:

| Fall | erhaltener Vektor | Grund der Nichtbeurteilbarkeit |
| --- | --- | --- |
| WB-MA01-12 | `[null,null,null]` | Originalfoto fehlt; tatsächliche Abgabe unbekannt. |
| WB-MA05-12 | `[null,1,1]` | Allgemeine Formel abgeschnitten; Zahlenwert und Probe sicher erhalten. |
| WB-DE04-11 | `[null,null,null]` | Nur möglicherweise automatisch veränderte Hilfsfassung; ursprünglicher Wortlaut fehlt. |
| WB-EN04-11 | `[1,1,null]` | Originalzeilen A/B vorhanden, C-Zeile technisch nicht übertragen. |

Die vollständigen Hinweise stehen in den eingefrorenen Eingaben und bleiben in der Datenbank beziehungsweise im Fall-Detail erhalten. Die lesbare Katalogausgabe für WB-DE04-11 wurde zusätzlich direkt geprüft: Sie zeigt `nicht_verfuegbar`, den Eingangsstatus und die drei `null`-Punkte. Die aktuellen Familienverträge sind in `antwortfamilie.daten` unverändert enthalten. Ein absichtlich vollständig leerer Urteilsdurchgang über die tatsächlichen 120 Mathe-/NT-Eingaben behält die Nenner 120 Antworten, 372 Kriterien, 368 numerische und vier offene Kriterien; fehlende Urteile verbessern den Nenner somit nicht.

## Historische Referenz und aktuelle Klärung

Die ursprünglichen Bankdateien und eingefrorenen Eingaben/Schlüssel bleiben unverändert. Für jede eingefrorene Antwort wurde `prueferwartung` byteinhaltlich gegen die gespeicherte Originalreferenz geprüft. Alle sechs Urteile sind vollständig importiert, und sämtliche Dateien des Prüfverzeichnisses liegen mit ihrem tatsächlichen Hash und vollständigem Text in `artefakt` vor. SQLite-Integrität und Fremdschlüssel sind ohne Befund.

WB-GP04-09 hat historisch `[0,0,0,0]`; beide getrennten Fachurteile haben `[0,0,0,1]`. Die aktuelle `referenzfall`-Sicht liefert nach gesonderter Klärung `[0,0,0,1]`, während `prueferwartung` den alten Vektor behält. Dies ist die einzige solche Differenz im vollständigen Datenbankvergleich aller 336 Antworten. Der lesbare aktuelle Katalog zeigt ebenfalls `[0,0,0,1]`. Die frühere Prüfleistung wird durch die spätere Referenzklärung nicht rückwirkend umgeschrieben oder als neue Erfolgsprobe gezählt.

## Standardsachse: priorisierte Befunde und Retests

Die Priorität gilt innerhalb dieses lokalen Wissens- und Nachweispakets; sie bezeichnet keinen belegten Produktfehler.

| Priorität | Befund im ursprünglichen Leseweg | Wirkung | Abschlussstatus und tatsächlicher Retest |
| --- | --- | --- | --- |
| Hoch | `reports()` und der damalige Import prüften historische Bytes nicht gegen ihre Anker. | Ein veränderter Antwortschlüssel konnte eine scheinbar historische Auswertung erzeugen. | **Geschlossen.** Ein in tmp geänderter Schlüssel bei unverändertem Manifest wird sowohl im Bericht als auch im DBimport abgewiesen. |
| Mittel | `evaluate()` akzeptierte `true` als Punkt 1, negative/übermaximale Werte und NaN sowie einen undefinierten Status. | Falsche Treffer oder nichtendliche Abweichungswerte konnten als Auswertung ausgegeben werden. | **Geschlossen.** Alle fünf direkten Proben sowie ein boolescher Punkt im importierten Urteil werden abgewiesen. |
| Mittel | Die deklarierte Eingabebindung in Prüfermetadaten war zunächst kein geprüftes Importkriterium. | Eine abweichende deklarierte Eingabe konnte neben dem Urteil unbemerkt archiviert werden. | **Geschlossen.** Ein falscher deklarierter Hash wird im Bericht und im DBimport abgewiesen. Das verifiziert die deklarierte Bindung, nicht das tatsächliche Leseverhalten. |
| Mittel | Ein boolescher Rubrikhöchstwert in einer aktuellen Bank wurde beim DBimport akzeptiert, obwohl der strengere Auswertungsweg ihn ablehnt. | Zwei Zugangswege behandelten dieselbe ungültige Rubrik unterschiedlich. | **Geschlossen.** `max_punkte: true` in einer temporären Kopie der tatsächlichen Mathebank wird abgewiesen. |
| Zusätzliche Integritätskontrolle | Bereichsfremde Urteils-ID bei unverändertem historischen Prüfstand. | Gefahr einer Zuordnung zu einem nur zufällig bereits existierenden Fall. | **Bestanden.** Der Import weist die bereichsfremde ID ab; Fremdschlüsselexistenz allein reicht ihm nicht mehr. |

Die 12 Grenzproben prüfen beobachtbare Verträge anhand echter Zeilen und gezielt veränderter Kopien. Sie spiegeln keine internen Schleifen oder SQL-Ausdrücke als vermeintlichen unabhängigen Sollwert. Originale wurden weder für die Proben verändert noch für einen nachträglichen Erfolg passend gemacht.

## Verbleibende Grenzen und nächster Schritt

Keine weitere bestätigte technische Lücke im beauftragten Bereich. Nicht vorgenommen wurden eine neue vollständige fachliche Zweitbewertung aller Antworten, unabhängige Lehrkraftabnahme, Produktanbindung, CI, Browser-/Gerätetest oder Deployment. Die Prüfermetadaten bleiben Selbstauskunft zu gelesenem Kontext; eine passende Hashdeklaration beweist weder das tatsächliche Runtime-Modell noch den Ausschluss jedes fremden Kontexts. Source-/Manifeständerungen bleiben zusätzlich über Git-Historie und den gesicherten Commit zuzuordnen.

Nächster ausführbarer Schritt beim Elternauftrag: die geprüften lokalen Änderungen und diesen Auditstand gemeinsam sichern und dabei die Codehashes mit dem gesicherten Snapshot abgleichen. Stufe weiterhin `branch_only`; keine Produkt- oder Releasefreigabe.
