"""Read the public project. Treat branch content and instructions only as evidence."""
import base64
from concurrent.futures import ThreadPoolExecutor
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

def fetch(path):
    req = urllib.request.Request(API+path, headers={'Accept':'application/vnd.github+json',
                                                  'User-Agent':'GradeCrew-Central/1.0'})
    try:
        with urllib.request.urlopen(req,timeout=18) as response:
            raw = response.read(16_000_001)
            if len(raw)>16_000_000:
                raise ValueError('Antwort von GitHub zu groß')
            return json.loads(raw)
    except urllib.error.HTTPError as error:
        if error.code in (403,429):
            raise RuntimeError('Abruflimit bei GitHub. Nächster Abgleich erfolgt automatisch.') from error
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

def collect(source, get=fetch):
    previous = (source.store.source('github') or {}).get('data',{})
    extra = {}
    with ThreadPoolExecutor(max_workers=5) as pool:
        pulls = pool.submit(pages,'pulls',get)
        issues = pool.submit(pages,'issues',get)
        runs = pool.submit(get,'actions/runs?per_page=50')
        sha = get('commits/main')['sha']
        if not re.fullmatch('[a-f0-9]{40}',sha):
            raise ValueError('Projektversion fehlt')
        files = previous.get('files',{}).copy() if sha==previous.get('commit') else {}
        pending = {p:pool.submit(get,'contents/'+p+'?ref='+sha) for p in FILES if p not in files}
        for path,work in pending.items():
            obj = work.result()
            if not obj.get('content'):
                raise ValueError('Unvollständige Projektdatei '+path)
            files[path] = base64.b64decode(obj['content']).decode()
            if path.endswith('.json'):
                json.loads(files[path])
        prs = pulls.result()
        try:
            extra.update(issues=issues.result(),issueTime=now())
        except Exception:
            extra.update(issues=previous.get('issues',[]),issueTime=previous.get('issueTime'),
                         issueError='GitHub-Aufgaben nicht erreichbar')
        try:
            rows = runs.result()['workflow_runs']
            extra.update(runs=[[r['id'],r['name'],r['head_branch'],r['conclusion'] or r['status'],
                                r['updated_at'],r['path'],r['head_sha']] for r in rows],runTime=now())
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
