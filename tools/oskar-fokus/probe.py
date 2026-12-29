"""OSKAR-0b9f576c: external, model-agnostic checks. Candidate code only enters isolated Docker."""
import json
import os
from pathlib import Path
import random
import re
import secrets
import subprocess
import sys
import tempfile
import unicodedata

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'oskar-ci'))
from sandbox import CHECK, canonical, restrict

CONTRACT = """Nur eine reine synchrone JavaScript-Funktion export function run(x) { ... }. Kein Import, Zufall, Hostzugriff oder Seiteneffekt. Konstruktion und Bewertung vollständig aus x ableiten. Unveränderliche Eingabe {op,seed,actions}. seed ist eine beliebige nichtnegative ganze Zahl, auch unbekannte Werte außerhalb der ersten 20. actions ist eine Liste von 0-basierten Indizes der jeweils sichtbaren choices. Keine Annahme über feste Seeds oder Modellnamen.
op==='cases' erhält actions=[] und liefert exakt {solution,alternative,partial,wrong}. Vier verschiedene vollständige gültige Aktionslisten, mit 2,2,1,0 Punkten, zweite richtige fachlich begründet. Keine Verzweigung im Bewertungsweg nach Testfällen. Die Lösung aus der Fachregel herleiten. Alle Referenzen mitspielen.
op==='play' liefert exakt {prompt,material,choices,score}. prompt und material sind kurze nichtleere deutsche Klartext-Strings, auch am Ende. choices ist ein Array aus 2 bis 8 verschiedenen nichtleeren Beschriftungen oder beim Abschluss []. Kein HTML, keine Links, keine Lösungshinweise, Punkte oder Fortschrittsbewertung in sichtbaren Texten. Start actions=[] und ALLE Zwischenstände score=0. Abschluss erst nach 2 bis 6 Handlungen, choices=[], score als Zahl 0,1 oder 2. Ungültige Indizes, Typfehler in actions und weitere Schritte nach Abschluss immer 0 Punkte. Verlauf vollständig validieren.
Eine Handlung muss eine Folgerung ermöglichen. Unterschiedliche erste Eingriffe müssen an verschiedenen Beobachtungen im material erkennbar sein. Erzeuge für unterschiedliche Seeds inhaltlich verschiedene Startdaten. Variiere richtige Wege. Kein festes Klickmuster, keine Abkürzung, mit zufälligem Klicken selten volle Punkte. Prüfe widersprechende Erklärungen, Alternativen und Teilwissen schlüssig. Kein Kommentar außerhalb des Moduls."""

_PATHS = {'solution': 2, 'alternative': 2, 'partial': 1, 'wrong': 0}
_UNSAFE = re.compile(r'https?://|www\.|[\w.+-]+@[\w.-]+\.[a-z]{2,}|<(?:/|[a-z!])[^>]*>|[\x00-\x08\x0b-\x1f\u202a-\u202e\u2066-\u2069]|'
                     r'✅|❌|✓|☑|✔|(?:musterlösung|lösungsschlüssel|richtige antwort|correct answer|ergebnis|punkte|score|lösung)\s*[:=]|'
                     r'\b\d+\s*(?:von\s*\d+\s*)?punkte?\b', re.I)


def _batch(image, code, inputs):
    """Fixed runner from the existing sandbox, without exposing reference answers or secrets."""
    if not inputs:
        return []
    if not re.fullmatch(r'sha256:[a-f0-9]{64}', image) or not 1 <= len(code) <= 48000:
        raise ValueError('image/code')
    name = 'oskar-focus-' + secrets.token_hex(8)
    cmd = ['docker', 'run', '--name', name, '--rm', '--pull=never', '-i', '--network=none',
           '--read-only', '--cap-drop=ALL', '--security-opt=no-new-privileges', '--user=65534:65534',
           '--pids-limit=24', '--memory=192m', '--cpus=1', '--log-driver=none', image,
           'node', '--max-old-space-size=96', '--input-type=module', '-e', CHECK]
    env = {'PATH':os.environ['PATH']}
    with tempfile.TemporaryFile() as out:
        try:
            subprocess.run(cmd, input=canonical(dict(code=code.strip(), inputs=inputs)).encode(),
                           stdout=out, stderr=subprocess.DEVNULL, env=env, check=True, timeout=16, preexec_fn=restrict)
            out.seek(0)
            rows = json.load(out)
            if type(rows) is not list or len(rows) != len(inputs):
                raise ValueError('invalid rows')
            return [x.get('value') if type(x) is dict and set(x) == {'value'} else None for x in rows]
        finally:
            subprocess.run(['docker','rm','-f',name],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,env=env,timeout=10)


