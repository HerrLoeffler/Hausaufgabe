# Inhaltsabnahme der neuen synthetischen Fälle

GC-PEDAGOGY-KB-01 · 30.12.2026, 23:36 UTC · Fachauftrag `/root/fallabnahme`.
Angefordert: `gpt-6.1-sol/high`, wegen der Prüfung unterschiedlicher Bewertungsverträge, semantischer Widersprüche und Kompetenzschlussgrenzen. Tatsächliches Runtime-Modell und Aufwand: `unknown`. Keine neuen Agenten, Providerstarts, Git-Aktionen oder Produktänderungen durch diesen Auftrag. Die gemeinsame Sicherung übernimmt der Hauptchat.

## Ergebnis

In den **356 neuen Fällen** wurde kein falscher vorgegebener Punktevektor und kein Rechenfehler des Erwartungsschlüssels festgestellt. Drei kleine Präzisierungen sind vor Abschluss zu integrieren: ein grammatischer Fachbegriff in FG06, eine chemisch unzutreffende Belegformulierung in KP01B und eine lokale Kontextlücke in MG24-A. Der Hauptchat hat die Übernahme dieser drei Präzisierungen bestätigt; dieser Bericht behauptet ihre Integration noch nicht.

Die Prüfung erfolgte mit offenem Schlüssel. Sie ist eine zusätzliche Inhaltsabnahme des synthetischen Entwicklungsbestands und **keine neue Blindmessung**, empirische Validierung oder unabhängige schulische Lehrkraftreferenz. Die frühere 40/40-Kategorien- und 24/24-Vektorübereinstimmung der beiden Sol-Durchgänge wird dadurch weder neu berechnet noch erweitert. Es bleibt kein wichtiger ungelöster Fachkonflikt mit vollständigem Kontext für Astra; `kandidaten.json` ist deshalb leer. Eine Quote wurde dafür nicht erzeugt.

## Tatsächlich geprüfter Umfang

Alle Aufgaben, Kontexte, Varianten und Erwartungen der folgenden sieben Dateien wurden inhaltlich gelesen und abgeglichen. Die unveränderten Eingabehashes dieses Prüfsnapshots und sämtliche Fall-IDs stehen in `befundpruefung.json`.

| Bestand | Explizite Paare | Varianten oder Einzelbeispiele |
|---|---:|---:|
| `pruefung/regelgegenpaare.json` | 58 | 116 |
| `pruefung/spezialgegenpaare.json` | 39 | 78 |
| `messung/gegenpaare.json` | 25 | 50 |
| `formate/gegenpaare.json` | 20 | 40 |
| `korrektur/gegenpaare.json` | 16 | 32 |
| `pruefung/unbekannt-eingaben.json` mit `unbekannt-schluessel.json` | – | 40 |
| **Summe** | **158** | **356** |

Die 40 Einzelbeispiele enthalten 24 Antworten aus sechs Rubrikfamilien, zwölf Emmi-Fälle und vier Fälle zur Beurteilung einer Bewertungsregel. Es sind keine weiteren 20 expliziten Gegenpaare. Die alten 30 T-Fälle gehören nicht zu diesem Scope. Unterschiedliche Varianten einer Familie werden nicht als voneinander unabhängige neue Aufgabenfamilien ausgegeben. Die gemeldete Zuordnung aller 160 Regeln wurde hier nicht nochmals als vollständiges Quellen- und Regelregister auditiert.

Zusätzlich wurden 20 feste Rechenkontrollen ausgeführt. Dazu gehören Grundpreise, Rabattrückrechnung, Anteile, Grenzwerte ohne vorzeitiges Runden, Flächen und Folgeoperationen sowie die gesetzten Modellrechnungen MG03/MG25. Für FG02 wurden alle 16 Auswahlmengen und für FG08 alle sechs Reihenfolgen unabhängig enumeriert. Diese Rechenkontrolle prüft den dargestellten Vertrag; sie behauptet keine Überlegenheit des Bewertungsschemas oder tatsächliche Modellpassung realer Daten.

## Konkrete Befunde

- **FA01 · FG06, Lernziel/Kontext/a.entwurf:** `gehen` und `schreiben` sind die vorgegebenen Infinitive bzw. Grundformen, keine Wortstämme. Diese Bezeichnung ersetzen. Die Präteritumsformen `ging`/`schrieb` und die Unterscheidung zwischen freier Bildung und Wiedererkennen bleiben richtig; die Punkte ändern sich nicht.
- **FA02 · KP01B, erster Beleg:** „Flüssigkeit ist im gegebenen Kontext nur Wasser“ setzt die flüssige Salzlösung fachlich falsch mit reinem Wasser gleich. Den Beleg auf die im Zusammenhang mit dem zurückbleibenden Salz plausible alltagssprachliche Umschreibung des verdunstenden Wasseranteils beziehen. Der Vektor `[1,1]` bleibt unter dem ausdrücklich alltagssprachlich offenen Vertrag vertretbar; keine Neubewertung verlangen.
- **FA03 · MG24-A, Kontext/fall:** Der Kontext nennt eine von zwei Vergleichsaufgaben als richtig. Der positive Fall behauptet darüber hinaus eine bestimmte Reihenfolge und den fehlenden Beleg als Fehlerart. Diese Details entweder im Kontext nachweisen oder die Rückmeldung neutral auf eine richtige und eine nicht erfüllte Aufgabe begrenzen. Dies ist eine fehlende lokale Angabe, kein ungelöster psychometrischer Streitfall und kein Rechenfehler.

