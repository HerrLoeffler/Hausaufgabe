"""Read-only, project-scoped diagnostic for the historical timeout. No raw billing data in logs."""
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import urlencode
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'oskar-fokus'))
from zugang import money, STRONG

if __name__ == '__main__':
    for model in (STRONG,money.MODEL):
        if money.request('models/'+model).get('id')!=model:
            raise RuntimeError('Modell nicht verfügbar')
    print('Testify-Modellzugriff bestätigt. Kein Generierungsaufruf.')
    query=urlencode(dict(start_time=1798568640,end_time=1798568940,bucket_width='1m',project_ids=money.PROJECT,models=STRONG))
    try:
        data=money.request('organization/usage/completions?'+query)
        print('Aggregat verfügbar, kein individueller Antwortbeleg.' if data.get('data') else 'Kein abgrenzbarer Beleg.')
    except HTTPError as e:
        print('Kein individueller Abgleich möglich. Projektbezogener Nutzungsabruf HTTP',e.code)
    except Exception:
        print('Abgleich nicht bestätigt.')
    print('Die historische Anfrage bleibt gesperrt. Die volle Reservierung bleibt gebunden.')
