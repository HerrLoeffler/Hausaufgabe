# GC-AI-ROUTING-02 · Isolierter Aufgabenpilot, 14.12.2026

Ziel ist eine im Lehrerlabor reproduzierbare Probe bei Modellausfall. Die Vorschau enthält nur neu geschriebene fiktive Aufgaben, keine Schülerdaten, keine Lösungsschlüssel, keine Texteingabe und keine externen Requests. Kein Endpunkt, kein Live-Betrieb. Quellbasis Gateway ad621a31. Vier ältere Provider wurden im Staging-Job 111422797193 getestet, keine Aussage über heutige Modellberechtigung.

## Prüfen mit Node 22+

```sh
node --test tools/assessment-pilot/test.mjs
# REMY_ROOT ist das entpackte Worker-Verzeichnis mit lib/validation.js.
# Für den belegten Lauf processAiTestJob-intent-followup.zip verwenden.
export REMY_ROOT=/absolute/path/to/worker
node --test tools/assessment-pilot/test.mjs
node tools/assessment-pilot/export.mjs GradeCrew-Labor.html
```

Der erste Lauf prüft lokal mit Minimalvertrag. Der zweite und der Export nutzen die echte validateTest-Funktion der angegebenen Quelle. Belegte lokale ZIP 70f529c82d38f3055dbb39cd40e8680cab8bc1cf6e9532b1716fb1defdff554e (unveröffentlichter Remy-Kandidat). Node 24.22.3, 16 Tests grün mit diesem Validator. Export SHA256 a58bf88dbb1d96391df52830d4c8d2924a9e5f4099a3086cdf1d0454f06301b5. Nur die erzeugte HTML-Datei ist als lokale Demonstration nutzbar. page.html ist eine Eingabedatei.

## Was passiert

- makeDraft baut sechs Aufgabenslots für Mathe 7 / Prozentrechnung / 15 Punkte, je Slot nur 64 zulässige Parametersätze. Die Fachdaten kommen aus dem Code. Der simulierte Generator darf Parameter auswählen. Das ist ein Test des Transport- und Prüfwegs, keine wirtschaftliche Empfehlung, Zahlen kostenpflichtig auswählen zu lassen. Sobald fachlich belegt, diese Rechenrezepte vollständig lokal betreiben. Echte offene Formulierungen erfordern einen eigenen überprüften Vertrag.
- Ein vorab künstlich freigegebener Teil wird lokal berechnet. Übrige Slots werden pro Rolle gebündelt. Die vorhandene signierte routing-policy und der vorhandene Orchestrator prüfen Profil, Ablauf, Kostenrang, Verfügbarkeit, Preisbindung, Antwortidentität und Reservierung. Separater Anbieter erhält nur Nummer, Frage und Einheit. Höchstens zwei Versandversuche pro Entwurf, keine SDK-Retries im Pilot. Die Anbieterdoubles und der flüchtige Speicher aus scenarios.mjs sind reine Testdaten. Kein Testschlüssel darf einen realen Zugang signieren.
- Bei Ausfall des Erstmodells, leerem Budget, ungültigen Werten oder Konflikten bleibt der berechnete Entwurf. Fehlende Gegenprüfung markiert die Zeile. Sperren und persönliches negatives Feedback ersetzen eine Vorlage durch ein anderes Rezept. Bei doppelter Sperre bleibt eine Lücke, keine Veröffentlichung. Ein beschädigter Validator ist ein harter Abbruch, keine Freigabe. Die Simulation schreibt keine Quizze oder Punkte. Wilma vergleicht nur vorhandene Testvorschläge und wörtliche Belege. Keine echte Korrektur oder OCR.
- Der lokale Export spielt Ergebnisse des Node-Laufs ab. Varianten, Ablehnung der ersten Vorlage und Neuladen ausprobieren. Szenarien inkl. Sperre beider Vorlagen, Zeitlimit, Budget und Ausfall vergleichen. Automatisierter DOM-Test mit jsdom. Echte Browser- und Druckabnahme noch offen.

## Lernweg und 99-Prozent-Ziel

1. Rechtegeklärte, redaktionell geprüfte Aufgabenfamilien getrennt nach Lernziel, Sprache, Jahrgang, Format, Schwierigkeit, Version und Validator führen. Fremde Materialien, private Schülerantworten und Musterlösungen nie unkontrolliert kopieren. Für den persönlichen Bereich nur eigene serverseitig geprüfte Signale aus feedback-learning verwenden. Nutzung ohne Reaktion bleibt neutral, Änderungen einzeln klassifizieren. Expliziter Widerspruch zählt lokal. Fachfehler versioniert sperren. Noch kein dauerhafter Anschluss des Piloten an die Datenbank.
2. Alle hier möglichen 64 Parametersätze pro Rezept vollständig fachlich prüfen. Bekannte Fälle sind Regressionstests. Für Übertragbarkeit getrennte unveröffentlichte Referenzen mit unabhängiger Doppelbewertung und Klärung von Differenzen anlegen. Neue Antworten erst nach der Bewertung aufdecken. Gleiche Vorlage oder Klasse nicht als unabhängige Stichproben zählen.
3. Vorab festlegen, ob eine Aufgabe vollständig korrekt, eindeutig, altersgerecht und passend zum Auftrag ist. Im Einzelvergleich ergibt die vorhandene exakte einseitige Untergrenze mit 95 % Konfidenz bei 299 unabhängigen repräsentativen Fällen und null Mängeln knapp 99 %. Mehrere Freigaben gemeinsam absichern, Stichprobenplan vorab fixieren. Kritische Fehler sperren. evidence liefert nur eine Vorprüfung. Das bestehende vollständige Gate mit Versionsbindung, Korrektur für Mehrfachvergleiche und signierter Freigabe bleibt erforderlich. Auch ganze Tests separat auf Abdeckung, Zeit, Wiederholungen und Lösungshinweise prüfen.
4. Nach Freigabe zufällige Nachprüfung und Widerruf pro Version. Keine globale automatische Freigabe aus Lehrer-Klicks. Öffentlich oder für Schüler niemals einen Entwurf samt internen Lösungsschlüsseln ausgeben.

## Begrenzter Staging-Schritt

Zunächst nur den unveränderten Export über den zuständigen Releaseweg im geschützten Staging-Lehrerlabor verlinken. Vorher aktuellen Hosting-Stand, Ziel, unveränderte Nachbarseiten und Rückweg belegen. Keine gemeinsame Website ersetzen. CSP inklusive lokaler Skripte und reale Geräte prüfen. Schalter entfernen und vorigen Stand wiederherstellen, falls das Labor stört. Diese Vorschau ist kein Nachweis für deployte Functions.

Danach den ausgewählten Worker neu abgleichen, keine fremden laufenden Kandidaten überschreiben. Echten autorisierten Auftrag im Server aus Profil und geprüften Daten ableiten. Vor jedem Aufruf Kontingent, Prüfstatus, Datenklasse/Region, aktive signierte Route, Reservierung, Antrag-ID und unabhängigen Dienst prüfen. Kein Laborschlüssel, keine Clientfreigabe. Entwurf vor externem Aufruf privat und idempotent speichern, bei Timeout Zustand abgleichen, keine Wiederholung auf Verdacht. Reale Abrechnung, Freigabe- und Abbruchtests separat, keine Änderungen an Production. Automatischen Remy- und Wilma-Pfad bis dahin unverändert lassen.
