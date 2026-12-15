# GC-DESIGN-05 · GradeCrew, Lerncheck V2

Die 40-Sekunden-Fassung führt den Schnitt d81a3756471d weiter. Die Filmdateien und das gepackte Projekt liegen getrennt vom Quelltext in der Bibliothek. Der Film zeigt nachgebaute, animierte Ausschnitte mit Demo-Daten. Er ist kein Mitschnitt eines echten Klassenkontos.

## Für den Schnitt

In GradeCrew-Pitch-V2.blend ist nur die neue Szene enthalten. In Blender 5.2.2 die Kameraansicht mit Workbench, Solid, Flat und Texture verwenden. Die zwölf Marker gliedern die 1.200 Bilder bei 30 fps. Die gepackte Stereospur liegt im Sequencer. Für die reine Bildausgabe ist die Sequencer-Auswertung ausgeschaltet. Die Aufnahmen von Remy, Emmi und Wilma sind Stimmen aus dem Off. Die Comicbilder liegen als eine Textur mit je einem UV-Ausschnitt auf zwei separaten Drucktafeln. Die Wolke, das Klingeln, die Blätter und die Beschriftung sind eigene Objekte. Karten, Kopfhörer, Stift, Tablet, Kamerafahrten und Bestätigung sind in der Szene animiert.

GradeCrew-Studio-V2.html enthält die HD-Fassung des Films. Anhalten, im Bild eine Stelle markieren, Notiz sichern und „Für ChatGPT kopieren“ wählen. Den kopierten Text im Projektchat einfügen. Der Browser speichert lokal je Schnitt. Alternativ über „Datei“ eine Kopie mit Notizen, JSON oder Text exportieren. Keine automatische Übertragung. Die Kapitelzeiten stehen in story/timeline.json. Ein bei null beginnender Zeitstempel t entspricht Bild 1 + floor(30 · t).

## Für eine neue Ausgabe

* Die vorhandene Blender-Datei ist der direkte Einstieg für Änderungen. Vor dem Rendern ein neues Bildverzeichnis wählen. Die JPEG-Folge heißt GC-0001.jpg bis GC-1200.jpg. Der Projektordner enthält die getrennten Ordner assets, textures, frames, film, mix, proof, src und story.
* Die Quelltexte dienen der Reproduktion. Die nötigen Medien bleiben außerhalb von Git. Bei kompletter Neuerzeugung im selben Arbeitsverzeichnis die vorhandenen GradeCrew-Bilder aus assets, die Avenir- und Arial-Schriften auf macOS und die Originalillustration textures/comic.png beibehalten. Texturen bei Bedarf mit Python 3.12 über `python3 -P src/art.py` erzeugen. Das -P verhindert einen Namenskonflikt mit dem Blender-Prüfskript.
* In der geöffneten Blender-App das Projekt über src/go.py einlesen. Zuvor in src/run.txt die gewünschte Aktion eintragen. `build 31 337 768 855 1055` erzeugt eine getrennte Szene samt Stichproben, `render render` schreibt und rendert die gepackte Datei, `resume` setzt die Bilderzeugung fort. `inspect` lädt die Kopie in eine eigene Szene und prüft sechs Kontrollbilder. Fortschritt in proof/state, proof/render.json und proof/reopen.json prüfen. Bei aktivem Rendering keinen zweiten Start auslösen.
* Für Ton und Export siehe mix/README.md und post/README.md. Die Musikfassung übernimmt die kodierten Bilder verlustfrei. Beide Fassungen haben deshalb exakt denselben Schnitt. Die Musikfassung ist für eine live gesprochene Präsentation vorgesehen.
* Die Übergabe liegt in workstreams/gc-design-05-pitch30-studio.md. Kein App-Release und keine Verbindung zu Production.
