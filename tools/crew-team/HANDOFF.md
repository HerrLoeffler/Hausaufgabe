# GC-AI-ROUTING-02 · Teamarbeit für die GradeCrew

14.12.2026 · Fachchat KI-Einsatz, Link unbekannt. Fortsetzung der Entscheidung c630c4bb, Umsetzung von Martin beauftragt. Branch feature/gc-ai-routing-02-crew-team-20261214 ab #468 fd2cf895, nur tools/crew-team sowie gezielter Zusatz in tools/assessment-pilot/wilma.mjs. Eigener lokaler Checkout work/crew-team-20261214 ab d95795d, alle 31 Quelldateien mit GitHub-Blobs von #468 abgeglichen. Release branch_only. Dokumentation auf docs/gc-ai-routing-02-multi-agent-20261214 gestapelt auf #469. Keine Änderungen anderer Arbeitsbereiche.

[Plan](PLAN.md) · Development Status 49306028392 / 151710595731, main 4e09043c, Router +5/−0, 340 unklassifizierte Zweige, Überschneidungen im Gateway. #456, #468, #469 und separater aktiver Oskar-Zweig c7d5ba12 geprüft. Dienstintegration nur über Kopien mit Versionsprüfung. Kein Merge, kein aktueller Cloudnachweis. Vorgabe Sol medium für Architektur, requested/actual unknown. SEC14, SEC15, SEC17, PRIV08, PRIV10, PRIV12 im eigenen Codeumfang. Keine Änderungen von Rollen, Regeln, Freigaben oder Klassen. Vor allem unbekannte Ausgaben, private Daten und Prüfungsinhalte schützen.

Nächster Schritt ist der lokale Test des Rollenvertrags vor dem Transport. Keine externe Modellanfrage, kein Budget angelegt. Änderungen an Staging sind dem bisherigen Betreiber vorbehalten.

Rollenvertrag und Transport. RED wegen fehlendem Modul, anschließend 4/4 mit node --test tools/crew-team/roles.test.cjs. Geprüft sind die Entscheidung, der HTTP-Beta-Parameter im Clientaufruf und die Beschränkung auf eine finale Hauptantwort. Kein echtes Modell. Als Nächstes folgt die signierte und budgetierte Ausführung.

Transport mit bestehender signierter Routingprüfung und dem gemeinsamen Reservierungsspeicher. RED bei fehlendem runtime.cjs. Ein lokaler TCP-Listener war hier gesperrt (EPERM), daher nutzt der echte installierte SDK-Client einen eingesetzten lokalen Fetch-Empfänger. 12/12 einschließlich Zeitlimit, Doppellieferung, Providerkosten, veränderter Eingabe und Abrechnungsfehler. Keine echte API. Nächster Schritt ist der Abgleich der laufenden Oskar-Fassung und die Anbindung der Dienstkopien.
