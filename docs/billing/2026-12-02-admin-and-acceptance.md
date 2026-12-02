# Adminzugang und Zahlungsabnahme - 2. Dezember 2026

Martin hat das vorhandene Konto `testtest@test.de` ausdrücklich für den Adminzugang in der getrennten Testumgebung benannt und die Bearbeitung der fünf offenen Arbeitspunkte freigegeben. Die bestehende Grenze gilt weiter: keine Liveänderungen, keine neuen Benutzer-/Anbieterkonten oder API-Schlüssel. Insbesondere wird kein Buchhaltungsabo bestellt.

## Ergänzung: Rechnungsdownload für die Schulverwaltung und nächste Schritte

Martin hat den jederzeit auffindbaren Rechnungsdownload für die verwaltenden Lehrkräfte als feste Anforderung bestätigt. Der aktuelle Weg ist **Einstellungen → Meine Schule → Schule auswählen → Schulrechnung öffnen**. Die Stripe-Rechnungsseite bietet Rechnung und Zahlungsbeleg zum Download; für die bezahlte Testrechnung wurde dies im Browser bestätigt.

Die bestehenden serverseitigen Rollen unterscheiden:

- **Schulverwaltung (`school_admin`):** Schulrechnung und Zahlungsstand der eigenen Schule abrufen, zusätzlich die zugewiesenen Verwaltungsaufgaben erfüllen.
- **Rechnungsstelle (`billing`):** Schulrechnung und Zahlungsstand der eigenen Schule abrufen, ohne dafür einen Lehrkraftplatz zu belegen; keine pauschale Einsicht in Unterrichtsdaten oder gesamte Mitgliederverwaltung.
- **Normale Lehrkraft (`teacher`):** eigenen Zugang sehen; keine Schulrechnungslinks, Rechnungsbeträge oder fremden persönlichen Rechnungen erhalten.
- **Plattformadministration:** berechtigte schulübergreifende Verwaltung im getrennten Testprojekt. Das ist eine andere Rolle als die schulische Verwaltung.

Diese Rollen- und Rechnungsgrenzen sind im Anwendungscode vorhanden. Der aktuelle Bereich zeigt jedoch die Rechnung der ausgewählten laufenden Schulperiode, noch kein vollständiges mehrjähriges Rechnungsarchiv. Die separate Registerkarte „Rechnungen“ enthält derzeit persönliche Rechnungen und verweist für Schulrechnungen auf „Meine Schule“.

**Als nächste Ausbaustufe vorgesehen:** Innerhalb der ausgewählten Schule einen klaren Bereich **Abrechnung / Rechnungen** mit Rechnungsnummer, Rechnungsdatum, Lizenzzeitraum, Gesamtbetrag, offen/bezahlt und Download anbieten. Die Historie soll frühere Schulperioden und vorhandene Korrekturbelege einbeziehen und auch nach Ablauf der bezahlten Lizenz für weiterhin aktiv zugeordnete berechtigte Verwaltungs-/Rechnungskonten erreichbar bleiben. Das Ende einer Lizenz darf die eigenen Finanzunterlagen nicht verstecken. Nach Entzug der schulischen Verwaltungs-/Rechnungsberechtigung darf die Person keine neuen Rechnungslinks mehr abrufen. Persönliche Rechnungen bleiben beim jeweiligen Käuferkonto; Schulrechnungen gehören zur Schule. Der Server prüft jede Anfrage auf die aktuelle Zuordnung und Rolle; ein ausgeblendeter Button allein reicht nicht. Keine Rechnungs-PDFs in öffentliche Projektdateien oder allgemein lesbare Speicherpfade kopieren.

Die weiteren Arbeiten sind in dieser Reihenfolge vorgesehen:

