"""One explicitly commissioned series. Never import or execute a candidate on this host."""
import copy, hashlib, json, os, re, secrets, subprocess, sys, time, urllib.error
from pathlib import Path
import money, sandbox
from contracts import TASKS, cases
from report import ROOT, dump, save

HERE=Path(__file__).parent.resolve()
BASE='7aa9065662a4d3cc8906adc0a8d2d91f68a00e87'
LAB=Path('results/tools/oskar-werkbank')
ROLES={
 'Oskar':'Priorisiere am vorgegebenen Modul den konkreten Fehler im Laborprozess und definiere messbare Abbruch- und Erfolgskriterien.',
 'Forscher':'Vergleiche mit der bestehenden Werkbank. Welcher Fehler bleibt dort möglich? Gib einen realistischen Gegenfall an. Keine externe Recherche vortäuschen.',
 'Erfinder':'Entwirf eine einfache verallgemeinerbare Schnittstelle innerhalb des festen Vertrags. Begründe den Umgang mit Grenzfällen und Übertragbarkeit.',
 'Entwickler':'Implementiere das vollständige Modul gemäß Vertrag. code ist nur JavaScript, beginnt mit export function run(x) und endet mit }. Keine Imports, Markdown, externen Ressourcen oder globalen Zustände. Rein, deterministisch, Eingabe tief eingefroren. Schreibe ebenfalls den wichtigsten neuen Gegenfall auf.',
 'Testschüler':'Du bist ein Kind in einer anonymen Bedienprobe. Du siehst nur öffentliches Material. Versuche die Aufgabe zu lösen, beschreibe den ersten Schritt und eine mögliche Verwechslung. Keine Behauptung über echte Geräte. Antworte mit deiner konkreten Lösung im Feld befund.',
 'Kritiker':'Prüfe ausschließlich den Kandidatencode gegen den Vertrag und die tatsächlichen Tests. Suche einen reproduzierbaren Fehler. urteil reparieren nur bei Vertragsbruch mit konkretem Eingabebeispiel. ok bei bestandenem Vertrag, offen bei fehlender externer Abnahme.',
 'Fachdidaktiker':'Beurteile die technische Änderung für eine faire Bewertung und die anonyme Bedienprobe. Unterscheide Defekt im Modul von späterem Unterrichtstest. reparieren nur bei konkretem Verstoß des Codes gegen den Vertrag.',
 'Wissensmanager':'Dokumentiere die belegte Verbesserung, den aussagekräftigsten Gegenfall, Restgrenzen und nächste übertragbare Regression. Übernimm kein Selbstlob als Prüfnachweis.'}
INVALID=dict(schueler='null',bewertung='"block"',versionen='null',abgabe='null',neuheit='"block"',reparatur='"hold"',uebergabe='false',freigabe='alle Stationen')
def fixtures(lab=LAB):
    data=subprocess.check_output(['node','--input-type=module'],input=(HERE/'fixtures.mjs').read_bytes(),cwd=lab,timeout=60)
    rows=json.loads(data)
    if len(rows)!=200 or len(set((x['id'],x['seed']) for x in rows))!=200:
        raise ValueError('baseline')
    return rows

def safe(data):
    raw=json.dumps(data,ensure_ascii=False)
    if re.search(r'sk-(?:proj-)?[A-Za-z0-9_-]{18,}|gh[pousr]_[A-Za-z0-9_]{20,}|-----BEGIN .*PRIVATE KEY|github_pat_|[\w.+-]+@[\w.-]+\.[a-z]{2,}',raw,re.I):
        raise ValueError('unsafe output')
    return data

def prompt(role,name,material):
    if role=='Testschüler':
        return money.payload(ROLES[role],material,False)
    text=(HERE/'LABOR.md').read_text()+'\nDeine Rolle: '+role+' · '+ROLES[role]+"""
Befund und nächster Test jeweils höchstens 450 Zeichen auf Deutsch. Der technische Vertrag geht vor Vorschlägen anderer Rollen. strings nichtleer heißt nach trim. Akzeptiere als Objekte keine Arrays oder null. Bei komplett ungültiger Eingabe (null, {}, false, []) liefere """+INVALID[name]+'.\nVERTRAG '+name+': '+TASKS[name]
    return money.payload(text,material,role=='Entwickler')

def call(s,folder,role,body):
    key=folder.name+'/'+role
    request=money.reserve(s,key,body)
    s['phase']=key+' reserviert'
    save(s)
    response=money.request('responses',body,request)
    money.settle(s,response)
    if response['status']!='completed':
        raise ValueError('incomplete')
    parts=[x['text'] for item in response['output'] if item['type']=='message' for x in item['content'] if x['type']=='output_text']
    answer=safe(json.loads(''.join(parts)))
    if answer['urteil'] not in ['ok','offen','reparieren'] or not all(isinstance(answer[k],str) for k in ('befund','naechsterTest')):
        raise ValueError('invalid')
    dump(folder/(role+'.json'),answer)
    s['phase']=key+' abgerechnet'
    save(s)
    return answer

