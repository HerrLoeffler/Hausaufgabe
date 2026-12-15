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

## Aus den Bildern eine MP4 mit Musik erstellen

Voraussetzungen sind macOS mit Apple Clang, Python 3, PyAV für H.264 und AAC sowie NumPy. Die verwendete Umgebung enthielt PyAV 16.1.0 und NumPy 2.5.4. Das übergeordnete Verzeichnis mit `audio/` und `docs/` gehört zum Projekt. Die folgenden Schritte starten im Ordner `art/gc-palace-4k/blender/` nach Abschluss der 480 Bilddateien. Einen frischen Ausgabeordner verwenden und bereits produzierte Dateien getrennt aufbewahren. Der Audiomischer verlangt einen freien Zieldateinamen.

```sh
python3 ../audio/score.py
bash export.sh
```

`export.sh` verwendet standardmäßig `python3`. Bei Bedarf den Interpreter über die Umgebungsvariable `PYTHON` auswählen. Der Ablauf besteht aus drei Schritten.

1. `grade.cpp` wird als dynamische Bibliothek kompiliert. `finish.py` dekodiert die JPEGs in voller Auflösung und berechnet warme Lichter und eine leichte Abdunklung der Ränder. `film-silent.mp4` wird mit 24 Bildern pro Sekunde und H.264 geschrieben.
2. `../audio/mux.py` ergänzt das Originalstück „Glass & Ink“ als AAC-Stereospur mit 48 kHz. Es vergleicht die komprimierten Videopakete vor und nach der Zusammenführung.
3. `../docs/verify.py` dekodiert die fertige `GradeCrew-Reise-4K.mp4` vollständig und prüft die Zeitstempel aller 480 Bilder, die Auflösung und beide Spuren auf exakt 20 Sekunden. Die Prüfsumme bezieht sich auf den konkreten Export. Andere Softwareversionen können bei gleichem Inhalt andere Dateien erzeugen.

## Optionale Prüfung der Metal-Verfügbarkeit im Terminal

```sh
clang -fobjc-arc -framework Metal -framework CoreGraphics -framework Foundation -framework AppKit metalcheck.m -o metalcheck-gui
./metalcheck-gui
```

Der kleine Test ermittelt die Metal-Geräte des aufrufenden Prozesses. Beim dokumentierten Export sah dieser Test kein Gerät. Blender im geöffneten App-Fenster meldete über `gpu.platform` gleichzeitig Metal. Der Test ist für die Produktion des Films optional.

## Bearbeitbare Szene mit Musik mitgeben

Nach Abschluss des Renderlaufs in derselben Blender-Sitzung und mit vorhandener `../audio/score.wav` im Texteditor einmal [portable.py](tools/portable.py) ausführen. Das Skript verpackt die Musik ab Bild 1 in der Datei `GradeCrew-4K-Reise.blend`. Der Ordner `frames/` und die externe WAV-Datei müssen zur Wiedergabe der Animation nicht mitgegeben werden. Die eingebettete Musik lässt sich im Video-Sequencer bearbeiten.

Die Datei enthält die animierte Szene und die Musik für die Vorschau. Die nachträgliche Farbkorrektur befindet sich im MP4-Export. Vor einem erneuten Renderlauf den Zielordner prüfen. Die portable Variante schreibt relativ zur Blend-Datei nach `//frames/GC-` und hat Überschreiben aktiviert.
