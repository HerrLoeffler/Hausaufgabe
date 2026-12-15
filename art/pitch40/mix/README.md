# GC-DESIGN-05 · Ton für Schnitt 2

**Pausenfunk** ist ein eigener, offline synthetisierter 40-Sekunden-Titel für den 1200-Bilder-Schnitt. Er benutzt einen synkopierten Bass, drei versetzt einsetzende Bläserstimmen, zwei Rhythmusgitarren, Orgel, Breakbeat und Handclaps. Bei Sekunde 19 lässt das Arrangement Platz für das nächste Klingeln. Ein Bläsersatz schließt die Logoanimation ab.

## Dateien

- GradeCrew-Stimmen.wav enthält den vollständigen Mix mit Remy, Emmi und Wilma. Coco und die alte Wilma-Zeile entfallen.
- score.wav enthält dieselbe Musik und sämtliche Effekte ohne Stimmen.
- GradeCrew-Untertitel.vtt und GradeCrew-Untertitel.srt enthalten die drei gesprochenen Zeilen.
- mix.json enthält Längen, Lautheit, geschätzte Spitzenpegel bei vierfacher Abtastung, Sprachabstände und Prüfsummen.

## Neu mischen

Die folgenden Schritte laufen im Ordner mix. Benötigt werden ein C++17-Compiler, Python 3, NumPy und im benachbarten Ordner assets die 48-kHz-Monospuren remy.wav, emmi.wav und wilma-points.wav. Ein erneuter Lauf erzeugt die Audiodateien in diesem Ordner neu.

```sh
clang++ -O3 -std=c++17 -ffast-math score.cpp -o score
./score
python3 foley.py
python3 mix.py
```

Der lokale Master wurde in fünf zusammenhängenden Abschnitten von jeweils acht Sekunden zur Kontrolle abgehört. Für den nächsten Schnitt die Szenenzeiten in score.cpp, foley.py und SHOTS in mix.py gemeinsam ändern.
