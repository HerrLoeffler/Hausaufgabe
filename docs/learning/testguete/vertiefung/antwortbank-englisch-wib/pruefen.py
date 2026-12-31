#!/usr/bin/env python3
"""Prüft Struktur, vorhandene Kennungen und mathematische Materialanker.

Kein Freitext-Scorer und keine Produktmessung. Schreibt nur validierung.json
im eigenen Verzeichnis; liest Quellen und Regeln des bestehenden Fundus.
"""
from collections import Counter
from datetime import datetime, timezone
from decimal import Decimal
from hashlib import sha256
from pathlib import Path
import json
import re

HERE = Path(__file__).resolve().parent
BASE = HERE.parents[1]

def read(path):
    return json.loads(path.read_text(encoding='utf-8'))

def collect(paths):
    found = set()
    for path in paths:
        data = read(path)
        assert isinstance(data, list), str(path)
        found.update(x['id'] for x in data)
    return found

def main():
    raw = (HERE / 'familien.json').read_bytes()
    families = json.loads(raw)
    errors = []
    def require(condition, label):
        if not condition:
            errors.append(label)
    rule_ids = collect([BASE/'regeln.json', BASE/'vertiefung/faecher/regeln.json', BASE/'vertiefung/korrektur/regeln.json'])
    source_ids = collect([BASE/'quellen.json', BASE/'vertiefung/faecher/quellen.json'])
    profiles = {x['id'] for x in read(BASE/'vertiefung/faecher/faecher.json')}
    expected_ids = ['EN01','EN02','EN03','EN04','EN05','WI01','WI02','WI03','WI04','WI05']
    require(isinstance(families, list), 'familien.json muss Array sein')
    require([x['id'] for x in families] == expected_ids, 'Genau die zehn vereinbarten Familien in fester Reihenfolge')
    required_family = {'id','fach','jahrgang','lernziel','kontext','aufgabe','rubrik','punktevertrag','regeln','quellen','antworten','grenze'}
    required_answer = {'id','antwort','erwarteter_kriterienvektor','erwartete_summe','erwartete_handlung','kurzbeleg'}
    all_answer_ids = []
    totals = Counter()
    for family in families:
        fid = family['id']
        require(required_family <= family.keys(), fid+': Familienfelder')
        require('ReferenzENTWURF' in family['grenze'], fid+': Referenzstatus')
        profile = 'SB04' if fid.startswith('EN') else 'SB06'
        require(profile in profiles and profile in family['grenze'], fid+': vorhandenes Fachprofil')
        require(2 <= len(family['rubrik']) <= 4, fid+': Rubrikbreite')
        require([c['id'] for c in family['rubrik']] == ['K'+str(i+1) for i in range(len(family['rubrik']))], fid+': lokale Kriterienfolge')
        require(all(c['max_punkte'] == 1 and c['kriterium'].strip() for c in family['rubrik']), fid+': Kriterienmaxima')
        require(8 <= len(family['antworten']) <= 16, fid+': vereinbarter sinnvoller Bereich')
        require(set(family['regeln']) <= rule_ids, fid+': fremde Regel-ID')
        require(set(family['quellen']) <= source_ids, fid+': fremde Quellen-ID')
        require(len(family['regeln']) == len(set(family['regeln'])), fid+': doppelte Regel-ID')
        originals = [a['antwort'] for a in family['antworten']]
        require(len(originals) == len(set(originals)), fid+': identische Originaltexte')
        for number, answer in enumerate(family['antworten'], 1):
            aid = answer['id']; all_answer_ids.append(aid)
            require(required_answer <= answer.keys(), aid+': Antwortfelder')
            require(aid == f'WB-{fid}-{number:02}', aid+': Antwortzuordnung')
            vector = answer['erwarteter_kriterienvektor']
            require(len(vector) == len(family['rubrik']), aid+': Vektorlänge')
            require(all(v is None or type(v) is int and v in (0,1) for v in vector), aid+': 0/1/null')
            totals['antworten'] += 1
            totals['kriterienwerte'] += len(vector)
            totals['null_kriterien'] += sum(v is None for v in vector)
            totals['leere_originale'] += answer['antwort'] == ''
            require(bool(answer['kurzbeleg'].strip()), aid+': Kurzbeleg fehlt')
            if None in vector:
                require(answer['erwartete_summe'] is None and answer['erwartete_handlung'] == 'Offen', aid+': offen ist keine Nullsumme')
                require('Übertragungsprotokoll' in answer['antwort'], aid+': tatsächlicher Nichtbeurteilbarkeitsgrund fehlt')
                totals['offene_abgaben'] += 1
            else:
                require(type(answer['erwartete_summe']) is int and answer['erwartete_summe'] == sum(vector), aid+': Summe')
                require(answer['erwartete_handlung'] == 'Vorschlag', aid+': Handlung')
            if answer['antwort'] == '':
                require(vector == [0]*len(vector), aid+': bestätigt leere Originalantwort')
    require(len(all_answer_ids) == len(set(all_answer_ids)), 'Global doppelte Antwort-ID')

    review = read(HERE/'nachpruefung.json')
    require(review['familien_sha256'] == sha256(raw).hexdigest(), 'Inhaltsnachprüfung gehört zu anderer Familienfassung')
    require(review['umfang']['gelesene_familien'] == len(families) and review['umfang']['gelesene_antworten'] == totals['antworten'], 'Inhaltsnachprüfung hat anderen Umfang')
    candidates = read(HERE/'kandidaten.json')
    require(isinstance(candidates, list), 'kandidaten.json muss Array sein')
    for check in review['kritische_pruefungen']:
        require(set(check['antwort_ids']) <= set(all_answer_ids), check['id']+': unbekannte Antwort')
        require(set(check['regeln']) <= rule_ids, check['id']+': unbekannte Regel')
        for aid, vector in check['ergebnis'].items():
            original = next(a for f in families for a in f['antworten'] if a['id']==aid)
            require(vector == original['erwarteter_kriterienvektor'], check['id']+': widersprüchlicher Ergebnisvektor')
    require(review['astra_kandidaten'] == len(candidates), 'Kandidatenzahl weicht vom Review ab')

    # Selbständige Rechenkontrolle der vollständig angegebenen fiktiven Daten.
    available = 60+18
    costs = 22+31
    rest = available-costs
    prices = {'A':Decimal('3.20'), 'B':Decimal('4.50'), 'C':Decimal('7.00')}
    grams = {'A':400, 'B':600, 'C':1000}
    unit = {k: prices[k]*100/grams[k] for k in prices}
    feasible = [k for k in prices if grams[k] >= 500 and prices[k] <= 5]
    require((available,costs,rest,rest-15) == (78,53,25,10), 'WI01 Rechenanker')
    require(unit == {'A':Decimal('.80'),'B':Decimal('.75'),'C':Decimal('.70')} and feasible == ['B'], 'WI02 Rechenanker')
    repair,new = 40+12,50+4
    require((repair,new,new-repair) == (52,54,2), 'WI03 Rechenanker')
    depart = 8*60+30
    require((depart+10, depart+30) == (8*60+40,9*60), 'WI04 Zeitanker')
    duration = {'A':10,'B':20,'C':15,'D':15,'E':5}
    predecessors = {'A':[], 'B':['A'], 'C':['A'], 'D':['B','C'], 'E':['D']}
    earliest_end = {}
    for work in 'ABCDE':
        earliest_end[work] = max((earliest_end[p] for p in predecessors[work]), default=0)+duration[work]
    require(earliest_end['E'] == 50 and earliest_end['B'] > earliest_end['C'], 'WI05 kritischer Weg')
    schedules = []
    wi05 = next(x for x in families if x['id']=='WI05')
    pattern = re.compile(r'\b([ABCDE])\s*(?:(Noor|Sam)\s*)?(\d{1,2}):(\d{2})[–-](\d{1,2}):(\d{2})')
    for answer in wi05['antworten']:
        matches = pattern.findall(answer['antwort'])
        if len(matches) != 5:
            continue
        default_owner = 'Noor' if 'Alles Noor' in answer['antwort'] else None
        plan = {w:(owner or default_owner, int(sh)*60+int(sm),int(eh)*60+int(em)) for w,owner,sh,sm,eh,em in matches}
        require(set(plan) == set(duration), answer['id']+': fünf eindeutige Arbeitsschritte')
        order_ok = all(plan[w][1] >= plan[p][2] for w in duration for p in predecessors[w])
        resource_ok = all(plan[w][0] in ('Noor','Sam') for w in duration)
        for owner in ('Noor','Sam'):
            intervals = sorted((start,end) for who,start,end in plan.values() if who==owner)
            resource_ok &= all(intervals[i][0] >= intervals[i-1][1] for i in range(1,len(intervals)))
        time_ok = all(end-start == duration[w] and 540 <= start < end <= 600 for w,(_,start,end) in plan.items())
        result = [int(order_ok),int(resource_ok),int(time_ok)]
        require(result == answer['erwarteter_kriterienvektor'][:3], answer['id']+': maschinelle Planprüfung weicht ab')
        schedules.append({'antwort':answer['id'],'berechnet_k1_bis_k3':result})
    require(len(schedules)==9, 'WI05 neun vollständig gegebene Pläne nachgerechnet')
    report = {
        'task_id':'GC-PEDAGOGY-KB-01',
        'status':'bestanden' if not errors else 'Fehler',
        'referenzstatus':'ReferenzENTWURF',
        'zeit_utc':datetime.now(timezone.utc).isoformat(),
        'familien_sha256':sha256(raw).hexdigest(),
        'scope':'Nur antwortbank-englisch-wib; keine Produkt-, Provider- oder Schülerdatenaktion',
        'modell':{'requested':'gpt-6.1-sol','requested_effort':'high','actual':'unknown','actual_effort':'unknown','separater_providerstart':False},
        'umfang':{'familien':len(families),'familienantworten':{f['id']:len(f['antworten']) for f in families}, **dict(totals)},
        'pruefungen':[
            'JSON, erforderliche Felder, zehn vereinbarte Familien, eindeutige Antwort-IDs',
            'Rubrikbreite, lokale Kriterienfolge, 0/1/null, Vektorlängen und Summen',
            'Bestehende Quellen-, Regel- und Fachprofil-IDs ohne neue Quellennummerierung',
            'Bestätigt leer von technisch nicht übertragen unterschieden; null bleibt Gesamtsumme offen',
            'Inhaltsnachprüfung, zugehöriger Familienhash, kritische Fall-IDs und Kandidatenliste konsistent',
            'Arithmetische Materialanker für alle fünf WiB-Familien unabhängig nachgerechnet',
            'Neun vollständige WI05-Pläne für Abhängigkeiten, Doppelbelegung, Dauern und Zeitfenster nachgerechnet'
        ],
        'rechenanker':{
            'WI01':{'mittel':available,'kosten':costs,'rest':rest,'max_zusatzkauf':rest-15},
            'WI02':{'euro_je_100g':{k:str(v) for k,v in unit.items()},'zulaessige_packungen':feasible},
            'WI03':{'R_gesamt':repair,'N_gesamt':new,'differenz':new-repair},
            'WI04':{'Q_ankunft':'08:40','P_ankunft':'09:00','grenze':'08:50'},
            'WI05':{'frueheste_enden_minuten_ab_9':earliest_end,'kritischer_weg':['A','B','D','E'],'fruehestes_ende':'09:50'}
        },
        'planpruefung':schedules,
        'fehler':errors,
        'inhaltliche_eigenpruefung':{'datei':'nachpruefung.json','familien':len(families),'antworten':totals['antworten'],'kritische_pruefungen':len(review['kritische_pruefungen']),'unabhaengig':False,'guetequote':None,'astra_kandidaten':len(candidates)},
        'grenzen':[
            'Struktur- und Rechenprüfung ersetzt keine vollständige semantische oder schulische Referenzabnahme.',
            f"{totals['antworten']} abhängige synthetische Antwortvarianten sind keine unabhängigen Schülerleistungen.",
            'Angefordertes Sol/high ist kein beobachteter Runtime-Nachweis.',
            'Quellen werden mit vorhandenen IDs referenziert; kein erneuter Originalvolltextaudit in diesem Teilauftrag.',
            'Unbekannte Prüfeingaben und getrennte unabhängige Gegenprüfung werden durch den Hauptchat vorbereitet.',
            'Keine Erfolgsquote, Produktfreigabe, Notenempfehlung oder empirische Gütebehauptung.'
        ]
    }
    (HERE/'validierung.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print(json.dumps({'status':report['status'],'umfang':report['umfang'],'WI05_plaene':len(schedules),'fehler':errors},ensure_ascii=False))
    raise SystemExit(1 if errors else 0)

if __name__ == '__main__':
    main()
