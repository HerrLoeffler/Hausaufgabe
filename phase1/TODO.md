# Interaktive Aufgaben im GradeCrew-Editor

Eigener Produktzweig ab 5e45e9df für GC-EXTENDED-QUESTION-TYPES-01 und OSKAR-0b9f576c. Der Stand ist für die technische Prüfung vorgesehen. Keine Betriebsfreigabe.

## Bedienung

Im geöffneten eigenen Test neben „Aufgabe hinzufügen“ auf „Interaktive Aufgabe“ klicken. Aus der Liste wählen und mit „Hinzufügen“ übernehmen. „Das gemeinsame Signal“ hat zwei Schaltungen. Die übrigen Familien sind Kompass, Artikel, Bildfolge und Zahlenstrahl. Optional nimmt „Aus dem Aufgabenlabor einfügen“ eine JSON-Liste mit bis zu zwölf Rezepten entgegen. Unbekannte Felder und doppelte Aufgaben führen zum Abbruch, bevor die Liste übernommen wird.

Die Lehrkraft kann die Schaltung ändern. „Änderungen übernehmen“ aktualisiert Diagramm und private Lösung vor dem Speichern. Beim Kompass ändern sich Richtung und Aufgabentext gemeinsam. Der optionale Import ist auf vordefinierte Inhalte begrenzt. Es wird kein ausführbarer Inhalt übernommen. Die Reihenfolge der Bilder und der Zahlenstrahl verwenden die vorhandenen Formate.

## Automatische Auswahl und Punkte

Für „Das gemeinsame Signal“ in NT bei zugelassener visueller Tabelle und einem freien Platz mit genau einem Punkt plant Remy höchstens eine Signaltabelle ein. Im einfachen Beispiel sind es eine Frage und ein Punkt ohne Medien. Alternativ ist das Lernziel zur Parallel- oder Reihenschaltung mit Schaltern geeignet. Reine Materialaufträge, englische Aufträge und Varianten sind ausgenommen. Das Rezept darf keine fachlich anderen Aufgaben oder vorgegebenen Punktwerte verdrängen. Die Einzelfrage lässt sich in Emmi etwa mit „Reihenschaltung“ gezielt umstellen. Die vorhandenen unabhängigen Prüfungen bleiben aktiv. Bei einer pauschalen Überarbeitung des ganzen Tests bleiben die spezialisierten Vorlagen erhalten.

Die Schülerausgabe enthält keine Lösung. Bei „Das gemeinsame Signal“ gibt es für die vollständige richtige Tabelle einen Punkt, sonst null. Die drei vollständigen Artikelzuordnungen erhalten je einen Punkt pro richtigem Feld. Übliche Tabellen behalten ihre bisherige Teilwertung. Ein späterer Abgabeversuch ersetzt das erste Ergebnis nicht.

## Prüfung und offene Schritte

Die Tests in phase1 prüfen Erzeugung und Einzelüberarbeitung mit simulierten Antworten, Editor- und Schülerfunktionen mit jsdom sowie serverseitige Prüfung. Die Tests im Bewertungspaket prüfen die echten Handler mit einem Datenbankadapter im Arbeitsspeicher. jsdom stammt aus tools/ui. Die Funktionspakete behalten ihre vorhandenen Abhängigkeiten.

```sh
node --test phase1/native-*.test.mjs phase1/native-flow.test.cjs assessment-functions/test/security-audit-behavior.test.js
```

Vor einer Freigabe bleiben die Sichtprüfung mit echtem Browser, der angemeldete Durchlauf mit den tatsächlich eingesetzten Diensten, eine getrennte Modellprüfung und der Abgleich der Web- und Backendstände offen. Dieses Paket ändert weder Zugangsrechte noch Modellkonfiguration oder Hosting.
