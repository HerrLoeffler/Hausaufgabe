"""Lokale Integritätsprüfung des Korrekturfundus ohne Runtimeaufrufe."""
import json
from pathlib import Path
from urllib.parse import urlsplit, urlunsplit
b=Path(__file__).parent
base=b.parent.parent
load=lambda name:json.loads((b/name).read_text())
sources=load('quellen.json')
rules=load('regeln.json')
pairs=load('gegenpaare.json')['paare']
old_sources=json.loads((base/'quellen.json').read_text())
old_rules=json.loads((base/'regeln.json').read_text())
known_sources={x['id'] for x in old_sources+sources}
known_rules={x['id'] for x in old_rules+rules}
ids=[]
for records in [sources,rules,pairs]:
 current=[x['id'] for x in records]
 assert len(current)==len(set(current)),current
 ids+=current
assert len(ids)==len(set(ids))
assert set(x['id'] for x in sources)=={f'C{i:02}' for i in range(1,18)}
assert set(x['id'] for x in rules)=={f'KW{i:02}' for i in range(1,25)}
assert set(x['id'] for x in pairs)=={f'KP{i:02}' for i in range(1,17)}
required={'id','title','url','year','org','locator','finding','limit','type','access','applicability'}
assert all(required<=x.keys() for x in sources)
def norm(url):
 p=urlsplit(url)
 return urlunsplit((p.scheme.lower(),p.netloc.lower().removeprefix('www.'),p.path.rstrip('/'),'',''))
old_urls={norm(x['url']) for x in old_sources}
new_urls=[norm(x['url']) for x in sources]
assert len(new_urls)==len(set(new_urls))
assert not old_urls.intersection(new_urls),old_urls.intersection(new_urls)
for r in rules:
 assert set(r)=={'id','rollen','kriterium','stufe','thema','frage','handlung','gegenprobe','quellen'},r['id']
 assert r['kriterium'] in {'Validität','Reliabilität','Objektivität'}
 assert r['stufe'] in {'Kern','Bedingt','Vertiefung'}
 assert set(r['quellen'])<=known_sources,r['id']
variant_ids=[]
for p in pairs:
 assert len(p['varianten'])==2,p['id']
 assert p['material'] and p['punktevertrag'] and p['veraenderte_eigenschaft']
 assert set(p['regeln'])<=known_rules,p['id']
 criteria=p['rubrik']
 assert len({c['id'] for c in criteria})==len(criteria)
 for v in p['varianten']:
  variant_ids.append(v['id'])
  vec=v['erwarteter_kriterienvektor']
  assert len(vec)==len(criteria),v['id']
  assert len(v['belege'])==len(criteria),v['id']
  for points,c in zip(vec,criteria):
   assert points is None or 0<=points<=c['max_punkte'],v['id']
  if None in vec:
   assert v['erwartete_summe'] is None and v['erwartete_handlung']=='Offen',v['id']
  else:
   assert v['erwartete_summe']==sum(vec),v['id']
  if 'vorschlag_kriterienvektor' in v:
   pred=v['vorschlag_kriterienvektor']
   assert len(pred)==len(vec)
   assert v['vorschlag_summe']==sum(pred)
   assert (v['erwartete_vorschlagspruefung']=='Vorschlag')==(pred==vec),v['id']
assert len(variant_ids)==len(set(variant_ids))
assert load('schwierige-faelle.json')==[]
assert all(x.get('astra_geeignet') is False for x in load('zugangsluecken.json'))
# Originalrechnung aus der Lesefassung kontrollieren.
ref=[[1,0],[0,1],[1,1],[0,0]]
pred=[[0,1],[1,0],[1,1],[0,0]]
assert [sum(x) for x in ref]==[sum(x) for x in pred]
assert sum(a==c for a,c in zip(ref,pred))==2
assert sum(x!=y for a,c in zip(ref,pred) for x,y in zip(a,c))==4
for file in b.glob('*.md'):
 text=file.read_text()
 assert ';' not in text,f'Semikolon in {file}'
print(json.dumps({
 'status':'PASS',
 'neue_quellen':len(sources),
 'bestehende_quellen_nachgeprueft':len(load('quellen_nachpruefung.json')),
 'neue_regeln':len(rules),
 'gegenpaare':len(pairs),
 'varianten':len(variant_ids),
 'familien':len({p['familie'] for p in pairs}),
 'offene_varianten':sum(v['erwartete_handlung']=='Offen' for p in pairs for v in p['varianten']),
 'astra_faelle':len(load('schwierige-faelle.json')),
 'pruefung':'JSON, IDs, Quellenverweise, URL-Duplikate gegen Stammfundus, Kriteriengrenzen, Summen, offene Werte und Originalrechnung. Keine unabhängige fachliche Abnahme oder Wilma-Runtimeprüfung.'
},ensure_ascii=False,indent=2))
