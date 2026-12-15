# GC-DESIGN-05 · Ein iPad für die Crew

Die 40-Sekunden-Spielprobe folgt auf Schnitt 03.2. Die beiden älteren Fassungen bleiben erhalten. Die Bilder dienen der Regie und geben die Bedienung stark vereinfacht wieder. Es gibt keine Verbindung zu einer echten Prüfung.

## Vorlagen und Ton

Die Medien liegen in der lokalen Arbeit unter work/pitch40. Die Exporte liegen unter staffel/output. Für den Aufbau werden die freigestellten Originale coco.png, remy.png, emmi.png, wilma.png und mark.png unter ../assets und die eigene Tonproduktion in ../boden/music benötigt. Die Blender-Datei bringt alle verwendeten Texturen und den Ton bereits mit. Die Stimmen sind als acht Textfenster angelegt. Eine neue Stimme wurde nicht gebucht. Änderungen der Bildschirmtexte vor der nächsten Ausgabe zuerst mit src/ablauf.md und buch/buch.py abgleichen.

## Neuer Aufbau in einem frischen Medienordner

1. Ordner graphics, proof, output, frames und layout anlegen. Die vorbereitete Signet-Textur aus ../schnitt/graphics/mark.png nach graphics/mark.png übernehmen. Die gelieferten Figuren und grafischen Inhalte sind keine Vorlagen für andere Projekte.
2. Mit dem vorhandenen Python 3.12 inklusive Pillow und NumPy nacheinander src/buehne.py, src/portraet.py, src/grafik.py und sound/staffelton.py ausführen. Die Schriften kommen aus macOS. Vorhandene finale Ausgaben unverändert lassen.
3. Im laufenden Blender 5.2.2 die Szenen getrennt anlegen. Der Auftrag steht in proof/auftrag, z. B. „probe A 48 149 189 338 535 690 821 939 1045 1170“. Den Inhalt von src/dreh.py im Blender-Python über runpy.run_path mit dessen absolutem Pfad ausführen. Den Start über die separate Metal-Prüfung vermeiden. Der Aufbau bearbeitet keine fremde Szene. Aktueller Szenenname und Status stehen in proof/scene und proof/render.log.
4. Zum Prüfen src/pruefen.py über runpy.run_path in Blender aufrufen. Die Auswertung nutzt die Positions- und Rotationskurven der Griffpunkte. In jedem der 45 Bilder jeder Übergabe soll eine Hand oder Flosse halten. In den Bildern 18 bis 30 sind es beide. Das ist eine Kontrolle der Bewegungsbindung. Kollisionen und die Wirkung bei Projektion gesondert beurteilen.
5. Mit „film Kino“ in proof/auftrag und derselben Ausführung von src/dreh.py die geprüfte Szene als eigene .blend-Datei sichern, erneut einlesen und mit allen Materialien, dem Ton und zwölf Markern kontrollieren. Danach läuft der Render asynchron. Bestehende Bilder werden übersprungen. Nur für einen unveränderten Render darf ein Folgeauftrag „weiter NeuerName“ im gleichen Ordner ansetzen.
6. Im Verzeichnis staffel startet sh encode/run.sh --wait 600 den Export. Das Programm validiert Bild für Bild, vergleicht die kleineren Bildsignaturen mit den Blender-Einzelbildern und prüft die Tonspur. Zusätzlich vergleicht src/vergleich.py die H-Vorschau mit dem endgültigen Dreh, falls diese Bilder vorhanden sind.
7. Aus der geprüften Vorschau proof/Web.mp4 baut sh review/run.sh das Regiepult. Es braucht Node, jsdom und für die Mediendaten PyAV. Das Pult speichert lokal und kann Änderungen in Textform ausgeben. Die Browserwiedergabe bleibt eine gesonderte Abnahme. Die finale PDF entsteht mit python3 buch/buch.py --frames und python3 buch/pruefen.py. Sie benötigt ReportLab, pypdfium2 und pdftoppm.

## Bewegungsumfang

Beim Doppelgriff bestimmen die Schulter und das Gehäuse die Biegung der Arme. Die Greifseite, die loslassende Hand, die Fingergelenke und die Rückseite reagieren zeitlich versetzt. Die originale Kopffläche sitzt in diesen Einstellungen über einem separaten Körper. Die Armform wird pro Bild berechnet. Beim Verschieben des Tablets die Armkurven neu aufbauen. Das gebackene Material ist auf diese Kamerafahrt und die Texturansicht im Workbench-Renderer ausgelegt.

Die übrigen Einstellungen nutzen die Originalmotive als profilierte frontale Oberflächen. Augenlider und Wimpern sind getrennte Flächen. Hals, Schultern, Brust, Blick und artspezifische Gesten arbeiten auf Formschlüsseln. Die Schlussgruppe übernimmt den Bodenkontakt, wie er auf den Originalen zu sehen ist. Der Kontrollplan für die freie Rundum-Animation steht im Regiebuch.
