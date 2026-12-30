"""One serial controller for the laboratory, no task generation or releases."""
import datetime, hashlib, json, os, re, secrets, subprocess, sys, time
from pathlib import Path
from rollen import ROLLEN, prompt
from pruefplan import MODULE, cases
HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parent/'oskar-fokus'))
from konto import used, price, BUFFER, CEILING, git, require, sha, settle, reserve, Budget, safe
from zugang import money, STRONG
from report import ROOT, OUT, dump
from run import fixtures
import sandbox

BASE='c5bb143459e58facfc5e0976a58cf5214316e67f'
DEAD=dict(key='M07-V03/Entwickler.json',request='b9a3ad519636d8b9fbec18d2b27e05c604d431d5ed9a841e04d0a7f4d6933168',
          hold=291053,model=STRONG,inputCap=40421,outputCap=12000)
DIR=ROOT/'system'
STATE=DIR/'konto.json'
FIELDS=('beobachtung','annahme','gegenfall','naechsterSchritt','offen')
BRANCH='feature/oskar-actions-0b9f576c'
ART='OSKAR-0b9f576c'
def compact(x):
    return json.dumps(x,ensure_ascii=False,allow_nan=False,separators=(',',':'))

def historical(old):
    # The original timeout remains locked forever. Its *entire* maximum is unavailable,
    # including overhead. Never release, duplicate, retry, or manufacture a receipt.
    require(old['focusRun']==52569784484 and old['pending']==DEAD and len(old['receipts'])==402)
    require(DEAD['hold']==price(STRONG,DEAD['inputCap'],DEAD['outputCap'])+BUFFER)
    require(used(old)==6952298 and all(x['request']!=DEAD['request'] for x in old['receipts']))
    return {'task':ART,'limit':old['limit'],'prior':old['prior'],'receipts':old['receipts'][:],
            'pending':None,'frozen':old['pending'].copy(),'basis':BASE,
            'rounds':[],'orders':[],'stage':'Bereit','run':None}

def remaining(s):
    require(s['basis']==BASE and s['frozen']==DEAD)
    require(all(x['request']!=DEAD['request'] and x['key']!=DEAD['key'] for x in s['receipts']))
    return CEILING-used(s)-len(s['receipts'])*BUFFER-DEAD['hold']-(s['pending'] or {}).get('hold',0)

def book(s,key,body,model,cap):
    require(not s['pending'] and key.startswith('system/') and sha(body)!=DEAD['request'])
    if remaining(s)<price(model,len(body)+3000,cap)+BUFFER: raise Budget()
    return reserve(s,key,body,model,cap)

def snapshot(s):
    free=remaining(s)
    require(free>=0)
    return dict(task=ART,run=s['run'],phase=s['stage'],status=s['status'],order=s['orders'][-1],
                updated=datetime.datetime.now(datetime.timezone.utc).isoformat(),
                count=len(s['receipts']),calculatedUSD=used(s),open=bool(s['pending']),
                boundEUR=(3*(CEILING-free)+1)//2,limit=s['limit'],frozen=DEAD['hold'],
                modules=[dict(id=k,title=v['title']) for k,v in MODULE.items()],rounds=s['rounds'])

def save(s,stage):
    s['stage']=stage
    snap=snapshot(s)
    dump(STATE,s)
    dump(DIR/'stand.json',snap)
    rows=['# Laborprozess','','**'+s['status']+'** · '+stage,'',
          f"{snap['count']} API-Belege, {snap['calculatedUSD']/1e6:.6f} USD kalkuliert. Mit allen Reservierungen und Puffern höchstens {snap['boundEUR']/1e6:.4f} EUR von einmalig 30 EUR.",
          'Der alte Timeout bleibt ungeklärt und vollständig gesperrt. Keine Rechnung. Keine Freigabe.','',
          '| Prozess | Änderung | Technische Proben | Entscheidung |','|---|---|---|---|']
    for r in s['rounds'][::-1]:
        rows.append(f"| {r['title']} | [{r['version']}]({r['version']}/bericht.json) | {r['passed']}/{r['total']} | {r['decision']} |")
    (DIR/'README.md').write_text('\n'.join(rows)+'\n')
    git('add','--','laborbericht/system')
    git('-c','user.name=Oskar Labor','-c','user.email=41898282+github-actions[bot]@users.noreply.github.com',
        'commit','-qm',ART+' · '+stage)
    git('push','origin','HEAD:refs/heads/'+OUT)
    require(git('ls-remote','origin','refs/heads/'+OUT).split()[0]==git('rev-parse','HEAD'))
    print(stage,snap['count'],snap['boundEUR'],flush=True)

