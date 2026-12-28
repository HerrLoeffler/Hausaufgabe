# Mit Remy eine Probe erstellen

GC-PLUGINS-01 · Die ausführbare Anleitung läuft ausschließlich offline gegen den bereitgestellten Staging-Webordner. Die Lehrkraft, die Anmeldung, die Datenbank, die Fortschrittsmeldungen und die drei Aufgaben sind Beispieldaten. Der Browser bedient die vorhandenen Steuerelemente. Die Aufnahme misst weder Modellqualität noch Wartezeit. Das Skript ruft keinen KI-Dienst auf und veröffentlicht keine Probe.

## Ausführen

Auf dem Mac die integrierten Browserwerkzeuge bevorzugen. Die folgenden separaten Aufzeichnungen nur in einer freigegebenen Sitzung mit Grafikzugriff und passender Browserversion ausführen. Die macOS-Sandbox ist für diese Starts gesperrt.

Vorausgesetzt sind Node 24, playwright-core 1.62.1 mit passendem Browser und für das Rendern @napi-rs/canvas 0.1.100, FFmpeg mit libx264 und AAC sowie Avenir Next oder eine gleichwertige lokal installierte Schrift über GC_FONT. Die beiden Pakete außerhalb des ausgelieferten Webordners über NODE_PATH bereitstellen. Alle Ausgabeordner privat und außerhalb von Hosting und Git anlegen.

```sh
export GC_CHROME_CHANNEL=chrome
GC_RAW=1 node tools/remy-tutorial/capture.cjs "$WEB" "$TAKE"
GC_ENGINE=webkit GC_CHECK=1 node tools/remy-tutorial/capture.cjs "$WEB" "$CHECK"
node tools/remy-tutorial/render.cjs "$TAKE" "$WEB" "$WAV" "$OUT" proof
node tools/remy-tutorial/render.cjs "$TAKE" "$WEB" "$WAV" "$OUT"
```

WEB ist eine lokale Kopie der öffentlichen Testumgebung mit workspace.html und den zugehörigen Ressourcen. Bei einem frisch zusammengesetzten lokalen Importkandidaten dessen Ausgabeordner optional als drittes Argument von capture.cjs übergeben. TAKE und CHECK sind neue Verzeichnisse. Für GC_RAW muss der Playwright-Videocodec verfügbar sein. GC_CHECK prüft den Ablauf ohne Film. Die Browsergröße für den Film beträgt 1440 × 960 bei doppelter Auflösung. Der Renderer erwartet dieses Format. WAV ist eine separat erstellte 54-Sekunden-Aufnahme nach story.json. OUT ist ein neuer Pfad ohne Endung. Optional bezeichnet FFMPEG die ausführbare Datei. Die Ausgabe enthält eine MP4 mit deutscher Untertitelspur und eine separate VTT-Datei.

## Was als Nachweis gilt

- Vor den Klicks müssen die Bedienelemente vollständig ins Fenster passen und an fünf Messpunkten erreichbar sein. Auf langen Seiten scrollt der Test ausdrücklich.
- Der Auftrag muss Fach, Klasse, Thema, Anzahl, Punkte und den konkreten Wunsch enthalten. Die Vorschau liest den Entwurf der Lehrkraft im selben isolierten Browserkontext. Die drei Aufgaben haben 1, 2 und 3 Punkte. In der Vorschau lässt sich 75 % auswählen.
- Die Netzwerkweiterleitung ist gesperrt. Fremde Requests, fehlende Dateien und Seitenfehler lassen den Lauf scheitern. Die aufgerufenen Firebase-SDK-Module werden lokal durch die Testdatenquelle ersetzt. Die Schreibvorgänge leben nur in diesem Kontext. Die Testdateien gehören nie ins Hosting.
- proof.json enthält die Browserfassung, die geprüften Aktionen und Prüfsummen der benutzten Ressourcen. timeline.json entsteht erst bei Erfolg. Die Regie verwendet echte Browserbilder an den Bedienpunkten. Ausschnitte, Mauszeiger, Zeittakt, Sprechertext und die Leiste mit fünf Schritten werden für die Anleitung ergänzt. Die Rohaufnahme eines Tabs ist kein Ersatz für die abgenommene Anleitung.

