"""One serial writer, using the existing OSKAR-0b9f576c ledger and its unreplenished budget."""
import hashlib, json, os, re, subprocess
from pathlib import Path
from zugang import money,STRONG
from run import safe
from report import ROOT, OUT, dump
import ansicht

ORIGIN='3c74bd07c9273b7f51c77257f9eb7b500627d649'
CONTROL='feature/oskar-actions-0b9f576c'
DIR=ROOT/'fokus'
PATH=ROOT/'konto.json'
# Uncached default tier per million input/output tokens, in quarter dollars.
PRICES={STRONG:(10,60),money.MODEL:(3,18)}
CEILING=money.MAX_USD
BUFFER=10000
class Budget(Exception):pass
class Short(Exception):pass
class Integrity(Exception):pass

def sha(raw):return hashlib.sha256(raw).hexdigest()
def require(value):
    if not value: raise Integrity('Inconsistent ledger or evidence')

def price(model,i,o):
    require(type(i)==int and type(o)==int and 0<i<=90000 and 0<=o<=14000)
    a,b=PRICES[model]
    return (a*i+b*o+3)//4

def used(s):
    require(s['task']=='OSKAR-0b9f576c' and s['limit']==30000000 and s['prior']==83788)
    amount=s['prior']
    ids,keys,responses=set(),set(),set()
    for r in s['receipts']:
        require(r['request'] not in ids and r['key'] not in keys and r['responseHash'] not in responses)
        require(r['usd']==price(r['model'],r['input'],r['output']) and r['usd']+BUFFER<=r['hold'])
        ids.add(r['request']); keys.add(r['key']); responses.add(r['responseHash'])
        amount+=r['usd']
    return amount

def free(s):
    return 0 if s['pending'] else CEILING-used(s)-len(s['receipts'])*BUFFER

def reserve(s,key,body,model,cap):
    # Bound input by raw bytes plus framing, including text.format. Never bill cached discounts.
    limit=len(body)+3000
    hold=price(model,limit,cap)+BUFFER
    ident=sha(body)
    require(not s['pending'] and not any(r['key']==key or r['request']==ident for r in s['receipts']))
    if free(s)<hold: raise Budget()
    s['pending']=dict(key=key,request=ident,model=model,hold=hold,inputCap=limit,outputCap=cap)
    return ident

def settle(s,r):
    p=s['pending']
    require(p and r.get('model')==p['model'] and r.get('id') and r.get('service_tier') in ('default',None))
    u=r['usage']; i,o=u['input_tokens'],u['output_tokens']
    charge=price(p['model'],i,o)
    require(i+o==u['total_tokens'] and i<=p['inputCap'] and o<=p['outputCap'] and charge+BUFFER<=p['hold'])
    response=sha(r['id'].encode())
    require(not any(x['responseHash']==response for x in s['receipts']))
    s['receipts'].append(dict(**p,input=i,output=o,usd=charge,status=r['status'],responseHash=response))
    s['pending']=None

def git(*args):
    return subprocess.check_output(['git','-C','results',*args],stderr=subprocess.PIPE,text=True).strip()

def open_state(run,controller,slot):
    s=json.loads(PATH.read_text())
    require(not s['pending'] and len(s['receipts'])>=36)
    require(git('status','--porcelain')=='' and git('ls-remote','origin','refs/heads/'+OUT).split()[0]==git('rev-parse','HEAD'))
    if slot==1:
        require(git('rev-parse','HEAD')==ORIGIN and s['run']==52525484854 and 'focusRun' not in s and len(s['receipts'])==36)
        require(used(s)==269659 and s['receipts'][-1]['status']=='incomplete' and not DIR.exists())
        s['previous']={k:s[k] for k in ('run','controller','status','phase')}
        s.update(focusRun=run,focusController=controller,focusSlot=slot,focus='Noch kein Kandidat',revisions=[],focusCount=0,
                 phase='Konto übernommen',status='In Arbeit',continuation=True)
        DIR.mkdir()
        (DIR/'Vorher.md').write_text((ROOT/'README.md').read_text().replace('](','](../').replace('](../https:','](https:'))
        (DIR/'Vorher.html').write_bytes((ROOT/'Labor.html').read_bytes())
    else:
        require(s['focusRun']==run and s['focusController']==controller)
        if not s['continuation']: return None
        require(s['focusSlot']==slot-1 and s['status']=='Fortsetzung vorgemerkt')
        s.update(focusSlot=slot,phase='Übergabe bestätigt',status='In Arbeit')
    return s

def totals(s):
    a=used(s)
    held=(s['pending'] or {}).get('hold',0)
    upper=(a+len(s['receipts'])*BUFFER+held)*1.5
    return f"{len(s['receipts'])} API-Belege · {a/1e6:.6f} USD inkl. Vorverbrauch · {upper/1e6:.3f} von 30 EUR mit Puffer und Reservierungen"

