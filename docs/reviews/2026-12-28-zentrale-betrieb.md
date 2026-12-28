# GradeCrew Zentrale auf dem Mac

GC-BRAIN-01 · 28. Dezember 2026 · Anleitung für Martin

## Was mache ich heute?

Öffne **GradeCrew Zentrale** in deinen Benutzerprogrammen. Das Ablagesymbol oben in der Menüleiste führt zum selben Fenster. **⌘1** bringt dich zu **Heute**.

1. Unter **Für dich** stehen konkrete Rückfragen, fällige Wiedervorlagen und eigene Aufgaben. Bei einem Termin zählt das Datum deines Macs.
2. Unter **Neue Änderungen** öffnest du den jeweiligen Vorgang mit seinen Belegen. Ein Entwurf auf GitHub kann Tests enthalten. Die Freigabe und der tatsächlich ausgelieferte Stand werden getrennt geprüft.
3. Unter **Meine Aufgaben → Zur Prüfung** findest du ältere Hinweise. Öffne den Beleg. Mit **Für mich** setzt du einen relevanten Punkt auf deine Tagesliste. Mit **Warten** merkst du ihn für eine ausstehende Rückmeldung vor. Mit **Erledigt** schließt du ihn lokal ab. Das schließt keinen GitHub-Vorgang.
4. **Tagesbericht** hält den aktuellen Stand als lokale Datei fest. Er startet keine KI. Unter **Aufträge** kannst du frühere Berichte öffnen und einen Folgeauftrag erteilen.

## Wie gebe ich Arbeit ab?

Über das Feld auf **Heute**, **⌘N** oder **Auftrag erteilen** in einer Akte. Vor dem Abschicken kannst du den Bereich ändern. **Details** ergänzt das gewünschte Ergebnis und die Wiedervorlage.

- „Was muss ich heute tun? Gib mir drei Prioritäten und trenne Entscheidungen von Dingen, bei denen ich noch warten muss.“ Bei dieser Frage kannst du den Tagesstand einbeziehen. Die Auswahl ist vor dem Absenden sichtbar.
- „Prüfe #480. Welche Rückmeldung fehlt, und welche Entscheidung kann ich bis dahin zurückstellen?“ Wenn eine eindeutige offene Akte passt, erscheint ihre Verknüpfung. Sie kann abgewählt werden.
- „Entwirf eine kurze Antwort und markiere die Angaben, die ich noch bestätigen muss.“ Ein Entwurf bleibt in der Zentrale. Die App verschickt ihn nicht.

Ein Auftrag über Codex nutzt die vorhandene Anmeldung und kann Kontingent verbrauchen. Die Zentrale unterstützt Analysen, Konzepte, Diagnoseberichte und Texte. Änderungen an Produktcode, externe Kommunikation, Zahlungen und Freigaben gehören nicht zum Auftragsprofil. **Vorgemerkt** bedeutet lokal gespeichert. Beim Wiederverbinden kann die Bearbeitung starten. Bei unklarem Start zuerst den bestehenden Lauf prüfen. Eine Rückfrage direkt im Auftrag beantworten. Ein Folgeauftrag kann das vorherige Ergebnis mitnehmen.

## Was weiß die Zentrale?

**⌘K** durchsucht Vorgänge, Titel, Aufträge, Entscheidungen und eingebundene Textquellen. Die zusätzliche Auswahl im Suchfenster bezieht den vor dem Umbau aktiven Bestand ein. Dauerhafte Ziele und Regeln unter **Firmengedächtnis** festhalten. Einträge lassen sich einer Akte oder einem Bereich zuordnen und anheften. Quellenänderungen überschreiben deine Einträge nicht.

**Quellen & Betrieb** zeigt den letzten erfolgreichen Abruf. Bei laufendem lokalem Dienst werden GitHub und die erfassten Codex-Projektchats beim Start und ungefähr alle zehn Minuten abgeglichen. Der Dienst bleibt bei geschlossenem Fenster aktiv. Nach einem Neustart des Macs die App öffnen. Ist eine Quelle nicht erreichbar, bleibt der letzte Stand mit einem Hinweis sichtbar. Für ältere ChatGPT-Cloudchats zählt das Datum der Importdatei. Bilder, Anhänge, Mail, Kalender und Zahlungskonten sind nicht laufend eingebunden.

**Datensicherung.** Arbeitsbestand und Berichte liegen im geschützten Benutzerordner `~/Library/Application Support/GradeCrew Zentrale`. Vor dem Umbau wurde eine geprüfte Kopie unter `~/Library/Application Support/GradeCrew Sicherungen.noindex/2026-12-28-v0.3.0` abgelegt. Das Archiv enthält die frühere App. Der Unterordner `Daten` enthält den zugehörigen Stand. Bei einer Wiederherstellung zuerst den aktuellen Stand sichern und laufende Aufträge klären. Eine alte Kopie enthält keine nachträglichen Entscheidungen oder Aufträge.

## Wenn GitHub eine Pause verlangt

Die Angabe oben rechts führt zu **Quellen & Betrieb**. Dort stehen der letzte erfolgreiche Abruf und bei einer Begrenzung der früheste Neuversuch. Die Zentrale übernimmt die Wartezeit von GitHub. Eine manuelle Aktualisierung verkürzt sie nicht. Die lokalen Einträge und der Abgleich der Projektchats bleiben verfügbar. Maßgeblich sind [GitHubs Hinweise zu Pausen und sequenziellen Abrufen](https://docs.github.com/en/rest/using-the-rest-api/best-practices-for-using-the-rest-api) und die [Grenzen öffentlicher Anfragen](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api).
