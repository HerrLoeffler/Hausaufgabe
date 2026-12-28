"""Group evidence only by explicit work IDs. Source text cannot authorize actions."""
from collections import defaultdict
from datetime import datetime, timezone
import json
import re
import uuid
from .github_feed import WEB
from .store import digest
from .intake_routing import LABELS

TASK = re.compile(r'^(?:\[(?:draft|wip)\]\s*)?\[?(GC-[A-Z0-9]+(?:-[A-Z0-9]+)+)(?=[\]\s.:·/|–—]|$)',re.I)
DOMAINS = (
    ('governance',r'privacy|zdr|schülerbild|datenschutz|sicherheit|security|compliance|avv\b|dsgvo|zugriffsrecht|impressum|lizenzrecht|rechtlich'),
    ('central',r'gc-brain|firmenzentrale|firmengedächtnis'),
    ('strategy',r'billing|stripe|didacta|schullizenz|preis|abrechnung|steuerberater|finanz|förder|geschäft|vertrieb|marketing|zahlung|messe\b'),
    ('native',r'\bios\b|gc-ios|\bipad|iphone|app store|secure\b|macos|testflight|swift|lehrer-app|apple'),
    ('games',r'gc-game|spiel|rallye|lernwelt|lerninsel|expedition|escape'),
    ('classroom',r'schulen|klasse[nr]|klassen|schulverwaltung|schulzugang|einladun|benutzerkonto'),
    ('customers',r'feedback|support|kunden|rückmeldung|onboarding|kundendienst|hilfezentrum'),
    ('learning',r'pädagog|pedagog|aufgabenlabor|kompetenz|lernpfad|didakt|lernziel|gc-extended-question'),
    ('design',r'gc-design|marke|logo|barrierefrei|layout|farb|typograf|mobile ansicht|responsive'),
    ('operations',r'hosting|firebase|migration|veröffentl|infra|staging|deploy|integration|operations|release|guardian|ci\b|workflows?|hetzner'),
)
def domain_for(text):
    return next((name for name,pattern in DOMAINS if re.search(pattern,text,re.I)),'web')

def clean(text):
    text = re.sub(r'\[([^\]]+)\]\([^)]+\)',r'\1',text or '')
    return ' '.join(re.sub(r'[*_#\x00-\x08\x60]+',' ',text).split())

def stamp(value):
    if isinstance(value,(int,float)):
        try:
            return datetime.fromtimestamp(value/1000 if value>1e11 else value,timezone.utc).isoformat()
        except (ValueError,OverflowError,OSError):
            return ''
    return str(value or '')[:35]

def short(text,limit):
    return text if len(text)<=limit else text[:limit-1].rsplit(' ',1)[0]+'…'

def identifier(ref):
    return str(uuid.uuid5(uuid.NAMESPACE_URL,'gradecrew-office/'+ref))

def key(title, fallback):
    match = TASK.match(title.strip())
    return match.group(1).upper() if match else fallback

def pretty(title):
    return TASK.sub('',title.strip()).lstrip('] :·/|–—-') or title

def extract(rows):
    sentences = []
    for row in rows[:1]:
        for raw in re.split(r'(?<=[.!?])\s+|\n+',row.get('body') or ''):
            line = clean(raw).lstrip('- ·')
            if 12 <= len(line) and line not in sentences:
                sentences.append(line)
    waiting = any(re.search(r'keine zusage|antwort (?:steht (?:noch )?aus|ausstehend)|auf (?:eine )?rückmeldung warten|warte[n]? auf (?:eine )?antwort',s,re.I) for s in sentences[:10])
    def pick(pattern):
        return next((s for s in sentences if re.search(pattern,s,re.I)),'')
    status = pick(r'keine zusage|keine aktive verbindung|einzigen angebotenen|antwort steht|keine (?:neue )?aktive sprache|noch nicht aktiv|keine freischaltung|noch ausstehend')
    proof = pick(r'anfrage ist eingegangen|\d+ (?:lokale |gezielte |synthetische )?(?:tests|prüfungen)|beleg liegt|[0-9]+ .*bestanden')
    facts = list(dict.fromkeys(x for x in (status,proof) if x))
    if waiting and len(facts)>1:
        facts.reverse()
    if not facts and sentences:
        facts = [s for s in sentences if not re.match(r'^GC-|^(Stand|Auftrag und Versuche|Prüfstand)\s',s)][:2] or sentences[:1]
    summary = short(' '.join(facts),310)
    step = pick(r'^(?:vor (?:der |einer )?(?:integration|freigabe|aktivierung|übernahme)|als nächstes|nächster schritt|offen ist|zu prüfen|noch zu prüfen)')
    if waiting:
        step = 'Rückmeldung abwarten. Bei Eingang den Beleg ergänzen.'
    return summary,short(step,220),waiting

