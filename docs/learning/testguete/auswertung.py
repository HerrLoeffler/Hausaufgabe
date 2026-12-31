"""Vergleicht synthetische Fachurteile mit einem vorab festgehaltenen Referenzentwurf."""
import json
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent / 'vertiefung' / 'pruefung'


def index(rows):
    result = {r['id']: r for r in rows}
    if len(result) != len(rows):
        raise ValueError('Doppelte Fall-ID')
    return result


def evaluate(inputs, references, predictions):
    cases, key, actual = map(index, (inputs, references, predictions))
    if set(cases) != set(key) or not set(actual) <= set(key):
        raise ValueError('Unpassende Fallmengen')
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
    inputs = read('unbekannt-eingaben.json')
    key = read('unbekannt-schluessel.json')
    results = {}
    for name in ('a', 'b'):
        file = ROOT / ('urteil-' + name + '.json')
        if file.exists():
            results[name] = evaluate(inputs, key, read(file.name))
    print(json.dumps(results, ensure_ascii=False, indent=2))


if __name__ == '__main__':
    main()
