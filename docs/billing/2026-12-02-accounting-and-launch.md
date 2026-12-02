# Buchhaltung und späterer Betrieb - vorbereitet am 2. Dezember 2026

## Empfohlener Weg

Für den Start eine deutsche Buchhaltung mit Steuerkanzlei-Zugang und DATEV-Übergabe verwenden, dazu einen passenden Stripe-Connector. GradeCrew verwaltet Benutzer, Schulplätze und Zugangsquellen; Stripe wickelt Zahlungen und Abos ab. Die Buchhaltung übernimmt die Belege und Zuordnung. Steuerliche Einordnung und Erklärungen müssen ausdrücklich geregelt sein; aus einem erfolgreichen Stripe-Kauf folgt keine automatische Meldung ans Finanzamt.

Ein zusätzlicher internationaler Umsatzsteuerdienst ist derzeit nicht die notwendige erste Anschaffung. Zunächst den tatsächlichen Verkaufsraum und Umsatzsteuerfall festlegen, die deutschen Rechnungen korrekt prüfen und die vorhandene Zahlungsintegration abnehmen. Diese Vorbereitung erstellt keine neuen Konten, schließt keine Abos ab und erzeugt keine Liveumsätze.

## Konkrete Softwareoptionen und Kosten

Die Preise wurden auf den Anbieterwebseiten gelesen; zeitweilige Startaktionen sind keine dauerhafte Kostenbasis. Kanzleikosten und Connector sind getrennt zu kalkulieren.

| Baustein | Gelesener regulärer Preis | Bedeutung für GradeCrew |
| --- | --- | --- |
| Lexware Office L | 21,90 EUR/Monat zzgl. USt., monatlich kündbar | Buchhaltung, EÜR und Umsatzsteuer; ein möglicher Standardtarif für den deutschen Start. |
| Lexware Office XL | 32,90 EUR/Monat zzgl. USt., monatlich kündbar | Enthält laut Tarifübersicht API sowie weitere Rechnungsfunktionen. Bei eigener API-Automatisierung beziehungsweise einem Connector mit dieser Voraussetzung einplanen. |
| sevdesk mit Stripe-Integration | Passender sevdesk-Tarif plus MiracleSync, laut Integrationsseite ab 11 EUR/Monat | Alternative mit Übernahme von Stripe-Zahlungen, Gebühren und vorhandenen Rechnungen. Vor Bestellung den nötigen sevdesk-Tarif, Umsatzsteuer, Volumengrenzen und die tatsächliche Abdeckung prüfen. |
| Steuerkanzlei / Buchhaltungsdienst | Noch kein belastbares Angebot | Leistungen, Haftungsumfang und Honorar müssen zum Unternehmen passen. Kein pauschaler Softwaretarif ersetzt die vereinbarte steuerliche Betreuung. |

**Arbeitsvorschlag:** Lexware Office als bevorzugten Buchhaltungsweg vorbereiten. Zwischen L und XL erst entscheiden, wenn Kanzlei und konkreter Connector feststehen. Es wurde bewusst kein möglicherweise falscher Tarif abgeschlossen. sevdesk bleibt die konkret recherchierte Alternative, wenn dessen Integration besser zum tatsächlichen Bestand passt.

