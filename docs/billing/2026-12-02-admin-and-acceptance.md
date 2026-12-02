# Adminzugang und Zahlungsabnahme - 2. Dezember 2026

Martin hat das vorhandene Konto `testtest@test.de` ausdrücklich für den Adminzugang in der getrennten Testumgebung benannt und die Bearbeitung der fünf offenen Arbeitspunkte freigegeben. Die bestehende Grenze gilt weiter: keine Liveänderungen, keine neuen Benutzer-/Anbieterkonten oder API-Schlüssel. Insbesondere wird kein Buchhaltungsabo bestellt.

## Erledigter Stand

- [x] Vorhandenen Google-Zugang geprüft und mit seinem bestehenden Anmeldeverfahren aktualisiert.
- [x] Genau das bestehende, bestätigte und aktive Testkonto anhand der E-Mail im Projekt `gradecrew-staging-2026` abgeglichen. Die zugehörige Konto-ID ist bereits in der geschützten Zahlungsfreigabe enthalten.
- [x] Ausschließlich `users/<Testkonto>.role` von `teacher` auf `admin` geändert. Ein Prüfbeleg wurde atomar mit der Rollenänderung gespeichert. Registrierungsdatum, Gratiszeitraum, Nutzungszähler und Zahlungskonfiguration blieben unverändert. Keine IAM-/Secretänderungen.
- [x] Auf Martins anschließenden ausdrücklichen Wunsch das Kennwort genau dieser bestehenden Testanmeldung über die Firebase-Admin-API zurückgesetzt. Normale Anmeldung im Browser erfolgreich, Angebotsverwaltung mit Adminrechten erreichbar. Kein Kennwort in Repository, Einrichtungsdatei oder Prüfbeleg gespeichert. Keine Live-Anmeldung geändert.
- [x] Für die Kaufprüfung vorübergehend auf `teacher` umgeschaltet: normaler Gratisstatus nach Ablauf der Testphase bestätigt, keine Adminnavigation sichtbar. Anschließend die freigegebene Adminrolle mit eigenem Prüfbeleg wiederhergestellt.
- [x] Im angemeldeten Adminbereich eine eindeutig benannte Testaktion gespeichert und veröffentlicht. Stripe-Synchronisierung im UI bestätigt. 20 % auf die erste Monatsrechnung, nur das offizielle Testkonto, Aktionscode, höchstens eine Einlösung, Einlösefenster 2. bis einschließlich 3. Dezember in Europe/Berlin. Keine öffentliche Aktion angelegt.
- [x] Falscher Code in der normalen Kaufansicht abgewiesen; gültiger Code zeigt 12 EUR zuerst, 3 EUR Nachlass und danach 15 EUR/Monat. Ein bestehender Checkout mit genau diesen Konditionen in der richtigen Stripe-Sandbox geöffnet. Noch unbezahlt; keine Freischaltung behauptet.
- [x] Die drei bisherigen Zahlungsdienstrevisionen und den bestehenden Stripe-Testschlüssel frisch geprüft. Konto `acct_1UYUaw1l0zkqOtXr`, Preise 15 / 120 / 50 EUR, inklusive Preisverhalten, aktivierter Zahlungseingang.
- [x] Keine bestehenden persönlichen Bestellungen oder Käuferbindungen für dieses Testkonto gefunden. Vorhandene künstliche Schule: ein Platz, offene Periode, noch keine Schulrechnung. Keine neuen Bestellungen als Ersatz angelegt.
- [x] Bestehende persönliche Testuhr auf den heutigen Testtag gestellt, erst nachdem die Kundenliste nachweislich leer war. Es wurden null bestehende Kunden/Abos bewegt. Damit beginnen neue simulierte Aboperioden nicht versehentlich am alten November-Testtag.
- [x] Private Rechnungsentwürfe mit dem kanonischen GradeCrew-Logo für Monatsabo, Jahresabo und einen Schulplatz erstellt, alle drei Seiten gerendert und visuell geprüft. Ausdrücklich Entwürfe mit Testdaten, keine ausgestellten Rechnungen. Private Ausgabe: `output/billing-private/rechnungsentwuerfe-gradecrew.pdf`; durch `.gitignore` vom öffentlichen Repository ausgeschlossen.
- [x] 24 bestehende lokale Zugangs-, Rollen-, Grenz- und Zahlungseingangsprüfungen erneut bestanden. Das ist kein Ersatz für die noch ausstehende normale Anmeldung und die tatsächlichen Stripe-Testzahlungen.

