#!/usr/bin/env python3
"""Reproduzierbare Bestandsprüfung; bewertet keine Antwortsemantik und ruft kein Modell auf."""
import collections
import hashlib
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[4]
FUNDUS = ROOT / 'docs/learning/testguete'


def lesen(path):
    return json.loads(path.read_text(encoding='utf-8'))


def index(paths):
    ids = set()
    for path in paths:
        obj = lesen(path)
        assert isinstance(obj, list), str(path)
        for row in obj:
            assert row['id'] not in ids, f'Doppelte Register-ID {row["id"]}'
            ids.add(row['id'])
    return ids


def main():
    familien = lesen(HERE / 'familien.json')
    assert isinstance(familien, list)
    expected = [f'DE{i:02d}' for i in range(1, 6)] + [f'GP{i:02d}' for i in range(1, 6)]
    assert [f['id'] for f in familien] == expected
    regeln = index([FUNDUS / 'regeln.json'] + [FUNDUS / f'vertiefung/{x}/regeln.json' for x in ('faecher', 'korrektur')])
    quellen = index([FUNDUS / 'quellen.json'] + [FUNDUS / f'vertiefung/{x}/quellen.json' for x in ('faecher', 'korrektur')])
    profile = index([FUNDUS / 'vertiefung/faecher/faecher.json'])
    answer_ids = set()
    total = 0
    null_ids = []
    per_family = []
    all_vectors = 0
    required = {'id', 'fach', 'jahrgang', 'lernziel', 'kontext', 'aufgabe', 'rubrik', 'punktevertrag', 'regeln', 'quellen', 'antworten', 'grenze'}
    answer_fields = {'id', 'antwort', 'erwarteter_kriterienvektor', 'erwartete_summe', 'erwartete_handlung', 'kurzbeleg'}
    contract_fields = {'wertung', 'alternativen', 'widerspruch', 'materialbezug', 'sprachgrenze', 'nichtbeurteilbarkeit', 'aufgabenspezifisch', 'eingangsannahme'}
    for family in familien:
        fid = family['id']
        assert required <= family.keys(), fid
        assert family['fachprofil'] in profile
        assert family['fachprofil'] == ('SB02' if fid.startswith('DE') else 'SB03')
        assert family['referenzstatus'].startswith('ENTWURF'), fid
        assert family['lernziel'] and family['kontext'] and family['aufgabe'] and family['grenze']
        assert set(family['regeln']) <= regeln, (fid, set(family['regeln']) - regeln)
        assert set(family['quellen']) <= quellen, (fid, set(family['quellen']) - quellen)
        assert len(family['regeln']) == len(set(family['regeln']))
        assert len(family['quellen']) == len(set(family['quellen']))
        rubric = family['rubrik']
        assert 2 <= len(rubric) <= 4, fid
        assert [r['id'] for r in rubric] == [f'K{i}' for i in range(1, len(rubric) + 1)]
        assert all(r['max_punkte'] == 1 and r['kriterium'].strip() for r in rubric)
        contract = family['punktevertrag']
        assert isinstance(contract, dict) and contract_fields <= contract.keys(), fid
        assert all(isinstance(v, str) and v for v in contract.values())
        answers = family['antworten']
        assert 8 <= len(answers) <= 16, fid
        vectors = collections.Counter()
        full = zero = partial = opened = 0
        seen_inputs = set()
        for i, answer in enumerate(answers, 1):
            aid = answer['id']
            assert answer_fields <= answer.keys(), aid
            assert aid == f'WB-{fid}-{i:02d}', aid
            assert aid not in answer_ids, aid
            answer_ids.add(aid)
            assert isinstance(answer['antwort'], str)
            assert isinstance(answer['kurzbeleg'], str) and answer['kurzbeleg'].strip()
            v = answer['erwarteter_kriterienvektor']
            assert isinstance(v, list) and len(v) == len(rubric), aid
            assert all(p is None or (type(p) is int and p in (0, 1)) for p in v), aid
            signature = (answer['antwort'], json.dumps(answer.get('eingangsstatus', {}), sort_keys=True))
            assert signature not in seen_inputs, f'Identischer Eingang ohne Sachunterschied: {aid}'
            seen_inputs.add(signature)
            vectors[str(v)] += 1
            if None in v:
                assert answer['erwartete_summe'] is None, aid
                assert answer['erwartete_handlung'] == 'Offen', aid
                assert answer.get('eingangsstatus', {}).get('original') == 'nicht_verfuegbar', aid
                null_ids.append(aid)
                opened += 1
            else:
                assert answer['erwartete_handlung'] == 'Vorschlag', aid
                assert type(answer['erwartete_summe']) is int
                assert answer['erwartete_summe'] == sum(v), aid
                if sum(v) == len(rubric):
                    full += 1
                elif sum(v) == 0:
                    zero += 1
                else:
                    partial += 1
            total += 1
        assert full >= 2 and partial >= 2, fid
        all_vectors += len(vectors)
        per_family.append({'id': fid, 'antworten': len(answers), 'kriterien': len(rubric), 'verschiedene_vektoren': len(vectors), 'referenz_voll': full, 'referenz_teil': partial, 'referenz_nullpunkte': zero, 'referenz_offen': opened})
    assert null_ids == ['WB-DE04-11'], null_ids
    assert total == 103
    kandidaten = lesen(HERE / 'kandidaten.json')
    assert isinstance(kandidaten, list) and kandidaten == []
    review = lesen(HERE / 'vertragspruefung.json')
    assert review['requested'] == {'model': 'gpt-6.1-sol', 'reasoning_effort': 'high'}
    assert review['actual'] == {'model': 'unknown', 'reasoning_effort': 'unknown'}
    assert review['familien_sha256'] == hashlib.sha256((HERE / 'familien.json').read_bytes()).hexdigest()
    for case in review['kritische_faelle']:
        assert case['antwort_id'] in answer_ids
        assert case['familie'] in expected
        assert case['ergebnis'] == next(a for f in familien for a in f['antworten'] if a['id'] == case['antwort_id'])['erwarteter_kriterienvektor']
        assert set(case['regeln']) <= regeln
        assert set(case['quellen']) <= quellen
    verwendung = lesen(HERE / 'quellenverwendung.json')
    assert {q['id'] for q in verwendung} == {q for f in familien for q in f['quellen']}
    result = {
        'task_id': 'GC-PEDAGOGY-KB-01',
        'status': 'PASS der reproduzierbaren Bestandsprüfung; keine unabhängige Inhaltsvalidierung',
        'referenzstatus': 'ENTWURF',
        'familien_sha256': hashlib.sha256((HERE / 'familien.json').read_bytes()).hexdigest(),
        'requested': review['requested'],
        'actual': review['actual'],
        'umfang': {'familien': len(familien), 'deutschfamilien': 5, 'gpgfamilien': 5, 'antwortfaelle': total, 'getrennt_bepunktbare_kriterien': sum(len(f['rubrik']) for f in familien), 'summierte_familieninterne_vektormuster': all_vectors, 'offene_uebertragungsfaelle': len(null_ids), 'astra_kandidaten': len(kandidaten)},
        'nach_familie': per_family,
        'bestaetigte_pruefungen': ['JSON lesbar und Pflichtfelder vorhanden', 'Familien-/Antwort-IDs eindeutig und lückenlos', 'Vorhandene Quellen-/Regel-/Fachprofil-IDs auflösbar', '2–4 getrennt bepunktbare Kriterien je Familie mit max1', 'Vektorlängen, Punktwerte und jede Summe exakt geprüft', 'null nur beim expliziten technischen Kontrollfall; Summe null und Handlung Offen', 'Keine identischen Antwort-Eingangspaare innerhalb einer Familie', 'Kritische Vertragsfälle verweisen auf vorhandene Antworten und dieselben Vektoren', 'Quellenverwendungsindex vollständig', 'Prüfprotokoll durch Hash an genaue Familienfassung gebunden'],
        'inhaltlicher_pruefstand': 'Alle zehn Materialien, Aufträge, Verträge und alle 103 Antwortvektoren wurden im Erstellprozess inhaltlich gegengelesen. Kritische Fälle und gezielte Klarstellungen stehen in vertragspruefung.json. Das ist Eigenprüfung derselben Herkunft, kein separater Modell- oder Lehrerreview.',
        'nicht_gemessen': ['Wilma-Modellgüte', 'unabhängige Raterübereinstimmung', 'Fehlerraten oder Erfolgsquoten', 'reale Aufgabenschwierigkeit', 'Unterrichtspassung einer Klasse', 'Lernwirkung', 'Produkt-/Schul-/Deploymentfreigabe'],
        'schutzumfang': {'SEC02': 'Keine Zugangsdaten beauftragt oder in Materialdateien benötigt; kein Repository-Historienscan', 'PRIV07': 'Nur selbst erfundene Texte/Personen/Orte/Daten; keine echten Schülerdaten', 'PRIV12': 'Referenzentwurf, methodischer Transfer und Eigenprüfung von externer Validierung und Produktnachweis getrennt'},
        'naechster_schritt': 'Elternchat sichert und integriert den Entwurf; danach vollständige material-/familiengetrennte Prüfpakete ohne Erwartungen und Kurzbelege einfrieren und unabhängig beurteilen lassen.'
    }
    (HERE / 'validierung.json').write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(json.dumps({'status': 'PASS', 'familien': len(familien), 'antwortfaelle': total, 'kriterien': result['umfang']['getrennt_bepunktbare_kriterien'], 'offen': null_ids, 'familien_sha256': result['familien_sha256']}, ensure_ascii=False))


if __name__ == '__main__':
    main()
