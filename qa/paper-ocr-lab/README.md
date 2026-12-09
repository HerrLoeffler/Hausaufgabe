# GC-PEDAGOGY-KB-01 · Papierproben und Originalvorlage

Der bestehende Wilma-Werkraum ist die Zieloberfläche. Dieser lokale Pilot überprüft Dateieingang, Freigabe und Druck vor der Anbindung an die laufende Staging-Integration. Die bestehende Handschriftübergabe und die PRs 425, 462 und 463 bleiben maßgeblich. Staging und Production werden durch den Pilot nicht geändert. Keine bezahlten Provideraufrufe und keine neuen Budgetreservierungen.

## Bedienung am Mac

`./build.zsh` baut die Apple-Silicon-App mit Xcode und lokalem SDK. Die Browseroberfläche in der App benötigt keinen Server. PDF und Fotos werden lokal verarbeitet. „Projekt speichern“ schreibt auf Wunsch eine lokale `.gcpaper` mit den Originaldateien, Scanseiten, Entwürfen und Bewertungen. Das Projekt ist eine Kopie der sensiblen Inhalte und ist für einen nur berechtigten Gerätespeicher gedacht. Die App verschickt keine Dateien automatisch. „Wilma öffnen“ navigiert zum vorhandenen Staging-Werkraum. „Aufgabe und Bogen kopieren“ schreibt nur den ausdrücklich gewählten Aufgabenwortlaut und den Bogen als vorgesehenen einteiligen Aufsatzimport in die Zwischenablage. Der normale Remy-Dialog auf Staging hat noch keine direkte Verbindung zu diesem Export. Die Originalbilder und die Dateien der Kinder werden nicht in die Zwischenablage übernommen.

PDFs mit mehreren Arbeiten brauchen zunächst eine PDF pro Arbeit. Seiten einer Arbeit lassen sich als Fotos zusammenfassen, ergänzen, nach vorn ordnen und entfernen. Die Originalbytes bleiben im Projekt. Die Originalansicht zum Drucken ist ein gerenderter Scan; auf Wunsch setzt die Lehrkraft nummerierte Vermerke ins Bild. Nach der Freigabe enthält das A4-PDF den Kriterienbogen, Kommentare, Punkte, optional die Note, Gesamtfeedback und die Originalseiten mit den Nummern. Die „Kind“-Ansicht ist eine lokale Sichtung unter Aufsicht im Lehrkraftkonto und kein separat ausgelieferter Schülerzugang. Korrekturvorschläge werden bewusst übernommen. Die erste erkannte Fassung bleibt sichtbar.

Apple Vision und Apple Foundation Models werden ausschließlich lokal aufgerufen. Bei fehlender Erkennung oder Modellverfügbarkeit bleibt die manuelle Korrektur möglich. Auf dem Agentenprozess kam Vision beim fiktiven Blatt nicht zum Ergebnis; auch die Modellanfrage war dort nicht verfügbar. Die GUI-Bedienung bis zum PDF-Auftrag wurde in einer isolierten DOM-Prüfung mit einem ersetzten Native-Bridge- und Modellergebnis durchgespielt und liegt nicht als tatsächliche native Ende-zu-Ende-Abnahme vor. Der Native-Build war erfolgreich. Der lokale PDF-Pfad erzeugte aus einem fiktiven JPEG zwei Seiten und nach PDF-Reimport drei Seiten; dies prüft Import, Rendern, Annotation und die A4-Ausgabe, ohne Modellzugriff. Kein realer Schülerdatensatz im Test.

## Anschluss an den bestehenden Werkraum

