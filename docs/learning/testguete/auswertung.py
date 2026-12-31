"""Vergleicht synthetische Fachurteile mit einem vorab festgehaltenen Referenzentwurf."""
import json
import hashlib
import math
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent / 'vertiefung' / 'pruefung'
DECISIONS = ('Beibehalten', 'Ändern', 'Kontext fehlt', 'Vorschlag', 'Offen')
ORIGINAL_HASHES = {
    'unbekannt-eingaben.json': 'dd67bacc399e7e422ff94f0e609949482ce88279503455714177e4fb7bd3b18c',
    'unbekannt-schluessel.json': '859c305f9bda75b7a75c578c00b6f6c6213e1d63203f764b6239aa84d34c4be6',
}


def frozen_pair(input_file, key_file, manifest_file=None):
    """Prüft die eingefrorenen Bytes vor jeder Auswertung und jedem Datenimport."""
    expected = (json.loads(manifest_file.read_text(encoding='utf-8'))['hashes']
                if manifest_file is not None else ORIGINAL_HASHES)
    if set(expected) != {input_file.name, key_file.name}:
        raise ValueError('Unpassende Dateien im Prüfmanifest')
    result = []
    for file in (input_file, key_file):
        data = file.read_bytes()
        if hashlib.sha256(data).hexdigest() != expected[file.name]:
            raise ValueError('Eingefrorene Datei verändert ' + file.name)
        result.append(json.loads(data))
    return tuple(result)


def verify_review_metadata(input_file, review_file):
    """Prüft die deklarierte Dateibindung, keine Behauptung über Modell oder Leseverhalten."""
    meta = json.loads(review_file.with_name(review_file.stem + '-meta.json').read_text(encoding='utf-8'))
    records = meta.get('gelesene_fachliche_dateien')
    if records is None:
        records = [dict(pfad=meta.get('gelesene_fachliche_datei', meta.get('fachliche_datei', '')),
                        sha256=meta.get('eingabe_sha256', meta.get('sha256')))]
    matches = [r for r in records if Path(r.get('pfad', '')).name == input_file.name]
    actual = hashlib.sha256(input_file.read_bytes()).hexdigest()
    if len(matches) != 1 or matches[0].get('sha256') != actual:
        raise ValueError('Unpassende deklarierte Eingabebindung ' + review_file.name)


def validate_vector(case, row):
    case_id = case['id']
    points, rubric = row.get('punkte', []), case.get('rubrik', [])
    if row.get('status') not in DECISIONS:
        raise ValueError('Ungültiger Urteilsstatus ' + case_id)
    if not isinstance(points, list) or len(points) != len(rubric):
        raise ValueError('Unpassende Vektorlänge ' + case_id)
    for point, criterion in zip(points, rubric):
        maximum = criterion.get('max')
        if (isinstance(maximum, bool) or not isinstance(maximum, (int, float)) or
                not math.isfinite(maximum) or maximum < 0):
            raise ValueError('Ungültiger Punktehöchstwert ' + case_id)
        if point is not None and (isinstance(point, bool) or not isinstance(point, (int, float)) or
                not math.isfinite(point) or not 0 <= point <= maximum):
            raise ValueError('Ungültiger Kriterienpunkt ' + case_id)
    if None in points and row['status'] != 'Offen':
        raise ValueError('Offene Punkte ohne offenen Zustand ' + case_id)


def index(rows):
    result = {r['id']: r for r in rows}
    if len(result) != len(rows):
        raise ValueError('Doppelte Fall-ID')
    return result