Der eigene Vorschaukanal ist weiterhin:

https://gradecrew-staging-2026--billing-product-uiwqa85y.web.app/workspace.html?intent=login

Die bisher geöffnete Adresse `billing-plan-01` ist eine ältere Vorschau und lieferte aktuell „Site Not Found“. Die richtige Vorschau ist inzwischen normal angemeldet. Das Kennwort wurde ausschließlich auf Martins ausdrücklichen Wunsch zurückgesetzt, ohne es in den Unterlagen zu hinterlegen.

Eigene Hostingversion weiterhin `b007208e3e47b0f1`. Der inzwischen von anderen Arbeiten aktualisierte kanonische Testkanal wurde frisch als `2b656feaf8940a97` gelesen und nicht überschrieben. Zahlungsdienste: `billingpilot-00003-kog`, `billingpayments-00002-rux`, `billingstripewebhook-00002-tud`.

## Nächster manueller Schritt

Die Anmeldung ist erledigt. Im bereits geöffneten Stripe-Checkout stehen **Sandbox**, **12 EUR heute** und anschließend **15 EUR monatlich**. Der PayPal-Knopf ließ sich nach einem fehlgeschlagenen Mausklick über die normale Tastaturbedienung öffnen. Das neue Fenster auf `www.sandbox.paypal.com` verlangt jetzt eine PayPal-Testkäuferanmeldung, nicht die früher beobachtete Stripe-Seite mit „Authorize Test Payment“. Keine Testkäuferdaten bekannt; kein neues PayPal-Konto angelegt und keine GradeCrew-Zugangsdaten an PayPal übergeben. Martin muss ein bereits bestehendes PayPal-Sandbox-Testkäuferkonto selbst dort anmelden oder bestätigen, dass keines vorhanden ist. Keine echten PayPal-Zugangsdaten eingeben. Erst nach tatsächlichem Abschluss die Stripe-Rechnung und den bestätigten Zahlungseingang prüfen.

Eine einzige offene Bestellung ist vorhanden. Falls deren Checkout inzwischen abgelaufen ist, zuerst den vorhandenen Ablauf abgleichen; keine parallele Bestellung als Ersatz anlegen. Für administrative Änderungen bleibt eine höchstens 15 Minuten alte Anmeldung erforderlich.

Die Gratisphase des bestehenden Kontos kann inzwischen regulär abgelaufen sein. Eine Administratorrolle ist eine Verwaltungsberechtigung und keine kostenlose Premiumfreigabe; der Zugang wird weiterhin aus den tatsächlich gültigen Quellen berechnet.

## Abnahme 2: Persönlicher Kauf und Verlängerung

- [x] Normalen Lehrerstatus vor dem Kauf und anschließende Wiederherstellung der Adminrolle protokolliert. Die Prüfung nach Bezahlung muss die tatsächliche Stripe-Zugangsquelle belegen und darf keine Adminausnahme als Zahlungsbeweis verwenden.
- [x] Normal angemeldet den Gratisstatus vor dem Kauf dokumentiert.
- [x] Monatskauf mit einmaligem Rabatt: GradeCrew und Stripe stimmen mit 12 EUR zuerst und danach 15 EUR/Monat überein. Nur eine offene Bestellung vorhanden.
- [ ] PayPal im ausdrücklich als Test gekennzeichneten Checkout abschließen. Keine echten PayPal-Zugangsdaten oder Überweisungen für die Simulation verwenden.
- [ ] Tatsächliche Stripe-Rechnung und Zahlung prüfen, verifizierten Zahlungseingang und genau eine Premiumquelle in GradeCrew nachweisen. Browser-Rückkehr allein zählt nicht als Bezahlung.
- [ ] Bestehende Testuhr nach Prüfung der daran gebundenen Kunden gezielt zur nächsten Abrechnung bewegen; zweite Rechnung und Verlängerung der bezahlten Periode nachweisen.
- [ ] Kündigung zum Periodenende und Zahlungsausfall prüfen. Eine fehlgeschlagene Folgezahlung darf den bereits bezahlten Zeitraum nicht löschen und keine zusätzliche bezahlte Periode erzeugen.

Ein vorgezogener Stripe-Testzeitpunkt bewegt nicht die reale Uhr des GradeCrew-Servers. Ein automatischer Entzug zu einem erst zukünftig erreichten Enddatum muss deshalb durch die bestehenden Zeitgrenzentests plus die gespeicherten bezahlten Perioden bewertet werden; keine künstlich behauptete heutige UI-Abstufung.

