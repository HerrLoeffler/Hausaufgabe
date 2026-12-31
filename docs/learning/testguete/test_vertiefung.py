"""Prüft Datentreue, Abdeckung, offene Punkte und die fachlich nötigen Nenner."""
import copy
import hashlib
import json
import sqlite3
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import antwortprobe
import auswertung
import paket
import vertiefung


class VertiefungTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.db = vertiefung.build(sqlite3.connect(':memory:'))
        cls.inputs = vertiefung.load(vertiefung.DATA / 'pruefung' / 'unbekannt-eingaben.json')
        cls.key = vertiefung.load(vertiefung.DATA / 'pruefung' / 'unbekannt-schluessel.json')

    @classmethod
    def tearDownClass(cls):
        cls.db.close()

    def test_legacy_sources_preserved(self):
        for row in vertiefung.load(vertiefung.ROOT / 'quellen.json'):
            found = self.db.execute('SELECT url,befund,grenze FROM quelle WHERE id=?', (row['id'],)).fetchone()
            self.assertEqual(found, (row['url'], row['finding'], row['limit']))

    def test_full_legacy_rule_pairs(self):
        rows = vertiefung.load(vertiefung.ROOT / 'regeln.json')
        for row in rows:
            n = self.db.execute('SELECT count(*) FROM regelabdeckung WHERE regel=?', (row['id'],)).fetchone()[0]
            self.assertGreaterEqual(n, 2, row['id'])

    def test_profile_types(self):
        rows = dict(self.db.execute('SELECT art,count(*) FROM profil GROUP BY art'))
        self.assertEqual(rows.get('Fach'), 6)
        self.assertGreaterEqual(rows.get('Format', 0), 20)

    def test_all_rules_have_explicit_cases(self):
        missing = self.db.execute('SELECT id FROM abdeckung WHERE neue_faelle=0').fetchall()
        self.assertEqual(missing, [])

    def test_relations(self):
        self.assertEqual(self.db.execute('PRAGMA foreign_key_check').fetchall(), [])
        self.assertEqual(self.db.execute('PRAGMA integrity_check').fetchone()[0], 'ok')

    def test_null_is_not_zero(self):
        row = self.db.execute('SELECT teilpunkte,entscheidung FROM referenzfall WHERE id=?', ('KP10B',)).fetchone()
        self.assertEqual(json.loads(row[0]), [None, 1])
        self.assertEqual(row[1], 'Offen')

    def test_assessment_swap_is_detected(self):
        inputs = [dict(id='x', rolle='Wilma', rubrik=[dict(max=1), dict(max=1)])]
        key = [dict(id='x', status='Vorschlag', punkte=[1, 0])]
        wrong = [dict(id='x', status='Vorschlag', punkte=[0, 1])]
        report = auswertung.evaluate(inputs, key, wrong)
        self.assertEqual(report['status']['treffer'], 1)
        self.assertEqual(report['kriterienvektoren']['treffer'], 0)
        self.assertEqual(report['gesamtpunkte']['gleiche_summe_falscher_vektor'], 1)

    def test_missing_predictions_keep_denominators(self):
        report = auswertung.evaluate(self.inputs, self.key, [])
        self.assertEqual(report['status'], dict(treffer=0, anzahl=40))
        self.assertEqual(report['kriterienvektoren'], dict(treffer=0, anzahl=24))
        self.assertEqual(report['einzelkriterien'], dict(treffer=0, anzahl=56))
        self.assertIsNone(report['gesamtpunkte']['mittlere_absolute_abweichung'])

    def test_emmi_always_change_baseline(self):
        cases = [v for v in self.inputs if v['rolle'] == 'Emmi']
        ids = {v['id'] for v in cases}
        key = [v for v in self.key if v['id'] in ids]
        predictions = [dict(id=v['id'], status='Ändern', punkte=[]) for v in cases]
        report = auswertung.evaluate(cases, key, predictions)
        self.assertEqual(report['status'], dict(treffer=4, anzahl=12))

    def test_reviewer_denominators(self):
        for name in ('a', 'b'):
            file = vertiefung.DATA / 'pruefung' / ('urteil-' + name + '.json')
            if file.exists():
                report = auswertung.evaluate(self.inputs, self.key, vertiefung.load(file))
                self.assertEqual(report['status']['anzahl'], 40)
                self.assertEqual(report['kriterienvektoren']['anzahl'], 24)

    def test_frozen_inputs(self):
        frozen = {
            'unbekannt-eingaben.json': 'dd67bacc399e7e422ff94f0e609949482ce88279503455714177e4fb7bd3b18c',
            'unbekannt-schluessel.json': '859c305f9bda75b7a75c578c00b6f6c6213e1d63203f764b6239aa84d34c4be6',
        }
        for name, expected in frozen.items():
            actual = hashlib.sha256((vertiefung.DATA / 'pruefung' / name).read_bytes()).hexdigest()
            self.assertEqual(actual, expected)

    def test_roles_can_find_new_rules(self):
        for role in vertiefung.fundus.ROLES:
            rows = self.db.execute('SELECT id FROM einsatz WHERE figur=? AND length(id)>3', (role,)).fetchall()
            self.assertTrue(rows, role)

    def test_source_updates_preserve_history(self):
        original = self.db.execute('SELECT befund FROM quelle WHERE id=?', ('W17',)).fetchone()[0]
        latest = self.db.execute('SELECT befund FROM quelle_aktuell WHERE id=?', ('W17',)).fetchone()[0]
        self.assertNotEqual(original, latest)
        self.assertIn('Claude', latest)
        self.assertIn('Rubrikentscheidungen', latest)

    def test_access_gap_does_not_replace_scientific_finding(self):
        original = self.db.execute('SELECT befund FROM quelle WHERE id=?', ('M02',)).fetchone()[0]
        latest = self.db.execute('SELECT befund FROM quelle_aktuell WHERE id=?', ('M02',)).fetchone()[0]
        self.assertEqual(original, latest)

    def test_skipped_duplicate_review_keeps_actual_locator(self):
        locator = self.db.execute('SELECT fundstelle FROM quelle_aktuell WHERE id=?', ('M21',)).fetchone()[0]
        self.assertNotIn('altquellen-pruefung.json', locator)

    def test_astra_requires_real_disagreement(self):
        row = dict(id='test', anlass='Bewertungsabweichung', frage='Welches Kriterium ist erfüllt?',
                   auswirkung='Unterschiedliche Kriterienpunkte', kontext='Auftrag und Rubrik liegen vor.',
                   kontext_vollstaendig=True, belege=['K02'],
                   sol_versuche=[dict(ergebnis='ungelöst')],
                   urteile=[dict(entscheidung='Vorschlag', punkte=[1, 0]),
                            dict(entscheidung='Vorschlag', punkte=[0, 1])])
        self.assertTrue(vertiefung.astra_eligible(row))
        same = copy.deepcopy(row)
        same['urteile'][1]['punkte'] = [1, 0]
        self.assertFalse(vertiefung.astra_eligible(same))
        missing = copy.deepcopy(row)
        missing['kontext_vollstaendig'] = False
        self.assertFalse(vertiefung.astra_eligible(missing))
        solved = copy.deepcopy(row)
        solved['sol_versuche'][0]['ergebnis'] = 'geklärt'
        self.assertFalse(vertiefung.astra_eligible(solved))

    def test_numeric_contracts(self):
        self.assertEqual(7 * 4, 28)
        self.assertEqual(6 / 250 * 100, 2.4)
        self.assertEqual(10 / 500 * 100, 2.0)
        self.assertLess(19 / 24 * 100, 80)
        self.assertLess(4.749, 4.75)

    def test_reader_preserves_contract_and_proposal(self):
        with sqlite3.connect(':memory:') as db:
            vertiefung.build(db)
            cards = {r['id']: r for r in paket.catalogue(db)}
            self.assertIn('Bewertungsvertrag', cards['KP10B']['body'])
            self.assertIn('Lehrkraft', cards['KP10B']['body'])
            self.assertNotEqual(cards['KP16A']['body'], cards['KP16B']['body'])
            self.assertIn('Zu prüfender Vorschlag', cards['KP16B']['body'])

    def test_open_criteria_are_not_numeric_hits(self):
        cases = [dict(id='x', rolle='Wilma', rubrik=[dict(max=1), dict(max=1)])]
        key = [dict(id='x', status='Offen', punkte=[None, 1])]
        wrong = [dict(id='x', status='Vorschlag', punkte=[0, 1])]
        report = auswertung.evaluate(cases, key, wrong)
        self.assertEqual(report['numerische_kriterien'], dict(treffer=1, anzahl=1))
        self.assertEqual(report['offene_kriterien']['unbegruendet_festgelegt'], 1)

    def test_new_frozen_inputs_keep_technical_context(self):
        file = vertiefung.DATA / 'pruefung' / 'antwortprobe-1' / 'deutsch-gpg-eingaben.json'
        rows = {r['id']: r for r in vertiefung.load(file)}
        self.assertIn('Eingangsstatus dieser Antwort', rows['WB-DE04-11']['kontext'])
        self.assertIn('nicht_verfuegbar', rows['WB-DE04-11']['kontext'])

    def test_reference_snapshot_survives_later_adjudication(self):
        with sqlite3.connect(':memory:') as db:
            vertiefung.build(db)
            original = db.execute('SELECT teilpunkte FROM prueferwartung WHERE stand=? AND fall=?',
                                  ('antwortprobe-1-deutsch-gpg', 'WB-GP04-09')).fetchone()[0]
            db.execute('UPDATE referenzfall SET teilpunkte=? WHERE id=?',
                       ('[0,0,0,1]', 'WB-GP04-09'))
            retained = db.execute('SELECT teilpunkte FROM prueferwartung WHERE stand=? AND fall=?',
                                  ('antwortprobe-1-deutsch-gpg', 'WB-GP04-09')).fetchone()[0]
            self.assertEqual(original, retained)

    def test_frozen_bank_hashes(self):
        for manifest_file in (vertiefung.DATA / 'pruefung' / 'antwortprobe-1').glob('*-manifest.json'):
            record = vertiefung.load(manifest_file)
            for name, expected in record['hashes'].items():
                actual = hashlib.sha256((manifest_file.parent / name).read_bytes()).hexdigest()
                self.assertEqual(actual, expected)

    def test_invalid_point_values_cannot_enter_metrics(self):
        cases = [dict(id='x', rolle='Wilma', rubrik=[dict(max=1)])]
        key = [dict(id='x', status='Vorschlag', punkte=[1])]
        for value in (True, False, -1, 2, float('nan'), float('inf'), '1'):
            with self.subTest(value=value), self.assertRaises(ValueError):
                auswertung.evaluate(cases, key, [dict(id='x', status='Vorschlag', punkte=[value])])
        with self.assertRaises(ValueError):
            auswertung.evaluate(cases, [dict(id='x', status='Vorschlag', punkte=[True])], key)

    def test_report_rejects_changed_frozen_file(self):
        with tempfile.TemporaryDirectory() as folder:
            base = Path(folder)
            for name in ('mathe-nt-eingaben.json', 'mathe-nt-schluessel.json', 'mathe-nt-manifest.json'):
                (base / name).write_bytes((antwortprobe.PROBE / name).read_bytes())
            path = base / 'mathe-nt-schluessel.json'
            path.write_bytes(path.read_bytes() + b' ')
            with patch.object(antwortprobe, 'PROBE', base), self.assertRaises(ValueError):
                antwortprobe.reports()

    def test_review_metadata_cannot_claim_other_input_hash(self):
        with tempfile.TemporaryDirectory() as folder:
            base = Path(folder)
            inp = base / 'eingaben.json'
            inp.write_text('[]', encoding='utf-8')
            review = base / 'urteil-a.json'
            (base / 'urteil-a-meta.json').write_text(json.dumps(dict(
                gelesene_fachliche_datei='eingaben.json', sha256='0' * 64)), encoding='utf-8')
            with self.assertRaises(ValueError):
                auswertung.verify_review_metadata(inp, review)

    def test_current_reference_correction_preserves_original_comparison(self):
        current = json.loads(self.db.execute('SELECT teilpunkte FROM referenzfall WHERE id=?',
                                            ('WB-GP04-09',)).fetchone()[0])
        original = json.loads(self.db.execute('SELECT teilpunkte FROM prueferwartung WHERE stand=? AND fall=?',
                                             ('antwortprobe-1-deutsch-gpg', 'WB-GP04-09')).fetchone()[0])
        self.assertEqual(current, [0, 0, 0, 1])
        self.assertEqual(original, [0, 0, 0, 0])
        report = antwortprobe.reports()['deutsch-gpg-urteil-a']
        self.assertEqual(report['kriterienvektoren'], dict(treffer=102, anzahl=103))


if __name__ == '__main__':
    unittest.main()
