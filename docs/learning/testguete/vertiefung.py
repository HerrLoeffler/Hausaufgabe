"""Erweitert den bestehenden Offline-Fundus. Standardbibliothek, keine Produktaufrufe."""
import argparse
import hashlib
import json
import math
import sqlite3
from pathlib import Path
from urllib.parse import urlsplit

import fundus
import auswertung

ROOT = Path(__file__).resolve().parent
DATA = ROOT / 'vertiefung'
VERSION = '2026-12-31.2'
DOMAINS = ('messung', 'formate', 'korrektur', 'faecher')
DECISIONS = ('Beibehalten', 'Ändern', 'Kontext fehlt', 'Vorschlag', 'Offen')


def load(path):
    return json.loads(path.read_text(encoding='utf-8'))


def as_json(value):
    return json.dumps(value, ensure_ascii=False, sort_keys=True)


def context_text(value):
    """Lesbare Darstellung vollständiger fachlicher Angaben, ohne JSON im Lesefluss."""
    if isinstance(value, dict):
        return '\n\n'.join(k.replace('_', ' ').capitalize() + '\n' + context_text(v)
                           for k, v in value.items())
    if isinstance(value, list):
        return '\n'.join('• ' + context_text(v) for v in value)
    if value is None:
        return 'Nicht verfügbar'
    return str(value)


def check(condition, message):
    if not condition:
        raise ValueError(message)


def add_source(db, row, file):
    required = ('id', 'title', 'url', 'year', 'org', 'locator', 'finding', 'limit', 'type')
    check(all(row.get(k) for k in required), 'Unvollständige Quelle in ' + str(file))
    url = urlsplit(row['url'])
    check(url.scheme in ('http', 'https') and url.netloc and not url.username,
          'Ungültige Quellenadresse ' + row['id'])
    check(row.get('access') and row.get('applicability'), 'Zugang/Transfer fehlen ' + row['id'])
    db.execute('INSERT INTO quelle VALUES (?,?,?,?,?,?,?,?,?)', tuple(row[k] for k in required))
    db.execute('INSERT INTO quelle_meta VALUES (?,?,?,?)',
               (row['id'], row['access'], row['applicability'], str(file.relative_to(ROOT))))


def add_rule(db, row):
    required = ('id', 'kriterium', 'stufe', 'thema', 'frage', 'handlung', 'gegenprobe')
    check(all(row.get(k) for k in required), 'Unvollständige Regel ' + row.get('id', '?'))
    check(row['kriterium'] in fundus.CRITERIA and set(row['rollen']) <= set(fundus.ROLES), row['id'])
    check(row['stufe'] in ('Kern', 'Bedingt', 'Vertiefung'), row['id'])
    check(row['quellen'], 'Regel ohne Beleg ' + row['id'])
    db.execute('INSERT INTO regel VALUES (?,?,?,?,?,?,?)', tuple(row[k] for k in required))
    db.executemany('INSERT INTO rolle VALUES (?,?)', [(row['id'], r) for r in row['rollen']])
    db.executemany('INSERT INTO beleg VALUES (?,?)', [(row['id'], q) for q in row['quellen']])
    db.executemany('INSERT INTO regelbezug VALUES (?,?)',
                   [(row['id'], r) for r in row.get('ergaenzt', [])])


def add_case(db, case_id, kind, role, family, context, task, response, decision, points, details):
    check(role in fundus.ROLES and decision in DECISIONS, 'Fallstatus ' + case_id)
    check(all(v is None or (not isinstance(v, bool) and isinstance(v, (int, float)) and math.isfinite(v) and 0 <= v)
              for v in points), 'Teilpunkte ' + case_id)
    check(None not in points or decision == 'Offen', 'Offene Teilpunkte ' + case_id)
    db.execute('INSERT INTO referenzfall VALUES (?,?,?,?,?,?,?,?,?,?,?)',
               (case_id, kind, role, family, context, task, response, decision,
                as_json(points), as_json(details), VERSION))