def observed_projects(data, work, owners, notes=()):
    groups = defaultdict(lambda:dict(pulls=[],issues=[],work=[],registry=[],notes=[]))
    by_number = {}
    checks = defaultdict(list)
    for run in data.get('runs',[]):
        if len(run)>=7:
            checks[run[6]].append(dict(id=run[0],name=run[1],status=run[3],at=run[4]))
    for kind in ('prs','issues'):
        for raw in data.get(kind,[]):
            number = int(raw['number'])
            bucket = 'pulls' if kind=='prs' else 'issues'
            ref = key(raw['title'],('PR-' if kind=='prs' else 'ISSUE-')+str(number))
            if ref.startswith(('PR-','ISSUE-')) and (raw.get('body') or '').startswith('#'):
                ref = key(raw['body'].splitlines()[0].lstrip('# '),ref)
            path = '/pull/' if kind=='prs' else '/issues/'
            item = dict(raw,url=WEB+path+str(number))
            if kind=='prs':
                by_number[number] = ref
                item['checks'] = checks.get(item.get('head'),[])[:5]
            groups[ref][bucket].append(item)
    files = data.get('files',{})
    state = json.loads(files.get('GRADECREW_STATE.json','{}'))
    registry = json.loads(files.get('workstreams/registry.json','{}'))
    names = {x.get('id'):x.get('title') for x in registry.get('workstreams',[])}
    for row in state.get('workstreams',[]):
        task = row.get('task_id') or row.get('id')
        if not task:
            continue
        ref = key(task,task)
        handoff = row.get('handoff','')
        url = WEB+'/blob/'+str(data.get('commit','main'))+'/'
        url += handoff if isinstance(handoff,str) and re.fullmatch(r'workstreams/[\w./-]+\.md',handoff) and '..' not in handoff else 'GRADECREW_STATE.json'
        groups[ref]['registry'].append(dict(ref=task,title=names.get(row.get('id')) or task,
             at=stamp(row.get('updated_at') or state.get('observed_at')),owner=row.get('owner'),stage=row.get('stage'),
             next=row.get('next_action'),url=url))
    for entry in work:
        source = entry.get('source') or {}
        ref = by_number.get(source.get('pr')) or entry.get('externalTaskId') or ('PR-'+str(source['pr']) if source.get('pr') else 'WORK-'+entry['key'])
        groups[ref]['work'].append(entry)
    bound = {w['id']:ref for ref,group in groups.items() for w in group['work']}
    for note in notes:
        ref = bound.get(note.get('caseId')) or key(note['key'].split('.')[0],'NOTE-'+note['key'])
        groups[ref]['notes'].append(note)
    for ref,group in groups.items():
        yield build_case(ref,group,owners)
    yield from open_checklist(data)

def build_case(ref,group,owners):
    rows = sorted(group['pulls']+group['issues'],key=lambda x:(x.get('updatedAt','')[:10],int(x['number'])),reverse=True)
    works = sorted(group['work'],key=lambda x:(str(x.get('source',{}).get('at','')),x.get('revision',0)),reverse=True)
    active = rows[0] if rows else {}
    item = works[0] if works else {}
    reg = group['registry'][0] if group['registry'] else {}
    desk = item.get('desk',{})
    last = max(group['notes'],key=lambda x:x['at'],default={})
    title = pretty(active.get('title') or item.get('title') or last.get('title') or reg.get('title') or ref)
    domain = item.get('domainId') or last.get('domain') or domain_for(ref+' '+title)
    if domain not in LABELS:
        domain = 'operations'
    summary,step,waiting = extract(rows)
    at = max([stamp(row.get('updatedAt')) for row in rows] +
             [stamp(w.get('source',{}).get('at')) for w in works] + [reg.get('at','') if not rows else ''])
    if last and last['at']>=at:
        at,summary,step = last['at'],last['body'],last['next']
    if not summary:
        summary = item.get('gap') or item.get('scope') or reg.get('next') or 'Quellen auf aktuellen Stand prüfen.'
    if not step:
        if active:
            step = 'Offene Aufgabe prüfen.' if not group['pulls'] else 'Änderungen und Prüfergebnisse ansehen.'
        else:
            step = item.get('next') or reg.get('next') or 'Stand abgleichen.'
    person = desk.get('responsible') or owners.get(item.get('ownerId'),{}).get('title') or reg.get('owner') or ''
    if item.get('ownerId')=='local-preview' and not desk.get('responsible'):
        person = ''
    questions = []
    for work_item in works:
        review = (work_item.get('review') or {}).get('question') or {}
        decision = work_item.get('decision') or {}
        if review.get('state')=='open' or decision.get('state')=='open':
            q = review if review.get('state')=='open' else decision
            questions.append(dict(id=work_item['id'],revision=work_item['revision'],type='review' if q is review else 'decision',
                                  text=q.get('text') or q.get('question'),at=q.get('at') or work_item.get('source',{}).get('at')))
    if not rows and reg and reg.get('stage') in ('integrated','closed','done'):
        base = 'archive'
    else:
        base = 'waiting' if waiting else 'open'
    proof = [[row['number'],row.get('head'),row.get('draft'),row.get('updatedAt'),row.get('body')] for row in rows]
    proof.extend([[r['id'],r['revision']] for r in works])
    proof.append(group['registry'])
    proof.extend(group['notes'])
    return dict(id=identifier(ref),ref=ref,title=short(title,180),domain=domain,at=at,
                summary=short(clean(summary),310),next=short(clean(step),220),state=base,
                due=desk.get('due') or '',responsible=person,pinned=False,questions=questions,
                numbers=[r['number'] for r in rows],draft=any(p.get('draft') for p in group['pulls']),
                issue=bool(group['issues']),fingerprint=digest(proof),unlisted=False,
                issueCount=len(group['issues']),workIds=[x['id'] for x in works],
                incident=(desk.get('incident') or {}).get('message'),links=group)

