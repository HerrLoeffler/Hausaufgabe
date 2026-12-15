# GC-DESIGN-05 · Regiebuch V3.1

Der Inhalt ist Vorproduktion für die acht gewählten Szenen. Keine neue Filmfassung und keine ausführbare Blender-Szene. Die Figuren stammen aus dem vorhandenen lokalen Markenbestand unter work/pitch40/assets. Die Bildtafeln dienen als Kompositionsvorlagen. Keine 2D-Motive im Animationsfilm verformen.

## Reproduktion des Planmaterials

Ein eigener leerer Planordner enthält src, stage, proof und output. Das Verzeichnis assets liegt zwei Stufen darüber. Erforderlich sind die PNG-Originale coco, remy, emmi, wilma und mark. Auf dem Mac stehen Arial, Arial Bold, Arial Black, DIN Alternate Bold, Andale Mono und Georgia Italic unter den zusätzlichen Systemschriften bereit. Lokale Erzeugung mit Python 3.12, numpy, reportlab, pillow, pypdf und pypdfium2. Der optionale Offline-DOM-Test verwendet Node und jsdom.

```sh
python3 src/boards.py
python3 src/spielplan.py
python3 src/pack.py
python3 src/buch.py
python3 src/pruefen.py
node src/testpult.cjs output/GradeCrew-Regiepult.html
```

Die maschinelle Prüfung deckt Zählung, Koordinaten, 12 Tabletziele, 29 stille Schlussbilder, 124 Seiten, 40 Tafeln und DOM-Logik ab. Die Werte im Regiebuch sind gestalterische Vorgaben. Die Grafik eines Tiers gibt Identität und Grundproportionen vor. Gelenkrichtungen und Lidbewegungen im Text und in den Winkelwerten sind für die spätere dreidimensionale Umsetzung vorgesehen. Neue Takes erfordern neue Mundzeiten.

Der letzte Film 7e3d54e652c1 bleibt eigenständig. Das Regiepult behandelt nur die neue Planfassung und hält Notizen lokal. Übergabe durch Kopieren und Einfügen in den Pitch-Chat. Die Originaldaten bleiben außerhalb von Git.


Boden.csv und Auflage.json beschreiben die Kontaktpunkte vor Verdeckung. Die obere und untere Grenze folgt der Deckkraft der unveränderten PNG-Quellbilder ab der Schwelle 128 von 255. Die Messung erfolgt pro Auflagezone und die Lage der schmalen Schattenlage wird im Pack-Schritt gegen die Kontur geprüft. Das ist eine Kontrolle der Kompositionszeichnungen. Für eine 3D-Pose müssen die Flächen in Weltkoordinaten neu überprüft werden.

Die Musikregie „Die Übergabe“ steht in musik.json und im Regiebuch. Die Musikprobe ist ein gesondertes Artefakt. Für die Mischprobe mit Sprache werden neue Sprechaufnahmen benötigt. Das ZIP enthält ausschließlich die Planunterlagen.
