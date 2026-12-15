# GradeCrew · Filmausgabe

Das Werkzeug kodiert 1200 Bilder bei 30 fps. Die MP4 enthält H.264 High in 3840 × 2160 Pixeln und AAC-Stereoton. Für die lokale Review-Seite entsteht zusätzlich eine Kopie mit 1920 × 1080 Pixeln. Beide nutzen BT.709 und erhalten den Movie-Header am Dateianfang.

Im Projektverzeichnis oberhalb von `post` starten. Benötigt werden Python 3.11 oder neuer, PyAV 16.1 mit libx264 und AAC, NumPy und Pillow 12 oder neuer. Das Startskript findet die lokale Mac-Umgebung oder akzeptiert einen eigenen Interpreter über `PYTHON`.

```sh
sh post/run.sh frames mix/GradeCrew-Stimmen.wav film
```

Der Eingabeordner enthält `GC-0001.jpg` bis `GC-1200.jpg`. PNG funktioniert ebenfalls, solange der Hintergrund deckend ist. Eine abweichende Nummerierung lässt sich zum Beispiel mit `--pattern 'Bild-%04d.png'` angeben. Die WAV-Datei muss 40 Sekunden lang sein und 48 kHz Stereo enthalten. Für jede neue Renderfassung einen leeren Bildordner wählen. Die Kodierung kann schon während des Renderns starten. Sie wartet pro Bild bis zu 1.200 Sekunden, einstellbar über `--timeout`. Vorhandene MP4-Dateien bleiben erhalten, außer wenn `--replace` gesetzt ist.

Für eine Version mit reiner Musik bleiben die komprimierten Bilddaten unverändert. Der erste Parameter bezeichnet nun den Ordner der bereits exportierten MP4-Dateien.

```sh
sh post/run.sh film mix/score.wav film-musik --remix
```

Die vollständige Dekodierung beider Filme folgt nach der Ausgabe automatisch. Mit diesem Befehl lässt sie sich später wiederholen.

```sh
sh post/run.sh frames mix/GradeCrew-Stimmen.wav film --verify-only
```

`qc/verification.json` enthält Prüfsummen, Bildzahlen, Dauer und Pegel. `qc/contact.jpg` zeigt die erste und letzte Einstellung sowie eine Stichprobe pro Sekunde. `qc/cuts.jpg` zeigt die Übergänge vor und nach 3,5, 6, 10, 14, 19, 21, 23, 26, 29, 32 und 37 Sekunden. Für die zwölf Szenen gibt es je ein Standbild und ein kleines Vorschaubild. Mit `--shots 2 4.9 8.95 11.5 17.68 20.25 22 25.55 28.5 31.18 35.6 39.05` lassen sich die Zeitpunkte in Sekunden anpassen. Die Sichtprüfung bleibt ein eigener Schritt.

`sh post/test.sh` prüft die Pipeline mit kurzen synthetischen Testbildern. `sh post/test.sh --full` verwendet 1200 künstliche UHD-Bilder. Beide Tests verwenden einen temporären Unterordner.

## Studio V2

Die lokale HTML-Seite bündelt den HD-Film, zwölf Szenenvorschauen und die Untertitel. Nach der Prüfung beider MP4-Dateien im Projektverzeichnis ausführen.

```sh
python3 -B review/build.py film
node review/review.test.cjs film/GradeCrew-Studio-V2.html
```

Der Export prüft die Webfassung gegen die Prüfsumme in `film/qc/verification.json` und verwendet die dort angegebenen Vorschaubilder für die Kapitelsprünge. Außerdem braucht er `assets/mark.png` und `mix/GradeCrew-Untertitel.vtt`. Der DOM-Test liest die eingebettete Filmdatei und vergleicht ihre Kennung mit der Schnittkennung. Für die Bedientests nutzt er eine simulierte Videowiedergabe. `python3 -B review/test.py` prüft die Oberfläche unabhängig vom Renderstand mit Testdaten. Die Tests benötigen Node.js und jsdom.

Die Notizen bleiben auf dem jeweiligen Gerät. Mit „Für ChatGPT kopieren“ lässt sich die Änderungsliste einschließlich der Bildnummern in den Chat einfügen. Vor dem Schließen ist eine JSON-Kopie sinnvoll, besonders wenn der Browser die Speicherung lokaler Dateien blockiert.
