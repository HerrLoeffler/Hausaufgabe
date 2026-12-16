# GC-EXTENDED-QUESTION-TYPES-01 · Alte Probe digitalisieren

Stand 16.12.2026 · Selektiver Hosting-Kandidat, lokal geprüft. Nur für gradecrew-staging-2026. Keine Veröffentlichung, kein Auftrag an einen KI-Dienst und kein Zugriff auf laufende Prüfungen durch diese Lieferung.

## Montage

Belegter Quellstand 05d2347ae60c7883 vom 15.12.2026 um 23:15 UTC. Die beiden geänderten Ausgangsdateien sowie das Modul für den PDF-Import sind gegenüber d344b0a93e111eb1 unverändert. Das erste Eingabeverzeichnis enthält die unkomprimierte app.js und das zweite die unkomprimierte old-test-digitization.mjs. Sie können identisch sein. Vorher gegen die aktuelle Hostingkarte abgleichen. Auch die vorhandene unveränderte worksheet-import.mjs muss SHA-256 6ac502ef647ddf470be5459b8ebd21ea7ae9b49b1d64b84d36f021731798bb43 haben. Der Build prüft die beiden unmittelbar geänderten Ausgangsdateien und alle Anker. Bei einer Abweichung die Integration am neuen Stand prüfen.

```sh
node --test paper-check.test.mjs
node build.mjs <App-Verzeichnis> <Dialog-Verzeichnis> <neues-Zielverzeichnis>
cd <neues-Zielverzeichnis>
shasum -a 256 -c <Lieferverzeichnis>/HOSTING.sha256
```

Nur die vier erzeugten Dateien ins bestehende Staging-Root montieren. Bestehende Pfade und Konfiguration erhalten, parallele Änderungen vor Veröffentlichung neu abgleichen und anschließend die vier öffentlichen Bytes prüfen. Keine Testdaten, privaten Vorlagen, Dokumente, Tests oder Buildskripte ins Hosting übernehmen.

## Verhalten und Abnahme

1. Probe und optional Lösung auswählen. „Dateien prüfen“ untersucht die Auswahl lokal. Identische Inhalte und erkennbar vertauschte Dateinamen stoppen den Vorgang. Die PDF-Analyse zählt vermutete Bereiche und Eingabefelder im Drucklayout. Sie belegt keine vollständige Texterkennung. Für Dokumente jenseits der lokalen Darstellungslimits bleibt der reguläre Weg mit Hinweis verfügbar.
2. Erst „Mit Remy digitalisieren“ startet den bestehenden Upload mit Rechtebestätigung, Berechtigungsprüfung und unverändertem Auftragsvertrag. Schließen, Kontowechsel und Neuauswahl verwerfen den aktuellen Abgleich. Nach einem bestätigten Start bleiben nur Layoutzahlen und Quelldigest für den aktuellen Inhaber und seine Auftragssitzung abrufbar. Die bestehende optionale lokale Blattablage ist separat.
3. Im Nachbau-Editor erscheinen fehlende Antworten, ungeklärte Einzelpunkte, unvollständige Texte, abweichende Gruppensummen und verwaiste Zuordnungen. Bei Problemen bleibt das Speichern von Entwürfen nach bisherigen Regeln möglich. Die erste Veröffentlichung über den Editor wird gestoppt. Die Übersicht leitet neue Nachbauten zur Prüfung dorthin. Die lokalen Hinweise ersetzen keine serverseitigen Freigaben.
4. Eine fehlende Gruppe kann eine manuelle Antwort erhalten. Für EINE Tabelle mit eindeutig leeren Zellen und passenden halben Punkten lassen sich nach ausdrücklicher Prüfung pro Zelle Zahlenfragen erstellen. Sie erhalten die Gruppenbindung und werden am Ende angefügt, um bisherige Positionen und Prüfungen zu erhalten. Die Lehrkraft prüft die Reihenfolge und jede Lösung. Bei vollständig fehlenden Einzelpunkten kann sie eine exakte Gleichverteilung bestätigen. Vorhandene Einzelpunkte werden dabei nicht überschrieben. Diagrammbeschriftungen und vorausgefüllte Angaben lösen Prüfhinweise aus. Der Abgleich kann nicht entscheiden, ob eine Beschriftung zur Lösung gehört.
5. Als separater Weg kann „Geprüfte Fassung übernehmen“ eine privat gelieferte Datei mit exakt beiden passenden Originalen öffnen. Die Digestliste dient nur der Versionierung geprüfter Fassungen. Die Zugangsprüfung bleibt unverändert. Unbekannte Pakete werden verworfen. Die Vorlage kommt durch die reguläre Normalisierung und Validierung in einen neuen, lokal gesicherten manuellen Entwurf mit eigenem Notenschlüssel. Die reguläre Speicherung erfordert „Speichern“. Im Paket enthaltene Lehrkraftantworten dürfen weder veröffentlicht noch an Schüler verteilt werden. Andere Dokumente haben weiterhin den normalen Remy-Weg, keine automatische fachliche Abnahme.

