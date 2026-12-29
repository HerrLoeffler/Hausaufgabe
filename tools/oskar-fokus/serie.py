"""One model at a time. Persist every API receipt, every attempt and each controlled comparison."""
import os, json, sys, secrets, time, urllib.error, subprocess, re
from pathlib import Path
from konto import (ROOT, DIR, ORIGIN, sha, dump, require, safe, money, open_state, save, free, Budget,
                   Short, Integrity, totals, STRONG)
from rollen import ask,play,compact
from run import fixtures,BASE
from contracts import cases
import sandbox, probe, spiel

HERE=Path(__file__).parent
BASELINE=Path('baseline/tools/oskar-werkbank')
def source():
    fundus=json.loads((BASELINE/'fundus/brief.json').read_text())
    techniques=json.loads((BASELINE/'fundus/inventar.json').read_text())['techniques']
    return dict(fundus=fundus,transfer=[{k:t.get(k) for k in ('action','transfer')} for t in techniques][:18],
        weitereVorarbeiten=['Netzplanung bei verschiedenen Lasten','Sichtfelder mit Sperren','Quellen vergleichen, Doppelzählung und Widerruf'])
def reference(image):
    rows=fixtures(BASELINE)
    result={}
    for name in ('schueler','bewertung'):
        code=(ROOT/'kandidaten'/(name+'.mjs')).read_text()
        result[name]=sandbox.verify(image,code,cases(name,rows,38751253))
        require(result[name]['ok'])
    return result

def load(folder,name):
    return json.loads((folder/(name+'.json')).read_text())
def new_model(s):
    k=s['focusCount']+1
    tag=f'M{k:02d}'
    folder=DIR/tag
    folder.mkdir()
    target=ask(s,folder,'Oskar',dict(nummer=k,bestand=source(),ausgeschlossen=s['dismissed'][-15:],
        gelernt=s['experience'][-5:],anforderung='Ein neues fachliches Problem, keine Sammlung. Nach einer abgeschlossenen Arbeit Mechanik und Fach wechseln. Keine bloßen Auswahlketten. Eine Wahl greift in den Zustand ein.'))
    s['focusCount']=k
    s['focus']=target['titel']+' · '+target['ziel']
    s['active']=dict(tag=tag,target=target,turn=0,best=None,last=None,failed={},open=[],phase='Erstversuch',
      seeds=[secrets.randbelow(900000)+i*1000000 for i in range(20)])
    save(s,tag+' · Ziel fixiert',True)

def fingerprint(code):
    return sha(re.sub(r'\s+','',code).encode())
def compare_old(image,code,old,seed):
    if old is None:return []
    entries=old['examples'][:3]
    checks=[]
    for case in entries:
        previous=probe.replay(image,old['code'],case['seed'],case['actions'])
        after=probe.replay(image,code,case['seed'],case['actions'])
        labels=lambda v:[z['choices'][a] if 0<=a<len(z['choices']) else None for z,a in zip(v['trace'],case['actions'])]
        checks.append(dict(**case,vorher=previous,nachher=after,gleicheBedienfolge=labels(previous)==labels(after)))
    return checks
def cross(image,code,report):
    # Same continuation after a different first intervention. Compare evidence, not merely scores.
    result=[]
    for ref in report['private'][:2]:
        seed=ref['seed']
        actions=ref['solution']
        view=next((x for x in report['public'] if x['seed']==seed),None)
        if not view:continue
        i=(actions[0]+1)%len(view['choices'])
        one=probe.replay(image,code,seed,actions)
        other=probe.replay(image,code,seed,[i]+actions[1:])
        result.append(dict(seed=seed,weg=actions,gegenweg=[i]+actions[1:],ausgang=one,geaendert=other))
    return result

