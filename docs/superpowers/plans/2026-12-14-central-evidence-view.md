# Firmenzentrale: bezeugter Arbeitsstand — Umsetzung

Task GC-BRAIN-01. Beauftragte Umsetzung vom 14.12.; kein erneuter Konzeptentscheid.
Quelle: vorhandene PR295-App, Head4a175c8, in eigener Entwicklungskopie.

- [x] Quellen als feste, datensparsame Auszüge mit SHA256, Umgebung und Belegdatum binden.
- [x] Drei Ansichten für belegten Bestand, Blocker und tatsächlich mögliche Tests implementieren.
      Alte Belege, fehlende Nachweise und abgelaufene Vorschauen dürfen keine Testfreigabe ergeben.
- [x] Vorhandene Vorgänge um lokale Rückfragen, Pause/Wiederaufnahme und Ergebnisnotizen ergänzen.
      Revisionsschutz erhalten; eine Notiz ersetzt weder Fachabnahme noch Veröffentlichung.
- [x] Offline-Vorschau ohne Verbindungs-/Providerstart und ausschließlich mit eigenem Speicher bereitstellen.
- [x] Verhalten erst rot, dann grün prüfen; vollständige Firmenzentralen-Suite und Browser/Reload abnehmen.
- [x] Prüfpaket mit Quellenmanifest, Startanleitung und aktualisierter ursprünglicher Übergabe sichern.

Schreibgrenze: docs/prototypes/firmenzentrale, tools/central_runtime, lokaler Server,
zugehörige Tests, diese Anleitung und eigene GC-BRAIN-01-Übergabe.
Mac-Installation, Originaldaten, fremde aktive Checkouts, Schulhosting und Production bleiben unverändert.
Keine weiteren Chats, Automatisierungen, Modellstarts oder Schüler-/Kontodaten.

Gestaltung: vorhandenes Blau, Logo und Rahmen; drei klare Fragen statt Erfolgsprozent.
Schrift und Fokus bleiben im bestehenden System. Belege sind aufklappbar, nächste Schritte sichtbar.

Prüffokus: fehlender/falscher Beleg; veralteter Beleg trotz neuem Abrufdatum;
abgelaufene URL; konkurrierende lokale Notizen; Reload bei offener Rückfrage.
Assurance: SEC06/07/14/15/18 und PRIV07/08/12/15, nur lokaler UI-/Datenumfang.
Baseline:44JS- und70Python-Tests erfolgreich, keine Provideraufrufe.
