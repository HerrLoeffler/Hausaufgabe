# GradeCrew · Die Übergabe

Das Dreitonmotiv Fis–A–E wandert von Coco über den Kartenfächer bis zum Logo. Für 30 Sekunden gibt es eine neue Folge aus längeren und kürzeren Takten bei 126⅔ Schlägen pro Minute. Gedämpftes Klavier, ein gezupfter Bass und ein trockener Puls tragen die Bewegung. Der Rhythmus hält vor Remys Tastendruck und beim Markieren von „flinke“ kurz inne. Bei den Koordinaten treten die Schlaginstrumente zurück. Die Originalklänge von A und B haben dasselbe Gewicht. Das Papiergeräusch kehrt mit der Antwort zu Wilma zurück.

## Fassungen

| Datei | Inhalt | LUFS | Spitzenpegel |
| --- | --- | --- | --- |
| mix.wav | Musik, 45 Geräusche, fünf Originalzeilen | −16,20 | −2,50 dBTP |
| pur.wav | Musik und Geräusche für eine Live-Präsentation | −16,20 | −2,70 dBTP |

Alle WAV-Dateien beginnen bei Bild 1. Sie enthalten 30,000 Sekunden Stereo in 48 kHz und 16 Bit PCM. Das entspricht 1.440.000 Samples je Kanal bei 900 Bildern. Die letzten vier Bilder sind vollständig still. Die Kontakte sind in cues.json gespeichert. Die erste Bildnummer ist 1. Beim Umrechnen bleiben die acht neuen Schnittpunkte fest. Die Position eines Kontakts entspricht seinem relativen Zeitpunkt innerhalb der ursprünglichen Szene.

## Originalstimmen

| Zeit in Sekunden | Figur | Text |
| --- | --- | --- |
| 0,350–1,514 | Coco | Wie kann ich dir helfen? |
| 2,886–5,515 | Remy | Sag mir das Thema und die Klasse. Dann legen wir los! |
| 10,544–13,236 | Emmi | Diese Frage können wir noch klarer machen. |
| 21,823–23,694 | Coco | Und wenn die Antworten da sind? |
| 24,042–25,967 | Wilma | Passen die Lösungen und die Punkte? |

Die Zeitfenster entsprechen dialog.srt mit kurzem Vor- und Nachlauf. Die Tonhöhe der Stimmen bleibt unverändert. Remys Satzpause ist um 143 Millisekunden gekürzt, damit sich der Druck auf die Eingabetaste vom letzten Wort absetzt. Die Musik weicht bei jeder Stimme in der Lautstärke und in den Sprachfrequenzen zurück. Die Stimmen liegen je nach Zeile etwa 8 bis 11 LU über der Begleitung.

## Erneut mischen

Die Einzeldateien music.wav, foley.wav und voices.wav dienen zum Anhören und für alternative Mischungen. Die fertigen Mischungen enthalten eigene Lautstärkekurven. Für die exakte Wiederherstellung im Projektordner sind Python 3, NumPy und die fünf ursprünglichen Monodateien coco-intro.wav, remy.wav, emmi.wav, coco.wav und wilma-points.wav unter `../../assets` vorgesehen. Die generierten Musik- und Geräuschspuren verwenden keine zusätzlichen Samples.

Im Tonordner nacheinander `python3 score.py`, `python3 foley.py` und `python3 finish.py` ausführen. Die vorhandenen Audiodateien werden dabei neu geschrieben. Die beiden temporären NPY-Dateien werden bei jedem Durchlauf erzeugt. Die Messwerte stehen in checks.json. Optional prüft `python3 pruefen.py` mit PyAV eine AAC-Rundreise bei 224 kbit/s im Arbeitsspeicher. Die Ergebnisse stehen in aac-check.json. Ein eigener Videoexport kann davon abweichen.

Die Datei `timings.py` muss nur laufen, wenn der Zeitplan neu aus dem vorigen Regiebuch berechnet werden soll. Sie überschreibt die lokalen Kontaktzeiten in `cues.json`.
