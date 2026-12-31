"""Friert eigene synthetische Antwortfamilien vor einer getrennten Gegenprüfung ein."""
import argparse
import hashlib
import json
import math
from datetime import datetime, timezone
from pathlib import Path

import auswertung
import vertiefung

AREAS = ('mathe-nt', 'deutsch-gpg', 'englisch-wib')
PROBE = vertiefung.DATA / 'pruefung' / 'antwortprobe-1'


def encoded(value):
    return (json.dumps(value, ensure_ascii=False, indent=2) + '\n').encode('utf-8')


def freeze(area):
    path = vertiefung.DATA / ('antwortbank-' + area) / 'familien.json'
    groups = vertiefung.load(path)
    inputs, key = [], []
    for group in groups:
        if not group.get('punktevertrag') or not group.get('kontext'):
            raise ValueError('Bewertungskontext fehlt ' + group['id'])
        for answer in group['antworten']:
            points = answer['erwarteter_kriterienvektor']
            if len(points) != len(group['rubrik']):
                raise ValueError('Vektorlänge ' + answer['id'])
            for value, criterion in zip(points, group['rubrik']):
                if value is not None and (isinstance(value, bool) or
                        not isinstance(value, (int, float)) or not math.isfinite(value) or
                        not 0 <= value <= criterion['max_punkte']):
                    raise ValueError('Ungültiger Kriterienpunkt ' + answer['id'])
            total = None if None in points else sum(points)
            if total != answer['erwartete_summe']:
                raise ValueError('Falsche Erwartungssumme ' + answer['id'])
            if None in points and answer['erwartete_handlung'] != 'Offen':
                raise ValueError('Offene Punkte ohne offenen Zustand ' + answer['id'])
            inputs.append(dict(id=answer['id'], familie=group['id'], rolle='Wilma',
                               fach=group['fach'], jahrgang=str(group['jahrgang']),
                               auftrag=group['aufgabe'],
                               kontext=vertiefung.context_text(group['kontext']) + '\n\nBewertungsvertrag\n'
                               + vertiefung.context_text(group['punktevertrag'])
                               + ('\n\nEingangsstatus dieser Antwort\n' + vertiefung.context_text(answer['eingangsstatus'])
                                  if 'eingangsstatus' in answer else ''),
                               rubrik=[dict(id=r['id'], max=r['max_punkte'], regel=r['kriterium'])
                                       for r in group['rubrik']], antwort=answer['antwort']))
            key.append(dict(id=answer['id'], status=answer['erwartete_handlung'],
                            punkte=answer['erwarteter_kriterienvektor'],
                            grund=answer['kurzbeleg'], regeln=group['regeln']))
    inputs.sort(key=lambda r: hashlib.sha256(r['id'].encode()).hexdigest())
    key.sort(key=lambda r: r['id'])
    auswertung.evaluate(inputs, key, key)
    PROBE.mkdir(parents=True, exist_ok=True)
    hashes = {}
    for name, value in ((area + '-eingaben.json', inputs), (area + '-schluessel.json', key)):
        file = PROBE / name
        data = encoded(value)
        if file.exists() and file.read_bytes() != data:
            raise ValueError('Vorhandene eingefrorene Datei wird nicht verändert. Neue Fassung anlegen. ' + name)
        file.write_bytes(data)
        hashes[name] = hashlib.sha256(data).hexdigest()
    record = dict(bereich=area, eingefroren_am=datetime.now(timezone.utc).isoformat(),
                  familien=[r['id'] for r in groups], antworten=len(inputs),
                  kriterien=sum(len(r['rubrik']) for r in inputs), hashes=hashes,
                  grenze='Eigene synthetische Referenzentwürfe. Verwandte Antworten einer Familie sind abhängig. Keine Lehrkraftreferenz.')
    manifest_path = PROBE / (area + '-manifest.json')
    if not manifest_path.exists():
        manifest_path.write_bytes(encoded(record))
    else:
        old = vertiefung.load(manifest_path)
        if old['hashes'] != hashes:
            raise ValueError('Manifest stimmt nicht mit der eingefrorenen Fassung überein.')
        record = old
    return record


def reports():
    result = {}
    for area in AREAS:
        input_path = PROBE / (area + '-eingaben.json')
        if not input_path.exists():
            continue
        inputs, key = auswertung.frozen_pair(input_path, PROBE / (area + '-schluessel.json'),
                                             PROBE / (area + '-manifest.json'))
        for file in sorted(PROBE.glob(area + '-urteil-?.json')):
            auswertung.verify_review_metadata(input_path, file)
            result[file.stem] = auswertung.evaluate(inputs, key, vertiefung.load(file))
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest='command', required=True)
    create = sub.add_parser('freeze')
    create.add_argument('area', choices=AREAS)
    sub.add_parser('report')
    args = parser.parse_args()
    result = freeze(args.area) if args.command == 'freeze' else reports()
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == '__main__':
    main()
