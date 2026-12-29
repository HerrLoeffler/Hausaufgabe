from pathlib import Path
import html, json, os, subprocess
from money import total, PRIOR, LIMIT, free
from contracts import TASKS
OUT='automation/oskar-results-0b9f576c'
URL='https://github.com/HerrLoeffler/Hausaufgabe'
LINK=URL+'/tree/'+OUT+'/laborbericht'
ROOT=Path('results/laborbericht')

def dump(path,value):
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_text(json.dumps(value,ensure_ascii=False,indent=2,allow_nan=False)+'\n')

def snapshot(s):
    used=total(s)
    held=(s['pending'] or {}).get('hold',0)
    tech=sum(t['ok'] for t in s['rounds'])
    safe=(used+held+10000*len(s['receipts']))*1.5/1e6
    return (f"{s['status']} · {tech}/{len(TASKS)} technische Modulprüfungen bestanden · "
            f"{len(s['receipts'])} API-Belege · {used/1e6:.6f} USD kalkuliert inkl. Vorverbrauch · "
            f"{safe:.4f} EUR inkl. Sicherheitspuffer und Reservierungen / 30 EUR")

def report(s,root=ROOT):
    dump(root/'konto.json',s)
    lines=['# Oskars Aufgabenlabor','',snapshot(s),'',
       'Das Labor entwickelt und prüft wiederverwendbare Software. Die zehn früheren Modelle dienen als Testdaten. Kein Modell ist für Lehrkräfte veröffentlicht.','',
       '[GitHub-Lauf]('+URL+'/actions/runs/'+str(s['run'])+') · [Entwicklungsauftrag]('+URL+'/pull/486) · [Kostenprotokoll](konto.json) · [Vorschau herunterladen](./Labor.html)','',
       'Die Vorschau lässt sich nach dem Herunterladen offline öffnen. Die anklickbaren Berichte enthalten Testergebnisse und Gegenbeispiele.','',
       '| Modul | Runde | Tests | Ergebnis | Belege |','|---|---:|---:|---|---|']
    details=[]
    for t in s['rounds']:
        n=t['path']
        badge='geprüfter Kandidat' if t['ok'] else 'Nacharbeit'
        lines.append(f"| {t['name']} | {t['attempt']} | {t['passed']}/{t['total']} | {badge} | [Bericht]({n}/bericht.json) · [Code]({n}/modul.mjs) |")
        data=json.loads((root/n/'bericht.json').read_text())
        parts=''.join('<h3>'+html.escape(role)+'</h3><p>'+html.escape(v['befund'])+'</p><p>'+html.escape(v['naechsterTest'])+'</p>' for role,v in data['roles'].items())
        details.append('<details><summary>'+html.escape(t['name'].capitalize()+' · '+badge+f" · {t['passed']}/{t['total']}")+'</summary><p>'+html.escape(TASKS[t['name']])+'</p>'+parts+'<pre>'+html.escape(json.dumps(data['tests'],ensure_ascii=False,indent=2))+'</pre></details>')
    lines+=['','## Was ist noch offen?','',
      'Fachprüfung, Bedienung auf echten Geräten, Übernahme in Remy, Änderungen in Emmi, echte synthetische Abgabe, Wilma und menschliche Freigabe bleiben getrennte Schritte. Die Rollenurteile sind keine Schulfreigabe.','',
      'Kalkulation in Mikro-USD aus dem Tokenverbrauch, inklusive 0,083788 USD aus dem bisherigen Auftrag. Für die Obergrenze rechnen wir vorsorglich 1 USD als 1,50 EUR und addieren 0,01 USD je Abruf. Kein Rechnungsbetrag. Offene Reservierungen sperren jeden weiteren Versand.','',
      'Aktueller Schritt · '+s['phase']]
    (root/'README.md').write_text('\n'.join(lines)+'\n')
    (root/'Labor.html').write_text("""<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none';style-src 'unsafe-inline'"><title>Oskars Laborprotokoll</title>
<style>body{background:#f4f4ed;color:#153431;max-width:860px;margin:6vh auto;padding:0 20px;font:17px/1.5 system-ui}h1{font-size:clamp(34px,6vw,57px);letter-spacing:-.05em;line-height:1.04}header{background:#154c44;color:white;padding:28px;border-radius:20px;margin:24px 0}details{margin:10px 0;padding:16px;background:white;border-radius:12px;overflow-wrap:anywhere}summary{cursor:pointer;font-weight:650}h3{margin-bottom:4px}p{margin-top:4px}pre{white-space:pre-wrap;font-size:14px}small{color:#35625c;font-weight:bold}</style>
<small>GRADECREW · ENTWICKLUNG</small><h1>Oskars Aufgabenlabor</h1><header>"""+html.escape(snapshot(s))+'</header><p>Jede Zeile zeigt die Stellprobe eines Softwaremoduls. Aufklappen für Begründung, Gegenproben und nächste Schritte.</p>'+''.join(details)+'<h2>Vor der Freigabe</h2><p>'+html.escape(lines[-5])+'</p></html>')

def save(s):
    report(s)
    def git(*args):
        return subprocess.check_output(['git','-C','results',*args],stderr=subprocess.PIPE,text=True).strip()
    git('add','--','laborbericht')
    git('-c','user.name=Oskar Labor','-c','user.email=41898282+github-actions[bot]@users.noreply.github.com','commit','-qm','OSKAR-0b9f576c · '+s['phase'])
    git('push','origin','HEAD:refs/heads/'+OUT)
    if git('ls-remote','origin','refs/heads/'+OUT).split()[0]!=git('rev-parse','HEAD'):
        raise RuntimeError('Unconfirmed checkpoint')
    Path(os.environ['RUNNER_TEMP'],'oskar-status').write_text(snapshot(s))
    print(snapshot(s),s['phase'],flush=True)