def _valid_seed(seed):
    return type(seed) is int and 0 <= seed <= 2**53-1


def _text(x):
    return type(x) is str and 0 < len(x.strip()) <= len(x) <= 1800 and not _UNSAFE.search(x) and not re.search(r'[\ud800-\udfff]',x)


def _norm(s):
    return ' '.join(unicodedata.normalize('NFKC', s).casefold().split())


def _screen(v):
    if type(v) is not dict or set(v) != {'prompt','material','choices','score'}:
        return None
    if type(v['score']) is not int or v['score'] not in (0,1,2):
        return None
    c = v['choices']
    if (type(c) is not list or len(c) == 1 or len(c)>8 or
        not all(_text(x) and len(x)<=320 for x in c) or len({_norm(x) for x in c})!=len(c) or
        not _text(v['prompt']) or not _text(v['material']) or c and v['score']):
        return None
    return {k:v[k] for k in ('prompt','material','choices')}


def _request(seed, actions=(), op='play'):
    return {'seed':seed,'actions':list(actions),'op':op}


def _walk(frames, seed, actions):
    trace = []
    for i in range(len(actions)+1):
        v = frames[seed,tuple(actions[:i])]
        visible = _screen(v)
        if not visible:
            return dict(ok=False,score=0,done=False,trace=trace,reason='Ungültige Ansicht, Leck oder verfrühte Wertung',at=i)
        trace.append(visible)
        n = len(visible['choices'])
        if (not n and i<2) or (n and i==6) or (i<len(actions) and not (0 <= actions[i] < n)):
            return dict(ok=False,score=0,done=False,trace=trace,reason='Ungültige Aktionsfolge oder Schrittlänge',at=i)
    return dict(ok=True,score=v['score'],done=not n,trace=trace)


_ERRORS = (ValueError,TypeError,KeyError,OverflowError,RecursionError,subprocess.SubprocessError,OSError)


def replay(image,code,seed,actions):
    failed = dict(ok=False,score=0,done=False,trace=[])
    if not (_valid_seed(seed) and type(actions) is list and len(actions)<=6 and
            all(type(a) is int and 0<=a<8 for a in actions)):
        return dict(failed,reason='Aktionsliste ungültig')
    try:
        queries = [_request(seed,actions[:i]) for i in range(len(actions)+1)]
        results = _batch(image,code,queries)
        return _walk({(seed,tuple(q['actions'])):v for q,v in zip(queries,results)},seed,actions)
    except _ERRORS:
        return dict(failed,reason='Keine verlässliche Sandbox-Antwort')


def _paths(ref):
    return (type(ref) is dict and set(ref)==set(_PATHS)
            and all(type(p) is list and 2<=len(p)<=6 and all(type(a) is int and 0<=a<8 for a in p)
                    for p in ref.values()) and len({tuple(p) for p in ref.values()})==4)


def evaluate(image,code,seeds):
    seeds=list(seeds)
    report=dict(ok=False,passed=0,total=len(seeds),defects=[],public=[],private=[])
    if not seeds or len(seeds)>64 or not all(map(_valid_seed,seeds)) or len(set(seeds))!=len(seeds):
        report['defects'].append({'reason':'Unterschiedliche nichtnegative Startwerte erforderlich'})
        return report
    try:
        return _evaluate(image,code,seeds,report)
    except _ERRORS:
        # A partial report is never permission to proceed.
        report.update(ok=False,passed=0,public=[],private=[],defects=[{'reason':'Syntax, Laufzeit, Ausgabe oder Isolation der Sandbox prüfen'}])
        return report