## Antworten im Entwurf prüfen

Bei einer geprüften privaten Fassung zählt der Dialog die direkten Zahlen- und Textfelder und die tatsächlich als Eingabe gekennzeichneten Tabellenzellen. Weicht die Zahl von den vermuteten Schreibflächen im PDF ab, sehen Lehrkräfte beide Werte vor dem Öffnen. Weder Lösungen noch Bewertungskriterien dienen als Feldzahl. Für unbekannte Formate entfällt die Zählung.

Die bestehende Sammelaktion für unbeantwortete Hauptanweisungen am Ende zeigt vor der Übernahme die Anzahl der Antwortaufgaben und je Tabelle die Zahl der einzelnen Felder samt Gewicht an. Nur nach ausdrücklicher Prüfung entstehen für eine eindeutige Tabelle mehrere Zahlenfragen. Die gedruckte Tabelle bleibt erhalten. Bei mehrdeutiger Struktur oder Gewichtung entfällt die Sammelaktion. Im Einzelweg bleibt ein ausdrücklich als gemeinsam bezeichnetes Textfeld möglich. Hauptanweisungen ohne Tabelle behalten beim Sammeln ihr Freitextfeld. Der Ablauf versendet selbst keine KI-Aufträge. Neue Fragen erfordern nach dem Speichern die reguläre separate Lösungsprüfung.

Geprüft mit lokaler UI-Simulation des montierten Codes für neun Fälle einschließlich Freitext, gemischter Tabelle, fehlender Bestätigung, geändertem Stand und uneindeutiger Punkteverteilung. Die ursprüngliche Fassung des Uploads auf Staging hat diese Änderungen noch nicht erhalten.

## Freiwillige Formathilfe und Oskars Werkstatt

Bei offenen Prüfhinweisen finden Lehrkräfte im bearbeitbaren Nachbau unter „Formathilfe und Modellwunsch für Oskar“ konkrete Schritte für Tabellenfelder, Einzelpunkte, Beschriftungen, Rechenwege oder fehlende Antwortfelder. Der offene Prüfpunkt bleibt bestehen, bis die Lehrkraft den Entwurf korrigiert hat. Ohne Bearbeitungsrecht und bei vollständig unauffälligen Entwürfen bleibt die Hilfe ausgeblendet.

Ein Format auswählen und den festen Beispieltext lesen. Erst „Wunsch kopieren“ schreibt ihn in die Zwischenablage. Verweigert der Browser den Zugriff, wird der Text zum Kopieren markiert. Jeder Text stammt vollständig aus der eingebauten Liste. Namen, Originaltexte, Dateiinhalte, Werte, Lösungen, Quellkennungen und Meldungstexte werden nie eingesetzt. Das Öffnen der Hilfe, die Auswahl und das Kopieren rufen keinen Dienst auf.

„Oskars Werkstatt öffnen“ führt in einem separaten Tab ohne Referrer oder angehängte Daten nach `/remy-labor/studio/#bauen`. Bei entsprechender Berechtigung und verfügbarer Wunscheingabe den Text selbst in „Was soll Oskar bauen?“ einfügen. Vor „Ideen zeigen“ die Kosten im Labor prüfen. Weder ein Modellauftrag noch die Übernahme eines Ergebnisses in die Probe erfolgt automatisch.

Am letzten belegten Stand sind der Reiter „Aufgabe bauen“ in `studio.mjs`, die Route in `remy-cards.mjs` und das Wunschfeld für 5 bis 500 Zeichen in `oskar-werkstatt.mjs` bestätigt. Gzip-Prüfsummen beginnen mit ff4d8f79, 0ccf7094 und 4873c918. Diese Dateien sind kein Teil der Montage. Der DOM-Test prüft vier passende Angebote, die manuelle Wahl, den unveränderten festen Kopiertext, den Fall ohne Zwischenablage und das Ausblenden im Lesemodus.

## Nachweise und Grenzen

21 reproduzierbare Modultests. Zusätzlich lokal mit Originaldateien und unverändertem Layoutalgorithmus geprüft, dabei PDF.js im Node-Adapter mit Canvas. Vier Seiten, neun Bereiche, 54 Felder und zwei Lösungsseiten erkannt. Die PDF-Auswertung allein liefert keine Gesamtpunktzahl. Geprüfte Privatfassung mit 15 Aufgaben und 29 Punkten über echten Normalisierer und Validator. Kontowechsel, Abbruch und verweigerter Zugang verhinderten die Übergabe. Im DOM-Test wurden private und reguläre Übergaben simuliert. Synthetischer Regressionsfall mit sechs fehlenden Teilpunkten, einer unbeantworteten Tabelle mitten im Entwurf und sechs möglichen Lösungshinweisen. Alle drei Korrekturen führen zu 29 Punkten. Die lokale Serverfunktion createTeacherQuestion nahm alle sechs neuen Felder an. Keine echte Serverabgabe und kein Browser- oder Gerätenachweis durch diese Modultests.