- Falls die Kollegin schon eine GradeCrew-Vorlage hat, ist der sichtbare Einstieg **Neuer Test → Von Kollegen übernehmen** der direkte Kopierweg. Der Werkraum beschreibt die Kopie als Test, Aufgaben, Bilder, Lösungen und Einstellungen ohne Schülerdaten.
- Für Papier im bestehenden Remy-Dialog neben dem Material-Upload **„Vorlage übernehmen“** ergänzen. Frühe Klassifikation als Originalvorlage; generative Neufassung bleibt eine andere Nutzerentscheidung. Wortlaut, Reihenfolge, Bildmaterial, Punkte, Erwartungshorizont und Notenschlüssel unverändert abbilden. Unbekannte oder nicht unterstützte Quellfelder markieren. Erst wenn die Lehrkraft Original und digitale Fassung verglichen hat, einen Entwurf über den bisherigen Autorisierungspfad anlegen. Der aktuelle JSON-Prototyp deckt genau eine Aufsatzaufgabe ab, keine Aufgabentrennung oder Bildzuordnung.
- In **Ergebnisse** der ausgewählten Prüfung einen Lehrkraft-Batch-Import ergänzen. Besitzer und Prüfung serverseitig prüfen, Originale privat in Storage, Prüfungsbezug, Rasterfassung, Seiten, Revisions- und Freigabevorgänge in Firestore. Bestehenden bestätigten Abschriftvertrag, Wilma-Kriterienprüfung und Einzel-PDF-Export erweitern. Der Schülerzugang darf nur die eigene Abschrift sehen und Änderungen vorschlagen. Bei einer Prüfung wird nur die Übereinstimmung mit dem Original nachgetragen. Eine eigene überarbeitete Schreibfassung gilt als Übung.
- Die korrigierte Hälfte mit identischem Bogen als Vergleich zurückhalten. Wilma sieht beim Blindvergleich weder Korrekturfarben noch Referenzpunkte. Auf saubere Zweitkopie, getrennte Textfassung oder manuell bestätigten Wortlaut klären. Kriterienabweichung, OCR-Fehler und gesamte Nacharbeitszeit messen. Bei echten Schülerarbeiten vorab den schulisch zulässigen Weg für Storage, OCR und Modell bestätigen. Fiktive Staging-Erkennung war laut bisherigem Bericht für eine von zwei Seiten verwendbar. SQL/Postgres ist für die Erkennung und diesen ersten Import keine Voraussetzung.

Betroffen für diesen Pilot sind der Zugang zu Originalen und Bewertungen, minimale Datenverarbeitung und menschliche Kontrolle. Die lokale Oberfläche nutzt ein nicht persistentes WebKit-Profil, einen lokalen Dateidialog, gebündelte Ressourcen und die vorhandene Rastervalidierung. Es gibt keinen Netzwerk- oder Backendzugriff aus der Oberfläche, keine Rollenänderungen und keine Lern- oder Diagnoseweitergabe. Für den Stage-Import sind private Objektzugriffe, Rechte, Löschung sowie Testkonten und mögliche Providerkosten an den Release gebunden.

Nächster ausführbarer Schritt im gemeinsamen Staging-Workstream: ein fiktives Aufgabenblatt und den Originalbogen im aktuellen Remy-Werkraum auf einem separaten Testpfad übernehmen und als Entwurf rücklesen. Danach einen fiktiven Sammelimport in Wilmas vorhandenen Bewertungspfad bzw. Export anschließen. Reale Daten bleiben bis zur Freigabe des tatsächlichen Datenwegs außerhalb des Staging-Piloten.

## OCR-Gedächtnis · 0.2.0

1. **Arbeiten hinzufügen**, dann eine Seite auswählen.
2. **Ausschnitt markieren** und zwei gegenüberliegende Ecken anklicken. Einzelne Zeichen eng markieren. Lesebefund wählen, bei klar lesbarer Zeichensetzung das Zeichen wählen und bestätigen. Die Markierung bleibt am Scan. Mit **Projekt speichern** bleiben auch PDF, Abschrift und Originalzuordnung in der privaten Projektdatei erhalten.
3. **Bestätigten Befund auf diesem Mac für künftige Arbeiten merken** ist optional. Das Labor speichert die Kategorie und bei einem einzelnen bestätigten Satzzeichen zusätzlich ein Raster seiner Form. Mindestens zwei verschiedene andere Seiten müssen eine hinreichend ähnliche Form zeigen; konkurrierende Lesarten führen bei geringer Trennschärfe zu keiner Empfehlung. Die Stichprobe ist bislang klein. Eine erkannte Form bleibt ein Vorschlag. Das Labor übernimmt keine Änderung in die Abschrift. Über **Entfernen** wird der Lesebefund samt zugehörigem Lernbeispiel entfernt.
4. Über **OCR-Zugänge wählen** eine private JSON-Konfiguration mit eigenen Testzugängen öffnen. Die App hält die Zugänge bis zum Schließen im Speicher. **Azure und Google vergleichen** fragt vor dem Senden und sendet das JPEG der ausgewählten Seite einmal je Anbieter. Beide Lesarten bleiben sichtbar, auch eine übereinstimmende Lesart kann überprüft werden. Die App vergleicht Zeilen anhand der Fundstelle, hebt Abweichungen hervor und ändert die Textfassung erst nach bewusster Übernahme eines Vorschlags. Die Cloud-Erkennung läuft zunächst auf freigegebenen fiktiven PDF-Seiten.

