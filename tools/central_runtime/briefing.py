"""Deterministic local reports. No model, deployment or external transport."""
from datetime import date, timedelta
import hashlib
import os
from .store import now

def write_report(office,ident,case):
    view = office.view()
    today = date.today()
    cutoff = (today-timedelta(days=14)).isoformat()
    title = ('Arbeitsstand · '+case['title']) if case else 'GradeCrew · Tagesbericht'
    lines = ['# '+title,'','Stand '+today.strftime('%d.%m.%Y'),'']
    def section(heading,rows,empty='Keine Einträge.'):
        lines.extend(['## '+heading,'']+['- '+v for v in rows or [empty]]+[''])
    def date_label(obj):
        return (obj.get('at') or 'ohne Datum')[:10]
    def personal(row):
        return row.get('state') not in ('archive','done') and (row.get('state')=='focus' or row.get('incident') or (row.get('due') or '9999')<=today.isoformat())
    def action(row):
        return ' · '.join(v for v in [row['title'],row.get('responsible'),row.get('due'),row.get('next') or row.get('text')] if v)
    def linked(row):
        return not case or row.get('caseId')==case['id']
    def proof(row):
        ids = ', '.join('#'+str(n) for n in row.get('numbers',[]))
        return ' · '.join(v for v in [row['title'],date_label(row),ids,row['summary']] if v)
    cases = [case] if case else view['cases']
    records = [row for row in view['records'] if linked(row) and row['state'] not in ('done','archive')]
    orders = [row for row in view['orders'] if linked(row)]
    if case:
        lines.extend([proof(case),'','Nächster Schritt: '+case['next'],''])
        if case.get('unlisted'):
            lines.extend(['Zuletzt gespeichert. In der offenen Liste nicht mehr enthalten.',''])
    section('Für Martin',[action(row) for row in cases+records if personal(row)]+
            [r['title']+' · '+(r.get('question') or {}).get('text',r.get('error','')) for r in orders if r['state'] in ('waiting_user','unknown','needs_attention')],
            'Keine aktuellen Rückfragen oder fälligen persönlichen Aufgaben erfasst.')
    if not case:
        section('Aktuelle Vorgänge',[proof(r) for r in cases if r['at'][:10]>=cutoff and not r['unlisted']][:12])
    section('Warten auf Rückmeldung',[action(r) for r in cases+records if r['state']=='waiting'])
    section('Aufträge in Arbeit',[r['title']+' · '+(r.get('specialistLabel') or 'Zentrale') for r in orders if r['state'] in ('saved','waiting_connection','routing','running')])
    section('Letzte Ergebnisse',[r['title']+' · '+r['resultPreview'] for r in orders if r['state']=='answered' and r.get('kind')!='briefing'][:5])
    section('Ziele und Entscheidungen',[r['title']+' · '+r['text'] for r in records if r['kind'] in ('goal','decision')][:15])
    if case:
        section('Belege',[r['title']+' · '+r['url'] for r in case['links']['pulls']+case['links']['issues']+case['links']['registry']])
    section('Quellenstand',[name+' · '+(src.get('lastSuccess') or 'kein Abruf')+(' · Abgleich offen' if src.get('error') else '') for name,src in view['sources'].items()])
    lines.extend(['Entwürfe und lokale Ergebnisse erteilen keine Freigabe.',''])
    body = '\n'.join(lines)
    folder = office.store.root/'reports'
    folder.mkdir(mode=0o700,exist_ok=True)
    path = folder/(ident+'.md')
    tmp = path.with_suffix('.tmp')
    with tmp.open('w',encoding='utf-8') as file:
        os.chmod(tmp,0o600)
        file.write(body)
        file.flush()
        os.fsync(file.fileno())
    os.replace(tmp,path)
    return dict(title=title,state='answered',specialistLabel='Lokal erstellt',result='Der Bericht liegt in der Zentrale bereit.',
                report=body,sha256=hashlib.sha256(body.encode()).hexdigest(),updatedAt=now())
