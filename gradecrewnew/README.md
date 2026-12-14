# GradeCrew New

GC-DESIGN-05. Die eigenständige Testseite führt die Ideen Tagesüberblick, vier Hauptwege, Klassen und offene Korrekturen aus der Dashboard-Studie zusammen. Die getrennten Ansichten der Schulversion und der Testumgebung werden nicht überschrieben.

## Gestaltungsentscheidung

Die Lehrkraft startet mit der aktuellen Prüfung und der nächsten Korrektur. Ein Zeitplan oder eine Wand aus Kennzahlen würde schnelle Wege zur eigentlichen Aufgabe verdrängen. Daher linksbündige Arbeitsfläche, wenige große Aktionen, echte Statuswörter und direkt zugängliche Testsuche. Auf dem Handy wandern die vier Hauptwege an den unteren Rand. Ein einziges Panoramamotiv mit Alpen und Schule gibt dem Einstieg einen Ort. Die Prüfungsansicht bleibt ruhig.

Grundlage sind die vorhandenen Systemwerte für Text #202b3c, Fläche #ffffff, Hintergrund #f6f7f9, Sekundärtext #5e6b7b und Fokus #285ac9, mit Violett aus dem GC-Zeichen als Akzent. Systemschrift wie im gemeinsamen Design. Originales Markenmanifest und Rollen bleiben erhalten. Die Änderungen bleiben auf diese Variante begrenzt.

## Testen

Die Website läuft auf [gradecrewnew.web.app](https://gradecrewnew.web.app/). Die Startseite ist eine lokale Demo ohne Verbindung zu Schülerdaten. Das Testkonto und der Schülerzugang gehören zum bestehenden Testprojekt. Aktionen im angemeldeten Konto wirken auf Staging. Die integrierte Demo lädt keine Bibliotheken oder Schriften aus dem Netz. Sie ist für synthetische Arbeiten ausgelegt. Im Profil lassen sich die Beispiele zurücksetzen.

Im Ordner gradecrewnew erzeugt `node bundle.cjs /tmp/GradeCrew-New.html` die Demo. Mit jsdom 26.1.0 im Modulpfad prüft `node smoke.cjs /tmp/GradeCrew-New.html` die lokalen Bedienwege. Für `node account-smoke.cjs ORIGINAL_WORKSPACE` wird die unveränderte Staging-Datei workspace.html aus dem referenzierten Hosting-Stand benötigt.

Die Bereitstellung ist separat. site.cjs erwartet zwei verifizierte Originaldateien, einen neuen Ausgabeordner, den vollständigen Git-Stand und die zuvor bestätigte Version auf dem neuen Ziel. hosting.py liest ausschließlich den festgelegten statischen Quellstand und veröffentlicht nur auf der zusätzlichen Testwebsite. Ein neuer Stand erfordert eine erneute Prüfung der Basis und der tatsächlichen Vorgängerversion. Keine Zugangsdaten, Nutzerinhalte oder Hosting-Pakete in Git übernehmen. Die bestätigten Versionen und Prüfungen stehen in der [Übergabe](../workstreams/gradecrewnew-20261214.md).
