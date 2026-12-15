# GradeCrew · Die Übergabe
## Figurenatelier und Regie 03.1  /  GC-DESIGN-05

Die 40 Sekunden sind als Regie mit 40 Tafeln und 1.200 Bildanweisungen angelegt. Hinzu kommt eine separat inszenierte viersekündige Szene, an der sich die vier Modelle, die Posen und der Bodenkontakt beurteilen lassen. Die Zeitnummern der Probe gehören nur zur Probe. Die Markenzeichnungen der Regietafeln bleiben die Referenz für Silhouette und Ausdruck.

## Anschauen und mitspielen

Im Regiepult öffnet „3D-Atelier“ das Gruppenfoto. „3D bewegen“ zeigt jede Figur einzeln. Ziehen dreht die Ansicht. Mit den Reglern lassen sich Kopf und Hauptgeste unabhängig verändern. „Geste abspielen“ zeigt einen kompletten Bewegungsbogen. „Zurücksetzen“ stellt die Ruhepose wieder her. Die Webansicht verwendet die gleichen Körperkonstruktionen mit reduzierter Netzauflösung, vereinfachter Beleuchtung und Kontaktflächen. Sie benötigt WebGL 2. Der Film und das Foto bleiben separat zugänglich. Zum Beurteilen von Schatten und Material ist das 4K-Foto maßgeblich.

Die Regieseite läuft lokal in einem aktuellen Browser. Im Hauptfenster gibt es die Auswahl zwischen der Mischung, Musik, Geräuschen und Stille. Die Stimme wird durch die geplanten Sprechtexte vertreten. Kommentare zum späteren Film beziehen sich auf die ausgewählte Bildnummer der Regie. Hinweise zur separaten Probe bitte zum Beispiel als „Atelier, Coco, Bild 31“ kennzeichnen. „Für ChatGPT kopieren“ überträgt den Text in die Zwischenablage. Erst nach Einfügen in den Chat wird der Kommentar hier sichtbar. Vor dem Dateiwechsel die Notizen als Text sichern.

## Die vier Sekunden im Detail

| Bilder | Blick und Geste | Worauf achten |
| --- | --- | --- |
| 1–16 | Coco sucht den Blick des Publikums und blinzelt. Remy schaut zuerst mit den Augen zur Seite. | Die anderen Figuren atmen in unterschiedlichen Phasen. Der Schwerpunkt bleibt unten. |
| 17–32 | Coco dreht den Kopf nach links. Die Flosse hebt sich in einem Bogen aus der Schulter. Emmis Ohr reagiert. | Die Flossenspitze hält Abstand zum Blatt. Der Schnabel öffnet sich kurz. Dies ist ein Mimiktest ohne Sprachaufnahme. |
| 33–47 | Emmi dreht sich zu Remy und hebt den Stift. Coco gibt mit einem kleinen zweiten Impuls ab. | Die Pfote führt den Stift. Die andere hält das Blatt ruhig. |
| 48–71 | Remy tippt versetzt. Der Rüssel biegt sich bis zur Spitze, das Papier rückt hoch und die Ohren schwingen aus. | Die Maschine bleibt stehen. Der Tastenanschlag des späteren Films erfordert eine eigene Kontaktaufnahme. |
| 72–93 | Wilma nimmt den Blick auf das Blatt herunter und führt die Stiftspitze zum Haken. | Die Brille folgt dem Kopf, der Bogen der Lider bewegt sich dahinter. Der Haken ist in der Studie schon aufgedruckt. |
| 94–120 | Wilma nickt. Die vier kehren nacheinander in die Ruhehaltung zurück. | Die Augen setzen die Bewegung in Gang. Nach dem Nicken haben die Reaktionen Zeit zum Ausklingen. |

## Weiterarbeiten in Blender

