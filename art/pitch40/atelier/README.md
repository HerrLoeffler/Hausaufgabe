# Im Schulgarten · GC-DESIGN-05 · Fassung 05

Die Freigabe zur Produktion des Pitchfilms gilt für die lokale Arbeit. Der Zweig ist von der App getrennt. Es gab keinen Deploy, kein neues Sprachabo, keine neuen Sprachaufträge und keine Änderung am alten Schnitt.

## Vorführen

Die 4K-MP4 läuft 40 Sekunden mit Ton. Für eine gemeinsame Vorführung mit Aufgaben in der HTML-Datei „Mitmachfilm starten“ wählen. Die Wiedergabe pausiert nacheinander bei den Wortarten, den Koordinaten, der Wasserfrage und Wilmas Vorschlag. Die eigene Lösung bleibt bis zum Schließen im Browser. Die Filmsequenzen zeigen weiterhin die vorbereiteten Antworten. Mit „Datei“ kann der 4K-Film anstelle der eingebetteten 1080p-Vorschau geladen werden. Die Korrekturlogik ist ein lokales Rechenbeispiel.

Über „Notizen“ lassen sich Einzelbild, Bildpunkt und Zoomwunsch festhalten. Text kopieren oder JSON exportieren und im Fachchat übergeben. Im Figurenatelier lassen sich Sprechhaltungen, Gelenke und Einzelteile verändern. Eine Pose lässt sich als JSON und die aktuelle Ansicht als transparentes 4K-PNG sichern. Die 26 Seiten Regie enthalten den Schnitt, die Dialoge, jede Filmsekunde und eine Anleitung auf Seite 26.

## Nachvollziehen

- Prüfung der finalen Binärdateien in `proof/dateien.json`. MP4 und Studiovorschau haben eigene SHA-256-Kennungen. Die Projektdatei enthält genau eine Filmszene, alle 88 verwendeten Bilder und den Stereomix. Die Binärdateien liegen separat. Das Blender-Projekt ist der transportable Stand.
- Das lokale Produktionsverzeichnis lautet `work/pitch40/atelier`. Die Quellen liegen hier unter `art/pitch40/atelier`. Für einen Neuaufbau werden zusätzlich die Originaltakes aus `voices/dialog.py`, das Markensignet aus `../assets/mark.png` sowie Avenir Next benötigt. Ohne diese lokalen Medien ist der Quellzweig alleine kein vollständiges Renderpaket.
- Für neue Durchläufe ein frisches Verzeichnis für die Ausgabe und die Bildfolge wählen. Lokale Ordner sind `layout`, `graphics`, `proof`, `frames` und `output`. Das originale Signet auch in `graphics/mark.png` ablegen.
- Das Lichtprogramm mit `clang++ -O3 -std=c++17 src/licht.cpp -o layout/licht` bauen. Python 3.12 mit NumPy, Pillow, PyAV, ReportLab und PDFium verwenden. Nacheinander `src/modelle.py`, `src/set.py`, `src/fenster.py` und `src/oberflaechen.py` ausführen. Die Materialbeleuchtung ist an die Grundhaltung gebunden. Die Kontaktschatten werden aus der Aufstellung und den bodennahen Modellpunkten berechnet.
- Für die Stimmen `voices/dialog.py` und `voices/jaw.py` starten. Musik und Mix nach `sound/Ton.md`. Pegel-, Spektral- und Mundschlusskurven steuern die Münder. Keine vollständige phonetische Animation.
- Blender 5.2.2 in der laufenden App verwenden. Die alte Metal-Startproblematik wurde durch Verzicht auf den zweiten Prozess vermieden. `src/dreh.py` mit einem frischen Auftrag in `proof/auftrag` ausführen. Beispielsweise baut `probe Test01 24 93 284 422 647 796 1070 1171` eine separate Szene mit 25-Prozent-Vorschauen. `film Test02` verpackt die aktive Produktionsszene aus `proof/scene`, liest sie zurück und startet die Bildfolge. `weiter Test03` setzt bei fehlenden Bildern fort. Für eine neue Revision keine Bildfolgen vermischen.
- `sh encode/run.sh --wait 600` prüft und erzeugt die beiden Filmgrößen. `python3 encode/pruefschnitt.py` prüft den Master ein zweites Mal. `python3 buch/regie.py --check` erzeugt das Regiebuch.
- Für das Figurenatelier im Ordner `pose` erst `python3 build.py`, dann bei vorhandenem Node und jsdom `POSE_VERGLEICH=1 node test.cjs` und `python3 -B transfer_test.py` ausführen. `blenderprobe.py` baut aus den vier Beispieldateien und den unveränderten Film-Meshes eine temporäre Blender-Szene. Die ursprüngliche Zeitleiste wird nicht verändert. `uebernehmen.py` liefert Transformationen für ein Standbild, die Kamera und der Auftritt bleiben separat.
- Das Mitmachstudio mit `sh review/run.sh` bauen. Das Korrekturbild `graphics/eule.png` stammt aus dem Figurenatelier. Die HTML-Tests nutzen simulierte Browser- und Medienfunktionen. Der Grafikkontext des Figurenateliers hat zusätzlich einen geprüften Software-Rasterpfad. Die echte Wiedergabe der lokalen HTML-Dateien wurde durch die URL-Regeln des Browserwerkzeugs blockiert. Die Prüfung in einem Präsentationsbrowser steht aus.

## Stand

Der Film ist exportiert, die Aufgabenseiten sind redaktionell verdichtete Demonstrationen. Für die nächste Anpassung den aktuellen Schnitt und den Zeitcode aus der Notiz übernehmen. Das nächste qualitative Urteil liegt bei Martin. Keine veröffentlichte Produktänderung.
