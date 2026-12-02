"""Build clearly labelled local invoice drafts; seller data stays outside Git.

Use the bundled PDF Python runtime. No network, Stripe mutation or email send.
"""
import argparse
import json
from datetime import date
from decimal import Decimal, ROUND_HALF_UP
from pathlib import Path
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor, Color
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--seller', type=Path, required=True)
    parser.add_argument('--logo', type=Path, required=True)
    parser.add_argument('--output', type=Path, required=True)
    parser.add_argument('--date', type=date.fromisoformat, required=True)
    args = parser.parse_args()
    seller = json.loads(args.seller.read_text())
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.parent.chmod(0o700)
    font_dir = Path('/System/Library/Fonts/Supplemental')
    pdfmetrics.registerFont(TTFont('GCArial', str(font_dir / 'Arial.ttf')))
    pdfmetrics.registerFont(TTFont('GCArialBold', str(font_dir / 'Arial Bold.ttf')))
    c = canvas.Canvas(str(args.output), pagesize=(595.28, 841.89))
    c.setTitle('GradeCrew - Rechnungsentwürfe mit Testdaten')
    c.setAuthor('GradeCrew')
    navy, purple, muted = map(HexColor, ['#002C6B', '#812CFB', '#596779'])
    money = lambda value: f'{value:,.2f}'.replace(',', 'X').replace('.', ',').replace('X', '.') + ' EUR'
    plans = [
        ('MONAT', 'Persönliches Premium - Monatsabo', Decimal('15.00'), '02.12.2026 bis 01.01.2027', 'Ein Monat, im Voraus. Verlängerung gemäß bestätigtem Abonnement.'),
        ('JAHR', 'Persönliches Premium - Jahresabo', Decimal('120.00'), '02.12.2026 bis 01.12.2027', 'Ein Jahr, im Voraus. Entspricht 10,00 EUR pro Monat.'),
        ('SCHULE', 'Schullizenz - ein Lehrkraftplatz / Jahr', Decimal('50.00'), '18.11.2026 bis 17.11.2027', 'Zwölf Monate ab vereinbartem Beginn. Verlängerung nur nach Bestätigung.'),
    ]
    for number, (code, title, gross, period, term) in enumerate(plans, 1):
        def text(x, y, value, size=10, bold=False, color=navy):
            c.setFillColor(color); c.setFont('GCArialBold' if bold else 'GCArial', size); c.drawString(x, y, value)
        c.drawImage(str(args.logo), 42, 744, width=60, height=60, mask='auto')
        text(113, 779, 'GradeCrew', 25, True)
        text(114, 759, 'Digitale Tests für Lehrkräfte und Schulen', 9, color=muted)
        c.setFillColor(HexColor('#F4EEFF')); c.roundRect(42, 688, 511, 40, 6, fill=1, stroke=0)
        text(56, 704, 'ENTWURF  /  TESTDATEN  /  KEINE ZAHLUNGSAUFFORDERUNG', 10, True, purple)
        text(42, 653, seller['sellerName'], 10, True)
        for i, line in enumerate(seller['addressLines']): text(42, 635-i*15, line, 10)
        text(350, 653, 'Rechnungsentwurf', 15, True)
        text(350, 631, 'Kennung: ENTWURF-' + code, 9)
        text(350, 615, 'Entwurfsdatum: ' + args.date.strftime('%d.%m.%Y'), 9)
        text(42, 553, 'RECHNUNGSEMPFÄNGER', 8, True, muted)
        text(42, 530, 'GradeCrew Sandbox-Testschule' if code == 'SCHULE' else 'Muster-Lehrkraft', 12, True)
        text(42, 511, 'Ausschließlich künstliche Testdaten', 10, color=muted)
        text(42, 495, 'Name und Rechnungsanschrift werden beim echten Kauf erfasst.', 9, color=muted)
        c.setStrokeColor(HexColor('#DDE4EF')); c.line(42, 467, 553, 467)
        text(42, 444, 'LEISTUNG', 8, True, muted); text(437, 444, 'GESAMT BRUTTO', 8, True, muted)
        text(42, 420, title, 11, True); text(447, 420, money(gross), 11, True)
        text(42, 400, 'Leistungszeitraum: ' + period, 9, color=muted)
        text(42, 383, 'Menge: 1  |  Währung: EUR  |  Endpreis einschließlich Muster-Umsatzsteuer', 8.5, color=muted)
        c.line(42, 363, 553, 363)
        rate = Decimal(str(seller['vatRatePercent']))
        net = (gross / (1 + rate / 100)).quantize(Decimal('.01'), rounding=ROUND_HALF_UP)
        tax = gross - net
        for y, label, amount in [(333, 'Nettobetrag', net), (311, f'Enthaltene Umsatzsteuer {rate:.0f} %', tax)]:
            text(292, y, label, 10); text(447, y, money(amount), 10)
        c.setFillColor(HexColor('#EEF3FC')); c.roundRect(284, 259, 269, 35, 5, fill=1, stroke=0)
        text(296, 272, 'Endpreis', 11, True); text(447, 272, money(gross), 13, True)
        text(42, 227, term, 9)
        if code == 'SCHULE':
            text(42, 209, 'Teilzahlungstest: 10,00 + 20,00 EUR; danach sind noch 20,00 EUR offen.', 9)
            text(42, 192, 'Freischaltung erst nach vollständiger Zahlung der 50,00 EUR.', 9, True)
        else:
            text(42, 209, 'Zahlung im Test über Stripe / PayPal. Keine echte Abbuchung.', 9)
        text(42, 155, 'VOR EINER ENDGÜLTIGEN RECHNUNG ZU VERVOLLSTÄNDIGEN', 8, True, muted)
        text(42, 137, 'Rechnungs-/Support-E-Mail, Steuerangaben und Empfängeranschrift.', 9, color=muted)
        text(42, 120, '19 % ist der Deutschland-Musterfall; die Stripe-Steuerkonfiguration ist separat zu prüfen.', 8, color=muted)
        text(42, 104, 'Dies ist keine ausgestellte Steuerrechnung. Kein Versand und keine Zahlungsdaten hinterlegt.', 8, color=muted)
        c.line(42, 78, 553, 78)
        text(42, 58, 'GradeCrew  |  Privater Gestaltungsentwurf  |  Keine Buchung und kein Steuerbeleg', 8, color=muted)
        text(523, 58, f'{number} / 3', 8, color=muted)
        c.showPage()
    c.save(); args.output.chmod(0o600)
    print('Created three-page private invoice draft:', args.output)


if __name__ == '__main__':
    main()