def package(role,instructions):
    dev=role=='Entwickler'
    model=STRONG if role in ('Entwickler','Kritiker','Fachdidaktiker','Erfinder') else money.MODEL
    cap=4700 if dev else 1900
    body=dict(model=model,store=False,service_tier='default',input=instructions,
              reasoning={'effort':'low'},max_output_tokens=cap)
    if not dev:
        schema=dict(type='object',properties={key:{'type':'string'} for key in FIELDS},
                    required=list(FIELDS),additionalProperties=False)
        body['text']={'format':dict(type='json_schema',name='befund',strict=True,schema=schema)}
    return compact(body).encode(),model,cap

def collect(s,folder,role,instructions):
    body,model,cap=package(role,instructions)
    key='system/'+folder.name+'/'+role
    out=folder/(role+'.json')
    cached=next((x for x in s['receipts'][402:] if x['request']==sha(body)),None)
    if cached:
        filename=ROOT/(cached['key']+'.json')
        require(filename.resolve().is_relative_to(DIR.resolve()))
        result=json.loads(filename.read_text())
        dump(out,{**result,'reused':cached['key']})
        return result['answer']
    ident=book(s,key,body,model,cap)
    save(s,key+' reserviert')
    response=money.request('responses',body,ident)
    settle(s,response)
    answer=None
    try:
        if response['status']=='completed':
            raw=''.join(v['text'] for item in response['output'] if item['type']=='message'
                        for v in item['content'] if v['type']=='output_text').strip()
            if not re.search(r'https?://|www\.|[\ud800-\udfff]',raw,re.I):
                if role=='Entwickler':
                    if re.fullmatch(r'function\s+inspect\s*\(\s*input\s*\)\s*\{.*\}',raw,re.S) and len(raw)<14000:
                        answer=safe(raw)
                else:
                    value=safe(json.loads(raw))
                    if set(value)==set(FIELDS) and all(type(v)==str and 0<len(v)<=1400 for v in value.values()):
                        answer=value
    except (ValueError,TypeError,KeyError,AttributeError):pass
    dump(out,dict(answer=answer,request=ident,status=response['status']))
    save(s,key+' verbucht')
    return answer

def run_checks(image,code,tests):
    if not code:
        return dict(ok=False,total=len(tests),passed=0,reason='Keine ausführbare Antwort')
    forbidden=r'\b(?:process|globalThis|require|import|export|fetch|eval|Function|WebAssembly|Date|random|constructor|prototype|__proto__)\b'
    # Standard read-only Object.prototype checks are normal JS. This pre-filter is
    # diagnostic only. All candidates still execute in the isolated container.
    filtered=re.sub(r'\bObject\.prototype\.hasOwnProperty\.call\s*\(', 'own(',code)
    filtered=re.sub(r'\bObject\.prototype(?=\s*(?:$|[),;]|&&|\|\||===|!==))','base',filtered)
    if re.search(forbidden,filtered):
        return dict(ok=False,total=len(tests),passed=0,reason='Unzulässige Abhängigkeit')
    source=code+'\nfunction run(x){return inspect(x)}'
    # No host execution. A second, differently ordered run includes all previous faults.
    res=sandbox.verify(image,source,tests)
    reverse=sandbox.verify(image,source,list(reversed(tests)))
    res['repeat']=reverse['passed']
    res['ok']=res['ok'] and reverse['ok']
    if not res['ok']:
        ex=res.get('examples',[])+reverse.get('examples',[])
        if ex: res['examples']=[min(ex,key=lambda x:len(compact(x)))]
        res.setdefault('reason',reverse.get('reason','Eingabe und Referenzergebnis widersprechen sich'))
    return res

def simulation():
    raw=subprocess.check_output(['node',str(HERE/'replay.mjs')],timeout=80)
    a=json.loads(raw)
    require(a['families']==10 and a['variants']==200 and a['repeats']==200 and len(a['publicViews'])==10)
    return a