Die vollständigen ursprünglichen Belege, betroffenen Felder und konkreten Änderungen stehen maschinenlesbar in `befundpruefung.json`. Die eingefrorenen UV-Eingaben und ihr Erwartungsschlüssel benötigen aus dieser Abnahme keine Änderung.

## Bestätigte Bewertungsgrenzen

`null` bedeutet bei KP10B, KP11B, KP12B und KP13B ungeklärt, nicht null Punkte. Sichere unabhängige Kriterien bleiben erhalten; die Endsumme bleibt offen. FG15 behandelt den belegten Mikrofondefekt ebenfalls als technisch nicht beurteilbar. Die Fälle rechtfertigen weder das Streichen unklarer Kriterien aus dem Nenner noch ihre automatische fachliche Nullwertung.

KP06 und FG13 setzen eine ausdrückliche Folgefehlerregel konsistent um. Der Fehler im ersten Wert bleibt vom richtigen Weiterrechnen getrennt. Das ergibt keine allgemeine Pflicht, in jedem Raster dieselbe Folgefehlertoleranz anzuwenden. KP16 zeigt zutreffend, weshalb eine richtige Gesamtsumme einen auf das falsche Kriterium verschobenen Punkt nicht heilt.

FG19 ist unter seinem vollständigen Vertrag richtig geklärt: Zwei richtige Anteilsrechnungen und der richtige Vergleich stützen den Schluss. Der redundante weil-Satz begründet ihn nicht zusätzlich, entwertet den vorhandenen Rechnungsbeleg aber nicht. Ein reiner Zirkelschluss ohne die Rechnungen wäre ein anderer Fall. Ein Sprachsatz ist hier kein zusätzlich verlangtes Kriterium.

FG08, FG20, KP04 und GP039 erhalten fachlich richtige alternative Ordnungen bzw. Lösungswege. Ein Musterweg ist ohne entsprechenden Auftrag keine weitere Bedingung. Die Fallbeispiele sind dennoch keine erschöpfende Liste aller zulässigen Freitextantworten. Lokale Widersprüche müssen auf das betroffene Kriterium bezogen bleiben; nicht jeder Zusatzfehler löscht alle unabhängigen richtigen Leistungen.

## Transfer und Sachsprachlast

**Ein allgemeines Verbot ungeübter Transferaufgaben wäre eine falsche Verallgemeinerung.** R13 und GP013 unterscheiden einen neuen Anwendungskontext von einer neuen Methode. Bekannte Begriffe und Methoden können in einer neuen Situation angewendet werden. Auch eigenständiger Transfer oder Strategieentwicklung kann das ausdrückliche Lernziel sein; verlangt werden muss dann genau dieser begründete Anforderungsumfang. Aus GP002B, GP013B und SG02B folgt kein Gebot, nur identisch vorgeübte Aufgaben zu stellen. Umgekehrt legitimiert der Begriff „Transfer“ nicht automatisch beliebige zusätzliche Methoden- oder Bedienanforderungen.

**Auch ein allgemeines Entfernen von Sach- und Fachsprache wäre falsch.** R06 erhält fachlich entscheidende Beziehungen und Begriffe. SF01 fragt nach der verlangten Sprachhandlung. Materiallesen, Quellenvergleich, fachliches Argumentieren und Begriffsschärfe können zum Lernziel gehören. GP006B richtet sich gegen für die Bruchaddition unnötige juristische Nebensätze. Es richtet sich nicht gegen jede anspruchsvolle fachliche Sprache. Die alltäglichen Formulierungen in einzelnen Korrekturfällen begründen ebenso wenig eine allgemeine Aufhebung eigenständiger Sprach- oder Orthographiekriterien.

## Grenzen und Übergabe

Die vollständige Lektüre des begrenzten neuen Fallbestands ersetzt keine Vollprüfung aller 160 Regeln samt Primärquellen, Rechtsgrundlagen und denkbaren Antwortkombinationen. Es wurde keine neue Quellenvolllektüre und keine empirische Prüfung realer Lernender durchgeführt. Gesetzte Kennwerte wurden auf innere Schlüssigkeit geprüft; ihre tatsächliche Schätzbarkeit, die Modellpassung und das Vorliegen entsprechender Daten wurden nicht behauptet.

Keine GradeCrew-Laufzeit-, Oberflächen-, Persistenz-, Geräte-, CI- oder Deploymentprüfung. Keine Änderung von Release-Train, freigegebenem Fundus, echten Schülerdaten, Budgets oder Versuchshistorie. Status dieses Fachauftrags: lokale Dokumentationsabnahme auf dem laut Auftrag vorhandenen Branch `docs/testguete-20261230`, PR 487; Commit/Push und tatsächliche spätere Stufen sind vom Hauptchat zu belegen.

**Nächster Schritt:** Der Hauptchat integriert die drei Präzisierungen einschließlich einer möglichen Erzeugungsstelle, prüft die korrigierten Felder gegen diesen Befund und sichert Bericht und Übergabe auf dem bestehenden Branch. Die unveränderte UV-Probe und ihre ursprünglichen Ergebnisse bleiben erhalten.