Die separate Szene enthält 450 Mesh-Objekte, 74 hierarchische Steuerobjekte, fünf Flächenleuchten, Kehle und Kamera. Die Bewegungen sind als Schlüsselbilder auf 48 Steuerobjekten gespeichert. Die Objekte sind nach Figur und Körperteil benannt. Die Rauten im Namen kennzeichnen die Steuerobjekte. „L“ und „R“ bedeuten hier links und rechts aus Sicht der Frontkamera. Der Ursprung liegt unter der Figur. Z zeigt nach oben, das Publikum sitzt in Richtung −Y. Die Blender-Datei ist als Szenenbibliothek gespeichert. Falls Blender beim direkten Öffnen die Standardansicht zeigt, die Szene über Datei → Anhängen → GradeCrew-Atelier-31.blend → Scene auswählen und zur enthaltenen Atelier-Szene wechseln. Die aktive Kamera zeigt die Gruppenansicht.

| Figur | Stehen lassen | Bewegung testen |
| --- | --- | --- |
| Remy | Sitz, Hinterbeine, vier Maschinenfüße | Rüssel, Rüsselbogen und Rüsselspitze von innen nach außen drehen. Für den Papiertransport nur „Papier“ entlang Z bewegen. |
| Emmi | Beide Pfoten und Ballen | Arm.L dreht die gesamte Geste. Hand.L übernimmt die Feinbewegung. Der Filzstift folgt. Hand.R führt das Blatt. |
| Coco | Sitz und zwei Fersen | Arm.L um Y drehen. Die Probe reicht bis 65°. Kopf über Z vorführen. Der Unterkiefer öffnet um X. |
| Wilma | Beide Zehenfächer | Kopf um X neigen. Der Stift sitzt unter Arm.L und der Prüfbogen unter Arm.R. Die Federohren haben eigene Drehpunkte. |

Für Verlagerungen der ganzen Figur den Root-Griff in X und Y bewegen. Die Sohlen bleiben auf Z = 0. Vor dem Ändern eine Arbeitskopie speichern und auf einem freien Bild neue Schlüssel setzen. Ein Blickwechsel liegt auf „Blick.L“ und „Blick.R“, ein Blinzeln auf „Auge“ und „Lid“. Die Probe hat keinen Muskel- oder Fellaufbau, keine automatische Kollisionskorrektur und keine durchgehende Lippensynchronisation. Für Großaufnahmen stehen die endgültige Fellstruktur, die Verformung der Übergänge und ein eigener Abgleich mit den Sprechaufnahmen aus. Eine gegenüberliegende Kamerafahrt erfordert eine gesonderte Prüfung von Rückseiten und überlappenden Kostümteilen.

## Geprüfter Bereich

In der Testpose bleiben alle belasteten Teile der vier Figuren an allen 120 Zeitpunkten am Boden. Das Protokoll enthält pro Bild und Figur die Namen der aufliegenden Körperteile und deren minimale Z-Koordinate. Diese Prüfung erfasst Bodenabstände. Die zwölf sichtbaren Auflagezonen der Kompositionszeichnung entsprechen Gruppen dieser einzelnen Teile. Die abschließende Abnahme der Berührungen zwischen Pfote, Stift und Benutzeroberfläche muss an den jeweiligen Filmaufnahmen erfolgen.

## Ton und Daten

Im Verzeichnis Ton stehen drei gleich lange Stereo-WAV-Dateien. Die fertige Summe „mix“ dient dem Anhören, die getrennten Spuren „score“ und „foley“ dem Schnitt. Das Musikstück ist eigens für diese Fassung komponiert. Die letzten 29 Bilder der 40 Sekunden lassen Martin Raum zum Wiedereinstieg. Die eigenständige Bewegungsprobe verwendet den Auftakt mit einem eigenen Ausklang. Bei der Wiedergabe im Regiepult startet die Probe stumm. Ihr Ton lässt sich im Videoplayer zuschalten.

Die Dateien auf der obersten Ebene und im Ordner Tafeln betreffen die Regie. Atelier enthält zusätzlich die Figurenstudie. Im Ordner Prüfungen liegen die Kontakt- und Laufzeitdaten. Keine der Dateien verändert die veröffentlichte App.
