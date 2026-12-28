# OSKAR-0b9f576c · Teamdienst im Aufgabenlabor

Teil von GC-EXTENDED-QUESTION-TYPES-01, Arbeitsstand 28.12.2026. Dieser Ordner liefert die lokale Änderung für die getrennte Entwicklungsansicht. Die Tests erzeugen weder API-Kosten noch Freigaben.

## Stand und Prüfung

- Die private Ausgangsfassung ist `00056-pof`. `patch.py` prüft die vollständige Prüfsumme des Archivs und der alten Teamansicht. Die Originaldatei `discover.cjs` und die einmalige Dezember-Lizenz bleiben unangetastet.
- `changes` erweitert den Aufrufverteiler um die Mission `OSKAR-0b9f576c-v2`. `additions` erstellt die neuen Dateien aus den hiesigen Quellen, dem verbundenen Auftrag, Spielbrief und der bereits vorhandenen Teamsteuerung. `web` ergänzt den bewussten Einstieg im Reiter „Team“. Montage, Budgetmodul und der Zugriff auf die interaktive Probe sind in den Nachbarordnern dokumentiert.
- Mit `node --test tools/oskar-werkbank/teamdienst/*.test.cjs` vom Projektstamm aus prüfen. Für den Integrationsteil muss `OSKAR_MISSION_ARCHIVE` das private Archiv bezeichnen, falls es nicht am bekannten lokalen Nachweisort liegt. Ohne Archiv werden die betreffenden Prüfungen ausdrücklich übersprungen.
- Die Integrationsprobe verwendet den auf diese Weise zusammengesetzten Dienst. Die Konten, Sitzungsausgaben der acht Rollen, Projektbuchhaltung und Firestore sind Prüfattrappen. Getestet sind unter anderem die Wiedervorlage eines falschen Transfers beim Nachlauf, getrennte Buchung, Wiederholungssperre und der erneute Aufruf eines zweiten Fehlers über insgesamt 13 Runden. Das belegt keine Ausführung auf Staging.

## Ablauf

Eine Runde bearbeitet ein Ziel. Die ursprünglichen acht Sitzungsrollen bleiben erhalten. Oskar sieht sieben Beiträge und den technischen Befund. Der Testschüler erhält als Falldaten ausschließlich das sichtbare Material. Die erste Werkzeugkette prüft den gezielten Versuch, Ausschluss und Transfer, die zweite den Stopp einer Dosierung mit Nachlauf und eine neue Einstellung. Eine eigene Folgeprüfung ändert den Startwert des technisch bestätigten Versuchs.

Bei Fehlern liegen Ursache, frühere Bearbeitung und gegebenenfalls fehlerhafte Eingaben erneut vor. Die neue Schülerprobe erhält diese Hinweise nicht. Nach zwei erfolglosen Reparaturen wechselt die Arbeit. Tritt beim letzten Versuch ein neuer belegter Modell-, Verständnis-, Bedienungs-, Änderungs- oder Didaktikfehler auf, bleibt er für eine zweite Serie vorgemerkt. Ein identischer Auftrag oder eine bereits zweimal bearbeitete Ursache reichen dafür nicht. Fehlende Werkzeuge hinterlassen konkrete offene Entwicklungsaufträge mit Gegenfall und Abnahmebedingung.

## Grenzen

- Weiterarbeit erfolgt im geöffneten Tab unter einer Bestätigung. Pausieren, unbestätigte Kosten, fehlende Projektbindung, unzureichende Deckung oder fehlende weitere Arbeitsziele stoppen die Kette. Bei einer offenen Buchung zuerst den vorhandenen Beleg abgleichen.
- Zwei Werkzeugketten sind ausführbar. Ein Entwurf für einen fehlenden Adapter bleibt bis zur Umsetzung und Prüfung offen. Der Dienst übernimmt aus API-Antworten nur typisierte Daten und führt keinen gelieferten Programmtext aus.
- Eine bestandene technische Probe ist keine fachliche Abnahme, kein Schülertest, keine Remy-Freigabe und kein Nachweis einer Benotung durch Wilma. Oberflächen-, Geräte- und Freigabeprüfungen müssen den tatsächlich bereitgestellten Stand bezeichnen. Die Neuheitsprüfung erkennt bekannte Grundformen und sprachliche Überschneidungen, aber keine beliebigen semantischen Dubletten.

