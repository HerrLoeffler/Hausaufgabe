"""Read the public project. Treat branch content and instructions only as evidence."""
import base64
import time
from datetime import datetime
import json
import re
from urllib.parse import quote
import urllib.error
import urllib.request
from .store import digest, now

REPO = 'HerrLoeffler/Hausaufgabe'
WEB = 'https://github.com/'+REPO
API = 'https://api.github.com/repos/'+REPO+'/'
FILES = ('GRADECREW_STATE.json','workstreams/registry.json','TODO.md','START_HERE.md')

class RateLimit(RuntimeError):
    def __init__(self,retry_at):
        self.retry_at = retry_at
        display = datetime.fromtimestamp(retry_at).astimezone().strftime('%H:%M:%S')
        super().__init__('Abruflimit bei GitHub. Automatischer Neuversuch ab '+display+' Uhr. Der letzte Stand bleibt erhalten.')

def deadline(headers):
    current = time.time()
    retry = headers.get('Retry-After','')
    reset = headers.get('X-RateLimit-Reset','')
    options = []
    if retry.isdigit():
        options.append(current+int(retry))
    if headers.get('X-RateLimit-Remaining')=='0' and reset.isdigit():
        options.append(float(reset))
    return max([current+1]+options)+3 if options else current+600

def fetch(path):
    url = 'https://api.github.com/rate_limit' if path=='rate_limit' else API+path
    req = urllib.request.Request(url, headers={'Accept':'application/vnd.github+json',
                                                  'User-Agent':'GradeCrew-Central/1.0'})
    try:
        with urllib.request.urlopen(req,timeout=18) as response:
            raw = response.read(16_000_001)
            if len(raw)>16_000_000:
                raise ValueError('Antwort von GitHub zu groß')
            return json.loads(raw)
    except urllib.error.HTTPError as error:
        headers = error.headers or {}
        if error.code==429 or (error.code==403 and (headers.get('Retry-After') or headers.get('X-RateLimit-Remaining')=='0')):
            raise RateLimit(deadline(headers)) from error
        raise RuntimeError('GitHub meldet HTTP '+str(error.code)) from error

def pages(kind,get):
    rows = {}
    for page in range(1,21):
        data = get(kind+'?state=open&per_page=100&page='+str(page))
        if not isinstance(data,list):
            raise ValueError('Ungültige GitHub-Liste')
        for p in data:
            if kind=='issues' and 'pull_request' in p:
                continue
            n = int(p['number'])
            if n<=0 or n in rows:
                raise ValueError('Veränderte GitHub-Seiten. Abgleich später wiederholen.')
            url = WEB+('/pull/' if kind=='pulls' else '/issues/')+str(n)
            row = dict(number=n,title=p['title'][:300],url=url,updatedAt=p['updated_at'],
                       body=(p.get('body') or '').strip()[:4500],
                       labels=[x['name'][:80] for x in p.get('labels',[])[:12]])
            if kind=='pulls':
                row.update(head=p['head']['sha'],branch=p['head']['ref'],
                           draft=bool(p['draft']),base=p['base']['ref'])
            rows[n] = row
        if len(data)<100:
            return sorted(rows.values(),key=lambda x:x['number'],reverse=True)
    raise RuntimeError('GitHub-Seitenlimit erreicht')

def collect(source, get=None):
    get = get or fetch
    prior = source.store.source('github') or {}
    previous = prior.get('data',{})
    # Earlier installations recorded only a textual quota warning. Recover its deadline once.
    if 'Abruflimit' in (prior.get('error') or '') and not prior.get('retryAt'):
        quota = get('rate_limit')['resources']['core']
        if quota['remaining']<6 and quota['reset']>time.time():
            raise RateLimit(quota['reset']+3)
    # Serial per provider. A quota response aborts the whole batch. Other sources run independently.
    extra = {}
    sha = get('commits/main')['sha']
    if not re.fullmatch('[a-f0-9]{40}',sha):
        raise ValueError('Projektversion fehlt')
    files = previous.get('files',{}).copy() if sha==previous.get('commit') else {}
    pending = [p for p in FILES if p not in files]
    for path in pending:
        obj = get('contents/'+path+'?ref='+sha)
        if not obj.get('content'):
            raise ValueError('Unvollständige Projektdatei '+path)
        files[path] = base64.b64decode(obj['content']).decode()
        if path.endswith('.json'):
            json.loads(files[path])
    prs = pages('pulls',get)
    try:
        extra.update(issues=pages('issues',get),issueTime=now())
    except RateLimit:
        raise
    except Exception:
        extra.update(issues=previous.get('issues',[]),issueTime=previous.get('issueTime'),
                     issueError='GitHub-Aufgaben nicht erreichbar')
    try:
        rows = get('actions/runs?per_page=50')['workflow_runs']
        extra.update(runs=[[r['id'],r['name'],r['head_branch'],r['conclusion'] or r['status'],
                            r['updated_at'],r['path'],r['head_sha']] for r in rows],runTime=now())
    except RateLimit:
        raise
    except Exception:
        extra.update(runs=previous.get('runs',[]),runTime=previous.get('runTime'),
                     runError='Prüfläufe nicht erreichbar')
    revision = 'github:'+sha
    if pending or 'fileIndex' not in previous:
        for path,text in files.items():
            chunks = [(path+':'+str(i//12000),text[i:i+12000]) for i in range(0,len(text),12000)]
            source.store.index_messages(revision,'github',path,chunks)
    # A branch may move without a new commit on main. Keep each binding immutable.
    refs = []
    for kind,entries in [('PR',prs),('Issue',extra['issues'])]:
        for row in entries:
            title = kind+' #'+str(row['number'])+' · '+row['title']
            rev = 'github-item:'+digest([kind,row])
            refs.append(rev)
            if rev not in previous.get('itemRevisions',[]):
                source.store.index_messages(rev,'github',title,[(kind+str(row['number']),
                    row['updatedAt']+' '+row['url']+'\n'+row['body'])])
    audit = json.loads((source.root/'docs/prototypes/firmenzentrale/pr-audit.json').read_text())
    targets = {g['approval']['base'] for g in audit['groups'] if g.get('approval') and g['approval'].get('base')}
    heads = {base:get('git/ref/heads/'+quote(base,safe='/'))['object']['sha'] for base in targets}
    return dict(extra,revision=revision,commit=sha,prs=prs,branchHeads=heads,files=files,
                count=len(prs),fileIndex=1,itemRevisions=refs)
