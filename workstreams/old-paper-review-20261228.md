# Aufgabe GC-EXTENDED-QUESTION-TYPES-01

Aktualisiert 28.12.2026 um 13.44 UTC. Fachchat GradeCrew, Link unbekannt. Fortsetzung der [Übergabe vom 15.12.](old-paper-native-20261215.md). Aktiver Zweig feature/gc-old-paper-review-20261228, Basis b5e9abfbbbab3d53db6394eceb47a9ba1c8fd500 aus [PR 479](https://github.com/HerrLoeffler/Hausaufgabe/pull/479). Integration zunächst mit dem zuständigen Importzweig abstimmen. Kein neuer PR. Überschneidungen mit PR 479 unter tools/old-paper-native und mit der gemeinsamen TODO.md. Keine Änderungen an fremden Arbeitsständen.

## Ziel und Abnahme

Martin nennt verlorene Aufgaben, Bilder und Antwortfelder. Das tatsächliche Aufgabenblatt bleibt die Grundlage. Originalbilder, Lage und Zahl der Eingaben in Browsern prüfen, auch bei unbekannten Vorlagen. Eine Lehrkraft muss Erkennungsfehler korrigieren können. Vorschau, Lösung und echte Abgabe trennen. Keine Klassendaten, konkurrierende Entwürfe oder Produktivsysteme anfassen.

## Zwischenstand und Wiederaufnahme

- Aus allen geprüften Eingaben des Vorgängers exakt sechs Dateien mit den damaligen Prüfsummen gebaut. 117 bestehende Tests grün. Getrenntes lokales Abbild der Testoberfläche ea5f4cf6. Lokales Verzeichnis work/gc-proben-20261228. Private Nachweise unter artifacts/remy-proben-20261228. Die fachlichen Tests bleiben außerhalb der öffentlichen Dateien.
- Erster Schritt auf GitHub c00690e387084f7f9ee482ae7257ac78df911df9, gleicher Baum wie lokal 7fac3888. Acht neue Tests zunächst rot. Nach der Korrektur 128 Tests einschließlich der bestehenden Fälle erfolgreich. Chrome 159 und WebKit 26.5 finden gemeinsam 54 Felder auf vier Seiten der Preisrechnung. Bei einem gemischten Blatt zuvor nur der mittlere Rahmen, jetzt alle drei Aufgaben. Auf separaten Blättern 14 statt sechs falsch verorteter Antworten, sechs statt null ungerahmter Linien und zwei leere Formularfelder. Die erste Korrektur erkannte Buchstaben als Linien, deshalb zusätzliche Prüfung des Weißraums.
- Kein Hostingtransfer, kein Online-Schreibtest, kein neuer KI-Auftrag und keine Kostenreservierung. Frühere Versuche und Beträge bleiben in der vorherigen Übergabe erhalten. Keine Aussage über Live, Staging-Abnahme, echte Geräte oder die Bewertung durch Wilma. Keine laufenden Jobs übernommen.
- Vor Wiederaufnahme docs/CHAT_RECOVERY.md auf aktuellem main, PR 479, Remote-Branch und offene Änderungen prüfen. Die Änderungen zur visuellen Prüfung liegen im GitHub-Baum 3037b4bf. Vor dem Zusammenführen die inzwischen hinzugekommenen UI-Tests erneut ausführen.

## Lokale Prüfung am 28.12. um 13.44 UTC

- In der Originalansicht können Lehrkräfte Seiten, Aufgaben und Punkte kontrollieren. Felder lassen sich platzieren, verschieben, vergrößern, löschen und wiederherstellen. Der lokale Export trennt die Arbeitskopie vom leeren, skriptfreien Schülerblatt. Testeingaben fehlen in beiden Dateien. Eine eigene, nur lokal erzeugte Formular-PDF war in vier leeren Seiten bei 1.600 Pixeln Höhe in der Rasterprüfung pixelgleich. Alle 54 Werte ließen sich testweise schreiben und wieder lesen.
- Die Preisrechnung enthält neun Aufgaben mit 18, 6, 4, 7, 4, 4, 4, 4 und 3 Feldern sowie insgesamt 29 Punkten. Positionsabweichung in der Stichprobe vor dem Fix bis zu 21,58 CSS-Pixel, danach unter 0,02 CSS-Pixel relativ zur gespeicherten Bildgeometrie. Alle 54 Positionen stimmen separat mit den manuell markierten Antwortflächen überein. Im 390-Pixel-Test lief das Dokument bis 812 Pixel breit. Die Vergrößerung ist jetzt auf die einzelne Aufgabe beschränkt.
- In der isolierten Testoberfläche sind die echte Vorschau und der getrennte Schülerzugang bis zum Neuladen und zur simulierten Abgabe durchlaufen. Alle 53 regulären Eingaben bleiben erhalten. Die freiwillige Nebenrechnung erscheint weder im Zwischenspeicher noch in der Abgabe. Lokaler Serverkern, simulierte Anmeldung, SDK und Speicher. Keine Verbindung mit der Testdatenbank.
- 137 Modultests. Bei geänderten Punktwerten zweier Aufgabentypen verschwanden vorher beide Bilder. Nach der Korrektur erscheinen in Chrome und WebKit erneut alle neun Originale mit 54 Feldern. Alte Bildbindung wird vor einer neuen geprüft. Fremde Bilder und veraltete Bearbeitungen werden nicht neu gebunden.
- Nächste Schritte sind ein wiederholbarer Bedienungstest der Korrekturen und weitere unbekannte Blätter. Die Abnahme über das Netz benötigt eine abgestimmte Staging-Übernahme.
