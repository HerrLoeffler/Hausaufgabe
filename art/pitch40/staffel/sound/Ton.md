# Ein iPad für die Crew

**GradeCrew · GC-DESIGN-05 · Ton für die 40-Sekunden-Simulation**

Das iPad hat ein eigenes Geräusch. Erst streift die Pfote über die Hülle. Ein kurzer, heller Kontakt am Glas sitzt über dem dumpferen Griff. Wenn die erste Figur loslässt, raschelt es leise. Beim Absenken hört man das Gewicht des Geräts. In allen vier Übergaben bleibt der Klang des iPads vertraut. Die Bewegung wandert dabei leicht durch den Raum.

| Übergabe | Beide greifen ab | Erste Hand löst sich |
| --- | --- | --- |
| Coco an Remy | 6,08 s | 6,45 s |
| Remy an Emmi | 11,08 s | 11,45 s |
| Emmi an die Klasse | 17,58 s | 17,95 s |
| Klasse an Wilma | 31,08 s | 31,45 s |

Das Klavier spielt Fis, A und E. Dieses Motiv aus der ursprünglichen GradeCrew-Musik kehrt beim Logo wieder. Während der Übergaben weicht die Musik um gut zwei Dezibel zurück. In den kurzen musikalischen Pausen hört man Remys Tasten und später das Umblättern in Secure. Beide Koordinatenpunkte klingen gleich. Das Tippen soll keine Auskunft über die Richtigkeit geben. Auch Wilmas zwei Prüfschritte haben denselben Stiftklang. Erst die Lehrkraft löst mit dem Klick bei 36,85 Sekunden die Bestätigung aus. Die letzte Sekunde bleibt still für die Rückgabe ans Publikum.

## Schnitt und Kontrolle

Die Probe enthält Musik und 46 eigens gesetzte Geräusche. Dialog und Atmer sind für die spätere Aufnahme offen. Die Instrumentalprobe ist für sich gemischt. Bei der Sprachaufnahme die Musik unter den Sätzen erneut nach Gehör aussteuern.

- **mix.wav** ist die fertige Summe. Alternativ laufen **music.wav** und **foley.wav** ab Bild 1 gleichzeitig mit beiden Reglern auf 0 dB.
- Alle drei Spuren haben je Kanal 1.920.000 Samples bei 48 kHz, Stereo, PCM 16 Bit. Ein Filmbild umfasst 1.600 Samples bei 30 fps.
- Die Summe misst −18,8 LUFS integriert und −2,99 dBTP. Die AAC-Probekodierung mit 224 kbit/s ergibt dieselben gerundeten Werte. Die letzten 30 Bilder sind in beiden Messungen still.
- **cues.json** nennt Zeit, Bild ab 1 und Sample ab 0. Die Kontakte sind auf der Tonspur samplegenau gesetzt. Die Bilder runden auf das jeweils sichtbare Bild ab.
- **staffelton.py** berechnet mit Python, NumPy und PyAV aus der ursprünglichen Instrumentalspur unter `../../boden/music/score.wav` die Geräusche und den Mix. **checks.json** dokumentiert Messwerte und Prüfsummen. Kein externer Dienst wurde verwendet.
