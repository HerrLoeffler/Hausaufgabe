# Billing-Testbetrieb

Aktueller Ablauf: [Adminzugang und Zahlungsabnahme vom 2. Dezember 2026](../../docs/billing/2026-12-02-admin-and-acceptance.md).

Grenzen: ausschließlich `gradecrew-staging-2026`, eigener `billing-product`-Vorschaukanal und das bereits geprüfte Stripe-Testkonto. Keine bestehenden Live-/kanonischen Vorschauen mit einem allgemeinen Deploy ersetzen. Keine Schlüssel oder ausgefüllten Steuer-/Rechnungskonfigurationen in dieses Repository schreiben.

## Private Rechnungsentwürfe erzeugen

`build_invoice_drafts.py` nutzt den gebündelten Python-PDF-Runtime mit ReportLab und die lokalen Arial-Schriften. Es führt keine Netzwerkaufrufe, Stripe-Änderungen oder E-Mail-Sendungen aus. Verkäuferdaten werden ausschließlich aus einer externen privaten JSON-Datei gelesen. Die erzeugten Dokumente sind deutlich als Entwurf gekennzeichnet und ersetzen keine tatsächlich korrekt konfigurierte Stripe-Rechnung.

Benötigte private Felder: `sellerName`, `addressLines`, `vatRatePercent`. Keine Steuer- oder Kontonummern für die Gestaltungsprobe nötig. Ein PNG des kanonischen GradeCrew-Logos übergeben. Ausgaben unter `output/billing-private/` sind ausgeschlossen und dürfen nicht ins Repository übernommen werden.

Aufrufschema:

```text
<Python-PDF-Runtime> tools/billing/build_invoice_drafts.py
  --seller <private JSON-Datei>
  --logo <lokales GradeCrew-PNG>
  --output output/billing-private/rechnungsentwuerfe-gradecrew.pdf
  --date 2026-12-02
```

Alle Seiten nach der Erzeugung als Bilder rendern und visuell prüfen. Reale Verkäufer- und Empfängerangaben sowie die eigentlichen PDF-Entwürfe bleiben privat.

## Abnahmebelege

Öffentliche, datensparsame Prüfstände liegen unter `docs/billing/evidence/`. Sie unterscheiden Quell-/Transportnachweis, normale Anmeldung, tatsächliche Testzahlung und ausstehende Steuer-/Buchhaltungseinrichtung. Ein `invoice.sent`-Ereignis im Stripe-Testmodus ist ausdrücklich kein Nachweis einer zugestellten E-Mail.
