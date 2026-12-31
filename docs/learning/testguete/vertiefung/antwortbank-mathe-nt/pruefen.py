"""Offline-Struktur-/Rechenkontrolle dieses Referenzentwurfs, kein KI-Leistungstest."""
import json
from datetime import datetime, timezone
from fractions import Fraction
from hashlib import sha256
from pathlib import Path
D=Path(__file__).parent
ROOT=D.parents[1]
F=json.loads((D/'familien.json').read_text())
errs=[]; checks=[]
def check(name, condition):
 checks.append({'pruefung':name,'bestanden':bool(condition)})
 if not condition: errs.append(name)
check('Genau MA01–MA05 und NT01–NT05', [f['id'] for f in F]==[f'{s}{n:02d}' for s in ['MA','NT'] for n in range(1,6)])
rule_ids=set(); source_ids=set()
for p in [ROOT/'regeln.json',ROOT/'vertiefung/faecher/regeln.json',ROOT/'vertiefung/korrektur/regeln.json']:
 rule_ids.update(x['id'] for x in json.loads(p.read_text()))
for p in [ROOT/'quellen.json',ROOT/'vertiefung/faecher/quellen.json',ROOT/'vertiefung/korrektur/quellen.json']:
 source_ids.update(x['id'] for x in json.loads(p.read_text()))
seen=set();text_seen=set();number_answers=0;number_open=0;vectors={};inventory=[]
for f in F:
 i=f['id'];rub=f['rubrik'];rows=f['antworten']
 check(i+': fachlich erforderlicher Kontext vorhanden',all(isinstance(f[k],str) and f[k].strip() for k in ['fach','jahrgang','lernziel','kontext','aufgabe','grenze']))
 check(i+': zwei bis vier binäre Rubrikkriterien',2<=len(rub)<=4 and all(k['max_punkte']==1 and k['id']==f'K{n}' for n,k in enumerate(rub,1)))
 check(i+': alle zugeordneten Regel-/Quellen-IDs bestehen',set(f['regeln'])<=rule_ids and set(f['quellen'])<=source_ids)
 check(i+': vollständiger Punktevertrag',all(f['punktevertrag'].get(k) for k in ['status','bewertung','alternativen','widerspruch','sprache','offen','loesung','folgefehler']))
 check(i+': 8 bis 16 vorhandene Antworten (kein Qualitätsbeleg)',8<=len(rows)<=16)
 ok=True
 for n,a in enumerate(rows,1):
  number_answers+=1;v=a['erwarteter_kriterienvektor'];expected_id=f'WB-{i}-{n:02d}'
  ok=ok and a['id']==expected_id and a['id'] not in seen and len(v)==len(rub)
  ok=ok and all(x is None or (type(x) is int and x in [0,1]) for x in v)
  if None in v:
   number_open+=1;ok=ok and a['erwartete_summe'] is None and a['erwartete_handlung']=='Offen'
  else:
   ok=ok and a['erwartete_summe']==sum(v) and a['erwartete_handlung']=='Vorschlag'
  ok=ok and bool(a['kurzbeleg'].strip()) and bool(a['antwort'].strip())
  ok=ok and a['antwort'] not in text_seen
  seen.add(a['id']);text_seen.add(a['antwort'])
 check(i+': IDs, Kriterienvektoren, Summen, null/Offen, Belege und keine Textduplikate',ok)
 inventory.append({'familie':i,'antworten':len(rows),'kriterien':len(rub),'offen':sum(None in a['erwarteter_kriterienvektor'] for a in rows),'fachprofil':'SB01' if i.startswith('MA') else 'SB05'})
by_answer={a['id']:(f,a) for f in F for a in f['antworten']}
for pair in json.loads((D/'gegenpaare.json').read_text()):
 fa,a=by_answer[pair['a']];fb,b=by_answer[pair['b']]
 actual=[k['id'] for k,va,vb in zip(fa['rubrik'],a['erwarteter_kriterienvektor'],b['erwarteter_kriterienvektor']) if va!=vb]
 check(pair['id']+': geplante Kriteriumslokalität',fa['id']==fb['id'] and actual==pair['betroffen'])
