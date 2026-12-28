"""Deterministic local reports. No model, deployment or external transport."""
from datetime import date, datetime, timedelta
import hashlib
import os
from .store import now
from .office_cases import short

def local_day(stamp):
    if not stamp:
        return ''
    try:
        if len(stamp)==10:
            return date.fromisoformat(stamp).isoformat()
        return datetime.fromisoformat(stamp.replace('Z','+00:00')).astimezone().date().isoformat()
    except (TypeError,ValueError):
        return ''

def active(row):
    return row.get('state') not in ('archive','done')

def reference(row):
    numbers = row.get('numbers',[])
    return ', '.join('#'+str(n) for n in numbers[:4]) or (row.get('ref','') if row.get('ref','').startswith('GC-') else '')

def action(row,details=True):
    status = row.get('incident') or row.get('next') or (row.get('text') if details else '')
    return ' · '.join(dict.fromkeys(v for v in [row['title'],reference(row),row.get('responsible'),row.get('due'),status] if v))

def agenda(cases,records,orders,today,details=True):
    day = today.isoformat()
    cutoff = (today-timedelta(days=13)).isoformat()
    items = []
    for row in orders:
        if row.get('dismissed') or row['state']=='cancelled':
            continue
        if row['state'] in ('waiting_user','unknown','needs_attention'):
            text = (row.get('question') or {}).get('text') or row.get('error') or 'Auftrag prüfen'
            items.append((0,'',row['title']+' · '+text))
        elif row.get('due') and row['due']<=day and local_day(row.get('reviewedAt'))<row['due']:
            items.append((2,row['due'],'Wiedervorlage · '+row['due']+' · '+row['title']))
    for row in cases+records:
        if not active(row):
            continue
        question = next((q for q in row.get('questions',[]) if local_day(q.get('at'))>=cutoff),None)
        due = row.get('due') or '9999'
        if row.get('incident') or question or due<=day or row['state']=='focus':
            rank = 0 if row.get('incident') else 1 if question else 2 if due<=day else 3
            line = action(row,details)
            if question:
                line += ' · Rückfrage · '+(question.get('text') or 'Antwort fehlt')
            items.append((rank,due,line))
    return [v for _,_,v in sorted(items,key=lambda i:i[:2])]

def recent_cases(cases,today):
    cutoff = (today-timedelta(days=13)).isoformat()
    return [r for r in cases if active(r) and local_day(r.get('at'))>=cutoff and not r.get('unlisted') and r.get('sourceKind')!='todo']

def proof(row):
    return ' · '.join(v for v in [row['title'],reference(row),local_day(row.get('at')) or 'ohne Datum',
        'Entwurf' if row.get('draft') else '',row.get('summary')] if v)

def daily_context(view,exclude):
    """Only for an explicitly selected day overview. Omit private record bodies and unrelated results."""
    today = date.today()
    cases = view['cases']
    orders = [r for r in view['orders'] if r['id']!=exclude]
    records = [r for r in view['records'] if r['kind'] in ('task','goal')]
    todo = agenda(cases,records,orders,today,False)
    waiting = [action(r,False) for r in cases+records if r['state']=='waiting']
    recent = recent_cases(cases,today)
    hints = [x['title'] for x in view['backlog'] if x.get('personal')]
    return dict(date=today.isoformat(),counts=dict(personal=len(todo),waiting=len(waiting),recent=len(recent),unconfirmed=len(hints)),
        personal=[short(x,200) for x in todo[:10]],waiting=[short(x,210) for x in waiting[:5]],
        recent=[short(proof(r),280) for r in recent[:8]],unconfirmed=[short(s,125) for s in hints[:9]],
        rule='Nur ein Ausschnitt. Ältere Prüfhinweise sind weder bestätigt noch fällig. Entwürfe sind keine Freigaben.')

def write_report(office,ident,case):
    view = office.view()
    today = date.today()
    title = ('Arbeitsstand · '+case['title']) if case else 'GradeCrew · Tagesbericht'
    lines = ['# '+title,'','Stand '+datetime.now().astimezone().strftime('%d.%m.%Y um %H:%M Uhr'),'']
    def section(heading,rows,empty='Keine Einträge.'):
        lines.extend(['## '+heading,'']+['- '+v for v in rows or [empty]]+[''])
    def linked(row):
        return not case or row.get('caseId')==case['id']
    cases = [case] if case else view['cases']
    records = [r for r in view['records'] if linked(r) and active(r)]
    orders = [r for r in view['orders'] if linked(r)]
    if case:
        lines.extend([proof(case),'','Nächster Schritt · '+case['next'],''])
        if case.get('unlisted'):
            lines.extend(['Zuletzt gespeichert. In der offenen Liste nicht mehr enthalten.',''])
    section('Für Martin',agenda(cases,records,orders,today),
            'Keine aktuellen Rückfragen oder fälligen persönlichen Aufgaben erfasst.')
    if not case:
        section('Aktuelle Vorgänge',[proof(r) for r in recent_cases(cases,today)[:12]])
    section('Warten auf Rückmeldung',[action(r) for r in cases+records if r['state']=='waiting'])
    section('Aufträge in Arbeit',[r['title']+' · '+(r.get('specialistLabel') or 'Zentrale') for r in orders if r['state'] in ('saved','waiting_connection','routing','running')])
    section('Letzte Ergebnisse',[' · '.join([r['title'],local_day(r.get('at')),r['resultPreview']]) for r in orders if r['state']=='answered' and r.get('kind')!='briefing'][:5])
    section('Ziele und Entscheidungen',[r['title']+' · '+r['text'] for r in records if r['kind'] in ('goal','decision')][:15])
    if case:
        section('Belege',[r['title']+' · '+r['url'] for r in case['links']['pulls']+case['links']['issues']+case['links']['registry']+case['links']['notes'] if r.get('url')])
    else:
        hints = [r for r in view.get('backlog',[]) if r.get('personal')]
        if hints:
            section('Ältere Prüfhinweise · noch zu bestätigen',
                    [r['title']+' · '+(r.get('subject') or 'Projektliste')+' · '+(local_day(r.get('at')) or 'Stand offen') for r in hints[:15]])
    def source(name,src):
        names = {'github':'GitHub','codex':'Projektchats','cloud':'ChatGPT · einmaliger Import'}
        try:
            stamp = datetime.fromisoformat(src['lastSuccess'].replace('Z','+00:00')).astimezone().strftime('%d.%m.%Y um %H:%M Uhr')
        except (KeyError,AttributeError,TypeError,ValueError):
            stamp = 'kein Abruf'
        stale = any(src.get(k) for k in ('error','errors','issueError','runError'))
        return names.get(name,name)+' · '+stamp+(' · Abgleich offen' if stale else '')
    section('Quellenstand',[source(name,src) for name,src in view['sources'].items()])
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