def iteration(s,m,rows,view,image):
    topic=MODULE[m]
    previous=[r for r in s['rounds'] if r['id']==m]
    version=m+'-'+str(len(previous)+1)
    folder=DIR/version
    folder.mkdir()
    nonce=previous[0]['nonce'] if previous else secrets.token_hex(12)
    tests=cases(m,rows,nonce)
    require(len(tests)>=202)
    ix=(list(MODULE).index(m)+len(previous))%len(view['publicViews'])
    material=dict(public=view['publicViews'][ix],contract=topic['contract'],
                  source={'probe':{'beschreibung':'Echte Werkbankeingabe, Zielausgabe bleibt beim unabhängigen Prüfer','eingabe':tests[ix*20][0]},
                          'werkbank':view['checks'],'fundus':view['fundus'],
                          'schnittstelle':(HERE/'pruefkette.mjs').read_text()[:1450]},
                  findings=previous[-1:] or s['rounds'][-1:])
    if previous:
        material['bisher']=json.loads((DIR/previous[-1]['version']/'Entwickler.json').read_text())['answer']
    answers={}
    checks=None
    for role in ROLLEN:
        answers[role]=collect(s,folder,role,prompt(role,topic['goal'],material,answers))
        if role=='Entwickler':
            checks=run_checks(image,answers[role],tests)
            material['measurements']=checks
            dump(folder/'messung.json',checks)
    return finish(s,m,version,nonce,answers,checks)

def finish(s,m,version,nonce,answers,checks,recovered=False):
    previous=[r for r in s['rounds'] if r['id']==m]
    folder=DIR/version
    topic=MODULE[m]
    require(len(previous)<3 and version==m+'-'+str(len(previous)+1))
    require(not (folder/'bericht.json').exists())
    complete=all(answers.get(role) for role in ROLLEN)
    objections=[(role,answers[role]['gegenfall']) for role in ROLLEN[-3:] if answers[role] and
                answers[role]['gegenfall'].strip().upper().startswith('EINWAND')]
    ok=checks['ok'] and complete and not objections
    idea=answers['Wissensmanager'] or {}
    decision='Technisch geprüft' if ok else 'Zurückgestellt' if len(previous)==2 else 'Reparatur erforderlich'
    why=checks.get('reason','Rollenbeitrag fehlt' if not complete else 'Unabhängige Belege bleiben offen')
    if objections and checks['ok']: why='Einwand muss unabhängig geprüft werden'
    record=dict(id=m,title=topic['title'],version=version,nonce=nonce,passed=checks['passed'],total=checks['total'],
                repeat=checks.get('repeat',0),technical=ok,reason=why,example=next(iter(checks.get('examples') or []),None),
                decision=decision,objections=objections,observation=idea.get('beobachtung','Kein verwertbarer Befund.'),
                next=idea.get('naechsterSchritt',topic['goal']),risks=idea.get('offen','Abnahme offen'),
                roles=[k for k,v in answers.items() if v],recovered=recovered,
                revision=sha(compact([topic,nonce,answers['Entwickler']]).encode()))
    dump(folder/'bericht.json',record)
    s['rounds'].append(record)
    if not recovered: save(s,version+' · '+decision)
    return ok

RECOVERY='a91498074d6292e0541f891fb7aae8d4c12913f7'
def recover(s,head,rows,image):
    # Only the confirmed interrupted write. No model invocation, no resetting tries.
    require(head==RECOVERY and s['stage']=='system/fundus-2/Wissensmanager verbucht' and
            s['status']=='In Arbeit' and s['run']==52656263182 and not s['pending'] and
            len(s['rounds'])==13 and len(s['receipts'])==506 and used(s)==8647251)
    require(s['rounds'][-1]['version']=='fundus-1')
    proof=json.loads((DIR/'nachprobe.json').read_text())
    require(proof['control']==s['run'] and len(proof['evidence'])==13)
    for check,item in zip(proof['evidence'],s['rounds']):
        require(check['revision']==item['revision'] and check['version']==item['version'] and
                check['ok'] and check['passed']==check['total']==check['repeat']==item['total'])
    folder=DIR/'fundus-2'
    answers={}
    receipts={x['key']:x for x in s['receipts']}
    for role in ROLLEN:
        data=json.loads((folder/(role+'.json')).read_text())
        key=data.get('reused','system/fundus-2/'+role)
        require(key.endswith('/'+role) and data['request']==receipts[key]['request'] and
                receipts[key]['status']==data['status']=='completed' and data['answer'])
        if 'reused' in data:
            require(role=='Testschueler' and key=='system/denkhandlung-3/Testschueler')
            require(json.loads((ROOT/(key+'.json')).read_text())['answer']==data['answer'])
        answers[role]=data['answer']
    nonce=s['rounds'][-1]['nonce']
    previous=json.loads((folder/'messung.json').read_text())
    checks=run_checks(image,answers['Entwickler'],cases('fundus',rows,nonce))
    require(previous==checks and checks['ok'] and checks['passed']==1424)
    finish(s,'fundus','fundus-2',nonce,answers,checks,recovered=True)
    s['recovery']=dict(origin=head,run=s['run'],stage=s['stage'],reason='IndexError bei leerer Fehlerliste',
                       restored='fundus-2',newCharges=0)
    s['status']='Wiederhergestellt'