def astra_eligible(row):
    """Die Fachfrage bleibt menschlich zu beurteilen. Dies prüft nur Mindestangaben."""
    reasons = {'Quellenkonflikt', 'Bewertungsabweichung', 'Regelkonflikt'}
    required = ('id', 'anlass', 'frage', 'auswirkung', 'kontext', 'sol_versuche', 'belege')
    has_dispute = False
    if row.get('anlass') == 'Quellenkonflikt':
        has_dispute = len(set(row.get('belege', []))) >= 2
    elif row.get('anlass') == 'Bewertungsabweichung':
        judgments = row.get('urteile', [])
        has_dispute = (len(judgments) >= 2 and
                       len({as_json([v.get('entscheidung'), v.get('punkte')])
                            for v in judgments}) >= 2)
    elif row.get('anlass') == 'Regelkonflikt':
        has_dispute = len(set(row.get('regeln', []))) >= 2
    return (all(row.get(k) for k in required)
            and row.get('kontext_vollstaendig') is True
            and row['anlass'] in reasons
            and has_dispute
            and any(v.get('ergebnis') == 'ungelöst' for v in row['sol_versuche']))


def build(db):
    fundus.build(db)
    db.executescript('''
        CREATE TABLE quelle_meta(quelle TEXT PRIMARY KEY REFERENCES quelle,
            zugang TEXT, transfer TEXT, datei TEXT);
        CREATE TABLE quellenpruefung(quelle TEXT REFERENCES quelle, datei TEXT, daten TEXT,
            PRIMARY KEY(quelle,datei));
        CREATE TABLE befundpruefung(id TEXT PRIMARY KEY, regel TEXT REFERENCES regel,
            daten TEXT);
        CREATE TABLE regelbezug(regel TEXT REFERENCES regel, ergaenzt TEXT REFERENCES regel,
            PRIMARY KEY(regel,ergaenzt));
        CREATE TABLE profil(id TEXT PRIMARY KEY, art TEXT, name TEXT, daten TEXT, datei TEXT);
        CREATE TABLE profilbeleg(profil TEXT REFERENCES profil, quelle TEXT REFERENCES quelle,
            PRIMARY KEY(profil,quelle));
        CREATE TABLE referenzfall(id TEXT PRIMARY KEY, art TEXT, rolle TEXT, familie TEXT,
            kontext TEXT, auftrag TEXT, antwort TEXT, entscheidung TEXT,
            teilpunkte TEXT, daten TEXT, stand TEXT REFERENCES stand);
        CREATE TABLE antwortfamilie(id TEXT PRIMARY KEY, fach TEXT, jahrgang TEXT, daten TEXT,
            datei TEXT);
        CREATE TABLE familienbeleg(familie TEXT REFERENCES antwortfamilie,
            quelle TEXT REFERENCES quelle, PRIMARY KEY(familie,quelle));
        CREATE TABLE antwortzuordnung(fall TEXT PRIMARY KEY REFERENCES referenzfall,
            familie TEXT REFERENCES antwortfamilie);
        CREATE TABLE referenzklaerung(id TEXT PRIMARY KEY, fall TEXT REFERENCES referenzfall,
            daten TEXT);
        CREATE TABLE regelabdeckung(fall TEXT REFERENCES referenzfall, regel TEXT REFERENCES regel,
            PRIMARY KEY(fall,regel));
        CREATE TABLE schwierig(id TEXT PRIMARY KEY, status TEXT, astra_bereit INTEGER, daten TEXT);
        CREATE TABLE artefakt(pfad TEXT PRIMARY KEY, sha256 TEXT, inhalt TEXT);
        CREATE TABLE pruefstand(id TEXT PRIMARY KEY, eingabe_sha256 TEXT,
            schluessel_sha256 TEXT, pfad TEXT);
        CREATE TABLE prueferwartung(stand TEXT REFERENCES pruefstand,
            fall TEXT REFERENCES referenzfall, entscheidung TEXT, teilpunkte TEXT, daten TEXT,
            PRIMARY KEY(stand,fall));
        CREATE TABLE gegenpruefung(durchgang TEXT, fall TEXT REFERENCES referenzfall,
            stand TEXT REFERENCES pruefstand, entscheidung TEXT, teilpunkte TEXT, daten TEXT,
            PRIMARY KEY(durchgang,fall));
        CREATE VIEW abdeckung AS SELECT regel.id, regel.thema,
            count(DISTINCT regelabdeckung.fall) AS neue_faelle,
            count(DISTINCT fallregel.fall_id) AS alte_faelle
            FROM regel LEFT JOIN regelabdeckung ON regel.id=regelabdeckung.regel
            LEFT JOIN fallregel ON regel.id=fallregel.regel GROUP BY regel.id;
        CREATE VIEW quelle_aktuell AS SELECT q.id,q.titel,q.url,q.jahr,q.herausgeber,
            COALESCE(json_extract(p.daten,'$.locator'),q.fundstelle) AS fundstelle,
            CASE WHEN json_extract(p.daten,'$.status') IN ('zugangsproblem','zugangsluecke') THEN q.befund
                ELSE COALESCE(NULLIF(json_extract(p.daten,'$.finding'),''),q.befund) END AS befund,
            COALESCE(json_extract(p.daten,'$.limit'),q.grenze) AS grenze,q.art,
            COALESCE(json_extract(p.daten,'$.access'),m.zugang,'Zugang siehe historische Quellenkarte') AS zugang,
            COALESCE(p.datei,m.datei,'quellen.json') AS nachweisdatei
            FROM quelle q LEFT JOIN quelle_meta m ON m.quelle=q.id
            LEFT JOIN quellenpruefung p ON p.rowid=(SELECT max(p2.rowid)
                FROM quellenpruefung p2 WHERE p2.quelle=q.id);
        CREATE VIEW herkunft_aktuell AS SELECT r.id AS regel_id,r.thema,q.* FROM regel r
            JOIN beleg b ON r.id=b.regel JOIN quelle_aktuell q ON b.quelle=q.id;
    ''')
    db.execute('INSERT INTO stand VALUES (?,?)',
               (VERSION, 'Vertiefter Wissensfundus, synthetische Referenzentwürfe und getrennte Gegenprüfungen'))
    for domain in DOMAINS:
        for file in sorted((DATA / domain).glob('*quellen.json')):
            for row in load(file):
                add_source(db, row, file)
    for domain in DOMAINS:
        file = DATA / domain / 'regeln.json'
        if file.exists():
            for row in load(file):
                add_rule(db, row)
    for domain, name in (('messung', 'altquellen-pruefung.json'),
                         ('korrektur', 'quellen_nachpruefung.json'),
                         ('volltext-messung', 'nachpruefung.json'),
                         ('volltext-korrektur', 'nachpruefung.json')):
        file = DATA / domain / name
        if file.exists():
            for row in load(file):
                if row.get('status') == 'bereits_geprueft_ausgelassen':
                    continue
                db.execute('INSERT INTO quellenpruefung VALUES (?,?,?)',
                           (row['id'], str(file.relative_to(ROOT)), as_json(row)))
    file = DATA / 'faecher' / 'nachpruefung.json'
    for row in load(file)['nachpruefungen']:
        db.execute('INSERT INTO quellenpruefung VALUES (?,?,?)',
                   (row['id'], str(file.relative_to(ROOT)), as_json(row)))
    file = DATA / 'messung' / 'befundpruefung.json'
    if file.exists():
        for row in load(file):
            db.execute('INSERT INTO befundpruefung VALUES (?,?,?)',
                       (row['id'], row['regel'], as_json(row)))
    for domain, file_name, kind, name_key in (
            ('faecher', 'faecher.json', 'Fach', 'fach'),
            ('formate', 'formate.json', 'Format', 'name')):
        file = DATA / domain / file_name
        for row in load(file):
            db.execute('INSERT INTO profil VALUES (?,?,?,?,?)',
                       (row['id'], kind, row[name_key], as_json(row), str(file.relative_to(ROOT))))
            db.executemany('INSERT INTO profilbeleg VALUES (?,?)',
                           [(row['id'], q) for q in dict.fromkeys(row['quellen'])])
    for domain, file_name, kind in (
            ('pruefung', 'regelgegenpaare.json', 'Regelgegenfall'),
            ('pruefung', 'spezialgegenpaare.json', 'Vertiefungsgegenfall'),
            ('messung', 'gegenpaare.json', 'Messungsgegenfall')):
        file = DATA / domain / file_name
        for group in load(file):
            for row in group['varianten']:
                add_case(db, row['id'], kind, group['rolle'], group['id'],
                         group['kontext'], row['fall'], '', row['status'], [],
                         dict(gruppe=group, variante=row))
                db.execute('INSERT INTO regelabdeckung VALUES (?,?)', (row['id'], group['regel']))
    for group in load(DATA / 'formate' / 'gegenpaare.json'):
        for name, decision in (('a', 'Beibehalten'), ('b', 'Ändern')):
            row = group[name]
            case_id = group['id'] + name.upper()
            context = group['kontext'] + '\nLernziel ' + group['lernziel'] + '\nAuftrag ' + group['auftrag']
            add_case(db, case_id, 'Formatgegenfall', 'Emmi', group['id'], context,
                     row['entwurf'], '', decision, [], dict(gruppe=group, variante=row))
            db.executemany('INSERT INTO regelabdeckung VALUES (?,?)',
                           [(case_id, r) for r in group['regeln']])
    clarifications_file = DATA / 'pruefung' / 'antwortprobe-1' / 'klaerungen.json'
    clarifications = load(clarifications_file) if clarifications_file.exists() else []
    corrections = {r['fall']: r for r in clarifications}
    check(len(corrections) == len(clarifications), 'Doppelte Referenzklärung')
    for file in sorted(DATA.glob('antwortbank-*/familien.json')):
        for group in load(file):
            metadata = {k: v for k, v in group.items() if k != 'antworten'}
            db.execute('INSERT INTO antwortfamilie VALUES (?,?,?,?,?)',
                       (group['id'], group['fach'], str(group['jahrgang']), as_json(metadata),
                        str(file.relative_to(ROOT))))
            db.executemany('INSERT INTO familienbeleg VALUES (?,?)',
                           [(group['id'], q) for q in group['quellen']])
            check(2 <= len(group['rubrik']) <= 4, 'Rubrikenanzahl ' + group['id'])
            for row in group['antworten']:
                if row['id'] in corrections:
                    clarification = corrections[row['id']]
                    check(clarification['status'] == 'Sol-geklärt', 'Ungeklärter Referenzwechsel ' + row['id'])
                    check(row['erwarteter_kriterienvektor'] == clarification['vorher']['punkte'],
                          'Unpassende Ausgangsreferenz ' + row['id'])
                    row = dict(row, erwarteter_kriterienvektor=clarification['nachher']['punkte'],
                               erwartete_summe=clarification['nachher']['summe'],
                               erwartete_handlung=clarification['nachher']['status'],
                               kurzbeleg=clarification['begruendung'], referenzklaerung=clarification)
                points = row['erwarteter_kriterienvektor']
                auswertung.validate_vector(dict(id=row['id'], rubrik=[dict(max=r['max_punkte'])
                                           for r in group['rubrik']]),
                                           dict(status=row['erwartete_handlung'], punkte=points))
                check(len(points) == len(group['rubrik']), 'Antwortkriterien ' + row['id'])
                check(all(p is None or p <= r['max_punkte']
                          for p, r in zip(points, group['rubrik'])), row['id'])
                expected_sum = None if None in points else sum(points)
                check(expected_sum == row['erwartete_summe'], 'Antwortsumme ' + row['id'])
                add_case(db, row['id'], 'Antwortbank', 'Wilma', group['id'],
                         group['kontext'], group['aufgabe'], row['antwort'],
                         row['erwartete_handlung'], points, dict(gruppe=metadata, variante=row))
                db.execute('INSERT INTO antwortzuordnung VALUES (?,?)', (row['id'], group['id']))
                if row['id'] in corrections:
                    clarification = corrections[row['id']]
                    db.execute('INSERT INTO referenzklaerung VALUES (?,?,?)',
                               (clarification['id'], row['id'], as_json(clarification)))
                db.executemany('INSERT INTO regelabdeckung VALUES (?,?)',
                               [(row['id'], r) for r in group['regeln']])
    check(db.execute('SELECT count(*) FROM referenzklaerung').fetchone()[0] == len(clarifications),
          'Referenzklärung ohne passende Antwort')
    pair_file = DATA / 'korrektur' / 'gegenpaare.json'
    if pair_file.exists():
        for group in load(pair_file)['paare']:
            for row in group['varianten']:
                points = row['erwarteter_kriterienvektor']
                auswertung.validate_vector(dict(id=row['id'], rubrik=[dict(max=r['max_punkte'])
                                           for r in group['rubrik']]),
                                           dict(status=row['erwartete_handlung'], punkte=points))
                check(len(points) == len(group['rubrik']), 'Korrekturraster ' + row['id'])
                check(all(p is None or p <= r['max_punkte']
                          for p, r in zip(points, group['rubrik'])), row['id'])
                expected_sum = None if None in points else sum(points)
                check(expected_sum == row['erwartete_summe'], 'Gesamtsumme ' + row['id'])
                add_case(db, row['id'], 'Korrekturgegenfall', 'Wilma', group['familie'],
                         group['material'], group['aufgabe'], row['antwort'],
                         row['erwartete_handlung'], points, dict(gruppe=group, variante=row))
                db.executemany('INSERT INTO regelabdeckung VALUES (?,?)',
                               [(row['id'], r) for r in group['regeln']])
    inputs, original_key = auswertung.frozen_pair(DATA / 'pruefung' / 'unbekannt-eingaben.json',
                                                 DATA / 'pruefung' / 'unbekannt-schluessel.json')
    auswertung.evaluate(inputs, original_key, original_key)
    key = {r['id']: r for r in original_key}
    check(set(key) == {r['id'] for r in inputs}, 'Unvollständiger Referenzschlüssel')
    for row in inputs:
        expected = key[row['id']]
        points = expected['punkte']
        rubric = row.get('rubrik', [])
        check(len(points) == len(rubric), 'Kriterienzahl ' + row['id'])
        check(all(p <= r['max'] for p, r in zip(points, rubric)), 'Punktehöchstwert ' + row['id'])
        add_case(db, row['id'], 'Neue Einzelprobe', row['rolle'], row['familie'],
                 row['kontext'], row['auftrag'], row.get('antwort', row.get('entwurf', '')),
                 expected['status'], points, dict(eingabe=row, referenz=expected))
        db.executemany('INSERT INTO regelabdeckung VALUES (?,?)',
                       [(row['id'], r) for r in expected['regeln']])
    for file in sorted(DATA.glob('*/schwierige-faelle.json')):
        for row in load(file):
            ready = astra_eligible(row)
            status = row.get('status', 'Sol-Klärung')
            check(status != 'astra_pruefen' or ready, 'Unbegründete Astra-Auswahl ' + row.get('id', '?'))
            db.execute('INSERT INTO schwierig VALUES (?,?,?,?)',
                       (row['id'], status, int(ready), as_json(row)))
    frozen = [('einzelprobe-40', DATA / 'pruefung' / 'unbekannt-eingaben.json',
               DATA / 'pruefung' / 'unbekannt-schluessel.json')]
    for file in sorted(DATA.glob('pruefung/antwortprobe-1/*-eingaben.json')):
        name = file.name.removesuffix('-eingaben.json')
        frozen.append(('antwortprobe-1-' + name, file,
                       file.with_name(name + '-schluessel.json')))
    frozen_data = {}
    frozen_paths = {}
    for name, input_file, key_file in frozen:
        manifest_file = (input_file.with_name(input_file.name.replace('-eingaben.json', '-manifest.json'))
                         if name.startswith('antwortprobe-1-') else None)
        frozen_inputs, frozen_key = auswertung.frozen_pair(input_file, key_file, manifest_file)
        auswertung.evaluate(frozen_inputs, frozen_key, frozen_key)
        frozen_data[name] = (frozen_inputs, frozen_key)
        frozen_paths[name] = input_file
        db.execute('INSERT INTO pruefstand VALUES (?,?,?,?)',
                   (name, hashlib.sha256(input_file.read_bytes()).hexdigest(),
                    hashlib.sha256(key_file.read_bytes()).hexdigest(), str(input_file.relative_to(ROOT))))
        for row in frozen_key:
            db.execute('INSERT INTO prueferwartung VALUES (?,?,?,?,?)',
                       (name, row['id'], row['status'], as_json(row['punkte']), as_json(row)))
    for row in clarifications:
        stage = db.execute('SELECT eingabe_sha256,schluessel_sha256 FROM pruefstand WHERE id=?',
                           (row['pruefstand'],)).fetchone()
        check(stage == (row['eingabe_sha256'], row['schluessel_sha256']),
              'Referenzklärung gehört zu anderem Prüfstand ' + row['id'])
    review_files = list(DATA.glob('pruefung/urteil-?.json'))
    review_files += list(DATA.glob('pruefung/antwortprobe-1/*-urteil-?.json'))
    for file in sorted(review_files):
        review = load(file)
        stage = ('antwortprobe-1-' + file.stem.rsplit('-urteil-', 1)[0]
                 if file.parent.name == 'antwortprobe-1' else 'einzelprobe-40')
        auswertung.verify_review_metadata(frozen_paths[stage], file)
        auswertung.evaluate(*frozen_data[stage], review)
        for row in review:
            check(row['status'] in DECISIONS, 'Urteilsstatus ' + row['id'])
            db.execute('INSERT INTO gegenpruefung VALUES (?,?,?,?,?,?)',
                       (file.stem, row['id'], stage, row['status'], as_json(row.get('punkte', [])), as_json(row)))
    for file in sorted(DATA.rglob('*')):
        if file.is_file() and file.suffix in ('.md', '.json', '.tsv'):
            data = file.read_bytes()
            db.execute('INSERT INTO artefakt VALUES (?,?,?)',
                       (str(file.relative_to(ROOT)), hashlib.sha256(data).hexdigest(), data.decode('utf-8')))
    check(not db.execute('PRAGMA foreign_key_check').fetchall(), 'Fremdschlüssel fehlerhaft')
    check(db.execute('PRAGMA integrity_check').fetchone()[0] == 'ok', 'SQLite fehlerhaft')
    db.commit()
    return db


