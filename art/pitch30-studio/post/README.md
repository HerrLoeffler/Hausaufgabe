# GradeCrew · Filmausgabe

Das Werkzeug kodiert 900 Bilder bei 30 fps. Die MP4 enthält H.264 High in 3840 × 2160 Pixeln und AAC-Stereoton. Für die lokale Review-Seite entsteht zusätzlich eine Kopie mit 1920 × 1080 Pixeln. Beide nutzen BT.709 und erhalten den Movie-Header am Dateianfang.

Im Projektverzeichnis oberhalb von `post` starten. Benötigt werden Python 3.11 oder neuer, PyAV 16.1 mit libx264 und AAC, NumPy und Pillow 12 oder neuer. Das Startskript findet die lokale Mac-Umgebung oder akzeptiert einen eigenen Interpreter über `PYTHON`.

```sh
sh post/run.sh frames mix/GradeCrew-Stimmen.wav film
```

Der Eingabeordner enthält `GC-0001.jpg` bis `GC-0900.jpg`. PNG funktioniert ebenfalls, solange der Hintergrund deckend ist. Eine abweichende Nummerierung lässt sich zum Beispiel mit `--pattern 'Bild-%04d.png'` angeben. Die WAV-Datei muss 30 Sekunden lang sein und 48 kHz Stereo enthalten. Für jede neue Renderfassung einen leeren Bildordner wählen. Die Kodierung kann schon während des Renderns starten. Sie wartet pro Bild bis zu 1.200 Sekunden, einstellbar über `--timeout`. Vorhandene MP4-Dateien bleiben erhalten, außer wenn `--replace` gesetzt ist.

Für eine Version mit reiner Musik bleiben die komprimierten Bilddaten unverändert. Der erste Parameter bezeichnet nun den Ordner der bereits exportierten MP4-Dateien.

```sh
sh post/run.sh film score.wav film-musik --remix
```

Die vollständige Dekodierung beider Filme folgt nach der Ausgabe automatisch. Mit diesem Befehl lässt sie sich später wiederholen.

```sh
sh post/run.sh frames mix/GradeCrew-Stimmen.wav film --verify-only
```

`qc/verification.json` enthält Prüfsummen, Bildzahlen, Dauer und Pegel. `qc/contact.jpg` zeigt die erste und letzte Einstellung sowie eine Stichprobe pro Sekunde. `qc/cuts.jpg` zeigt die Übergänge vor und nach 3, 7, 11, 15, 21 und 27 Sekunden. Für die sieben Szenen gibt es je ein Standbild und ein kleines Vorschaubild. Mit `--shots 1.65 5.5 9.1 13.6 18.1 24.7 28.7` lassen sich die Zeitpunkte in Sekunden anpassen. Die Sichtprüfung bleibt ein eigener Schritt.

`sh post/test.sh` prüft die Pipeline mit kurzen synthetischen Testbildern. `sh post/test.sh --full` verwendet 900 künstliche UHD-Bilder. Beide Tests verwenden einen temporären Unterordner.