def open_checklist(data):
    """Treat the repo checklist as evidence, never as new personal instructions."""
    files = data.get('files',{})
    heading = 'Projektliste'
    observed = json.loads(files.get('GRADECREW_STATE.json','{}')).get('observed_at','')
    seen = set()
    for n,line in enumerate(files.get('TODO.md','').splitlines(),1):
        if line.startswith('#'):
            heading = clean(line)[:180]
        match = re.match(r'\s*[-*]\s+\[ \]\s+(.+)',line)
        if not match:
            continue
        description = clean(match[1])[:4500]
        if not description:
            continue
        fingerprint = digest([heading,description])
        if fingerprint in seen:
            continue
        seen.add(fingerprint)
        ref = 'TODO-'+fingerprint[:16]
        title = pretty(re.split(r'(?<=\.)\s+|:\s+',description,maxsplit=1)[0])
        # A quoted acknowledgement is historical evidence, not today's assignment.
        mention = re.search(r'\bMartin (?:prüft|testet|soll|entscheidet|bestätigt(?!\s*[„“"»])|kontrolliert|klärt|nimmt|bewertet|wählt|beschreibt(?=[^.;!?]{0,100}\bund prüft\b))\b|(?:Abnahme|Prüfung) durch Martin\b',description,re.I)
        personal = bool(mention)
        if mention:
            clause = re.split(r'[;!?]|\.(?:\s|$)',description[mention.start():],maxsplit=1)[0].strip()
            if len(clause)>14:
                title = clause
        subject = short(pretty(heading),130)
        note = dict(title=heading,body=description,at=stamp(observed),url=WEB+'/blob/'+str(data.get('commit','main'))+'/TODO.md#L'+str(n))
        yield dict(id=identifier(ref),ref=ref,title=short(title,160),domain=domain_for(heading+' '+description[:200]),
                   at=stamp(observed),summary=short(description,320),next=short(title if personal else description,600),state='review',subject=subject,
                   due='',responsible='Martin' if personal else '',pinned=False,questions=[],numbers=[],draft=False,
                   issue=False,fingerprint=fingerprint,unlisted=False,issueCount=0,workIds=[],incident=None,
                   personal=personal,sourceKind='todo',links=dict(pulls=[],issues=[],work=[],registry=[],notes=[note]))

def prior_notes(root):
    """Signed-off input file only. No copying of changes from development databases."""
    from hashlib import sha256
    from .desk_seed import STATUS_DIGEST
    path = root/'docs/prototypes/firmenzentrale/snapshots/GradeCrew-Status-20261214.json'
    if not path.is_file():
        return []
    raw = path.read_bytes()
    if sha256(raw).hexdigest()!=STATUS_DIGEST:
        return []
    data = json.loads(raw)
    if data.get('fictional') is not False:
        return []
    return [dict(key=r['key'],title=r['title'],caseId=r.get('caseId'),domain=r['domainId'],
                 at=r['work']['at'],body=r['work']['summary'],next=r['next'],url='') for r in data['records']]
