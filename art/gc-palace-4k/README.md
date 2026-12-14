# Eine Matheprobe auf Reisen

20 Sekunden, 480 Bilder, UHD. Die MP4 wird als eigenständige Animation mit Core Graphics und Core Text unter macOS gezeichnet. Die Blender-Studie ist ein eigener Szenenentwurf.

## Film bauen

Benötigt werden Apple Clang, die Schrift Avenir Next und ein aktives Python-3-Environment mit PyAV und NumPy. Im Projekt verwendet wurden PyAV 16.1.0 und NumPy 2.5.4. In diesem Verzeichnis mit neuem Ausgabepfad arbeiten. Die Vorschau erzeugt zehn JPEGs.

```sh
bash build.sh
./fly preview
python3 audio/score.py
bash render.sh
python3 audio/mux.py silent.mp4 GradeCrew.mp4
python3 docs/verify.py GradeCrew.mp4
```

Der Renderer übergibt unkomprimierte BGRA-Bilder per Pipe an den Encoder. Der letzte Schritt dekodiert beide Spuren und prüft Zeitstempel, Format und Dauer. Der verwendete lokale Python-Pfad ist für die Weitergabe durch python3 ersetzt. Die erzeugten Medien liegen außerhalb des Repositories.