def revision(s,image):
    focus=s['active']
    focus['turn']+=1
    turn=focus['turn']
    tag=focus['tag']
    rid=f'{tag}-V{turn:02d}'
    folder=DIR/rid
    folder.mkdir()
    goal=focus['target']
    target={'id':tag,'ziel':goal,'fassung':turn,'auftrag':focus['phase'],'vorwissen':s['experience'][-4:],
            'offen':focus['open'][-3:]}
    last=load(DIR/focus['last'],'intern') if focus['last'] else None
    best=load(DIR/focus['best'],'intern') if focus['best'] else last
    if last:
        target['letzteGegenfaelle']=last['examples']
        target['beobachtungen']=last['issues'][:6]
    research=ask(s,folder,'Forscher',dict(**target,vergleich=source(),abgelehnt=s['dismissed'][-8:]))
    invention=ask(s,folder,'Erfinder',dict(**target,forschung=research,vertrag=probe.CONTRACT,
        vorherigerAnsatz=best['rule'] if best else None))
    product=ask(s,folder,'Entwickler',dict(**target,bisherigerCode=best['code'] if best else None,
        verbindlicheReparatur=focus['phase'],ideen=invention,befund=research,
        regeln='Für den gesamten Weg müssen auch alternative Lösungen anerkannt werden. Unterwegs keine Punkte. Vor der Abgabe dürfen Eingriffe nicht die Lösung verraten. Auch bei ungültigen oder zusätzlichen actions immer score 0 statt Ausnahme.'))
    code=product['code'].strip()
    if code.startswith('```'):
        code=re.sub(r'^\x60{3}[^\n]*\n|\x60{3}\s*$','',code).strip()
    # Do not write executable model files to the controller branch.
    okcode=code.startswith('export function run(') and len(code)<26000 and not re.search(r'\b(import|require|process|globalThis|eval|Function|fetch|WebAssembly|Date|random)\b',code)
    if not okcode:code=''
    if code:(folder/'modell.mjs').write_text(code+'\n')
    seeds=focus['seeds']+[secrets.randbelow(3000000)+30000000,secrets.randbelow(3000000)+52000000]
    report=probe.evaluate(image,code,seeds)
    dump(folder/'probe.json',safe(report))
    save(s,rid+' · 20 Varianten und zwei verdeckte Proben')
    defects=[d['reason'] for d in report['defects']]
    if not okcode:defects.append('Kein zulässiges vollständiges JS-Modul')
    if best and fingerprint(code)==fingerprint(best['code']):defects.append('Quelltext gegenüber der Bezugsfassung unverändert')
    evidence={}
    observations=[]
    technical=report['ok'] and not defects
    previous=compare_old(image,code,last,seeds[0]) if code and last and last['code'] else []
    conflicts=[]
    reviews={'Forscher':research['luecke'],'Erfinder':invention['wahl'],'Entwickler':product['aenderung']}
    if report['public']:
        standard=report['public'][0]['seed']
        for who,style,seed in [
          ('erstkontakt','Löse den Auftrag beim ersten Kontakt möglichst sorgfältig.',standard),
          ('unsicher','Du bist unsicher beim Lesen. Handle nach der naheliegenden Deutung und sage, wo etwas schwer verständlich war.',standard),
          ('transfer','Suche als geübtes Kind einen anderen fachlich tragfähigen Weg. Nutze nur die sichtbaren Angaben.',report['public'][-1]['seed'])]:
            observations.append(play(s,folder,who,style,image,code,seed))
        for o in observations:
            reviews['Testschüler · '+o['profil']]=('Weg '+str(o['aktionen'])+' · '+('Simulierte Wertung '+str(o['score'])+'/2' if o['done'] else 'unvollständig')+' · '+' '.join(str(n['huerde']) for n in o['beobachtungen']))[:700]
        # Independent assessment is committed before the assessor sees any key, score or peer review.
        expected=ask(s,folder,'Fachprognose',dict(sichtbareSchritte=observations[0]['trace'],auftrag='Erwarte 0 bis 2 Punkte ausschließlich nach sichtbarer Leistung.'))
        dump(folder/'blind.json',safe(observations))
        evidence['blindeWege']=[dict(profil=o['profil'],aktionen=o['aktionen'],fertig=o['done'],punkte=o['score'],
            huerden=[v['huerde'][:140] for v in o['beobachtungen'] if v['geraten'] or v['huerde']]) for o in observations]
        evidence['weg']=observations[0]['trace']
        if expected['punkte']!=str(observations[0]['score']):
            conflicts.append('Unabhängige Erwartung '+expected['punkte']+' gegenüber '+str(observations[0]['score'])+'/2. '+expected['begruendung'])
        if any(not o['done'] for o in observations):conflicts.append('Mindestens ein blinder Weg blieb unvollständig.')
        if any(o['score']==2 and o['beobachtungen'] and all(z['geraten'] for z in o['beobachtungen']) for o in observations):
            conflicts.append('Volle Punktzahl trotz vollständig geratenem Weg.')
        if not any(o['score']==2 for o in observations):conflicts.append('Keine blinde Probe erreichte eine vollständige Lösung.')
        preview=spiel.build(image,code,standard,goal['titel'])
        if preview:
            (folder/'Ausprobieren.html').write_text(preview)
        else:conflicts.append('Keine vollständige ausprobierbare Fassung innerhalb der technischen Grenzen.')
    else:
        expected={'punkte':'unklar'}
        conflicts.append('Keine sichere Startansicht für die blinde Prüfung.')
    evidence['vergleich']=cross(image,code,report)
    evidence['fruehereFehler']=previous
    dump(folder/'gegenproben.json',safe(evidence))
    sample=report['public']
    data={'fokus':goal,'fassung':rid,'code':code[:15000],'technik':report['defects'][:4],
          'raten':report.get('guess'),'beispiele':[sample[i] for i in sorted(set([0,len(sample)//2,len(sample)-1]))] if sample else [],
          'vorher':compact(previous,2600),'zielDerAenderung':focus['phase']}
    independent={}
    independent['Kritiker']=ask(s,folder,'Kritiker',dict(**data,eingriff=compact(evidence['vergleich'],4400)))
    independent['Lehrkraft']=ask(s,folder,'Lehrkraft',dict(**data,bestand=source(),wege=evidence.get('blindeWege',[])))
    independent['Didaktik']=ask(s,folder,'Didaktik',dict(**data,vorab=expected,weg=compact(evidence.get('weg',[]),4000),
        bewertung=evidence.get('blindeWege',[]),referenzen=report['private'][:3]))
    for k,v in independent.items():
        reviews[k]=v['urteil']+' · '+v['beobachtung']+' '+v['gegenfall']
        if v['urteil']!='tragfaehig':
            conflicts.append(k+' · '+v['gegenfall']+' '+v['eingriff'])
    # No vote can cancel a technical or substantive objection.
    dossier=dict(**target,technik=defects,beispiele=report['defects'][:4],wertungen=independent,
        widersprueche=conflicts,blindeProben=evidence.get('blindeWege',[]),aenderung=product['aenderung'],
        vorherNachher=compact(previous,2700),referenz=focus['best'],zielErreicht=technical and not conflicts)
    decision=ask(s,folder,'Entscheid',dossier)
    knowledge=ask(s,folder,'Wissensmanager',dict(**dossier,entscheidung=decision))
    reviews.update(Oskar=decision['befund'],Wissensmanager=knowledge['ursache']+' '+knowledge['grenze'])
    if not decision['behalten']:conflicts.append('Oskar · '+decision['ruecknahme'])
    issues=defects+conflicts
    ex=[dict(seed=d['seed'],actions=d.get('actions',[]),reason=d['reason']) for d in report['defects'] if 'seed' in d][:2]
    if observations:ex.append(dict(seed=report['public'][0]['seed'],actions=observations[0]['aktionen'],reason='Alter blinder Weg'))
    for i in evidence['vergleich'][:1]:
        if len(ex)<3:ex.append(dict(seed=i['seed'],actions=i['gegenweg'],reason='Anderer erster Eingriff'))
    risk=sum(v['urteil']!='tragfaehig' for v in independent.values())
    rank=[int(technical),int(not issues),report['passed'],-risk,-len(issues)]
    oldrank=best['rank'] if best else None
    regression=bool(best and (rank<oldrank or set(report.get('failedSeeds',[])).difference(best['failed']).intersection(focus['seeds'])))
    if regression:issues.append('Rückschritt gegenüber der gesicherten Bezugsfassung.')
    if not focus['best'] or (not regression and decision['behalten'] and rank>=oldrank):focus['best']=rid
    stamp=dict(code=code,rule=product['regel'],rank=rank,failed=report.get('failedSeeds',seeds),
               examples=ex,issues=issues,technical=technical)
    dump(folder/'intern.json',stamp)
    focus['last']=rid
    reason='technik' if not technical else decision['ursache']
    if issues and reason=='keine':reason='fachlogik'
    # The initial observation is not a repair. Count only unsuccessful targeted changes.
    before=focus.get('cause')
    if before and (before==reason or regression) and issues:
        focus['failed'][before]=focus['failed'].get(before,0)+1
    stuck=focus['failed'].get(reason,0)>=2 or (before and focus['failed'].get(before,0)>=2)
    if stuck:focus['open'].append(dict(ursache=before,fall=knowledge['kleinsterFall']))
    focus['cause']=reason
    focus['phase']=decision['auftrag']+' Prüfe erneut: '+decision['gegenprobe']+' Kontrollfall: '+knowledge['bewahrt']
    done=not issues and turn>=2 and best is not None and fingerprint(code)!=fingerprint(best['code'])
    switch=done or stuck or turn>=8
    if turn==1 and not issues:
        focus['phase']='Belastungsprobe an derselben Aufgabe. Bearbeite eine sinnvolle Lehrkraftänderung, erhalte die Wirkung und belege den fachlichen Unterschied. '+knowledge['naechsterTest']
    label='Prüfkandidat' if done else 'Offen zurückgestellt' if switch else 'Rücknahme und Reparatur' if regression else 'Gezielt überarbeiten'
    row=dict(id=rid,title=goal['titel'],goal=goal['ziel'],mechanism=product['regel'],change=product['aenderung'],
       next=focus['phase'],passed=report['passed'],total=report['total'],ok=technical,defects=issues,
       reviews=reviews,trace=observations[0]['trace'] if observations else [],decision=label,
       preview=(folder/'Ausprobieren.html').exists(),basis=focus['best'],codeHash=sha(code.encode()),approved=False)
    dump(folder/'beleg.json',row)
    s['revisions'].append(row)
    s['experience'].append(dict(id=rid,ursache=knowledge['ursache'],gegenfall=knowledge['kleinsterFall'],test=knowledge['naechsterTest'],belegt=not issues))
    if switch:
        s['dismissed'].append(dict(titel=goal['titel'],ziel=goal['ziel'],mechanik=product['regel'],entscheidung=label,grund=issues[:1],stand=focus['best']))
        s['active']=None
    save(s,rid+' · '+label,True)

def start(slot):
    trigger=json.loads((HERE/'fortsetzung.json').read_text())
    require(trigger==dict(task='OSKAR-0b9f576c',fromResult=ORIGIN,limit=30000000,priorReceipts=36))
    require(os.environ.get('GITHUB_RUN_ATTEMPT')=='1' and os.environ.get('GITHUB_REPOSITORY')=='HerrLoeffler/Hausaufgabe')
    require(os.environ.get('GITHUB_REF')=='refs/heads/feature/oskar-actions-0b9f576c' and slot in (1,2,3))
    s=open_state(int(os.environ['GITHUB_RUN_ID']),os.environ['GITHUB_SHA'],slot)
    if s is None:return
    if slot==1:s.update(experience=[],dismissed=[],active=None)
    deadline=time.monotonic()+106*60
    s['continuation']=False
    try:
        image=sandbox.prepare()
        result=reference(image)
        dump(DIR/f'kontrolle-{slot}.json',result)
        s['focusImage']=image
        save(s,'Vorprüfung · 200 Altvarianten und zwei frühere Module bestätigt',True)
        while time.monotonic()<deadline:
            # Leave enough for one bounded call. Every individual call reserves its full upper bound again.
            if free(s)<70000: raise Budget()
            if s['active'] is None:
                new_model(s)
            revision(s,image)
        s['continuation']=slot<3
        s['status']='Fortsetzung vorgemerkt' if slot<3 else 'Zeitgrenze erreicht · Stand gesichert'
    except Budget:
        s['status']='Budgetgrenze · Rest für nächsten abgesicherten Schritt zu klein'
    except Short:
        s['status']='Unterbrochen · Auch die gekürzte Ausgabe war unvollständig'
        raise
    except Exception as e:
        s['status']='Blockiert · '+(f'HTTP {e.code}' if isinstance(e,urllib.error.HTTPError) else type(e).__name__)
        if s['pending']:s['status']+=' · Reservierung offen'
        raise
    finally:
        save(s,'Abschnitt '+str(slot)+' · '+s['phase'][-85:],True)
        Path(os.environ['RUNNER_TEMP'],'oskar-status').write_text(totals(s))
if __name__=='__main__':
    try: start(int(sys.argv[1]))
    except Exception as e:
        import traceback
        print('Stopp',type(e).__name__,[(Path(x.filename).name,x.lineno) for x in traceback.extract_tb(e.__traceback__)],flush=True)
        sys.exit(1)
