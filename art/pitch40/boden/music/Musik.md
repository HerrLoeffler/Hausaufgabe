# Die Übergabe
GradeCrew · Regie 03 · Musik und Geräusche · 40 Sekunden

Coco spielt auf einem warmen Klavierton drei Noten vor. Die Crew nimmt sie nacheinander auf. Am Ende passen alle drei Töne in die kleine Bewegung, mit der sich die Karte zum Logo dreht. So kennt das Publikum die Melodie schon, bevor es das Zeichen sieht.

## Abhören

| Datei | Inhalt | Einsatz |
| --- | --- | --- |
| mix.wav oder mix.m4a | Musik und Geräusche | Gesamte Hörprobe ohne Stimmen |
| score.wav oder score.m4a | Nur die Musik | Arrangement und Pausen beurteilen |
| foley.wav oder foley.m4a | Nur die Geräusche | Kontakte ohne Musik prüfen |

Die beiden Einzelspuren beginnen zusammen bei Bild 1. Für den Schnitt die beiden WAVs auf getrennte Spuren legen und ihre Regler auf 0 dB lassen. Für die Hörprobe genügt die fertige Summe. Die Stimme und Cocos echter Einatmer bei Bild 5 folgen mit der Sprachaufnahme. Der Dialogpegel lässt sich erst mit diesen Takes beurteilen.

## Was man hören soll

| Zeit | Klang | Wirkung im Bild |
| --- | --- | --- |
| 0–4 s | Fis–A–E über D-Dur, ein weicher Basston, dann eine kleine Antwort | Cocos Blick und die Übergabe der Papierkante bestimmen den Auftakt. |
| 4–9 s | Das Klavier geht in die tiefere Lage. Ab 7,14 s bleibt das Musikbett kurz stumm. Erst bei Bild 232 drückt Remy die Taste. | Die erste Bewegung bei Bild 217 geht lautlos daneben. Der zweite Versuch löst die Musik wieder aus. |
| 9–14 s | Gezupfte Saite, leise Bürste und mehrere Papieroberflächen im Stereobild | Die Karten werden breiter, ohne dass jede Karte einen eigenen Melodieton bekommt. |
| 14–20 s | Ein zurückgenommenes Klavier lässt den Filzstrich in Bild 491 frei. Der gedämpfte Kontakt bei Bild 561 kehrt bei Bild 1091 wieder. | In beiden Fällen entscheidet die Lehrkraft. |
| 20–26 s | Eine kleine Lücke von 23,45 bis 24,04 s legt den Stiftkontakt bei Bild 720 frei. | Nach „Flink?“ passiert genau eine hörbare Handlung. Das „Passt.“ hat Platz. |
| 26–31 s | Der Schlagzeugpuls setzt aus. Die Töne stehen weiter auseinander. A und B verwenden denselben Glaskontakt bei gleichem Pegel. | Die Lage im Bild ändert die Stereoposition. Kein Ton bewertet die Eingabe. |
| 31–37 s | Tiefe Streicher nehmen die Spannung auf. Ein kurzer Graphitstrich begleitet Wilmas Hinweis. | Das letzte Wort der Lehrkraft bleibt vorne. |
| 37–40 s | Fis–A–E erklingt komprimiert bei 37,050 / 37,274 / 37,577 s vor kleinen Spielschwankungen. Die Musik endet bei 38,93 s. | Coco hat bis zum Ende von Bild 1171 Zeit für den letzten Laut. Dann bleibt das Bild 29 Frames lang ruhig. |

## Für die Produktion

Das Stück steht in D-Dur. Die Achtel bewegen sich bei 120 BPM. Den großen Puls spürt man halb so schnell. Alle Klänge entstehen aus berechneten Schwingungen, Resonanzen und Rauschanteilen. Das gilt auch für das Klavier, die Streicher und die 45 Geräusche. Es wurden keine fremden Aufnahmen verwendet.

In den vorgesehenen Sprechfenstern sinkt die Musik um bis zu 3,55 dB. Die Probe ohne Sprache liegt bei rund −23,8 LUFS integriert und −5,3 dBTP. Den endgültigen Vorführpegel nach der Sprachaufnahme einstellen. Der erneute Test in Mono ergab rund 1,2 LU weniger Gesamtlautheit. Die Kontakte sind weiter zu hören.

WAV in 16 Bit PCM, AAC in M4A, jeweils Stereo, 48 kHz, exakt 1.920.000 Samples pro Kanal. Ein Bild entspricht bei 30 fps genau 1.600 Samples. Die Prüfroutine kontrolliert auch die dekodierte AAC-Fassung ab Sample 1.873.600 bis zum Schluss auf absolute Stille.

### Neu berechnen

Mit Python 3.12, NumPy und PyAV im Musikordner nacheinander `python3 score.py`, `python3 foley.py` und `python3 finish.py` aufrufen. Das überschreibt die Hörproben im Ordner. `palette.py` enthält die Klangerzeugung, `cues.json` die Zeitfenster und Ausgangspegel, `checks.json` die Messwerte. Beim Anhören feinjustierte Einzelpegel stehen am Ende von `foley.py`. Die Gesamtsumme des Geräuschbusses wurde um 5,1 dB angehoben. Die beiden NPY-Dateien werden ausschließlich für die Berechnung gebraucht.