def schedule(s,selected):
    # Every remaining area gets a first attempt before any optional rework.
    selectedModules=list(MODULE) if selected=='labor' else [selected]
    for depth in range(3):
        for m in selectedModules:
            if sum(r['id']==m for r in s['rounds'])==depth and next_step(s,m):
                yield m

def next_step(s,m):
    prior=[x for x in s['rounds'] if x['id']==m]
    return len(prior)<3 and not any(r['technical'] for r in prior)

def order():
    name=os.environ['ORDER']
    require(re.fullmatch(r'tools/oskar-system/auftraege/[a-f0-9]{16}\.json',name))
    obj=json.loads(Path(name).read_text())
    require(set(obj)=={'auftrag','prozess'} and obj['auftrag']==ART and obj['prozess'] in ['labor',*MODULE])
    return Path(name).stem,obj['prozess']

def main():
    start=time.monotonic()
    require(os.environ['GITHUB_REF']=='refs/heads/'+BRANCH and os.environ['GITHUB_RUN_ATTEMPT']=='1')
    ident,selected=order()
    run=int(os.environ['GITHUB_RUN_ID'])
    require(git('status','--porcelain')=='' and git('ls-remote','origin','refs/heads/'+OUT).split()[0]==git('rev-parse','HEAD'))
    git('merge-base','--is-ancestor',BASE,'HEAD')
    require(not git('diff','--name-only',BASE,'HEAD','--','laborbericht/konto.json','tools/oskar-werkbank'))
    original=historical(json.loads((ROOT/'konto.json').read_text()))
    s=json.loads(STATE.read_text()) if STATE.exists() else original
    require(not s['pending'] and s['receipts'][:402]==original['receipts'] and remaining(s)>=0)
    require(not any(o['key']==ident for o in s['orders']))
    recovering=s.get('status')=='In Arbeit' and git('rev-parse','HEAD')==RECOVERY
    require(recovering or s.get('status') in (None,'Bearbeitet','Zeitfenster beendet','Budgetgrenze','Wiederhergestellt'))
    if not STATE.exists(): require(git('rev-parse','HEAD')==BASE and not DIR.exists())
    view=simulation()
    rows=fixtures()
    image=sandbox.prepare()
    if recovering:
        recover(s,git('rev-parse','HEAD'),rows,image)
        save(s,'Fundus 2 aus den gespeicherten Belegen wiederhergestellt')
    s.update(status='In Arbeit',run=run)
    s['orders'].append(dict(key=ident,process=selected,run=run,controller=os.environ['GITHUB_SHA']))
    dump(DIR/'basis.json',{k:v for k,v in view.items() if k!='publicViews'})
    save(s,'Laborauftrag übernommen')
    try:
        for m in schedule(s,selected):
            if time.monotonic()-start>7200:
                s['status']='Zeitfenster beendet'
                save(s,'Nur abgeschlossene Versuche fortsetzbar')
                return
            iteration(s,m,rows,view,image)
        s['status']='Bearbeitet'
    except Budget:
        s['status']='Budgetgrenze'
    except Exception as e:
        # Never retry writes or provider calls. If the receipt did not return,
        # the pending record from the preceding confirmed push stays reserved.
        print('Blockiert · '+type(e).__name__+' · kein Wiederholen',flush=True)
        if not isinstance(e,subprocess.CalledProcessError) and git('status','--porcelain')=='' and git('rev-parse','HEAD')==git('ls-remote','origin','refs/heads/'+OUT).split()[0]:
            s['status']='Blockiert'
            save(s,('Antwort ungeklärt · Reservierung offen' if s.get('pending') else 'Bearbeitung angehalten')+' · '+type(e).__name__)
        raise SystemExit(1) from None
    save(s,'Serie beendet · menschliche Abnahme offen')

if __name__=='__main__':main()