## Abnahme 2: Schulrechnung und Teilüberweisungen

- [ ] Bestehende künstliche Schule und laufende Jahresperiode verwenden. Keine realen Klassen, ASV-Daten oder echten Schulen damit verknüpfen.
- [ ] Rechnung über genau 50 EUR mit den Zahlungsdaten der Stripe-Simulation aus der normalen GradeCrew-Schulansicht anlegen.
- [ ] Automatischen Teilzahlungsabgleich und Überweisungsverwendungszweck in der Sandbox prüfen. Stripe verlangt für den Teilabgleich die passende Rechnungsreferenz und die entsprechende Einstellung; nicht manuell als bezahlt markieren.
- [ ] 10 EUR simulieren: Gesamtbetrag 50 EUR, noch 40 EUR offen; kein Schulzugang aus dieser Rechnung.
- [ ] Weitere 20 EUR simulieren: noch 20 EUR offen; kein Schulzugang aus dieser Rechnung.
- [ ] Letzte 20 EUR simulieren: erst jetzt `paid` und schulischer Zugang bis zum vereinbarten Periodenende.
- [ ] Bei verzögerter Zuordnung den tatsächlichen Kundengeldbestand, die Rechnungsreferenz und Stripe-Ereignisse unterscheiden. Geld im Cash Balance ist noch kein Beleg, dass die Rechnung teilweise bezahlt wurde.

