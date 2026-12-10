# Begleitmaterial und Hotspot: lokaler Umsetzungskandidat

10.12.2026 · GC-EXTENDED-QUESTION-TYPES-01 / GC-PEDAGOGY-KB-01 · bestehender ausführender Classtime-Chat, Dokumentations-PR462.

**Status: branch_only, kein neuer bestätigter Stagingreceipt.** Martin hat die Umsetzung auf normalem Staging ausdrücklich beauftragt. Production ist ausgeschlossen. Die vorherige Einstufung von Begleitmaterial als bloße Idee ist durch diesen Auftrag überholt.

## Was im Kandidaten vorhanden ist

- Gemeinsamen Lesetext einmal bearbeiten und ausgewählten Fragen zuordnen. Bestehende chapterId kann als Abschnittsauswahl dienen; der gesonderte ältere Kapitelbranch wird nicht aktiviert.
- Ein kleiner Textschalter bei zugeordneten Fragen. Vorgesehenes Layout: Text links/Frage rechts auf breiter Ansicht, untereinander bei schmaler Ansicht. Echte Layoutabnahme steht noch aus.
- Markierte Textstelle als Klartextzitat am Cursor ins Antwortfeld übernehmen. Vorhandene Wortmarkierknoten bleiben erhalten und werden in die Lesequelle verschoben. Unzugeordnete Fragen bleiben unverändert.
- Vollständiges Quellenblatt: jede Quelle einmal, Titel und Aufgabenverweise, keine Lösungen. DOM-Inhalt geprüft, tatsächliches Druck-PDF noch offen.
- Fiktive Erzählung über Mira und eine Laterne, dazu Zitat mit Lehrkraftprüfung, zwei Wörter markieren und eine unabhängige Frage. Das ist ein konkretes Beispiel, kein nachgewiesener freier neuer KI-Erzeugungsablauf in Remy.
- Geschlossener versionierter öffentlicher Quellensnapshot. Authoring- und Sourcefingerprint ändern sich mit der Quelle; alte Fragen ohne Quelle behalten ihre bisherigen Fingerprints. Unterschiedliche Fassungen derselben Quellen-ID und private Zusatzfelder werden abgewiesen. Root und Wilma verwenden denselben Vertrag.
- Vorhandenen Hotspot für mehrere Zielregionen erweitert; Einzelauswahl kompatibel. Treffer minus falsche Zusatzregionen, danach bestehende Abrundung auf halbe Punkte. Vier-Punkte-Beispiel: ein richtiger2, beide4, beide plus Distraktor2, nur falsch0. Keine Übernahme der fremden2,67-Formel. Lehrkrafteditor hält Auswahlmodus, Checkboxen und Lösungstext konsistent.

Die anfängliche Vermutung eines CSS-Klassenfehlers war falsch: Eine spätere bestehende is-selected-Regel ist vorhanden. Sie wurde erhalten; der eigentliche neue Umfang ist die bisher fehlende Mehrfachauswahl samt Bewertung und konsistenter Bearbeitung.

## Konkreter Code- und Prüfbeleg

Privater Branch feature/companion-material-20261210, Produktcommit **5099ab554856fa5270b462a4412662f86637ac58**. Isolierter Checkout; fremde Baustellen und sources unverändert. Paket mit17 positiven Runtimepfaden, minimalem Delta, vorherigen/nachherigen Hashes, Tests und Releasehinweisen privat gesichert. Paket-SHA-256 **35e9cdd846bbbbb5ce7bd5aca1ce8e3333cb68f570b44cb1a48bbfaca0d4a104**. Eigenständige synthetische HTML-Vorschau ebenfalls gesichert; keine private Produktquelle in diesen öffentlichen Dokumentationsbranch übernommen.

**22/22 gezielte Node-/JSDOM-Fälle,0skip;12 Syntaxprüfungen.** Geprüft sind der tatsächliche Assessment-Publisher/Grader, Root-/Wilma-Sanitizer, alte Fingerprints, Quellenkonflikte, Auswahl einzelner Fragen, Quellenblattinhalt, Klartextausgabe, Zitateingabe, erhaltene Antwortknoten, Kontextwechsel und tatsächlicher Hotspotrenderer/-editor mit DOM-Klick-/Tastenereignissen. Diese Ereignisse sind kein echter Browser- oder Gerätetest. Keine allgemeine App-CI, unabhängige Abnahme oder Unterrichtswirksamkeit behauptet.

## Warum noch kein Stagingnachweis vorliegt

Direkter Netzwerkzugang scheitert in dieser Arbeitsumgebung; ein lokaler Serverstart wurde mit EPERM abgewiesen. Die automatische Browserprüfung blockiert file-URLs und erlaubt nur HTTP/HTTPS. Die blockierte Dateivorschau wurde nicht über andere Protokolle, Browseroberflächen oder Befehle umgangen. Echte390/820/1280-Layout-, Touch-, Druck-PDF- und Endablaufprüfung sind offen. Ein vorhandener Staging-Klassenimport wurde nur angesehen und nicht verändert.

Der bestehende einzige Releaseoperator bleibt zuständig. read_thread/list_threads waren nicht erreichbar. Genau ein anschließender Zustellversuch mit konkretem Paketauftrag wurde nach172,9Sekunden vom Nutzer unterbrochen. Keine Message-/Turnkennung und kein Zustellnachweis: **Ergebnis unbekannt, nicht doppelt senden.** Codex-App-Werkzeuge sind nach dem Umgebungswechsel nicht mehr verfügbar. Etwaige dort gestartete Folgearbeit zuerst abgleichen.

Die zuletzt dokumentierten lokalen Ausgangsbytes sind keine aktuelle Cloud-Dateikarte. Ganze alte Root-, Wilma- oder Serverpakete dürfen nicht veröffentlicht werden. Der gesonderte Materialwerkstatt-Pilot9667f7c samt eigener Functions-/Rules-/Budgetentscheidung bleibt getrennt und unverändert. Keine neue bezahlte Modellanfrage, keine Budgetänderung und kein eigener Deploy aus dieser Umsetzung.

## Genau nächster Schritt

Zustellung und laufenden Stand beim bestehenden Releaseoperator lesen. Danach nur das fehlende minimale Delta auf den tatsächlichen aktiven Root-/Wilma-/Publisher-/Gradingquellen abgleichen, unabhängig prüfen und den normalen Editor→Speichern→Neuladen→Veröffentlichen→Schüler→Bewerten-Ablauf samt Druck und Zielbreiten abnehmen. Anschließend ausschließlich normaler Stagingrelease mit exakten Receipts; keine Productionfreigabe.

**Einordnung des jetzt beauftragten Umsetzungsumfangs:6/10 Nähe zum Abschluss.** Code und gezielte lokale Verhaltensbelege sind gesichert; die entscheidenden Browser-, Quellen-/Integrations- und Stagingnachweise fehlen. Das ist eine begründete Einschätzung, kein gemessener Prozentwert und keine Gesamtbewertung von GradeCrew.
