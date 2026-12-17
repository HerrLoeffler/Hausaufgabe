# GradeCrew · Virtuelles Klassenzimmer

GC-LAUNCH-CONTROLS-01, nur synthetische Daten. Im Projektstamm mit Node 22 oder 24 ausführen. Der Klassenlauf benötigt keine Installation.

```sh
node tools/virtual-classroom/run.mjs
node tools/virtual-classroom/text-check.mjs
```

Der erste Aufruf führt die vorhandenen Client- und Prüfungsfunktionen samt Bewertungslogik, Entscheidungen und Export im Arbeitsspeicher aus. Das Ergebnis enthält weder Kennwörter noch Versuchsschlüssel und kann als JSON weiterverarbeitet werden. Die Ausgabe des abgenommenen lokalen Laufs steht in result.json. Fehlende Voraussetzungen und Abweichungen beenden den Lauf mit Fehler. Die 30 Teilnahmen laufen nacheinander. Das Wiederholungsrennen wird im Transaktionsadapter ausgelöst. Die Zeitverlängerung simuliert einen geänderten Termin. Die Klassenmappe entsteht nur im Speicher. Die zweite Lehrkraft ist eine fremde Rolle im Testadapter. Der Zusatztest prüft 54 Zahlenfelder und 29 Punkte, nicht den PDF-Import. Gate E bleibt der getrennte Staging-Lasttest.

Der zweite Aufruf ist ein eigenständiges Freigabekriterium für Langtexte und meldet auf der alten Basis absichtlich einen Fehler, wenn etwas abgeschnitten wird. Optional als erstes Argument die assessment-core.js eines anderen vertrauenswürdigen lokalen Kandidaten angeben. Geprüft werden sieben Grenzen mit Zeilenumbruch und Unicode, einschließlich 6.116, 8.000 und 20.000 Zeichen und der Ablehnung von 20.001. Keine Bestätigung der gesamten Übertragung.

Die CI-Erweiterung fügt den Klassenlauf dem bestehenden AI-Staging-Checks-Workflow hinzu. Der Langtextbefund bleibt separat offen. Die bisher übersprungene gemischte Wilma-Exportprüfung erhält das lokale Entscheidungsmodul. Das zweite identische Paar aus Release- und Connectorprüfungen entfällt. Der Testzweig gehört nicht zu den automatischen Push-Zielen. Vor Integration nur die relevanten Tests und CI-Änderungen auf den aktuellen Zielstand übertragen. Keinen kompletten Versionswechsel aus dieser Basis vornehmen.