Die private Konfigurationsdatei hat diese Felder. Platzhalter im Beispiel funktionieren nicht.

```json
{
  "azureEndpoint": "https://RESSOURCE.cognitiveservices.azure.com",
  "azureKey": "SCHLUESSEL-DER-TESTRESSOURCE",
  "googleProcessor": "projects/PROJEKT/locations/eu/processors/PROZESSORID/processorVersions/VERSION",
  "googleToken": "KURZLEBIGER-OAUTH-ACCESS-TOKEN"
}
```

Azure verwendet Read 2024-11-30. Google verwendet den EU-Endpunkt und den angegebenen Enterprise-OCR-Prozessor. Der Testtoken braucht das Recht, auf dieser Ressource Dokumente zu verarbeiten. Modellversuche ohne Antwort sind manuell beim Anbieter abzugleichen. Die App startet bei einem Fehler keinen zweiten kostenpflichtigen Auftrag.

Lesebefunde im Labor: blasse Schrift, Randnachträge, Streichungen, Korrekturzeichen, ausgelassene Zeilen, Lesereihenfolge, Umlaut oder i-Punkt, Wortgrenzen und Trennstriche, Drehung und Satzzeichen. Verschwundene Punkte und Striche können die Bedeutung ändern. Schmale isolierte Glyphen sind das erste lokale Lernziel; zusammenhängende Bögen, angehängte Zeichen, Initialen und Formeln brauchen jeweils eigene Prüfausschnitte. Bei verwischter oder roter Lehrkraftkorrektur kann der Befund offenbleiben. Das Formgedächtnis enthält die einzelne bestätigte Zeichenform, die Markierung im Projekt auch deren Bildbezug.

### Firebase-Integration

`assessment-functions/lib/scan-ocr-memory.js` und die zwei `staging-scan-*.patch` sind für die bisherige Scan-Kandidatenschicht bestimmt. Die Module verwenden die vorhandene Lehrkraftauthentifizierung. Der Befund gehört zur bestätigten Fassung, zum Scan-Hash und zur bestehenden privaten, rekursiv löschbaren Scan-Sammlung. Die Abfrage gibt nur Lesebefunde des berechtigten Falls zurück. Der Web-Patch ergänzt Markieren, Speichern, Rücklesen und Entfernen in der Scanansicht. Die lokale Mac-Cloud-Gegenprobe speichert beide Texte in der privaten Projektdatei; Staging und die projektübergreifende Synchronisierung der Formen benötigen die Integration und einen eigenen tatsächlichen Durchlauf. Das vorhandene Wilma-Bewertungssystem und die produktiven Speicherregeln werden aus diesem Zweig nicht ersetzt.

`node --test qa/paper-ocr-lab/*.test.cjs` prüft das Formgedächtnis und den Firebase-Persistenzvertrag lokal. Das gebaute Mac-Binary akzeptiert `--verify-ocr-contract` und `--verify-ocr-pdf PFAD`. Die zweite Prüfung gibt nur Anzahl Seiten und Erkennungstatus aus, keine Schülertexte. Azure und Google wurden im beschriebenen Prüfauftrag nicht aufgerufen.

### Reproduzierbare Staging-Übernahme

Der Composer benötigt das tatsächlich aktive Archiv von `scanEvidenceAction`, die wirksame `scan/scan-ui.mjs` und ihre unabhängig überprüften SHA-256-Werte. Er erstellt ein schmales Uploadarchiv, eine einzelne Hostingdatei und ein Manifest:

```sh
python3 qa/paper-ocr-lab/compose-staging-ocr.py \
  --live-scan-archive /pfad/zur/aktiven-funktion.zip --live-scan-sha256 GEPRUEFTER_SHA256 \
  --live-scan-ui /pfad/zum/aktiven/scan-ui.mjs --live-ui-sha256 GEPRUEFTER_SHA256 \
  --out /pfad/zu/neuem-kandidaten
```

Der Composer führt keinen Deploy aus. Entpacke sein Funktionsarchiv für den Anschlussprüfungslauf und setze `OCR_COMPOSED_CALLABLE_ROOT` auf dessen Verzeichnis. Die reale, fiktive Antwort aus dem Google-Konsolentest lässt sich am gebauten Mac-Binary mit `--verify-google-ocr-replay PFAD` nachvollziehen.
