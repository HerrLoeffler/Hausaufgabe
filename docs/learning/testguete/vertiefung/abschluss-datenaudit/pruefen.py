"""Unabhängige Bestandskontrolle; Originale nur lesen, Fehlerszenarien in tmp."""
import copy
import hashlib
import json
import math
import pathlib
import shutil
import sqlite3
import sys
import tempfile
from datetime import datetime, timezone

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parents[1]
PROBE = ROOT / 'vertiefung/pruefung/antwortprobe-1'
sys.path.insert(0, str(ROOT))
import antwortprobe
import auswertung
import vertiefung


def read(path):
    return json.loads(path.read_text(encoding='utf-8'))


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def by_id(rows):
    result = {r['id']: r for r in rows}
    assert len(result) == len(rows)
    return result


def valid(row, case):
    points = row['punkte']
    assert row['status'] in {'Vorschlag', 'Offen'}
    assert len(points) == len(case['rubrik'])
    assert all(v is None or (type(v) in (int, float) and math.isfinite(v)
               and 0 <= v <= c['max']) for v, c in zip(points, case['rubrik']))
    assert (row['status'] == 'Offen') == (None in points)


def own_comparison(inputs, reference, judgments):
    # Counting by criterion coordinate, separately from the implementation.
    cases, key, got = map(by_id, (inputs, reference, judgments))
    assert set(cases) == set(key) == set(got)
    for ident in key:
        valid(key[ident], cases[ident])
        valid(got[ident], cases[ident])
    coordinates = [(ident, n) for ident, case in cases.items()
                   for n in range(len(case['rubrik']))]
    numeric = [(i, n) for i, n in coordinates if key[i]['punkte'][n] is not None]
    opened = [(i, n) for i, n in coordinates if key[i]['punkte'][n] is None]
    return {
        'antworten': len(cases),
        'status_treffer': sum(key[i]['status'] == got[i]['status'] for i in cases),
        'vektor_treffer': sum(key[i]['punkte'] == got[i]['punkte'] for i in cases),
        'kriterien': len(coordinates),
        'kriterien_treffer': sum(key[i]['punkte'][n] == got[i]['punkte'][n] for i, n in coordinates),
        'numerische_kriterien': len(numeric),
        'numerische_treffer': sum(key[i]['punkte'][n] == got[i]['punkte'][n] for i, n in numeric),
        'offene_kriterien': len(opened),
        'offen_erhalten': sum(got[i]['punkte'][n] is None for i, n in opened),
        'abweichende_ids': [i for i in sorted(cases) if
                           (key[i]['status'], key[i]['punkte']) != (got[i]['status'], got[i]['punkte'])],
    }


def attempt(call):
    try:
        value = call()
        return {'abgewiesen': False, 'ausgabe': value}
    except Exception as error:
        return {'abgewiesen': True, 'fehlerklasse': type(error).__name__, 'fehler': str(error)}