1. **Schulrechnungsablage vervollständigen:** Historie und eindeutige Downloadmöglichkeiten für Schulverwaltung/Rechnungsstelle; aktuelle Rechnung und späteres Verlängerungsjahr mit denselben Rollen prüfen. Bereits ausgestellte Rechnungen wiederverwenden, keine Ersatzrechnung beim Download erzeugen.
2. **Rechnungserstellung vervollständigen:** Empfänger bzw. Schulträger, Rechnungsanschrift, Rechnungs-E-Mail und gegebenenfalls Bestellreferenz vor Erstellung erfassen; Steuerberechnung und Verkäuferangaben korrekt konfigurieren. Den heute notwendigen manuellen Wiederaufnahmeschritt durch einen geprüften Produktablauf ersetzen. Logo im Sandbox-Dashboard übernehmen und Rechnungs-/Zahlungsbeleggestaltung prüfen. Kein echter Mailversand als bereits getestet ausgeben.
3. **Persönliches Abo abnehmen:** Mit einem vorhandenen PayPal-Sandbox-Testkäufer Erstzahlung, einmaligen Rabatt und anschließend die Verlängerung zum Normalpreis prüfen. Das normale PayPal-Konto ist kein Testkäufer. Keine zusätzlichen Testkäufer oder neuen API-Schlüssel ohne Änderung der bisherigen Freigabe anlegen.
4. **Schullaufzeit und Plätze abnehmen:** Beitritt/Einladung, volle Platzkapazität, Entzug eines Platzes und bewusst bestätigte Jahresverlängerung prüfen. Rechnungshistorie beim Periodenwechsel erhalten. Keine echten Schulen, Klassen oder ASV-Daten still an die künstliche Zahlungstestschule binden.
5. **Ausnahmen und Rabatte abnehmen:** Kündigung, fehlgeschlagene Folgezahlung, Erstattung/Korrektur, wiederholte oder verspätete Zahlungsereignisse; öffentliche, persönliche und codebasierte Angebote samt Ende und Folgepreis. Ungeklärte Vorgänge müssen in der Verwaltung sichtbar bleiben.
6. **Betriebsunterlagen abschließen:** Tatsächlichen Rechnungsversand, Buchhaltungsübernahme und DATEV-/Dienstleisterübergabe getrennt vorbereiten und prüfen. Ein Dienstleister bzw. Konto ist noch nicht angebunden. Ein späterer Livebetrieb benötigt eine eigene Freigabe.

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

Die Anmeldung ist erledigt. Im bereits geöffneten Stripe-Checkout stehen **Sandbox**, **12 EUR heute** und anschließend **15 EUR monatlich**. Der PayPal-Knopf ließ sich nach einem fehlgeschlagenen Mausklick über die normale Tastaturbedienung öffnen. Das neue Fenster auf `www.sandbox.paypal.com` verlangt jetzt eine PayPal-Testkäuferanmeldung, nicht die früher beobachtete Stripe-Seite mit „Authorize Test Payment“. Martin hat anschließend bestätigt, sein normales PayPal-Konto verwendet zu haben. Der Stripe-Leseabgleich bestätigt weiterhin `open` und `unpaid`. PayPal zeigte eine neue Registrierung, die nicht abgeschlossen wurde; zurück zu „Log In“ gewechselt. Ein vorhandener Sandbox-Testkäufer ist weiterhin nicht bekannt. Kein neues PayPal-Konto angelegt und keine GradeCrew-Zugangsdaten an PayPal übergeben. Ein normales PayPal-Konto ersetzt keinen Sandbox-Testkäufer. Ohne vorhandenen Testkäufer oder ausdrückliche Ausnahme von der Vorgabe „keine neuen Konten“ bleibt diese Abnahme offen. Keine echten PayPal-Zugangsdaten eingeben. Erst nach tatsächlichem Abschluss die Stripe-Rechnung und den bestätigten Zahlungseingang prüfen.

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

- [x] Ausschließlich die vorhandene künstliche Schule mit einem Platz und ihrer bestehenden Jahresperiode verwendet. Keine ASV-/Klassenübernahme, keine neue Schule, kein zusätzlicher Benutzer.
- [x] Normalen UI-Preis und Rechnungsaufruf geprüft; wegen fehlender Testkäufer-E-Mail und danach gespeicherter Stripe-Fehlerantwort war eine kontrollierte Wiederaufnahme derselben Bestellung erforderlich, siehe unten. Genau eine Testrechnung über 50 EUR angelegt und im normalen Schulbereich als Link sichtbar.
- [x] Automatische Zuordnung und dieselbe Rechnungsreferenz für alle drei simulierten Eingänge geprüft. Keine Rechnung manuell auf bezahlt gesetzt und kein `paid_out_of_band` verwendet.
- [x] 10 EUR simuliert und in Stripe als Eingang beim richtigen Testkunden bestätigt. Rechnung bleibt offen; Schulperiode bleibt offen.
- [x] Weitere 20 EUR simuliert: kumuliert 30 EUR beim selben Kunden. Rechnung und Schulperiode bleiben offen; kein aktiver persönlicher Stripe-Grant vorhanden.
- [x] Letzte 20 EUR simuliert: kumuliert 50 EUR. Stripe ordnet automatisch zu: Rechnung `paid`, bezahlter Betrag 5000 Cent, Rest 0, PaymentIntent `succeeded`, Kundenguthaben EUR 0.
- [x] Reguläre signierte Ereignisse `invoice.paid` und `invoice.payment_succeeded` als `processed` im Zahlungseingang gefunden. GradeCrew-Bestellung und Schulperiode automatisch `paid`.
- [x] Mit vorübergehend normalen Lehrerrechten im regulären Browser „Premium über deine Schule“ und „Gültig bis 18.11.2027“ bestätigt. Anschließend Adminrechte wiederhergestellt.
- [x] Praktische Nutzung nach Korrektur des Regelhelfers abgenommen: Derselbe technische Test mit einer Aufgabe lässt sich als normale Lehrkraft speichern. Browser bestätigt „Test gespeichert“ und „Auf dem Server gespeichert“; serverseitig ein Aufgabendokument vorhanden. Kein KI-Aufruf, keine Veröffentlichung, keine Schülerdaten.

