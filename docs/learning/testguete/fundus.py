"""Lokaler, reproduzierbarer Wissensfundus. Python 3.9+ und SQLite, nur Standardbibliothek."""
import argparse
import csv
import json
import re
import sqlite3
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent
VERSION = '2026-12-30.2'
CHAPTERS = ('praxis', 'messung', 'aufgaben', 'digital', 'korrektur', 'methode')
ROLES = ('Remy', 'Emmi', 'Wilma', 'Lehrkraft')
CRITERIA = ('Validität', 'Reliabilität', 'Objektivität')


def need(condition, reason):
    if not condition:
        raise ValueError(reason)


def records(name):
    data = json.loads((ROOT / (name + '.json')).read_text(encoding='utf-8'))
    need(len(data) == len({x['id'] for x in data}), 'Doppelte ID in ' + name)
    for x in data:
        need(all(x.values()), 'Leeres Feld ' + x['id'])
    return data


def rows(name):
    with (ROOT / (name + '.tsv')).open(encoding='utf-8', newline='') as f:
        yield from csv.DictReader(f, delimiter='\t')


def build(db):
    db.execute('PRAGMA foreign_keys=ON')
    db.executescript("""
        CREATE TABLE stand(version TEXT PRIMARY KEY, zweck TEXT);
        CREATE TABLE quelle(id TEXT PRIMARY KEY, titel TEXT, url TEXT UNIQUE, jahr TEXT,
           herausgeber TEXT, fundstelle TEXT, befund TEXT, grenze TEXT, art TEXT);
        CREATE TABLE regel(id TEXT PRIMARY KEY, kriterium TEXT, stufe TEXT, thema TEXT,
           frage TEXT, handlung TEXT, gegenprobe TEXT);
        CREATE TABLE rolle(regel TEXT REFERENCES regel, name TEXT, PRIMARY KEY(regel,name));
        CREATE TABLE beleg(regel TEXT REFERENCES regel, quelle TEXT REFERENCES quelle,
           PRIMARY KEY(regel,quelle));
        CREATE TABLE prueffall(id TEXT PRIMARY KEY, rolle TEXT, falltext TEXT,
           status TEXT, erwartung TEXT);
        CREATE TABLE blindprobe(fall_id TEXT PRIMARY KEY REFERENCES prueffall, stand TEXT,
           falltext TEXT, erwartet TEXT, erst TEXT, zweit TEXT);
        CREATE TABLE fallregel(fall_id TEXT REFERENCES prueffall, regel TEXT REFERENCES regel,
           PRIMARY KEY(fall_id,regel));
        CREATE TABLE kapitel(name TEXT PRIMARY KEY, markdown TEXT);
        CREATE TABLE kapitelquelle(kapitel TEXT REFERENCES kapitel, quelle TEXT REFERENCES quelle,
           PRIMARY KEY(kapitel,quelle));
        CREATE TABLE suche(id INTEGER PRIMARY KEY, suchanfrage TEXT);
        CREATE TABLE sichtung(url TEXT PRIMARY KEY, textlaenge INTEGER, wortfelder TEXT,
           quelle TEXT REFERENCES quelle);
        CREATE TABLE suchweg(url TEXT REFERENCES sichtung, such_id INTEGER REFERENCES suche,
           PRIMARY KEY(url,such_id));
        CREATE VIEW einsatz AS SELECT rolle.name AS figur, regel.* FROM rolle
           JOIN regel ON regel.id=rolle.regel;
        CREATE VIEW herkunft AS SELECT regel.id AS regel_id, regel.thema, quelle.* FROM regel
           JOIN beleg ON regel.id=beleg.regel JOIN quelle ON beleg.quelle=quelle.id;
    """)
    db.execute('INSERT INTO stand VALUES (?,?)', (VERSION, 'Fachwissen und synthetische Prüffälle'))
    sources, rules, cases = map(records, ('quellen', 'regeln', 'prueffaelle'))
    for x in sources:
        u = urlsplit(x['url'])
        need(u.scheme in ('http', 'https') and u.netloc and not u.username, x['id'])
        db.execute("""INSERT INTO quelle VALUES
            (:id,:title,:url,:year,:org,:locator,:finding,:limit,:type)""", x)
    for x in rules:
        need(set(x['rollen']) <= set(ROLES) and x['kriterium'] in CRITERIA, x['id'])
        need(x['stufe'] in ('Kern', 'Bedingt', 'Vertiefung'), x['id'])
        db.execute("""INSERT INTO regel VALUES
            (:id,:kriterium,:stufe,:thema,:frage,:handlung,:gegenprobe)""", x)
        db.executemany('INSERT INTO rolle VALUES (?,?)', [(x['id'], v) for v in x['rollen']])
        db.executemany('INSERT INTO beleg VALUES (?,?)', [(x['id'], v) for v in x['quellen']])
    for x in cases:
        need(x['rolle'] in ROLES and x['status'] in ('Offen', 'Ändern', 'Vorschlag'), x['id'])
        db.execute('INSERT INTO prueffall VALUES (:id,:rolle,:fall,:status,:erwartung)', x)
        db.executemany('INSERT INTO fallregel VALUES (?,?)', [(x['id'], v) for v in x['regeln']])
    old = json.loads((ROOT / 'blindprobe.json').read_text(encoding='utf-8'))
    db.executemany('INSERT INTO blindprobe VALUES (:id,:stand,:fall,:erwartet,:erst,:zweit)',
                   [dict(x,stand=old['stand']) for x in old['kategorien']])
    seen = set()
    for ch in CHAPTERS:
        md = (ROOT / (ch + '.md')).read_text(encoding='utf-8')
        ids = set(re.findall(r'\[([A-Z]\d\d)\]', md))
        need(ids, ch)
        db.execute('INSERT INTO kapitel VALUES (?,?)', (ch, md))
        db.executemany('INSERT INTO kapitelquelle VALUES (?,?)', [(ch, v) for v in sorted(ids)])
        seen.update(ids)
    need(seen == {x['id'] for x in sources}, 'Unbenutzte Quelle')
    db.executemany('INSERT INTO suche VALUES (:id,:suchanfrage)', rows('suche'))
    for x in rows('sichtung'):
        key = None if x['beleg'] == '-' else x['beleg']
        db.execute('INSERT INTO sichtung VALUES (?,?,?,?)',
                   (x['url'], int(x['textlaenge']), x['wortfelder'], key))
        db.executemany('INSERT INTO suchweg VALUES (?,?)',
                       [(x['url'], int(n)) for n in x['suchIDs'].split(',')])
    need(not db.execute('SELECT id FROM quelle EXCEPT SELECT quelle FROM sichtung').fetchall(),
         'Quellen ohne Suchspur')
    need(not db.execute('PRAGMA foreign_key_check').fetchall(), 'Unterbrochene Verweise')
    need(db.execute('PRAGMA integrity_check').fetchone()[0] == 'ok', 'SQLite-Integrität')
    db.commit()


