"""Unauthenticated HTTPS checks of the static bytes from the real domain."""
import sys,json,time,urllib.request
from pathlib import Path
from hosting import sha,need,NoRedirect,PATHS
plan=json.loads(Path(sys.argv[1]).read_bytes())
read=urllib.request.build_opener(NoRedirect)
for change in plan['delta']:
    name=change['path']
    need(name in PATHS,'Pfad')
    for i in range(6):
        try:
            url='https://gradecrew.de'+name+'?v='+change['sha256'][:12]
            with read.open(url,timeout=16) as f:
                data=f.read(9000000)
                content=f.headers.get_content_type()
            if sha(data)==change['sha256'] and ('javascript' in content if name.endswith(('.mjs','.js')) else 'html' in content):
                print('Bestätigt',name,content,len(data),flush=True)
                break
        except OSError:pass
        time.sleep(4)
    else: raise SystemExit('Domaininhalt nicht bestätigt '+name)
with read.open('https://gradecrew.de/workspace.html',timeout=20) as f:
    need(sha(f.read())==next(x['sha256'] for x in plan['delta'] if x['path']=='/workspace.html'),'Arbeitsbereich ohne Cacheparameter')
print('Die normale Einstiegsadresse ist aktuell.')
