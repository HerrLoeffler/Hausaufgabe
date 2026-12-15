# GradeCrew · Pitchfilm V1

GC-DESIGN-05. Lokale, bewusst verdichtete Produktdemo. Die Oberfläche wurde für die Lesbarkeit im Pitch anhand der GradeCrew-Demos nachgebaut. Alle Daten sind fiktiv. Die vier vorhandenen Crew-Stimmen sprechen aus dem Off. Die Figuren bleiben die vertrauten Illustrationen in der Oberfläche. Das Tablet, der Stift, die Kopfhörer, die Karten, die Kamera, die Lichtbögen und die Schlussmarke bewegen sich räumlich.

## Schnitt

| Zeit | Szene | Schwerpunkt |
| --- | --- | --- |
| 0–3 s | Anmeldung | Zoom aus dem GradeCrew-Zeichen, Anmeldeaktion |
| 3–7 s | Remy | Mathematik, Klasse 7, drei Aufgaben, Prozentrechnung im Alltag |
| 7–11 s | Aufgaben | Diagramm, Rabatt und Zuordnung, Kamerafahrt auf die Kopfhörer |
| 11–15 s | Emmi | Aus der Rechnung wird eine konkrete Einkaufsaufgabe |
| 15–21 s | Secure | Gleicher Testcode, Schüleransicht, Eingabe 16 €, Abgabe |
| 21–27 s | Wilma | Richtiger Betrag, Rechenweg fehlt, Lehrkraft bestätigt den Vorschlag |
| 27–30 s | Ende | GradeCrew und gradecrew.de |

## Material für die nächste Runde

- Die editierbare Datei GradeCrew-Pitch.blend enthält alle 32 verwendeten Texturen und die gemischte WAV-Datei. Einzelbilder mit Blender Workbench in der geöffneten App rendern. Die Vorschau im Solid-Modus nutzt Texturfarben und flache Beleuchtung. Bei einem neuen Durchlauf einen eigenen Ausgabeordner setzen. Kameraschnitt und Szene sind über die Zeitmarken erreichbar.
- Die Dateien in der ChatGPT-Bibliothek unter Gradecrew enthalten den Master, eine identische Bildfassung mit reiner Musik, die Blender-Datei und das Studio. Exakte Größen und Prüfsummen in proof/masters.json. Die HTML-Datei enthält die 1080p-Vorschau. Mit Klick auf die Stelle die Markierung setzen, Text eingeben, Notiz sichern und „Für ChatGPT kopieren“ wählen. Es erfolgt keine automatische Übertragung. Beim Speichern einer HTML-Kopie werden die Notizen eingebettet.
- Lokal auf dem Produktions-Mac liegt das Projekt im Arbeitsbereich work/pitch-studio. Im Git-Zweig liegen Quelltexte und Prüfprotokolle. Rohbilder, Audiodateien, das Markenzeichen und die Originalillustrationen bleiben im Medienarbeitsbereich. Für Layoutänderungen braucht src/art.py die lokalen PNGs assets/mark.png, remy.png, emmi.png und wilma.png sowie Avenir Next. Die Änderungen auf den Bildschirmtexturen auch in der gepackten Szene austauschen oder einen neuen Szenenaufbau erzeugen.
- Für den Neuaufbau auf dem Mac im Medienarbeitsbereich die Ordner textures, proof, frames und film anlegen. Mit Python, Pillow und NumPy src/art.py ausführen. src/go.py in der geöffneten Blender-App über das Skriptfenster mit eigenem Dateipfad ausführen. Die Datei src/run.txt enthält für die Vorschau zum Beispiel „build 45 191 251 421 546 764 898“ ohne Anführungszeichen. Erst nach Sichtprüfung „render render“ nutzen, um eine portable Kopie zu erzeugen und die Sequenz zu starten. Die Blender-Laufzeit verwendet den Mastermix mix/GradeCrew-Stimmen.wav. Die vorherige Version separat erhalten. Kein CLI-Hintergrundstart auf diesem Rechner.
- Export und vollständige Dekodierung sind in post/README.md beschrieben. Für das Studio nach dem Export python3 review/build.py film aufrufen. Mit den Parametern --shots 1.65 5.4 8.19 13.66 19.2 24.7 28.7 beim Videoexport entsprechen die Vorschaubilder dieser Version.
