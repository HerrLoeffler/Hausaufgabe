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

## Am 28. Dezember auf diesem Mac geprüft

Version **1.0.1** liegt am bisherigen Ort in den Benutzerprogrammen. Eine Suche im Mac nach „GradeCrew Zentrale“ ergibt einen Programmeintrag. Der Dienst läuft nur unter der lokalen Adresse 127.0.0.1. Die zweite Sicherung vor der letzten Korrektur liegt neben der ersten unter `2026-12-28-v1.0.0`. Beim Vergleich mit beiden Sicherungen waren sämtliche früheren Wissenseinträge, Ereignisse und Aufträge unverändert vorhanden.

- **Heute** zeigte um 15:28 Uhr 166 Vorgänge und 40 ältere Prüfhinweise. Neun davon beziehen sich auf Martin. Das sind mögliche Aufgaben, die du erst nach Prüfung übernimmst. Bei #480 steht eine Rückmeldung aus. Für #482 und #483 gibt es eine gemeinsame Akte.
- **Firmengedächtnis** enthält die angeheftete Entscheidung „Eine Zentrale am Mac“ bei GC-BRAIN-01. Der erste Tagesbericht blieb nach dem erneuten Öffnen abrufbar.
- **Quellen & Betrieb** bestätigte nach der GitHub-Pause um 15:20:43 Uhr den automatischen Neuversuch. Ohne Eingriff wurden um 15:27:52 Uhr die 105 Projektchats und um 15:27:57 Uhr 141 offene Änderungsvorschläge, 3 GitHub-Aufgaben und 50 Prüfläufe erfasst. Drei Versionsadressen waren erreichbar. Acht ältere Testadressen antworteten mit HTTP 404. Alte Nachweise belegen dort keine aktuelle Verfügbarkeit.
- **Suche** fand bei zwölf verschiedenen Begriffen auf demselben Bestand von 11.111 Textabschnitten dieselben Treffer in derselben Reihenfolge. Der Median nach Aufbau des Index sank von 26,37 auf 0,11 Millisekunden. Der einmalige Aufbau dauerte rund 201 Millisekunden. Die Messung gilt für die lokale Textsuche. Modelllaufzeit, Netzwerk und Programmstart sind davon unabhängig.

Die [Auswertung der Videos und ihrer Links](2026-12-28-zentrale-praxis.md) dokumentiert, woher die Ideen für die Tagesansicht, die Quellenbelege und die Aufträge stammen.