def retrieve(db, role=None, term='', criterion=None):
    """Erzeugt einen kleinen Ausschnitt für Facharbeit. Externe Suchtreffer bleiben außen vor."""
    pattern = term.casefold().strip().split()
    output = []
    for row in db.execute('SELECT * FROM regel ORDER BY id'):
        key = row[0]
        roles = [v for v, in db.execute('SELECT name FROM rolle WHERE regel=? ORDER BY name', (key,))]
        if (role and role not in roles) or (criterion and criterion != row[1]):
            continue
        if not all(word in ' '.join(row).casefold() for word in pattern):
            continue
        item = dict(zip(('id','kriterium','stufe','thema','frage','handlung','gegenprobe'),row))
        item['rollen'] = roles
        item['quellen'] = [v for v, in db.execute('SELECT quelle FROM beleg WHERE regel=? ORDER BY quelle', (key,))]
        item['prueffaelle'] = [v for v, in db.execute('SELECT fall_id FROM fallregel WHERE regel=? ORDER BY fall_id', (key,))]
        output.append(item)
    return output


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--db', type=Path, help='Neue SQLite-Datei anlegen. Überschreibt keine Daten.')
    parser.add_argument('--rolle', choices=ROLES)
    parser.add_argument('--suche', default='')
    parser.add_argument('--kriterium', choices=CRITERIA)
    opt = parser.parse_args()
    db = sqlite3.connect(':memory:')
    build(db)
    if opt.db:
        with opt.db.open('xb'):
            pass
        out = sqlite3.connect(str(opt.db))
        try:
            db.backup(out)
        finally:
            out.close()
    if opt.rolle or opt.suche or opt.kriterium:
        result = retrieve(db,opt.rolle,opt.suche,opt.kriterium)
        print(json.dumps({'version':VERSION, 'regeln':result},ensure_ascii=False,indent=2))
    else:
        for table in ('quelle','regel','beleg','prueffall','kapitel','suche','sichtung'):
            print(table, db.execute('SELECT COUNT(*) FROM '+table).fetchone()[0])
    db.close()


if __name__ == '__main__':
    main()