source_map=json.loads((D/'quellenbezug.json').read_text())
check('Quellenbezug enthält genau die verwendeten bestehenden IDs',set(x['id'] for x in source_map['quellen'])=={q for f in F for q in f['quellen']})
check('Keine ungeprüfte neue Volltextbehauptung',all(x['neue_volltextpruefung_in_diesem_auftrag'] is False for x in source_map['quellen']))
manual=json.loads((D/'fachpruefung.json').read_text())
check('Fachliche Selbstprüfung nennt alle Familien und gültige Fall-IDs',manual['vollstaendig_gepruefte_familien']==[f['id'] for f in F] and all(a in by_answer for k in manual['kritische_klaerungen'] for a in k['faelle']))
check('Keine unbegründete Astra-Mengenweitergabe',json.loads((D/'kandidaten.json').read_text())==[] and manual['astra']['gestartet'] is False)
# Nicht aus Erwartungsvektoren berechnet: unabhängige arithmetische Kontrollausdrücke.
math_checks={
 'MA01 Liter→ml / Reserve / Becher': Fraction('1.8')*1000==1800 and 1800-300==1500 and 1500//250==6,
 'MA01 Folgevolumina 700/2100/1600': (1000-300,700//250,2100//250,1600//250)==(700,2,8,6),
 'MA02 Original und drei Gegenbeispiele': 6*4==24 and 2*(6+4)==20 and all(a*b==24 and 2*(a+b)!=20 for a,b in [(3,8),(2,12),(Fraction(1,2),48)]) and 2*(Fraction(1,2)+48)==97,
 'MA03 Rate / Preis / Faktor': Fraction('4.8')/2==Fraction(12,5)==Fraction('2.4') and Fraction('7.5')*Fraction('2.4')==18 and Fraction(5,2)*Fraction('4.8')==12,
 'MA03 explizite falsche Preise korrekt fortgeführt': Fraction('7.5')*Fraction('4.8')==36 and Fraction('0.4167')*Fraction('7.5')==Fraction('3.12525'),
 'MA04 alte/neue Mittel und Mediane': sum([4,5,5,6,20])/5==8 and sum([4,5,5,6,10])/5==6 and sorted([4,5,5,6,20])[2]==sorted([4,5,5,6,10])[2]==5,
 'MA05 Zielwert / wahre und falsche Probe': Fraction(23-5,3)==6 and 3*6+5==23 and 3*7+5==26 and 3*Fraction(28,3)+5==33,
 'MA05 Äquivalenz der allgemeinen Formel an drei Kontrollwerten': all(Fraction(c-5,3)==Fraction(c,3)-Fraction(5,3) for c in [5,23,41]),
 'NT01 Temperaturdifferenzen': (60-50,60-42)==(10,18) and 50>42,
 'NT02 Modellfiltergrößen': 5>2 and 1<2,
 'NT03 Zuwachs / beide Größen geändert': 7-4==3 and 40!=80 and 10!=20,
 'NT04 Verdopplung / neue Masse': Fraction(4,1)/Fraction(2,1)==2 and Fraction(6,2)==3,
 'NT05 Tabellenrichtung / Temperaturunterschied': 8>2 and 4<8 and 24!=18
}
for name,condition in math_checks.items(): check(name,condition)
result={
 'task':'GC-PEDAGOGY-KB-01','status':'ReferenzENTWURF',
 'geprueft_am':datetime.now(timezone.utc).isoformat(),
 'modell':{'requested':'gpt-6.1-sol','requested_effort':'high','actual':'unknown','actual_effort':'unknown','unabhaengige_modellpruefung':False,'providerstarts':0,'grenze':'Selbstprüfung des erstellenden Fachagenten mit vollständigem Aufgaben-/Punktevertrag; kein belegter separater Sol- oder Astra-Lauf.'},
 'umfang':{'familien':len(F),'antworten':number_answers,'offene_uebertragungsfaelle':number_open,'familieninventar':inventory},
 'sha256_familien_json':sha256((D/'familien.json').read_bytes()).hexdigest(),
 'pruefungen':checks,'fehler':errs,'fachliche_selbstpruefung':manual,'sha256_fachpruefung_json':sha256((D/'fachpruefung.json').read_bytes()).hexdigest(),
 'grenzen':['Struktur- und Rechenkontrolle bestätigt nicht automatisch alle semantischen Urteile. Die ergänzende dokumentierte Selbstprüfung ist nicht unabhängig.','Keine empirische Erfolgsquote: Die hier erzeugten Antworten und Schlüssel sind bekannt.','Antworten sind in Familien gruppiert; weder die Antworten noch die Kriterien derselben Familie sind statistisch unabhängig.','Keine Quellenvolltext-Neuprüfung; vorhandene Fundus-Fundstellen und deren Grenzen werden gezielt wiederverwendet.','Keine Produkt-, Laufzeit-, Lehrkraft-, Praxis- oder Schulabnahme.']
}
(D/'validierung.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'familien':len(F),'antworten':number_answers,'offen':number_open,'pruefungen':len(checks),'fehler':errs,'sha256':result['sha256_familien_json']},ensure_ascii=False))
raise SystemExit(bool(errs))