def _evaluate(image,code,seeds,report):
    defects={}
    rejected=set()
    def reject(s,reason,p=(),**extra):
        rejected.add(s)
        entry=dict(seed=s,actions=list(p),reason=reason,**extra)
        if reason not in defects or len(p)<len(defects[reason]['actions']):
            defects[reason]=entry

    refs = dict(zip(seeds,_batch(image,code,[_request(s,op='cases') for s in seeds])))
    starts = dict(zip(seeds,_batch(image,code,[_request(s) for s in seeds])))
    first, frames, requests, valid = {}, {}, set(), {}
    for s in seeds:
        screen=_screen(starts[s])
        if not screen or not screen['choices']:
            reject(s,'Startansicht unspielbar, Zusatzfelder, Lösungshinweis oder vorzeitige Punkte')
        else:
            report['public'].append(dict(seed=s,**screen))
            key=(_norm(screen['material']),tuple(sorted(_norm(t) for t in screen['choices'])))
            if key in first:
                reject(s,'Startmaterial wiederholt sich',also=first[key])
            first[key]=s
        ref=refs[s]
        if not _paths(ref):
            reject(s,'Vier verschiedene vollständige Referenzwege fehlen')
            continue
        if not screen or not screen['choices']:
            continue
        valid[s]=ref
        report['private'].append(dict(seed=s,**ref))
        for path in ref.values():
            requests.update((s,tuple(path[:i])) for i in range(len(path)+1))
        requests.update((s,(idx,)) for idx in range(len(screen['choices'])))

    def fetch(keys):
        todo=sorted(keys-frames.keys())
        for i in range(0,len(todo),1200):
            group=todo[i:i+1200]
            vals=_batch(image,code,[_request(s,p) for s,p in group])
            frames.update(zip(group,vals))

    fetch(requests)
    # Independent malformed answer probes, including a valid answer with extra data.
    bad=[]
    for s,ref in valid.items():
        path=ref['solution']
        for p in [[-1],[99],path+[0],path[:-1]+[99],[str(path[0])]+path[1:],[True]+path[1:]]:
            bad.append(_request(s,p))
    if bad:
        for q,v in zip(bad,_batch(image,code,bad)):
            if not isinstance(v,dict) or type(v.get('score')) is not int or v['score']!=0:
                reject(q['seed'],'Ungültiger oder verlängerter Weg muss 0 ergeben',q['actions'])
    for s,ref in valid.items():
        if frames[s,()]!=starts[s]:
            reject(s,'Abweichender Start bei Wiederöffnung')
        observations=set()
        for i in range(len(starts[s]['choices'])):
            u=_walk(frames,s,[i])
            if not u['ok']:
                reject(s,u['reason'],[i])
            else:
                observations.add(_norm(u['trace'][-1]['material']))
        if len(observations)<2:
            reject(s,'Erster Eingriff erzeugt keine unterscheidbare Beobachtung')
        for k,score in _PATHS.items():
            p=ref[k]
            result=_walk(frames,s,p)
            if not result['ok']:
                reject(s,result['reason'],p[:result['at']+1],case=k)
            elif not result['done'] or result['score']!=score:
                reject(s,'Referenzweg falsch gewertet oder nicht abgeschlossen',p,case=k,
                       expected=score,observed=result['score'])
    # Compare identical answer paths after unrelated actions in another process.
    if valid:
        keys=[(s,tuple(valid[s]['solution'])) for s in reversed(valid)]
        fresh=_batch(image,code,[_request(s,p) for s,p in keys])
        for (s,p),v in zip(keys,fresh):
            if frames[s,p]!=v:
                reject(s,'Wiederholung änderte Ergebnis oder Ansicht',p)
    _guess(valid,frames,fetch,reject,report)
    report.update(ok=not rejected,passed=len(seeds)-len(rejected),defects=list(defects.values()),
                  failedSeeds=sorted(rejected))
    return report


def _guess(valid,frames,fetch,reject,report):
    # Dynamic, legal choices. No grading information enters the sampling strategy.
    walkers=[]
    for s in valid:
        for policy in range(26):
            walkers.append((s,policy,(),random.Random(91_721+s*67+policy)))
    wins={0:[],1:[]}
    passed=trials=0
    for depth in range(7):
        if not walkers:
            break
        fetch({(s,p) for s,k,p,rng in walkers})
        more=[]
        for s,k,p,rng in walkers:
            v=frames[s,p]
            screen=_screen(v)
            if not screen or (depth==6 and screen['choices']) or (depth<2 and not screen['choices']):
                reject(s,'Blindprobe findet unzulässigen Zustand oder Sackgasse',p)
                continue
            if not screen['choices']:
                if k<2:
                    if v['score']==2:
                        wins[k].append((s,p))
                else:
                    trials+=1
                    passed+=int(v['score']==2)
                continue
            n=len(screen['choices'])
            idx=0 if k==0 else n-1 if k==1 else rng.randrange(n)
            more.append((s,k,p+(idx,),rng))
        walkers=more
    report['guess']=dict(attempts=trials,full=passed,firstFull=len(wins[0]),lastFull=len(wins[1]))
    for paths in wins.values():
        if len(valid)>=8 and len(paths)*2>=len(valid):
            for s,p in paths:
                reject(s,'Immer erste oder letzte Wahl erzielt zu oft volle Punkte',p)
    if trials>=192 and passed*3>trials:
        for s in valid:
            reject(s,'Mehr als ein Drittel der Zufallsversuche mit voller Punktzahl',full=passed,trials=trials)
