"""Build the portable view from the same modules and an allowlisted, dated seed."""
import tempfile
from central_runtime.desk_seed import build_project_cases
import argparse, base64, hashlib, json, re
from pathlib import Path
from central_runtime.evidence import load_evidence
ROOT=Path(__file__).resolve().parents[1]
APP=ROOT/'docs/prototypes/firmenzentrale'
MODULES=['cost-model','status-model','evidence-model','day-model','desk-snapshot','desk-model','desk-index','desk-list','desk-view','desk-file']

def contents(name):
    return json.loads((APP/name).read_text(encoding='utf-8'))

def seed():
    records=contents('operations.json')
    owners={r['id']:r['title'] for r in records['owners']}
    items=[]
    with tempfile.TemporaryDirectory() as temp:
        cases=build_project_cases(ROOT,Path(temp)/'isolated')
    for t in cases:
        item={k:t[k] for k in ('title','key','priority','scope','gap','next','domainId','assignmentReviewRequired','externalTaskId','desk','statusImports') if k in t}
        item.update(id=t['id'],revision=1,delivery='local',localOnly=True)
        item['source']={k:t['source'][k] for k in ('pr','run','at','kind','sha') if k in t['source']}
        if t.get('decision'):
            item['decision']={k:t['decision'][k] for k in ('question','why','state') if k in t['decision']}
        if t.get('ownerId') in owners:
            item['observation']={'title':owners[t['ownerId']]}
        items.append(item)
    evidence=load_evidence(ROOT)
    for source in evidence['sources']:
        for k in ['url','inputSha256','excerpt']:source.pop(k,None)
    return dict(items=items,evidence=evidence)

def module(name):
    # Restricted syntax used by the pure view graph. No eval or remote dependency.
    body=(APP/(name+'.mjs')).read_text(encoding='utf-8')
    body=re.sub(r"^import \{([\w, ]+)\} from '\./([\w-]+)\.mjs';",r"const {\1}=modules['\2'];",body,flags=re.M)
    exports=re.findall(r'^export (?:async )?(?:function|const) (\w+)',body,re.M)
    body=re.sub(r'^export ','',body,flags=re.M)
    if re.search(r'^(?:import|export) ',body,re.M) or not exports:raise ValueError(name)
    return "modules['"+name+"']=(()=>{\n"+body+"\nreturn {"+','.join(exports)+"};})();\n"

def build(out):
    icon='data:image/svg+xml;base64,'+base64.b64encode((ROOT/'assets/gradecrew/brand-primary-v1.svg').read_bytes()).decode()
    data=json.dumps(seed(),ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')
    script="(()=>{'use strict';const modules={};\n"+''.join(map(module,MODULES))+"modules['desk-file'].startFile("+data+','+json.dumps(icon)+");})();"
    if '</script' in script.lower():raise ValueError('Unsafe script end')
    css=(APP/'desk.css').read_text(encoding='utf-8')+'\n'+(APP/'desk-index.css').read_text(encoding='utf-8')
    hash_for=lambda s:base64.b64encode(hashlib.sha256(s.encode('utf-8')).digest()).decode()
    policy=f"default-src 'none'; script-src 'sha256-{hash_for(script)}'; style-src 'sha256-{hash_for(css)}'; img-src data:; connect-src https://api.github.com; base-uri 'none'; form-action 'none'; object-src 'none'"
    page=f'''<!doctype html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="no-referrer"><meta http-equiv="Content-Security-Policy" content="{policy}">
<title>GradeCrew Firmenzentrale</title><style>{css}</style></head>
<body class="show-desk"><div id="executive" tabindex="-1">GradeCrew Firmenzentrale · Diese Datei in Safari oder Chrome öffnen.</div><script>{script}</script></body></html>'''
    Path(out).write_text(page,encoding='utf-8')

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output',type=Path,required=True)
    build(parser.parse_args().output)
