# Wilma: Reihenfolgeaufgaben und direkte Punkteingabe

GC-PEDAGOGY-KB-01 / GC-WEB-REPAIR-20261007; Fortsetzung PR438. Diagnose 26.11.2026, noch keine Veröffentlichung. Export-/Native-/Regelarbeit getrennt.

Frisch geprüft: main-Regeln/STATE/TODO, Development Status45782856328 erfolgreich, PR438 weiterhin offen auf0ad0e2f. Öffentliche Live-release.json nennt0ad0e2f; Serverrevision reviewwilmaanswers-00007-viz lesend bestätigt. Kein neuer Test-/Ergebnisaufruf im Browser: ausschließlich bereits geöffnete eigene Ergebnisansicht und vorhandene Servermetadaten gelesen. Keine Schülerantwort an einen Provider gesendet, keine Bewertung geschrieben.

Konkrete Ursache: Position11 ist ordering,2Punkte,manualReview=true, keine zusätzlichen acceptedOrders. Originalvorgabe verlangt ausdrücklich eine bestimmte Satzglied-Grundstellung. Deshalb sind grammatisch mögliche Alternativen nicht automatisch aufgabengerecht. Der bisherige KI-Pfad unterstützt text/gapfill, nicht ordering. Snapshot enthält bislang auch keine Orderingitems/acceptedOrders; eine bloße Knopfergänzung wäre unzureichend. Private Originaldaten bleiben außerhalb des Repos, synthetische Tests verwenden andere Texte.

Punkteursache separat reproduziert: Bestätigen ist für unbewertete Zeilen gesperrt, der input-Listener validiert nur Kriterien und aktiviert den Knopf nicht nach Eingabe. Das HTML-Zahlenfeld verwirft zudem Kommaeingaben. Leere Eingabe und echte0 müssen getrennt bleiben.

Zielkandidat: vollständige eindeutige Indizes dem Originalitemsnapshot zuordnen, wiederholte Wörter über Indizes unterscheiden, Originalauftrag/Kriterien erhalten, keine rückwirkende Rasteränderung. Nur Vorschlag, Lehrkraft entscheidet. Cache-/Fundus-/Budget-/Retrygrenzen erhalten. Unverständliche oder technisch unvollständige Antworten offen lassen. Direkte Punkte mit Komma/Punkt, Halbpunktgrenzen, Fokus-/Draftschutz und tatsächlichem Speichern/Reload synthetisch prüfen.

Modellvorgabe des delegierten Auftrags: gpt-6.1-sol/medium; tatsächlicher aktiver Runtimewert nicht verifiziert, keine Modellumschaltung behauptet. Parallele enge Teilaufträge nur Punkte und Ordering, anschließend unabhängiger Review. Kein Publicpush/Productiondeploy ohne konkrete Prüfung der bestehenden Freigabegrenzen.

## Bisherige Prüfung des kombinierten Kandidaten

Produktstand e2b1e20. 305 gezielte Client-/Server-Wilma-Prüfungen und892 Root-/Webtests erfolgreich. Erster vollständiger Lauf fehlte ausschließlich wegen nicht verknüpfter vorhandener Functions-Testabhängigkeiten; unveränderte Prüfungen danach grün. Keine Installation neuer Bibliotheken.66 tatsächliche Chromium-/WebKit-Punktefälle auf390/820/1280px auch im integrierten Kandidaten bestanden:0,0,5,1,1,5 sowie Punkt, leer/ungültig/Grenzen, Auswahl/Ersetzen, fiktive lokale Speicherung und Reload, unverändertes aktives Feld bei Hintergrundrefresh. Browserfund davor: DOM-Neuaufbau löste reales change/Speichern aus; Guard verhindert den Neuaufbau des fokussierten Punktefelds. Kein externer Request.

Unabhängiger Review fand zweiP2: whole-form Fundusfilter übersprangOrdering und allgemeinessemanticPending öffnete deterministisch bereits regelbewertete Reihenfolgen erneut. Beide gezielt behoben; Runtime-Fundusgegenfall rot→grün, separate Client-/Server-Regressionsfälle. Nachreview7042513 und zusätzlicher Fokusguardreview e2b1e20 ohne verbleibendeP0–P2. Reviewer führte31 einschlägige Prüfungen unabhängig aus. Lokale synthetische Belege sind kein Nachweis allgemeiner KI-Fachqualität oder physischer Geräteabnahme.

## Ordering-Browsernachweis und nächste Freigabe

12 tatsächliche Chromium-/WebKit-Fälle im integrierten Kandidaten auf390/820/1280 bestanden: sichtbarer Erststartknopf, realer Scheduler/Clientvalidator/Review-Service mit fiktivem Provider, persistierter lokaler Beleg, Reload/neue Serviceinstanz ohne zweiten Aufruf. Konto-/Aufgaben-/Abgabewechsel verhindern verspätete Übernahme.0 externeRequests/0echteNotenschreibvorgänge. Keine behauptete Modellfachquote.

Stufe: lokal geprüft/branch_only, nicht gepusht und nicht deployed. Nächster enger Schritt: bestehende Freigabegrenze für öffentliche Quellveröffentlichung klären, exakte Remote-CI/Releasegates ausführen und nur die isolierte Wilma-Testoberfläche samt reviewWilmaAnswers-Testfunktion bereitstellen; danach neuer synthetischer gespeicherter Serverbeleg über echten Transport. Live erst nach ausdrücklich passender Freigabe für diese neue Typ-/Functions-Erweiterung. Bisherige Livequelle0ad0e2f und00007-viz unverändert. Keine offenen Cloud-/Providerstarts durch diese Arbeit.

## Abschlussbefunde der Zentrale ·26.11.2026

Kandidat26f9e7a bleibt unverändert und unveröffentlicht. Der letzte Versuch, GRADECREW_STATE.json im Runtimecheckout zu schreiben, scheiterte mit FileNotFoundError/fatal; dort existiert diese Koordinationsdatei nicht. Keine erfolgreiche Stateaktualisierung behauptet. Der vorbereitete, NICHT angewendete Patch outputs/wilma-ordering-points-20261126/coordination-state.patch basiert auf aktuellem main114d5d842042b8c9608acb263071406f7e337869 und ergänzt ausschließlich zwei Workstream-Kandidatenrecords branch_only. Production und test_environment bleiben identisch. Vor späterer Anwendung main erneut abgleichen.

Ordering-Demo nochmals ausschließlich lesend geprüft: Arbeitsauftrag ist allgemein „grammatisch richtigen Aussagesatz“, mit passendem allgemeinem Raster; sie verlangt gerade NICHT die feste Grundstellung des echten Tests. Die Zeitangabe vorn im simulierten2/2-Beleg widerspricht daher nicht der fiktiven Vorgabe. Dennoch stammt der Punktwert vom fiktiven Provider und ist kein fachlicher KI-Nachweis. Keine Demo-/Produktänderung, kein neuer Testlauf. Nach ausdrücklicher Freigabe bleiben echte synthetische Modell-/Serverprüfung im isolierten Testprojekt und passende Remote-Gates offen. Keine Schülerantwort dafür verwenden, keine reale Note ändern, keine Pushablehnung umgehen.