def inventory(db):
    names = ('quelle', 'regel', 'profil', 'referenzfall', 'antwortfamilie', 'schwierig', 'gegenpruefung')
    return {name: db.execute('SELECT count(*) FROM ' + name).fetchone()[0] for name in names}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--db', type=Path, help='Vorhandene Datenbank für Abfragen')
    sub = parser.add_subparsers(dest='command', required=True)
    create = sub.add_parser('build')
    create.add_argument('output', type=Path)
    create.add_argument('--overwrite', action='store_true')
    sub.add_parser('inventory')
    rules = sub.add_parser('rules')
    rules.add_argument('--role', choices=fundus.ROLES)
    rules.add_argument('--text', default='')
    cases = sub.add_parser('cases')
    cases.add_argument('--rule')
    cases.add_argument('--role', choices=fundus.ROLES)
    sub.add_parser('profiles')
    families = sub.add_parser('answer-families')
    families.add_argument('--subject')
    sources = sub.add_parser('sources')
    sources.add_argument('--id')
    problems = sub.add_parser('difficult')
    problems.add_argument('--status')
    args = parser.parse_args()
    if args.command == 'build':
        if args.output.exists():
            check(args.overwrite, 'Ausgabe existiert. Für bewusste Neuerzeugung --overwrite angeben.')
            args.output.unlink()
        with sqlite3.connect(args.output) as db:
            build(db)
            print(as_json(inventory(db)))
        return
    if args.db:
        db = sqlite3.connect('file:' + str(args.db.resolve()) + '?mode=ro', uri=True)
    else:
        db = build(sqlite3.connect(':memory:'))
    db.row_factory = sqlite3.Row
    if args.command == 'inventory':
        result = inventory(db)
    elif args.command == 'rules':
        query = 'SELECT DISTINCT regel.* FROM regel JOIN rolle ON regel.id=rolle.regel WHERE 1=1'
        params = []
        if args.role:
            query += ' AND rolle.name=?'
            params.append(args.role)
        query += ' AND (thema || frage || handlung || gegenprobe) LIKE ?'
        params.append('%' + args.text + '%')
        result = [dict(r) for r in db.execute(query, params)]
    elif args.command == 'cases':
        query = 'SELECT DISTINCT referenzfall.* FROM referenzfall LEFT JOIN regelabdeckung ON referenzfall.id=regelabdeckung.fall WHERE 1=1'
        params = []
        if args.role:
            query += ' AND referenzfall.rolle=?'
            params.append(args.role)
        if args.rule:
            query += ' AND regelabdeckung.regel=?'
            params.append(args.rule)
        result = [dict(r) for r in db.execute(query, params)]
    elif args.command == 'profiles':
        result = [dict(r) for r in db.execute('SELECT * FROM profil ORDER BY art,name')]
    elif args.command == 'answer-families':
        query = 'SELECT * FROM antwortfamilie'
        params = []
        if args.subject:
            query += ' WHERE fach=?'
            params.append(args.subject)
        result = [dict(r) for r in db.execute(query, params)]
    elif args.command == 'sources':
        query = 'SELECT * FROM quelle_aktuell'
        params = []
        if args.id:
            query += ' WHERE id=?'
            params.append(args.id)
        result = [dict(r) for r in db.execute(query, params)]
    else:
        query = 'SELECT * FROM schwierig'
        params = []
        if args.status:
            query += ' WHERE status=?'
            params.append(args.status)
        result = [dict(r) for r in db.execute(query, params)]
    print(json.dumps(result, ensure_ascii=False, indent=2))
    db.close()


if __name__ == '__main__':
    main()