def run():
    result = {'task': 'GC-PEDAGOGY-KB-01',
              'zeit_utc': datetime.now(timezone.utc).isoformat(),
              'requested': 'gpt-6.1-sol/high', 'actual': 'unknown',
              'methode': 'Direkte vollständige JSON-Zählung und SQLite-Rückvergleich; Grenzproben nur in temporären Kopien.',
              'code_sha256': {name: sha(ROOT / name) for name in
                              ('vertiefung.py', 'auswertung.py', 'antwortprobe.py')},
              'dateien_sha256': {}, 'bereiche': {}, 'technische_faelle': [],
              'aktuelle_referenzabweichungen': [], 'db_referenzabweichungen': [], 'grenzproben': {}}
    with sqlite3.connect(':memory:') as db:
        vertiefung.build(db)
        assert db.execute('PRAGMA integrity_check').fetchone()[0] == 'ok'
        assert db.execute('PRAGMA foreign_key_check').fetchall() == []
        for area in ('deutsch-gpg', 'englisch-wib', 'mathe-nt'):
            input_path = PROBE / (area + '-eingaben.json')
            key_path = PROBE / (area + '-schluessel.json')
            inputs, keys = read(input_path), read(key_path)
            cases, refs = by_id(inputs), by_id(keys)
            manifest = read(PROBE / (area + '-manifest.json'))
            assert manifest['antworten'] == len(inputs)
            assert set(manifest['familien']) == {c['familie'] for c in inputs}
            assert manifest['kriterien'] == sum(len(c['rubrik']) for c in inputs)
            for name, digest in manifest['hashes'].items():
                assert sha(PROBE / name) == digest, name
            data = {'familien': len(set(c['familie'] for c in inputs)), 'pruefer': {}}
            current_groups = read(ROOT / ('vertiefung/antwortbank-' + area + '/familien.json'))
            current = {a['id']: a for group in current_groups for a in group['antworten']}
            assert set(current) == set(cases)
            for group in current_groups:
                stored_group = db.execute('SELECT daten FROM antwortfamilie WHERE id=?', (group['id'],)).fetchone()
                assert json.loads(stored_group[0]) == {k: v for k, v in group.items() if k != 'antworten'}
            for case in inputs:
                ident = case['id']
                assert case['antwort'] == current[ident]['antwort'], ident
                if current[ident]['erwarteter_kriterienvektor'] != refs[ident]['punkte']:
                    result['aktuelle_referenzabweichungen'].append({
                        'id': ident, 'eingefroren': refs[ident]['punkte'],
                        'aktuell': current[ident]['erwarteter_kriterienvektor']})
                frozen_db = db.execute('SELECT teilpunkte,daten FROM prueferwartung WHERE stand=? AND fall=?',
                    ('antwortprobe-1-' + area, ident)).fetchone()
                assert json.loads(frozen_db[0]) == refs[ident]['punkte']
                assert json.loads(frozen_db[1]) == refs[ident]
                current_vector = json.loads(db.execute('SELECT teilpunkte FROM referenzfall WHERE id=?', (ident,)).fetchone()[0])
                if current_vector != refs[ident]['punkte']:
                    result['db_referenzabweichungen'].append({'id': ident,
                        'eingefroren': refs[ident]['punkte'], 'aktuell': current_vector})
                if None in refs[ident]['punkte']:
                    row = db.execute('SELECT teilpunkte,daten FROM referenzfall WHERE id=?', (ident,)).fetchone()
                    assert json.loads(row[0]) == refs[ident]['punkte']
                    assert json.loads(row[1])['variante'] == current[ident]
                    result['technische_faelle'].append({'id': ident, 'punkte': refs[ident]['punkte'],
                        'antwort': case['antwort'], 'eingangsstatus': current[ident].get('eingangsstatus'),
                        'eingabekontext': case['kontext']})
            for reviewer in ('a', 'b'):
                name = area + '-urteil-' + reviewer
                judgments = read(PROBE / (name + '.json'))
                metadata = json.dumps(read(PROBE / (name + '-meta.json')))
                assert sha(input_path) in metadata
                comparison = own_comparison(inputs, keys, judgments)
                generated = auswertung.evaluate(inputs, keys, judgments)
                assert comparison['status_treffer'] == generated['status']['treffer']
                assert comparison['vektor_treffer'] == generated['kriterienvektoren']['treffer']
                assert comparison['kriterien'] == generated['einzelkriterien']['anzahl']
                assert comparison['kriterien_treffer'] == generated['einzelkriterien']['treffer']
                assert comparison['numerische_kriterien'] == generated['numerische_kriterien']['anzahl']
                assert comparison['numerische_treffer'] == generated['numerische_kriterien']['treffer']
                assert comparison['offen_erhalten'] == generated['offene_kriterien']['passend_offen']
                assert db.execute('SELECT count(*) FROM gegenpruefung WHERE durchgang=?', (name,)).fetchone()[0] == len(inputs)
                data['pruefer'][reviewer] = comparison
            result['bereiche'][area] = data
        for path in sorted(PROBE.iterdir()):
            if path.is_file():
                result['dateien_sha256'][path.name] = sha(path)
                stored = db.execute('SELECT sha256,inhalt FROM artefakt WHERE pfad=?',
                                    (str(path.relative_to(ROOT)),)).fetchone()
                assert stored[0] == sha(path) and stored[1] == path.read_text(encoding='utf-8')

    # Use a real submitted row with a known one-point criterion. Invalid values
    # must not silently become score agreements or nonfinite output metrics.
    inputs = read(PROBE / 'mathe-nt-eingaben.json')
    refs = read(PROBE / 'mathe-nt-schluessel.json')
    ref = next(r for r in refs if 1 in r['punkte'])
    case = next(r for r in inputs if r['id'] == ref['id'])
    coordinate = ref['punkte'].index(1)
    for label, bad_value in [('bool', True), ('negativ', -1), ('obergrenze', 2), ('nan', float('nan'))]:
        predicted = copy.deepcopy(ref)
        predicted['punkte'][coordinate] = bad_value
        result['grenzproben'][label] = attempt(lambda: auswertung.evaluate([case], [ref], [predicted]))
    predicted = copy.deepcopy(ref)
    predicted['status'] = 'nicht_definierter_Status'
    result['grenzproben']['status'] = attempt(lambda: auswertung.evaluate([case], [ref], [predicted]))
    omitted = auswertung.evaluate(inputs, refs, [])
    assert omitted['status']['anzahl'] == len(inputs)
    assert omitted['einzelkriterien']['anzahl'] == sum(len(c['rubrik']) for c in inputs)
    assert omitted['numerische_kriterien']['anzahl'] == sum(v is not None for r in refs for v in r['punkte'])
    assert omitted['offene_kriterien']['referenz_offen'] == sum(v is None for r in refs for v in r['punkte'])
    result['fehlende_urteile_behalten_nenner'] = omitted
    # Change only a temporary historical key, never the originals.
    with tempfile.TemporaryDirectory(prefix='testguete-datenaudit-') as td:
        tmp = pathlib.Path(td) / 'probe'
        shutil.copytree(PROBE, tmp)
        changed = read(tmp / 'mathe-nt-schluessel.json')
        changed[0]['punkte'][0] = 1 - changed[0]['punkte'][0]
        (tmp / 'mathe-nt-schluessel.json').write_text(json.dumps(changed), encoding='utf-8')
        original_probe = antwortprobe.PROBE
        try:
            antwortprobe.PROBE = tmp
            result['grenzproben']['manifesttreue_bericht'] = attempt(lambda: len(antwortprobe.reports()))
        finally:
            antwortprobe.PROBE = original_probe
    with tempfile.TemporaryDirectory(prefix='testguete-metaaudit-') as td:
        tmp = pathlib.Path(td) / 'probe'
        shutil.copytree(PROBE, tmp)
        file = tmp / 'mathe-nt-urteil-a-meta.json'
        metadata = read(file)
        metadata['gelesene_fachliche_dateien'][0]['sha256'] = '0' * 64
        file.write_text(json.dumps(metadata), encoding='utf-8')
        original_probe = antwortprobe.PROBE
        try:
            antwortprobe.PROBE = tmp
            result['grenzproben']['deklarierter_eingabehash_bericht'] = attempt(lambda: len(antwortprobe.reports()))
        finally:
            antwortprobe.PROBE = original_probe
    # Import uses the same original data but resolves relative provenance paths
    # against a temporary root. No repository sources are changed.
    original_root, original_data = vertiefung.ROOT, vertiefung.DATA
    for scenario in ('historischer_schluessel', 'bereichsfremde_urteils_id', 'bool_im_urteil', 'meta_eingabehash', 'bool_rubrikmaximum'):
        with tempfile.TemporaryDirectory(prefix='testguete-importaudit-') as td:
            root = pathlib.Path(td) / 'testguete'
            data = root / 'vertiefung'
            shutil.copytree(original_data, data)
            trial = data / 'pruefung/antwortprobe-1'
            if scenario == 'bool_rubrikmaximum':
                file = data / 'antwortbank-mathe-nt/familien.json'
                rows = read(file)
                rows[0]['rubrik'][0]['max_punkte'] = True
            elif scenario == 'historischer_schluessel':
                file = trial / 'mathe-nt-schluessel.json'
                rows = read(file)
                rows[0]['punkte'][0] = 1 - rows[0]['punkte'][0]
            elif scenario == 'meta_eingabehash':
                file = trial / 'mathe-nt-urteil-a-meta.json'
                rows = read(file)
                rows['gelesene_fachliche_dateien'][0]['sha256'] = '0' * 64
            else:
                file = trial / 'mathe-nt-urteil-a.json'
                rows = read(file)
                if scenario == 'bereichsfremde_urteils_id':
                    rows[0].update(id='WB-DE04-11', punkte=[None, None, None], status='Offen')
                else:
                    rows[0]['punkte'][0] = True
            file.write_text(json.dumps(rows, ensure_ascii=False), encoding='utf-8')
            try:
                vertiefung.ROOT, vertiefung.DATA = root, data
                def import_trial():
                    with sqlite3.connect(':memory:') as db:
                        vertiefung.build(db)
                        return 'Import akzeptiert'
                result['grenzproben']['db_' + scenario] = attempt(import_trial)
            finally:
                vertiefung.ROOT, vertiefung.DATA = original_root, original_data
    assert result['code_sha256'] == {name: sha(ROOT / name) for name in result['code_sha256']}, 'Code während Prüfung verändert'
    result['grenze'] = ('Vollständiger technischer Datenvergleich, keine erneute Fachbewertung aller Antworten; '
                        'keine unabhängige Lehrkraftabnahme, Produktmetrik oder Freigabe. '
                        'Reviewer-Metaangaben sind Selbstauskunft; Runtime und Ausschluss jedes fremden Kontexts nicht unabhängig beobachtet.')
    return result


if __name__ == '__main__':
    record = run()
    # Nonfinite diagnostic values are spelled as strings to keep the evidence JSON valid.
    def finite(value):
        if isinstance(value, float) and not math.isfinite(value):
            return repr(value)
        if isinstance(value, dict):
            return {k: finite(v) for k, v in value.items()}
        if isinstance(value, list):
            return [finite(v) for v in value]
        return value
    target = HERE / 'pruefbeleg.json'
    target.write_text(json.dumps(finite(record), ensure_ascii=False, indent=2, allow_nan=False) + '\n', encoding='utf-8')
    print(target)
