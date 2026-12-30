"""Read the model descriptions only. Never send a generation for this check."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent.parent/'oskar-ci'))
import money
STRONG='gpt-5.4-2026-03-05'
if __name__=='__main__':
    for model in (money.MODEL,STRONG):
        if money.request('models/'+model)['id']!=model:raise RuntimeError('Modell fehlt')
        print('Modellzugriff bestätigt',model)