def render(s):
    rows=[]
    for r in reversed(s['revisions']):
        playlink=('[Versuch](fokus/'+r['id']+'/Ausprobieren.html)') if r['preview'] else '–'
        rows.append(f"| [{r['id']}](fokus/{r['id']}/beleg.json) | {r['passed']}/{r['total']} | {r['decision']} | {playlink} |")
    txt=['# Oskars Aufgabenlabor','',f"**{s['status']}** · {s['phase']}",'',totals(s),'',
       '[Ansicht mit Versionsvergleich herunterladen](Labor.html) · [Konto](konto.json) · [Vorherige Modulprüfung](fokus/Vorher.md) · [Rückmeldungen](https://github.com/HerrLoeffler/Hausaufgabe/pull/486)','',
       'Jede Zeile gehört zu einer bestimmten Fassung. Gleicher Buchstabe und gleiche Modellnummer bedeuten dasselbe Lernziel. Die Testzahlen zählen technische Varianten. Zusätzlich stehen die blinden Lösungswege, die Gegenbeispiele und die getrennten Urteile im jeweiligen Bericht.','',
       '| Fassung | Technik | Entscheidung | Ausprobieren |','|---|---:|---|---|',*rows,'',
       'Die früheren zehn Modelle sind Vergleichsmaterial. Zwei der acht früheren Infrastrukturmodule waren isoliert bestätigt. Die übrigen sind offen. Die Bewertung des neuen Verfahrens bleibt getrennt davon. Kein Modell erhält automatisch Lehrerzugang, eine Note oder eine Freigabe.','',
       'Die Schätzung berücksichtigt die bisherigen 0,083788 USD, alle Antworten einschließlich abgebrochener Ausgaben und unverrechnete Reservierungen. Für die Obergrenze werden 1,50 EUR je USD und ein zusätzlicher US-Cent je Antwort veranschlagt. Das ist keine Abrechnung.']
    (ROOT/'README.md').write_text('\n'.join(txt)+'\n')
    (ROOT/'Labor.html').write_text(ansicht.render(dict(status=s['status'],budget=totals(s),focus=s['focus'],revisions=s['revisions'])))

def save(s,phase,detail=False):
    s['phase']=phase
    dump(PATH,s)
    if detail or not (DIR/'erste-sicherung.json').exists():
        render(s)
        dump(DIR/'erste-sicherung.json',dict(run=s['focusRun'],basis=ORIGIN))
    if not detail:
        md=ROOT/'README.md'
        lines=md.read_text().splitlines()
        lines[2]='**'+s['status']+'** · '+phase
        lines[4]=totals(s)
        md.write_text(chr(10).join(lines)+chr(10))
    git('add','--','laborbericht')
    git('-c','user.name=Oskar Labor','-c','user.email=41898282+github-actions[bot]@users.noreply.github.com','commit','-qm','OSKAR-0b9f576c · '+phase)
    git('push','origin','HEAD:refs/heads/'+OUT)
    require(git('ls-remote','origin','refs/heads/'+OUT).split()[0]==git('rev-parse','HEAD'))
    print(phase,totals(s),flush=True)

def answer(s,path,model,limit,body):
    key=path.relative_to(DIR).as_posix()
    existing=next((x for x in s['receipts'] if x['request']==sha(body)),None)
    if existing is not None:
        # Same public state and instructions must not cost twice. Reuse explicitly, not as fresh evidence.
        if existing['key'].endswith('.json') and existing['status']=='completed':
            old=DIR/existing['key']
            require(old.resolve().is_relative_to(DIR.resolve()))
            reply=json.loads(old.read_text())
            if reply.get('verwertbar') is not False:
                dump(path,{'reused':existing['key'],'evidence':'Keine neue Beobachtung','answer':reply})
                s.setdefault('reused',[]).append({'key':key,'source':existing['key']})
                return reply
        raise Short()
    ident=reserve(s,key,body,model,limit)
    save(s,key+' reserviert')
    response=money.request('responses',body,ident)
    settle(s,response)
    payload=None
    if response['status']=='completed':
        try:
            txt=''.join(v['text'] for item in response['output'] if item['type']=='message' for v in item['content'] if v['type']=='output_text')
            if not re.search(r'https?://|www\.|[\ud800-\udfff]',txt,re.I):
                payload=safe(json.loads(txt))
        except (ValueError,TypeError,KeyError): pass
    if type(payload)!=dict:
        dump(path,{'verwertbar':False,'status':response['status']})
        save(s,key+' abgerechnet, nicht verwertbar')
        raise Short()
    dump(path,payload)
    save(s,key+' abgerechnet')
    return payload
