# GradeCrew · Kamerafahrt in Blender 5.2.2

Für diese Fassung erzeugt Blender Workbench 480 JPEGs mit 3840 × 2160 Pixeln bei 24 Bildern pro Sekunde. Aus den Bildern entsteht eine 20 Sekunden lange Fahrt durch die Halle. Die vier Python-Dateien gehören zusammen. Die Musikeinbindung und die Ausgabe als MP4 folgen getrennt.

## Die Szene neu erzeugen

1. Diesen Ordner samt `tools/` in ein eigenes, beschreibbares Verzeichnis kopieren. Mit leerem Ordner `frames/` beginnen. Bereits vorhandene gleichnamige Bilder werden beim Rendern übersprungen. Für einen neuen Durchlauf einen frischen Ordner wählen und ältere Aufnahmen aufbewahren.
2. Blender 5.2.2 mit der normalen Oberfläche und einer frischen Standarddatei starten. Das 3D-Fenster und die Blender-Oberfläche müssen verfügbar sein. Für die vorliegende Fassung lief die App auf dem Mac über Metal. Der ältere Hinweis zur Kommandozeile im Kopf des Aufbauskripts beschreibt einen früheren Startversuch. Die aktuellen Skripte greifen auf `bpy.context.window` und `bpy.context.screen` zu.
3. Im Arbeitsbereich **Scripting** den Texteditor öffnen. Die vorhandenen Dateien von der Festplatte öffnen, damit Blender ihren Pfad über `__file__` kennt. Die folgenden Schritte im selben Fenster und in derselben Sitzung ausführen. Jeden Schritt abschließen lassen, bevor der nächste startet.

| Reihenfolge | Im Texteditor ausführen | Erwartetes Ergebnis |
| --- | --- | --- |
| 1 | [launch.py](tools/launch.py) | Ruft [build_study.py](tools/build_study.py) genau einmal auf. Erstellt die Szene **GC Glasshouse**, die Kamera, den Flieger und die Halle. Schreibt `GradeCrew.blend`, `proof.txt` und `proof.jpg`. |
| 2 | [light.py](tools/light.py) | Passt Licht, Flieger und Tafeln an. Erzeugt Vorschauen der Bilder 1, 49, 83, 106 und 442 sowie `GradeCrew-4K.blend`. |
| 3 | [film.py](tools/film.py) | Setzt die Beschriftung zur Prozentaufgabe, vier Gartenebenen und die endgültigen Bewegungen. Schreibt die animierte Szene `GradeCrew-Reise.blend` sowie `film-start.txt` und startet den vollständigen Renderlauf. |

Der Aufruf im dritten Schritt startet den Renderlauf asynchron. Bis zum Ende des Laufs in Blender warten. `film-start.txt` zeigt den Start an. Die vollzähligen Einzelbilder `frames/GC-0001.jpg` bis `frames/GC-0480.jpg` und ihre erfolgreiche Dekodierung belegen die Ausgabe. Erst dann die Bilder mit 24 Bildern pro Sekunde zusammensetzen.

## Bei Unterbrechung

Zuerst in Blender und im Bildordner nachsehen, ob der Lauf weiterarbeitet. Im Fehlerfall `issue.txt`, `light-issue.txt` oder `film-issue.txt` prüfen. Bei einem abgebrochenen Renderlauf die bereits erzeugte Szene `GradeCrew-Reise.blend` in Blender öffnen, **GC Glasshouse** auswählen, den Ausgabepfad prüfen und mit deaktiviertem Überschreiben die Animation weiter rendern. Unvollständige JPEGs vor dem Fortsetzen separat sichern und aus dem Ausgabeordner nehmen. Die Aufbau- und Animationsskripte jeweils nur einmal in einer frischen Szene ausführen. Ein zweiter Aufruf verändert Geometrie oder Schlüsselbilder erneut.
