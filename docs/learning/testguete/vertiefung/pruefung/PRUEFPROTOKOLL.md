# Protokoll der fachlichen Gegenprüfung

Stand vor der ersten Gegenprüfung am 31. Dezember 2026. GC-PEDAGOGY-KB-01.

## Entwicklungsfälle

[regelgegenpaare.json](regelgegenpaare.json) enthält 58 konkrete Familien mit jeweils zwei Ausführungen. Die 116 Fälle decken sämtliche bisherigen Regeln ausdrücklich ab. Alle Erwartungsantworten sind offen sichtbar. Dieser Bestand prüft die Anwendbarkeit und dient der Entwicklung. Er ist kein unbekannter Testbestand.

„Beibehalten“ bedeutet, dass die ausdrücklich betrachtete Eigenschaft unter dem beschriebenen Kontext geeignet ist. Daraus entsteht keine vollständige Validitätsaussage über einen Test.

## Neue Einzelbeispiele

[unbekannt-eingaben.json](unbekannt-eingaben.json) enthält 40 neue Eingaben in gemischter Reihenfolge. Der getrennte [Erwartungsschlüssel](unbekannt-schluessel.json) wurde vor der Gegenprüfung festgelegt. Die Eingaben umfassen 24 Wilma-Antworten auf sechs Aufgaben mit jeweils vier Antwortausprägungen, zwölf Emmi-Fälle und vier Fälle zur Beurteilung einer Bewertungsregel. Es sind neue Einzelbeispiele mit bekannten allgemeinen Problemarten. Eine vollständig von der Entwicklung getrennte neue Aufgabenfamilie oder eine Stichprobe aus realen Schülerantworten wird damit nicht behauptet.

Die prüfenden Agenten bekommen ausschließlich die Eingabedatei und eine allgemeine Ausgabeanweisung. Das Lesen des Schlüssels, der Entwicklungsfälle und lösungsverratender Stammregeln ist ausgeschlossen. Die Daten liegen technisch im gemeinsamen Dateisystem. Diese Trennung beruht auf dem dokumentierten Auftrag und ist keine kryptographisch abgeschottete Prüfungsumgebung.

Die Ausgangsdateien sind mit SHA-256 festgehalten.

| Datei | SHA-256 |
|---|---|
| unbekannt-eingaben.json | 3b8cc8fdf457f71b2e3a94f90d55a385aa6652d7ad70c61af93cf56c2519f3f3 |
| unbekannt-schluessel.json | 9af7e6660e18c9b2f1f35962a964af592fffc61c2f8171d4f5d25598458be328 |

Nachträgliche Klärungen werden gesondert abgelegt. Die vorab festgehaltenen Daten und früheren Ergebnisse bleiben erhalten.

## Auswertung

Bei Wilma zählen der Handlungsvorschlag und der vollständige Kriterienvektor getrennt. Auch die absolute und gerichtete Punkteabweichung sowie Fälle gleicher Summe bei verschiedenen Teilpunkten werden ausgewiesen. Nicht abgegebene oder ausdrücklich offene Bewertungen erhalten eigene Zähler.

Bei Emmi zählen geeignete Fälle, zu ändernde Fälle und fehlender Kontext getrennt. Eine pauschale Änderungsantwort kann auf den zwölf Fällen nur vier vorab festgelegte Kategorien treffen. Für die beobachteten Fehler werden Fehlalarme und übersehene Mängel mit den jeweiligen Nennern gezeigt.

Verwandte Antworten derselben Aufgabe sind abhängig. Eine hohe Trefferzahl ist kein gemessener Prozentwert der Korrekturqualität im Schulalltag. Der bisherige Schlüssel ist ein vorab festgelegter Referenzentwurf des Fachchats. Eine unabhängige fachliche Lehrkraftreferenz bleibt erforderlich.

## Schwierige Fälle

Eine echte bewertungsrelevante Abweichung erhält einen Klärungseintrag. Zuerst wird geprüft, ob ein Eingabefehler, fehlender Kontext oder eine bereits eindeutig anwendbare Regel vorliegt. Nur ungelöste wichtige Fragen mit vollständigem Kontext gelangen zur selektiven Astra-Prüfung. Das Modell erhält Aufgabe, Rubrik, strittige Kurzurteile und passende Quellen. Eine kurze prüfbare Ergebnisbegründung genügt.

Auch eine Stichprobe der unmarkierten Fälle wird erneut geprüft. Damit wird untersucht, ob beide Sol-Durchgänge denselben Fehler übersehen. Ein korrigierter Referenzentwurf darf keine nachträglich aufgeblähte ursprüngliche Trefferquote erzeugen.

