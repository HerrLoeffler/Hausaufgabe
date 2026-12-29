"""Cross-module replay. The controller never imports generated source."""
from pathlib import Path
import sys, json, os, hashlib, subprocess
HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parent/'oskar-ci'))
from contracts import GATES,TASKS,cases
from run import fixtures,BASE,ROLES
from report import ROOT,dump,LINK
from money import free,total
from sandbox import prepare,verify

MODES={'edit':'Überarbeitung und Wiederöffnung','undo':'Änderung zurücknehmen','loss':'Unzulässige Umwandlung in ein Auswahlfeld','stale':'Abgabe aus alter Fassung','fault':'Alternative fälschlich abgewertet','duplicate':'Gleiche Bedienhandlung mit anderer Geschichte'}
def sample(row,mode):
    student={k:row[k] for k in ('id','seed','revision','prompt','data')}
    student['data']={k:v for k,v in student['data'].items() if k not in ('exampleId','sceneId')}
    if mode!='undo':
        student['revision']+='-v2'
        student['prompt']+=' Prüfe deine Eingabe.'
    manual=None in row['checks'].values()
    grade='block' if mode in ('stale','fault') else 'manual' if manual else 'pass'
    route={'loss':'repair','stale':'repair','fault':'change','duplicate':'repair'}.get(mode,'human' if manual else 'review')
    expected=dict(student=student,same=mode!='loss',submission=dict(seq=2,submitted=False,answer=False) if mode=='stale' else dict(seq=3,submitted=True,answer=row['answer']),grade=grade,route=route,novelty='variant' if mode=='duplicate' else 'review',
        missing=[g for g in GATES if g not in ['resume','undo'] and not (g=='blind' and route=='review')])
    return dict(row=row,mode=mode),expected

def join(sources):
    if set(sources)!=set(TASKS): raise ValueError('incomplete')
    return 'const M={'+',\n'.join(k+':(()=>{'+sources[k].strip().removeprefix('export ')+'\nreturn run;})()' for k in TASKS)+'};\n'+(HERE/'kette.js').read_text()

def audit():
    head=subprocess.check_output(['git','-C','results','rev-parse','HEAD'],text=True).strip()
    state=json.loads((ROOT/'konto.json').read_text())
    if state['run']!=52525484854 or state['controller']!='16b7fab160a6af2e4dce776abc11bfd589f4924b' or state['status']=='In Arbeit':
        raise ValueError('Run not finished or wrong source')
    if free(state)<0 or state['pending']:raise ValueError('Accounting')
    if state['base']!=BASE:raise ValueError('Wrong fixtures')
    rows=fixtures(Path('baseline/tools/oskar-werkbank'))
    image=prepare()
    candidates={}
    table=[]
    for name in TASKS:
        approved=[t for t in state['rounds'] if t['name']==name and t['ok']]
        if len(approved)!=1:
            table.append('| '+name+' | offen | – |')
            continue
        t=approved[0]
        if t['path']!=str(state['rounds'].index(t)+1).zfill(2)+'-'+name: raise ValueError('Round')
        path=ROOT/t['path']
        data=json.loads((path/'bericht.json').read_text())
        proof={r['key'] for r in state['receipts'] if r['status']=='completed'}
        if not all(t['path']+'/'+role in proof for role in ROLES):raise ValueError('Receipts')
        code=(ROOT/'kandidaten'/(name+'.mjs')).read_text().strip()
        if code!=data['roles']['Entwickler']['code'].strip():raise ValueError('Changed candidate')
        check=verify(image,code,cases(name,rows,1929881))
        if check['ok']: candidates[name]=code
        table.append(f"| [{name}](../{t['path']}/bericht.json) | {check['passed']}/{check['total']} | {hashlib.sha256(code.encode()).hexdigest()[:10]} |")
    counts=[]
    passed=0
    out=ROOT/'kette'
    out.mkdir(exist_ok=False)
    if len(candidates)==len(TASKS):
        code=join(candidates)
        for mode,title in MODES.items():
            tests=[sample(row,mode) for row in rows]
            result=verify(image,code,tests)
            dump(out/(mode+'.json'),result)
            passed+=result['passed']
            counts.append(f"| [{title}]({mode}.json) | {result['passed']}/{result['total']} |")
    complete=passed==len(rows)*len(MODES)
    msg=(f'{passed}/1200 Kettentests bestanden' if counts else f'{len(candidates)}/8 Module nachgewiesen. Kettentest gesperrt')
    lines=['# Das Aufgabenlabor im Zusammenspiel','',msg,'','[Zurück zum Laborbericht](../README.md) · [Belege](../konto.json)','',
    'Die Prüfung verbindet die acht Module in einer isolierten Testumgebung. Sie verwendet je 20 Varianten der zehn früheren Modelle. Die sechs Durchläufe testen Unterschiede zwischen erwarteten und tatsächlichen Übergaben.','',
    '## Ablauf','', 'Eine Lehrkraft ändert den Auftrag und öffnet ihn erneut. Die Schüleransicht bekommt nur das benötigte Material. Nach der Abgabe folgen verspätete Nachrichten. Das Labor prüft Bewertung, Neuheit und weiteren Bearbeitungsbedarf. Eine frühere Freigabe darf nie für die neue Fassung gelten.','',
    '| Szenario | Bestanden |','|---|---:|',*counts,'',
    '## Erneute Einzelprüfung','', '| Modul und Rollenbericht | Bestanden | Code-ID |','|---|---:|---|',*table,'',
    '## Entscheidung','',('Für die persönliche technische Abnahme vorbereitet.' if complete else 'Fehlende oder fehlerhafte Module vor der persönlichen technischen Abnahme nacharbeiten.'),
    'Die Testbelege sind synthetisch. Echte Nutzung im Editor, Remy, Emmi, Wilma, Geräte- und Fachprüfung sowie die Entscheidung der Lehrkraft sind offen. Keine Veröffentlichung.','',
    'Geprüfter Ergebnisstand `'+head+'`.']
    (out/'README.md').write_text('\n'.join(lines)+'\n')
    with (ROOT/'README.md').open('a') as f:f.write('\n## Gemeinsame Prüfung\n\n['+msg+'](kette/README.md)\n')
    Path(os.environ['RUNNER_TEMP'],'kette-result').write_text(msg)
if __name__=='__main__':audit()
