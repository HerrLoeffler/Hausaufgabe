# Sonnenlauf · Schulgarten

Fünfzehn einzeln gesetzte Takte in D-Dur bei 90 Schlägen pro Minute. Eine akustische Gitarre aus berechneten Saitenschwingungen stellt die Idee vor. Die tiefere Antwort kommt vom Bass. Die zweite Gitarre spielt leicht zeitversetzt andere Lagen. Nach dem Markieren nimmt sich die Band kurz zurück. Im Pflanzplan gibt die erste Blüte den Einsatz für den nächsten Takt. In den letzten Sekunden löst sich das Motiv über drei helle Töne im Logo auf.

Die vier Übergaben erhalten jeweils eigene Geräusche. Zuerst hört man die Holzrollen, danach streift ein Blatt über die Schiene. Beim Wechsel zur Klasse klingt das Glas an. Wenn Wilma übernimmt, rascheln die Federn. Die Biene zieht mit einem kurzen Flügelschlag vorbei. Beim Markieren bleiben Farbauswahl und Pinselstrich unterscheidbar. Beide Kriterien der Korrektur begleiten Schreibgeräusche. Erst der Klick der Lehrkraft gibt das Ergebnis frei.

**Ausgabe**  
mix.wav enthält 1.920.000 Samples je Kanal bei 48 kHz, Stereo, PCM16. Die neun Spracheinsätze sind unverändert positioniert. Die Stimmen liegen je nach Satz 8,43 bis 12,90 LU über der Begleitung. Die Mischung erreicht −15,78 LUFS und −2,23 dBTP. Die unabhängigen AAC-Proben bei 160 und 256 kbit/s blieben unter −2,2 dBTP. Die Monosumme verändert die integrierte Lautheit um weniger als 0,16 LU.

**Aufbau**  
In diesem Ordner mit Python 3.12, NumPy und PyAV nacheinander sonnenlauf.py, foley.py, mix.py und pruefen.py ausführen. Die Datei klang.py stellt gemeinsame Instrumente und Messfunktionen bereit. Die einzige fremde Eingangsspur liegt unter ../voices/dialog.wav. Die Musik und alle 187 Geräuschschichten entstehen lokal. akzente.json verzeichnet jeden Einsatz. qc.json und kontrolle.json protokollieren Lautheit, Pegel, Dateilänge und Prüfsumme.