**Wichtig für die Anzeige von Teilzahlungen:** Die früheren Sollformulierungen „40 EUR offen“ bzw. „20 EUR offen“ bezogen sich auf den wirtschaftlich noch fehlenden Betrag. Der tatsächliche Stripe-Rechnungsdatensatz blieb nach 10 bzw. 30 EUR zunächst bei `amount_paid=0`, `amount_remaining=5000`, `status=open`. Die Eingänge standen im separaten Cash Balance. Erst bei 50 EUR erfolgte die vollständige automatische Rechnungszahlung. Eine GradeCrew-Anzeige „bereits überwiesen“ muss deshalb diese Cash-Balance-Eingänge korrekt zuordnen und darf sie nicht mit dem bisherigen `invoice.amount_paid` gleichsetzen. Im Test wurde keine bisher fehlende Anzeige als vorhanden ausgegeben.

Quelle: [Stripe: Banküberweisungen, Unterzahlungen und automatische Zuordnung](https://docs.stripe.com/invoicing/bank-transfer).

## Abnahme 3: Aktionen und Rabatte

- [x] Entwurf, Vorschau und Veröffentlichen als frisch angemeldeter Testadministrator geprüft. Beenden und Änderungen bestehender Abos noch offen.
- [ ] Öffentliches Angebot, persönliche Zuweisung und Aktionscode mit Zielgruppe und Enddatum prüfen. Testaktionen eindeutig kennzeichnen und nicht unbeabsichtigt als allgemeine Werbung stehen lassen.
- [ ] Begrenzte Einlösung, falscher Code, anderes Konto, Ende des Einlösefensters und Wiederholung ohne doppelte Einlösung prüfen.
- [ ] Änderung eines bestehenden Abos nur mit eigener Vorschau und Grund für die nächste noch nicht berechnete Periode anwenden.
- [ ] Bisherige Rechnungen und bestehende Gratisfreigaben unverändert lassen. Reduzierter Preis, Dauer und anschließender Normalpreis müssen zusammenpassen.
- [ ] Ein Testkauf mit autorisiertem 100-%-Rabatt ist von einer nicht genehmigten Null-Euro-Rechnung zu unterscheiden.

Keine zusätzlichen normalen Benutzerkonten allein für diese Tests anlegen. Ein Testkonto mit bereits laufendem persönlichen Abo kann nicht beliebig weitere parallele persönliche Abos abschließen. Gegebenenfalls zuerst die noch nicht gebundene Preisvorschau oder eine bewusst bestätigte Folgeperiodenänderung testen.

### Wiederaufnahme der Schulrechnung und behobene Speicherhürde

Der erste normale Rechnungsaufruf scheiterte mit `The customer needs a valid email when collection_method=send_invoice`. Beim bestehenden künstlichen Testschulkäufer wurden ausschließlich Testname und freigegebene Test-E-Mail ergänzt. Danach bestätigte Stripe beim identischen Aufruf ausdrücklich `idempotent-replayed: true`: Es war die gespeicherte alte Fehlerantwort, keine weiterhin fehlende Adresse.

Die Wiederaufnahme prüfte vorab, dass beim Kunden null Rechnungen vorhanden waren. Sie nutzte einen festen Wiederaufnahmeschlüssel ausschließlich für die vorhandene deterministische Bestellung. Der erhaltene Rechnungsentwurf wurde vor Positionserstellung/Finalisierung atomar mit Schreibvorbedingungen an genau diese Bestellung und die vorhandene Jahresperiode gebunden; ein Auditbeleg entstand im selben Commit. Anschließend eine Position mit dem unveränderten Preis/Zeitraum und derselbe Finalisierungsschlüssel wie im Produktadapter. Keine neue Bestellung, kein neuer Benutzer, keine manuelle Bezahlmarkierung. Die spätere Zahlungszuordnung und Freischaltung liefen über die bestehenden Stripe-Ereignisse. Diese kontrollierte Reparatur ist kein Nachweis einer schon implementierten allgemeinen Wiederaufnahmeoberfläche.

**Für den allgemeinen Betrieb noch umzusetzen:** Rechnungs-E-Mail und Empfängeranschrift sicher erfassen und vor der Rechnungserstellung prüfen; nach einem gespeicherten Anbieterfehler einen ausdrücklich kontrollierten Wiederaufnahmeweg anbieten. Die Konfiguration des einzelnen künstlichen Testkäufers ersetzt diese Funktionen nicht.

**Praktischer Speichertest und behobene Regelhürde:** Der erste Speicherversuch als normale Lehrkraft erzeugte bereits den Quizkopf (`billingCreationState=committed`), aber die anschließende Aufgabenanlage scheiterte mit `Missing or insufficient permissions`. Bezahlte Periode, aktiver zugewiesener Schulplatz und geschützte primäre Schulzuordnung waren korrekt. Der echte aktive Regelsatz wurde in einen lokalen Emulator übernommen und der Fehler mit den künstlichen Stage-Datensätzen reproduziert.

Die wiederholten Kontodokumentzugriffe in `billingPersonalWrite` und `billingAccountSchoolWrite` wurden durch ein einmal geladenes `account` und dessen Übergabe an den Schulhelfer ersetzt. Alle Berechtigungsbedingungen bleiben gleich. Der neue dauerhafte Test für Anlage/Bearbeitung einer Frage ohne persönliches Premium schlägt vor der Änderung fehl und besteht danach; er prüft außerdem eine unbestätigte E-Mail und den sofortigen Rechteentzug nach Verlassen der Schule. Alle 13 Zugangsregeltests bestehen jeweils gegen den korrigierten Repository-Regelsatz und gegen den korrigierten aktuellen Cloud-Regelsatz: 26 Prüfungen, null Fehler. Die unabhängige Prüfung meldete keine wichtigen Beanstandungen.

Bei der Stage-Übernahme wurde ausschließlich dieser zweifunktionale Helferblock im frisch gelesenen Cloud-Regelsatz ersetzt. Unabhängige aktuelle Kapitel-/Feedbackänderungen blieben bytegleich erhalten. Die aktive Version wurde nach Übernahme frisch gelesen und gegen die getestete Fassung geprüft, SHA256 `e970ac8880b5f2b2b140a5f8881bab76e0ca9e237e2ab7bb45b59fa3441af4be`. Vorherige Version und Rücksetzreferenz sind privat gesichert. Kein Funktions-/Website-Deploy, kein neues IAM-Recht, keine Liveänderung. Der erste Release-Aufruf mit falscher JSON-Struktur änderte nichts; der anschließend korrigierte Aufruf entspricht dem installierten offiziellen Firebase-CLI.

Danach wurde **derselbe** Entwurf mit normalen Lehrerrechten im regulären Browser erfolgreich gespeichert. Ein tatsächliches Aufgabendokument ist vorhanden; UI zeigt „Test gespeichert“ und „Auf dem Server gespeichert“. Keine zweite Datei als Ersatz angelegt, keine KI-Kosten. Anschließend die freigegebene Adminrolle wiederhergestellt und im Browser bestätigt. Der technische Entwurf bleibt unveröffentlicht im offiziellen Testkonto erhalten. Die Stripe-Rechnungsseite zeigt nach Aktualisierung „Rechnung bezahlt“, Banküberweisung und den 2. Dezember 2026 als Zahlungsdatum.

Die zunächst fehlende lokale Java-Laufzeit wurde ausschließlich temporär durch eine offizielle Azul-Zulu-JRE ersetzt, deren SHA256 mit den Anbietermetadaten übereinstimmt; keine Systeminstallation. Der vorherige Temurin-Downloadversuch war mit HTTP 403 gescheitert. Der Emulator wurde anschließend tatsächlich ausgeführt; die Testnachweise liegen privat vor.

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