def run_round(s,name,attempt,previous,rows,image,brief):
    folder=ROOT/(str(len(s['rounds'])+1).zfill(2)+'-'+name)
    record={}
    index=list(TASKS).index(name)
    example=rows[(index*23+attempt*7)%len(rows)]
    visible={k:example[k] for k in ['prompt','action','data']}
    visible['data']={k:v for k,v in visible['data'].items() if k not in ('exampleId','sceneId')}
    prior={'bisher':brief,'kontext':s['lessons'][-3:],'modul':name,'versuch':attempt,
           'referenz':visible,'reparatur':previous}
    tests=None
    for role in ROLES:
        material={**prior,'team':{r:{k:v[k][:450] for k in ['befund','naechsterTest']} for r,v in record.items()}}
        if role=='Testschüler':
            material=visible
        elif tests is not None:
            material={'modul':name,'versuch':attempt,'code':code[:6800],'tests':json.dumps(tests,ensure_ascii=False)[:2400],
                      'team':material['team'],'referenz':visible}
        elif role=='Forscher':
            material['werkbank']=(LAB/'kern.mjs').read_text()
            material['fundus']=json.loads((LAB/'fundus/brief.json').read_text())['bekannt']
        if role=='Oskar':
            material['ursprungsauftrag']=(HERE/'auftrag-original.md').read_text()
        record[role]=call(s,folder,role,prompt(role,name,material))
        if role=='Entwickler':
            code=record[role]['code'].strip()
            salt=secrets.randbits(32)
            suite=cases(name,rows,salt)
            tests=dict(ok=False,passed=0,total=len(suite),reason='Nur export function run(x) ohne externe Abhängigkeiten. Maximal 6000 Zeichen.')
            if len(code)<=6000 and re.match(r'^export\s+function\s+run\s*\(',code) and not re.search(r'\b(import|require|process|globalThis|eval|Function|fetch|WebAssembly|Date|random)\b',code):
                tests=safe(sandbox.verify(image,code,suite))
            tests['salt']=salt
            (folder/'modul.mjs').write_text(code+'\n')
            dump(folder/'tests.json',tests)
            s['phase']=folder.name+' Tests protokolliert'
            save(s)
    ok=tests['ok'] and all(record[k]['urteil']!='reparieren' for k in ['Kritiker','Fachdidaktiker'])
    dump(folder/'bericht.json',dict(roles=record,tests=tests,contract=TASKS[name],approved=False))
    s['rounds'].append(dict(name=name,attempt=attempt,ok=ok,passed=tests['passed'],total=tests['total'],path=folder.name))
    s['lessons'].append(name+' · '+record['Wissensmanager']['befund'][:350])
    if ok:
        path=ROOT/'kandidaten'
        path.mkdir(exist_ok=True)
        (path/(name+'.mjs')).write_text(code+'\n')
    s['phase']=folder.name+' abgeschlossen'
    save(s)
    return ok,{'code':code[:3300],'test':json.dumps(tests,ensure_ascii=False)[:1300],
              'kritik':record['Kritiker']['befund'][:420],'didaktik':record['Fachdidaktiker']['befund'][:420]}

def start():
    manifest=json.loads((HERE/'start.json').read_text())
    if manifest!=dict(task='OSKAR-0b9f576c',prior=money.PRIOR,limit=money.LIMIT,base=BASE):
        raise ValueError('manifest')
    if ROOT.exists() or subprocess.check_output(['git','-C','results','rev-parse','HEAD'],text=True).strip()!=BASE:
        raise ValueError('existing mission or baseline drift')
    if os.environ.get('GITHUB_RUN_ATTEMPT')!='1' or os.environ.get('GITHUB_REPOSITORY')!='HerrLoeffler/Hausaufgabe':
        raise ValueError('context')
    rows=fixtures()
    image=sandbox.prepare()
    if money.request('models/'+money.MODEL)['id']!=money.MODEL:
        raise ValueError('model')
    s=dict(**manifest,run=int(os.environ['GITHUB_RUN_ID']),controller=os.environ['GITHUB_SHA'],
           pending=None,receipts=[],rounds=[],lessons=[],phase='Start mit 200 Gegenproben',status='In Arbeit',image=image)
    save(s)
    deadline=time.monotonic()+120*60
    try:
        for name in TASKS:
            previous=None
            for attempt in range(1,4):
                if money.free(s)<len(ROLES)*money.HOLD:
                    s['status']='Budgetgrenze erreicht'
                    return
                if time.monotonic()>deadline:
                    s['status']='Zeitgrenze erreicht · Zwischenstand prüfen'
                    return
                passed,previous=run_round(s,name,attempt,previous,rows,image,
                  'Bestehende Werkbank #484. 10 Familien mit je 20 Varianten. execute(open) liefert id, seed, revision, prompt, data und source. execute(score) validiert serverseitig, bei Unsicherheit points=null. Keine Neuerstellung dieser Aufgaben.')
                if passed:
                    break
        s['status']='Zur technischen Prüfung bereit' if sum(t['ok'] for t in s['rounds'])==len(TASKS) else 'Serie beendet · Nacharbeit offen'
    except Exception as e:
        s['status']='Blockiert · '+(f'HTTP {e.code}' if isinstance(e,urllib.error.HTTPError) else type(e).__name__)
        if s['pending']:
            s['status']+=' · Kostenabgleich nötig'
        raise
    finally:
        s['phase']='Abschluss · '+s['phase']
        save(s)
if __name__=='__main__':
    try:
        start()
    except Exception as e:
        print('Angehalten, kein automatischer Neustart:',type(e).__name__,flush=True)
        sys.exit(1)