Bei einer neuen Oberfläche Screenshots, Wortlaut, Reihenfolge und Bildausschnitte von Hand kontrollieren. Für andere Fälle müssen Aufgaben, erwartete Auftragseigenschaften, Zeittakt und Sprachaufnahme zusammenpassen. Keine Schülerdaten oder vertraulichen Lehrmaterialien als Filmbeispiele verwenden.

## Alte Probe digitalisieren

Der zweite Ablauf gehört zu GC-EXTENDED-QUESTION-TYPES-01. Er benötigt den lokalen Ausgabeordner des Importzweigs und das dafür freigegebene, leere Preisrechnungsbeispiel. Die beiden Quelldateien und die deutsche Aufnahme nach original.json bleiben privat. Nur für diese Übung ist der bekannte Dateiabgleich hinterlegt. In der Oberfläche werden neutrale Dateinamen verwendet.

```sh
GC_RAW=1 node tools/remy-tutorial/capture-original.cjs "$WEB" "$BUILD" "$TAKE" "$SHEET" "$KEY"
GC_ENGINE=webkit GC_CHECK=1 GC_ASSESSMENT_CORE="$CORE" GC_STUDENT_WIDTH=820 node tools/remy-tutorial/capture-original.cjs "$WEB" "$BUILD" "$CHECK" "$SHEET" "$KEY"
node tools/remy-tutorial/render.cjs "$TAKE" "$WEB" "$WAV" "$OUT" proof
node tools/remy-tutorial/render.cjs "$TAKE" "$WEB" "$WAV" "$OUT"
```

Der Bildschirmtest erwartet das geprüfte Paar SHEET und KEY. Das Werkzeug speichert keine Kopie des Lösungsschlüssels. In der Vorschau muss die ursprüngliche Zuordnung von neun Aufgaben, 29 Punkten und 54 Feldern vorliegen. Das absichtlich versetzte Feld wird mit Maus und Griff korrigiert und mit dem Ausgangszustand verglichen. Vor dem Speichern wird die kontrollierte Geometrie wiederhergestellt. Der Arbeitsstand enthält keine Probeantwort. Der zugehörige Film dauert 64,5 Sekunden.

Der Einstieg der Testumgebung ist an ihren Hostnamen gebunden. Die Aufzeichnung nutzt in einem leeren Kontext diese Adresse. Jede Anfrage wird vorab abgefangen und aus dem lokalen Verzeichnis oder der Testdatenquelle beantwortet, alle übrigen werden abgewiesen. Service Worker sind deaktiviert. Chrome läuft bei diesem Test zusätzlich im Offlinemodus. WebKit würde in diesem Modus auch die lokal abgefangene Navigation verweigern. Keine Anmeldung, Serververbindung, Modellabfrage oder Veröffentlichung.

Bei Angabe des lokalen kompilierten assessment-core.js als CORE startet nach der Vorschau zusätzlich der getrennte Schülerzugang. Die Breite ist standardmäßig 390 Pixel. Die echte Vertragsbildung, Eingabebereinigung und Auswertung laufen innerhalb des Tests. Die Funktionen für Start, Wiederaufnahme und Abgabe antworten aus dem Arbeitsspeicher. Geprüft werden die Maße jedes sichtbaren Feldes, der Wechsel der Darstellungsart, die Wiederherstellung von 53 Eingaben und das Fehlen der freiwilligen Nebenrechnung sowie privater Lösungen. Ohne CORE enthält der Nachweis keine Schülerabnahme. Die Testdateien sind ausschließlich für lokale Entwicklungszweige vorgesehen.
