# GradeCrew • Schnitt 03.2

Die acht Kapitel beruhen auf dem Regiebuch 03.1. Die gebaute Fassung hat 900 Bilder bei 30 fps. Die vier Markenoriginale stammen aus dem gleichen lokalen Bestand wie die Kompositionszeichnungen. Alle Filmdateien und Medien bleiben außerhalb von Git.

## Dateien

- GradeCrew-Pitch-30s-4K.mp4 enthält die Crew-Stimmen und den neu arrangierten Ton.
- GradeCrew-Pitch-30s-Musik-4K.mp4 ist für eine eigene Live-Moderation bestimmt. H.264-Nutzdaten beider Filme sind identisch.
- GradeCrew-Pitch-32.blend ist eine eigenständige Szene mit 8 Zeitmarken. Die ursprüngliche Sitzung bleibt erhalten. Die Szene ist bei Bedarf auch über Datei → Anhängen → Scene verfügbar. In der 3D-Ansicht die Kamera und die massive Ansicht mit flacher Beleuchtung und Texturfarbe wählen. Für die Endbilder den voreingestellten Workbench-Renderer verwenden.
- GradeCrew-Studio-32.html enthält den gleichen Schnitt in 1920 × 1080 mit 5 zuschaltbaren Untertiteln. Der Notizexport bezieht sich auf die Koordinaten in 3840 × 2160 und zählt Bild 1 bei 0 s. Erst durch Übergeben des kopierten Texts oder der Datei gelangen die Notizen in den Chat.

## Abgrenzung

Die Aufnahmen sind eine typografisch neu gesetzte Demonstration mit fiktiven Aufgaben. Sie zeigen keine echte Sitzung und keine realen Schülerdaten. Die gezeigten Bedienhandlungen werden in Blender inszeniert. Karten, Präsentationsgerät, Markierstift, Bleistift und die acht Bretter der Terrasse haben eigene Geometrie und Zeitkurven. Die Kontur der originalen PNG-Figuren und die in buehne.py definierten Körperformen erzeugen profilierte Flächen mit präziser frontaler Projektion. Die Bewegungen sind für einen engen Winkelbereich von vorne angelegt. Die Rückseiten und frei umlaufende Kamerafahrten sind nicht ausgearbeitet. Die Stimmen sind als Off-Ton gesetzt. Die fünf vorhandenen Sätze stehen in sound/dialog.srt. Der detaillierte Ablauf verschiedener Aktionen wurde auf die verkürzte Zeit abgestimmt.

## Lokale Reproduktion

Ein eigener neuer Schnittordner enthält src, sound, review, encode und leere Unterordner graphics, proof, layout, frames und output. Daneben im Verzeichnis assets werden die bestehenden Markenmotive und die ursprünglichen Stimmdateien benötigt. Für die Skripte wurden Python 3.12 mit Pillow, NumPy und PyAV sowie Node.js mit jsdom auf macOS verwendet. Die Schriften für die Grafik sind Avenir Next und Arial.

1. src/grafik.py, src/galerie.py und src/buehne.py mit Python ausführen. Die Schritte erzeugen die Oberflächen, die geometrischen Daten der vier Figuren und die Bühnenhintergründe.
2. Ton laut sound/Ton.md vorbereiten. Untertitel aus sound/dialog.srt als proof/Web.vtt mit WEBVTT-Kopfzeile und Dezimalpunkt im Zeitcode schreiben.
3. In der laufenden Blender-App mit src/dreh.py eine eigene Szene anlegen. Der Auftrag steht in proof/auftrag, z. B. „probe B 1 36 83 165 234 358 556 647 815 892“. In Blender 5.2.2 über runpy.run_path mit dem absoluten Pfad zu src/dreh.py starten. Gleicher Auftrag löst keinen zweiten Start aus. Erst die Bilder prüfen, dann „film Kino“ in die Auftragsdatei schreiben und erneut starten. Die Blender-Datei wird separat gepackt und wieder eingelesen. In einem bereits genutzten Ausgabeordner werden existierende Einzelbilder übersprungen.
4. Ab Schnittordner sh encode/run.sh --wait 600 starten, danach sh review/run.sh. Der Encoder decodiert alle drei MP4s, prüft Helligkeit je Bild, Audio, Zeitstempel und die Identität beider 4K-Bildströme. Die Studioprüfung umfasst die eingebettete MP4, die Texte und die Bedienlogik bei simuliertem Medienplayer.