Quellen: [Lexware Office Preise](https://www.lexware.de/preise/), [Lexware: DATEV-Datenübertragung](https://office.lexware.de/steuerberater/funktionen/datev-datenuebertragung/), [sevdesk: Stripe by MiracleSync](https://sevdesk.de/integrationen/stripe-by-miraclesync/), [sevdesk Preise](https://sevdesk.de/preise/).

## Was die Automatisierung tatsächlich übernehmen muss

1. **Ein führendes Rechnungssystem:** Eine ausgestellte Rechnung bleibt unter derselben fachlichen Rechnungskennung nachvollziehbar. Bereits durch Stripe ausgestellte Rechnungen nicht in der Buchhaltung nochmals als zusätzliche neue Rechnung ausstellen. Import, Korrektur und gegebenenfalls E-Rechnungsformat bewusst abstimmen.
2. **Umsatz und Geldbewegung trennen:** Bruttoumsatz, enthaltene Umsatzsteuer, Nettobetrag und Stripe-/PayPal-Gebühren getrennt erfassen. Eine Stripe-Auszahlung ist nicht automatisch ein zweiter Umsatz.
3. **Zahlungen zuordnen:** Rechnung, Teilzahlung, Rückerstattung, Gutschrift, Streitfall und Auszahlung anhand ihrer jeweiligen Anbieterkennungen verbinden. Bei wiederholten Ereignissen keine doppelten Buchungen. Der Restbetrag der Rechnung und der Geldbestand beim Kunden sind unterschiedliche Größen.
4. **Belege aufbewahren:** Endgültige Rechnung, Rechnungsdaten, Korrekturbelege und relevante Zuordnungsprotokolle vollständig und nachvollziehbar erhalten. PDF allein nicht als gesamte Buchhaltung behandeln. Aufbewahrung und Verfahrensdokumentation mit dem Dienstleister festlegen.
5. **Ausnahmen sichtbar machen:** Fehlende Rechnungsanschrift, Steuerfall, gescheiterte Übernahme und unklare Zahlung in einer bearbeitbaren Liste anzeigen. Automatisierung darf ungeklärte Fälle nicht still als erfolgreich verbuchen.
6. **Kanzleiübergabe:** DATEV-/anderes Buchhaltungsformat, Kontenrahmen und Übertragungsrhythmus mit der Kanzlei vereinbaren. Keine erfundenen Berater-/Mandantennummern oder Kontenzuordnungen in den Produktcode schreiben.

Mangels bereits benannter/verbundener Buchhaltungsinstanz kann aktuell keine reale Übertragung in Lexware, sevdesk oder DATEV nachgewiesen werden. Auch die Plugin-Suche fand keine bereits verfügbare passende Buchhaltungsanbindung. Es wurde kein Ersatzkonto angelegt und kein API-Schlüssel erstellt.

## Rechnungen und Umsatzsteuer vor Livebetrieb

Bestätigt sind Regelbesteuerung und Endpreise. Dennoch sind vor dem Betrieb die rechtlichen Verkäuferdaten, die notwendige Steuerangabe, eine gültige Rechnungs-/Support-E-Mail, Rechnungsnummern und der konkrete Umsatzsteuerfall sicher zu konfigurieren. Die drei privaten Gestaltungsentwürfe verwenden den gekennzeichneten Deutschland-Musterfall mit 19 %. Die aktuell installierten Stripe-Preise enthalten allein noch keine aktive Steuerberechnung; dies bleibt eine technische Aufgabe vor endgültigen Rechnungen.

Bei öffentlichen Schulen klären: tatsächlicher Rechnungsempfänger beziehungsweise Schulträger, Rechnungsanschrift, Bestellnummer, vorgeschriebenes Format und gegebenenfalls Leitweg-ID. Die allgemeinen B2B-Übergangsregeln dürfen nicht pauschal auf Rechnungen an öffentliche Stellen übertragen werden.

Das BMF nennt grundsätzlich Übergangsregeln für die Ausstellung bis Ende 2026 und unter Voraussetzungen darüber hinaus. Kleinbeträge bis 250 EUR sind ein gesonderter Fall; eine Schulrechnung über mehrere Plätze kann diese Grenze überschreiten. Das konkrete Format muss deshalb anhand des Kundenfalls geprüft werden. Keine pauschale Zusage, dass eine Stripe-PDF jedes Beschaffungs- oder E-Rechnungserfordernis erfüllt.

Quelle: [BMF: Fragen und Antworten zur E-Rechnung](https://www.bundesfinanzministerium.de/Content/DE/FAQ/e-rechnung.html).

## Technischer Betriebscheck vor einer eigenen Live-Freigabe

- Firmen-/Geschäftskontoverifizierung bei Stripe durch den Inhaber abschließen; keine dafür nötigen privaten Daten im Chat oder Repository ablegen.
- Produktpreise, Umsatzsteuer, Rechnungsnummern, Rechnungsvorlage und Empfängererfassung prüfen.
- Zahlung, Freischaltung, Verlängerung, Kündigung, fehlgeschlagene Zahlung und Teilüberweisung mit normalen Anmeldungen abnehmen.
- Erreichbare Absender-/Supportadresse, Rechnungsversand und Mahnregeln festlegen. Stripes Test-API simuliert den Rechnungsversand ohne echte E-Mail-Zustellung; ein erfolgreicher `invoice.sent`-Vorgang beweist keine Mailzustellung.
- Anbieter-, Datenschutz- und Kundenvertragsunterlagen vervollständigen. Schulzugang von Klassen-/Schülerdaten getrennt prüfen.
- Buchhaltung und Kanzlei mit einer kleinen vollständigen Belegstrecke abnehmen: Rechnung, Zahlung, Gebühr, Auszahlung sowie Erstattung/Korrektur.
- Erst nach eigener ausdrücklicher Freigabe den getrennten Livebetrieb vorbereiten. Keine Änderungen an gradecrew.de, Live-Schlüsseln, Bankverbindung oder Finanzamtsmeldungen in dieser Runde.

Quelle zum E-Mail-Test: [Stripe: Send an invoice](https://docs.stripe.com/api/invoices/send).