Quelle: [Stripe: Banküberweisungen und Teilzahlungen](https://docs.stripe.com/invoicing/bank-transfer).

## Abnahme 3: Aktionen und Rabatte

- [x] Entwurf, Vorschau und Veröffentlichen als frisch angemeldeter Testadministrator geprüft. Beenden und Änderungen bestehender Abos noch offen.
- [ ] Öffentliches Angebot, persönliche Zuweisung und Aktionscode mit Zielgruppe und Enddatum prüfen. Testaktionen eindeutig kennzeichnen und nicht unbeabsichtigt als allgemeine Werbung stehen lassen.
- [ ] Begrenzte Einlösung, falscher Code, anderes Konto, Ende des Einlösefensters und Wiederholung ohne doppelte Einlösung prüfen.
- [ ] Änderung eines bestehenden Abos nur mit eigener Vorschau und Grund für die nächste noch nicht berechnete Periode anwenden.
- [ ] Bisherige Rechnungen und bestehende Gratisfreigaben unverändert lassen. Reduzierter Preis, Dauer und anschließender Normalpreis müssen zusammenpassen.
- [ ] Ein Testkauf mit autorisiertem 100-%-Rabatt ist von einer nicht genehmigten Null-Euro-Rechnung zu unterscheiden.

Keine zusätzlichen normalen Benutzerkonten allein für diese Tests anlegen. Ein Testkonto mit bereits laufendem persönlichen Abo kann nicht beliebig weitere parallele persönliche Abos abschließen. Gegebenenfalls zuerst die noch nicht gebundene Preisvorschau oder eine bewusst bestätigte Folgeperiodenänderung testen.

### Tatsächlich gefundene Hürde bei der Schulrechnung

Die normale Schulansicht bestätigt einen belegten Platz, 50 EUR offen und Verlängerung nur nach Bestätigung. Der Rechnungsaufruf hat eine einzige deterministisch gebundene Schulbestellung und einen Testkäufer vorbereitet, aber noch keine Stripe-Rechnung erzeugt. Stripes konkrete Antwort auf denselben idempotenten Aufruf: `The customer needs a valid email when collection_method=send_invoice`.

Beim bereits vorhandenen künstlichen Testschulkäufer wurden ausschließlich Testname und die freigegebene Test-E-Mail ergänzt. Der erneute normale Aufruf meldet weiterhin einen Anbieterfehler; der anschließende Stripe-Leseabgleich zeigt null Rechnungen. Deshalb wurden noch keine Überweisungen simuliert. Nicht mit einem neuen Bestellschlüssel oder manuellem „bezahlt“ umgehen: zuerst den vorhandenen fehlgeschlagenen Vorgang und die Wiederaufnahme prüfen. Für den allgemeinen Betrieb fehlen weiterhin die Erfassung und sichere Übergabe der tatsächlichen Rechnungs-E-Mail und Empfängeranschrift. Die Ergänzung des einzelnen Testkäufers ersetzt diese Produktfunktion nicht.

## Abnahme 4: Rechnungen, Steuern, Logo und E-Mails

**Gestaltung:** Drei private PDF-Entwürfe sind vorbereitet. Es fehlen insbesondere endgültige Rechnungs-/Support-E-Mail, sichere Steuerangaben und die tatsächliche Empfängeranschrift. Diese Angaben gehören in die sichere Betriebskonfiguration und nicht ins öffentliche Repository.

**Logo bei Stripe:** Das kanonische Logo ist als PNG vorbereitet und ins dedizierte Testkonto hochgeladen. Die Übernahme in die Kontomarke wurde von Stripe mit „You cannot use this method on your own account: you may only use it on connected accounts“ abgewiesen. Das ist eine Einschränkung der Konto-API. Es wurde deshalb kein Live-Schlüssel verwendet. Der verbleibende Schritt muss im angemeldeten Dashboard der **GradeCrew sandbox** unter den Branding-Einstellungen erfolgen. Bestehende Kontomarke unverändert, PDF-Entwürfe enthalten das Logo bereits.

**Umsatzsteuer:** Der Entwurf verwendet einen ausdrücklich gekennzeichneten Deutschland-Musterfall mit 19 %. Die bisherigen drei Preise tragen zwar `tax_behavior=inclusive`, aber daraus entsteht noch kein aktiver Umsatzsteuersatz. Der vorhandene Produktadapter setzt `automatic_tax=false` und noch keinen `default_tax_rates`-Eintrag. Vor rechtlich endgültigen Rechnungen muss deshalb die tatsächliche Steuerberechnung samt Rabatt- und Rechnungsprüfung implementiert und geprüft werden. Keine automatische Steuerbefreiung allein deshalb, weil Schulen kaufen. Internationale Fälle und gegebenenfalls Reverse Charge werden nicht durch eine pauschale deutsche Rate gelöst.

**E-Mail-Testgrenze:** Stripe dokumentiert ausdrücklich, dass der Send-API-Aufruf im Testmodus **keine E-Mail zustellt**, obwohl ein `invoice.sent`-Ereignis entstehen kann. Ein erfolgreicher API-Aufruf darf deshalb nicht als nachgewiesene Zustellung ausgegeben werden. Für die spätere Betriebsanbindung Rechnungsversand, Zahlungserinnerung, Beleg nach Zahlung, Rückerstattung und Kündigungsmitteilung getrennt konfigurieren. Ein echter Zustellungstest braucht einen ausdrücklich freigegebenen erreichbaren Empfänger und einen geeigneten Versandweg; dafür weder Live-Zahlungen noch neue Konten auslösen.

Quellen: [Stripe: Rechnungsanpassung und Branding](https://docs.stripe.com/invoicing/customize), [Stripe: Rechnungsversand im Testmodus](https://docs.stripe.com/api/invoices/send), [Stripe: Steuersätze](https://docs.stripe.com/tax/tax-rates), [UStG § 12](https://www.gesetze-im-internet.de/ustg_1980/__12.html).

## Vorbereitung 5: Buchhaltung und späterer Betrieb

Vorbereitet ist die Empfehlung, Stripe als Zahlungsdienst und die eigenen Zugangsregeln beizubehalten und eine deutsche Buchhaltung mit DATEV-Übergabe anzuschließen. Aktuelle Alternativen stehen in [Buchhaltung und Betrieb](2026-12-02-accounting-and-launch.md). Kein Anbieter wurde gekauft oder mit neuen Schlüsseln angebunden.

Für einen tatsächlichen Live-Start bleiben zusätzlich Firmen-/Kontoverifizierung bei Stripe, rechtlich und steuerlich geprüfte Rechnungsvorlagen, gegebenenfalls E-Rechnungsanforderungen von Schulträgern, Datenschutz-/Vertragsunterlagen und eine eigenständige Live-Freigabe offen. Diese Runde aktiviert nichts auf gradecrew.de und löst keine Registrierung beim Finanzamt aus.

## Belege und Datenschutz

Private Cloud-/Rollen-/Stripe-Belege liegen unter `/private/tmp/gradecrew-billing-20261202/` mit eingeschränkten Dateirechten. Das öffentliche Repository enthält weder Kennwörter, Token, API-Schlüssel, Steuer-/Kontonummern, die genaue Testkonto-ID noch die ausgefüllten privaten Rechnungsentwürfe. Der öffentliche Prüfbeleg enthält ausschließlich Status, Versionen und offen gebliebene Arbeitsschritte.
