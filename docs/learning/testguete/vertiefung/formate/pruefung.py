#!/usr/bin/env python3
"""Prüft Struktur, Referenzen und explizite Rechenverträge dieses Dokuumfangs."""
import itertools
import json
import re
from collections import Counter
from fractions import Fraction
from pathlib import Path
from urllib.parse import urlsplit, urlunsplit

HERE = Path(__file__).resolve().parent
BASE = HERE.parents[1]
errors = []

def check(condition, message):
    if not condition:
        errors.append(message)

def read(name, root=HERE):
    return json.loads((root / name).read_text(encoding='utf-8'))

def ids_unique(rows, name):
    identifiers = [row['id'] for row in rows]
    check(len(identifiers) == len(set(identifiers)), f'{name} hat doppelte IDs')
    return set(identifiers)

def strings(value):
    if isinstance(value, str):
        yield value
    elif isinstance(value, list):
        for item in value:
            yield from strings(item)
    elif isinstance(value, dict):
        for item in value.values():
            yield from strings(item)

def canonical(url):
    u = urlsplit(url)
    return urlunsplit((u.scheme.lower(), u.netloc.lower(), u.path.rstrip('/'), u.query, ''))

profiles = read('formate.json')
rules = read('regeln.json')
sources = read('quellen.json')
pairs = read('gegenpaare.json')
open_evidence = read('offene-nachweise.json')
hard_cases = read('schwierige-faelle.json')
base_sources = read('quellen.json', BASE)
base_rules = read('regeln.json', BASE)
source_ids = ids_unique(sources, 'Quellen')
all_source_ids = source_ids | {row['id'] for row in base_sources}
rule_ids = ids_unique(rules, 'Regeln')
profile_ids = ids_unique(profiles, 'Profile')
pair_ids = ids_unique(pairs, 'Gegenpaare')
check(profile_ids == {f'F{i:02d}' for i in range(1, 21)}, 'F01 bis F20 nicht vollständig')
check(pair_ids == {f'FG{i:02d}' for i in range(1, 21)}, 'FG01 bis FG20 nicht vollständig')
check(rule_ids == {f'DF{i:02d}' for i in range(1, 39)}, 'DF01 bis DF38 nicht vollständig')
check(source_ids == {f'I{i:02d}' for i in range(1, 17)}, 'I01 bis I16 nicht vollständig')
check(not source_ids & {row['id'] for row in base_sources}, 'Neue Quellen-ID kollidiert mit Bestand')
check(not rule_ids & {row['id'] for row in base_rules}, 'Neue Regel-ID kollidiert mit Bestand')
urls = [canonical(row['url']) for row in base_sources + sources]
new_urls = [canonical(row['url']) for row in sources]
check(len(new_urls) == len(set(new_urls)), 'Neue Quellen enthalten doppelte URLs')
check(not set(new_urls) & {canonical(row['url']) for row in base_sources}, 'Neue URL ist bereits im Stammregister')
required_profile = set('id name lernziel ungeeignet fremde_anforderungen ratewege punktevertrag barrierefreiheit geraete passendes_beispiel gegenbeispiel pruefschritte quellen nachweisgrenze'.split())
required_source = set('id title url year org locator finding limit type access applicability'.split())
required_rule = set('id kriterium stufe thema frage handlung gegenprobe rollen quellen'.split())
catalog = (BASE.parent / 'INTERACTIVE_TASK_CATALOG.md').read_text(encoding='utf-8')
catalog_ids = set(re.findall(r'\|\s*((?:VIS|EXP|MOD)\d{2})\b', catalog))
for row in profiles:
    check(required_profile <= row.keys(), f"{row['id']} Pflichtfelder fehlen")
    check(all(bool(row.get(k)) for k in required_profile), f"{row['id']} Pflichtfeld leer")
    check(len(row.get('pruefschritte', [])) >= 3, f"{row['id']} Rollenprüfungen fehlen")
    check(set(row.get('katalog_ids', [])) <= catalog_ids, f"{row['id']} unbekannte Katalog-ID")
for row in sources:
    check(required_source <= row.keys(), f"{row['id']} Quellenfelder fehlen")
    check(all(bool(row.get(k)) for k in required_source), f"{row['id']} Quellenfeld leer")
    check(urlsplit(row['url']).scheme == 'https', f"{row['id']} kein HTTPS-Link")
for row in rules:
    check(set(row) == required_rule, f"{row['id']} weicht vom alten Regelschema ab")
    check(row['kriterium'] in {'Validität', 'Objektivität', 'Reliabilität'}, f"{row['id']} unbekanntes Kriterium")
    check(row['stufe'] in {'Kern', 'Bedingt', 'Vertiefung'}, f"{row['id']} unbekannte Stufe")
    check(set(row['rollen']) <= {'Remy', 'Emmi', 'Wilma', 'Lehrkraft'}, f"{row['id']} unbekannte Rolle")