def evaluate(inputs, references, predictions):
    cases, key, actual = map(index, (inputs, references, predictions))
    if set(cases) != set(key) or not set(actual) <= set(key):
        raise ValueError('Unpassende Fallmengen')
    for case_id, ref in key.items():
        validate_vector(cases[case_id], ref)
        if case_id in actual:
            validate_vector(cases[case_id], actual[case_id])
    status_hits = 0
    vector_hits = 0
    equal_sum_wrong_vector = 0
    vector_count = 0
    criterion_hits = 0
    criterion_count = 0
    numeric_criterion_hits = 0
    numeric_criterion_count = 0
    expected_open = 0
    observed_open = 0
    correctly_open = 0
    unjustified_fixed = 0
    judged_points = 0
    absolute_deviation = 0
    signed_deviation = 0
    confusion = Counter()
    differences = []
    for case_id, ref in key.items():
        result = actual.get(case_id)
        role = cases[case_id]['rolle']
        if result is None:
            confusion[(role, ref['status'], 'nicht abgegeben')] += 1
            differences.append(dict(id=case_id, grund='Urteil fehlt'))
            if cases[case_id].get('rubrik'):
                vector_count += 1
                criterion_count += len(ref['punkte'])
                numeric_criterion_count += sum(p is not None for p in ref['punkte'])
                expected_open += ref['punkte'].count(None)
            continue
        confusion[(role, ref['status'], result['status'])] += 1
        status_hits += ref['status'] == result['status']
        if result['status'] != ref['status'] or result.get('punkte', []) != ref['punkte']:
            differences.append(dict(id=case_id, referenz=ref, urteil=result))
        if not cases[case_id].get('rubrik'):
            if result.get('punkte', []):
                raise ValueError('Unerwartete Punkte ' + case_id)
            continue
        expected, observed = ref['punkte'], result.get('punkte', [])
        vector_count += 1
        criterion_count += len(expected)
        if len(expected) != len(observed):
            raise ValueError('Unpassende Vektorlänge ' + case_id)
        vector_hits += expected == observed
        criterion_hits += sum(e == o for e, o in zip(expected, observed))
        for expected_point, observed_point in zip(expected, observed):
            if expected_point is None:
                expected_open += 1
                correctly_open += observed_point is None
                unjustified_fixed += observed_point is not None
            else:
                numeric_criterion_count += 1
                numeric_criterion_hits += expected_point == observed_point
            observed_open += observed_point is None
        if None not in expected and None not in observed:
            judged_points += 1
            error = sum(observed) - sum(expected)
            absolute_deviation += abs(error)
            signed_deviation += error
            equal_sum_wrong_vector += error == 0 and expected != observed
    return dict(
        status=dict(treffer=status_hits, anzahl=len(key)),
        kriterienvektoren=dict(treffer=vector_hits, anzahl=vector_count),
        einzelkriterien=dict(treffer=criterion_hits, anzahl=criterion_count),
        numerische_kriterien=dict(treffer=numeric_criterion_hits, anzahl=numeric_criterion_count),
        offene_kriterien=dict(referenz_offen=expected_open, urteil_offen=observed_open,
                              passend_offen=correctly_open, unbegruendet_festgelegt=unjustified_fixed),
        gesamtpunkte=dict(numerisch_beurteilt=judged_points,
                          mittlere_absolute_abweichung=absolute_deviation / judged_points if judged_points else None,
                          mittlere_gerichtete_abweichung=signed_deviation / judged_points if judged_points else None,
                          gleiche_summe_falscher_vektor=equal_sum_wrong_vector),
        verwechslungen=[dict(rolle=r, referenz=e, urteil=o, anzahl=n)
                       for (r, e, o), n in sorted(confusion.items())],
        abweichungen=differences,
        grenze='Synthetische neue Einzelbeispiele mit verwandten Aufgabenfamilien und Referenzentwurf des Fachchats. Keine Produkt- oder Schulgenauigkeit.')


def main():
    def read(name):
        return json.loads((ROOT / name).read_text(encoding='utf-8'))
    inputs, key = frozen_pair(ROOT / 'unbekannt-eingaben.json', ROOT / 'unbekannt-schluessel.json')
    results = {}
    for name in ('a', 'b'):
        file = ROOT / ('urteil-' + name + '.json')
        if file.exists():
            verify_review_metadata(ROOT / 'unbekannt-eingaben.json', file)
            results[name] = evaluate(inputs, key, read(file.name))
    print(json.dumps(results, ensure_ascii=False, indent=2))


if __name__ == '__main__':
    main()
