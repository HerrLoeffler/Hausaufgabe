# GC-EXTENDED-QUESTION-TYPES-01 · Alte Probe digitalisieren

Stand 16.12.2026 · Selektiver Hosting-Kandidat, lokal geprüft. Nur für gradecrew-staging-2026. Keine Veröffentlichung, kein Auftrag an einen KI-Dienst und kein Zugriff auf laufende Prüfungen durch diese Lieferung.

## Montage

Belegter Quellstand d344b0a93e111eb1 vom 15.12.2026 um 22:48 UTC. Das erste Eingabeverzeichnis enthält die unkomprimierte app.js und das zweite die unkomprimierte old-test-digitization.mjs. Sie können identisch sein. Vorher gegen die aktuelle Hostingkarte abgleichen. Auch die vorhandene unveränderte worksheet-import.mjs muss SHA-256 6ac502ef647ddf470be5459b8ebd21ea7ae9b49b1d64b84d36f021731798bb43 haben. Der Build prüft die beiden unmittelbar geänderten Ausgangsdateien und alle Anker. Bei einer Abweichung die Integration am neuen Stand prüfen.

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

## Nachweise und Grenzen

14 reproduzierbare Modultests. Zusätzlich lokal mit Originaldateien und unverändertem Layoutalgorithmus geprüft, dabei PDF.js im Node-Adapter mit Canvas. Vier Seiten, neun Bereiche, 54 Felder und zwei Lösungsseiten erkannt. Die PDF-Auswertung allein liefert keine Gesamtpunktzahl. Geprüfte Privatfassung mit 15 Aufgaben und 29 Punkten über echten Normalisierer und Validator. Kontowechsel, Abbruch und verweigerter Zugang verhinderten die Übergabe. Im DOM-Test wurden private und reguläre Übergaben simuliert. Synthetischer Regressionsfall mit sechs fehlenden Teilpunkten, einer unbeantworteten Tabelle mitten im Entwurf und sechs möglichen Lösungshinweisen. Alle drei Korrekturen führen zu 29 Punkten. Die lokale Serverfunktion createTeacherQuestion nahm alle sechs neuen Felder an. Keine echte Serverabgabe und kein Browser- oder Gerätenachweis durch diese Modultests.