for row in pairs:
    check(row['format'] in profile_ids, f"{row['id']} unbekanntes Profil")
    check(set(row['regeln']) <= rule_ids, f"{row['id']} unbekannte Regel")
    check(bool(row['kontext']) and bool(row['auftrag']) and bool(row['a']) and bool(row['b']), f"{row['id']} unvollständiges Gegenpaar")
    check(row['status'] == 'Entwicklung, Schlüssel offen', f"{row['id']} falsche Nachweisstufe")
check(Counter(row['format'] for row in pairs) == Counter({i: 1 for i in profile_ids}), 'Nicht genau eine Familie pro Profil')
for rows in [profiles, rules, pairs, open_evidence]:
    for row in rows:
        check(set(row.get('quellen', [])) <= all_source_ids, f"{row['id']} unbekannte Quellenreferenz")
for filename in ['formate.json', 'regeln.json', 'quellen.json', 'gegenpaare.json', 'offene-nachweise.json']:
    for text in strings(read(filename)):
        check(';' not in text, f'{filename} enthält ein Semikolon in einem Textwert')
        check(': ' not in text, f'{filename} enthält einen erläuternden Doppelpunkt in einem Textwert')
prose = (HERE / 'vertiefung.md').read_text(encoding='utf-8')
check(';' not in prose, 'Lesefassung enthält ein Semikolon')
check(': ' not in prose, 'Lesefassung enthält einen erläuternden Doppelpunkt')
for target in re.findall(r'\]\(([^)]+)\)', prose):
    if '://' not in target:
        check((HERE / target).exists(), f'Lokaler Link fehlt {target}')
check(hard_cases == [], 'Schwierige Fälle benötigen gesonderte fachliche Prüfung')
check({x['status'] for x in open_evidence} >= {'volltext_fehlt', 'kontext_fehlt', 'produktnachweis_fehlt'}, 'Nachweislücken sind nicht getrennt')

# Konkreter Vertrag in F02, vollständiger Antwortmusterraum.
keys = {'A', 'C'}
distractors = {'B', 'D'}
option_set = ['A', 'B', 'C', 'D']
patterns = {}
for bits in itertools.product([False, True], repeat=4):
    selected = {v for v, bit in zip(option_set, bits) if bit}
    score = max(0, len(selected & keys) - len(selected & distractors))
    patterns[''.join(sorted(selected)) or 'leer'] = score
check(patterns['AC'] == 2 and patterns['A'] == 1 and patterns['ABC'] == 1 and patterns['ABCD'] == 0 and patterns['leer'] == 0, 'F02 Beispielwerte falsch')
check(all(0 <= score <= 2 for score in patterns.values()), 'F02 Werte außerhalb 0 bis 2')
check(sum(score == 2 for score in patterns.values()) == 1, 'F02 weitere volle Auswahlmuster')

# Konkreter partieller Ordnungsvertrag in F08.
orders = {}
for order in itertools.permutations('ABC'):
    pos = {event: order.index(event) for event in order}
    orders[''.join(order)] = [int(pos['A'] < pos['B']), int(pos['A'] < pos['C'])]
expected_orders = {'ABC': [1,1], 'ACB': [1,1], 'BAC': [0,1], 'BCA': [0,0], 'CAB': [1,0], 'CBA': [0,0]}
check(orders == expected_orders, 'F08 Beziehungspunkte falsch')
check(Fraction(1,4) * 1000 == 250, 'F04 Umrechnung falsch')
check(Fraction(8,20) == Fraction(40,100) and Fraction(9,30) == Fraction(30,100), 'F19 Anteile falsch')
check(Fraction(8,20) > Fraction(9,30), 'F19 Vergleich falsch')
check(2 * (4 + 3) == 14, 'F20 Probe falsch')
check(24 * Fraction(3,4) == 18 < 19, 'F01 Angebotsvergleich falsch')
check(Fraction(4,16) == Fraction(1,4), 'F09 Flächenanteil falsch')

covered = sorted({i for row in pairs for i in row['regeln']})
uncovered = sorted(rule_ids - set(covered))
report = {
    'status': 'PASS' if not errors else 'FAIL',
    'profile': len(profiles),
    'quellen_neu': len(sources),
    'regeln_neu': len(rules),
    'gegenpaar_familien': len(pairs),
    'entwuerfe_in_gegenpaaren': len(pairs) * 2,
    'unabhaengige_prueffaelle': 0,
    'durch_gegenpaare_explizit_gemappte_regeln': covered,
    'nicht_durch_diese_gegenpaare_gemappte_regeln': uncovered,
    'mehrfachauswahl_muster': len(patterns),
    'mehrfachauswahl_ergebnisse': patterns,
    'ordnung_muster': len(orders),
    'ordnung_kriterienvektoren': orders,
    'schwierige_faelle': len(hard_cases),
    'pruefgrenze': 'Struktur, Referenzen und konkret codierte Rechenverträge. Keine unabhängige fachliche, Produkt-, Geräte- oder Unterrichtsvalidierung.',
    'fehler': errors
}
print(json.dumps(report, ensure_ascii=False, indent=2))
raise SystemExit(1 if errors else 0)
