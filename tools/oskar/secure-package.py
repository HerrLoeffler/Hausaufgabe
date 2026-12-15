"""Build the narrowly scoped admin route from the paired artifacts. Offline only."""
import io
import json
import os
from pathlib import Path
import subprocess as sp
import sys
import tempfile
import zipfile
from refresh import verified, unpack, digest, delta, LAB, WORKER

HERE = Path(__file__).resolve().parent
PARENT = '0dba9fb8975c72d76aee40d558c1c6866370c8c5ed88820aefcf833a6f4eb5f5'
SVC = 'tools/remy-mehrfeld30/training/studio-service.cjs'
SCOPE = 'b482fe90fe1345328d0c77c984cb5d9710e6a250d316cc1d3d67b7f4dd73f35a'


def once(src, old, new):
    if src.count(old) != 1:
        raise ValueError(f'Source drift: {old[:36]}')
    return src.replace(old, new)


def guard(src):
    src = once(src, 'const request=M.request;', (HERE/'first-call.cjs').read_text()+'\nconst request=M.request;')
    src = once(src, "  if(d.op==='state')return {data:journal.enrich(view(state,role,c,owner,uid))};", """
  if(d.op==='state'){
   const data=journal.enrich(view(state,role,c,owner,uid));
   if(admin && data.allowance.enabled && state.rev===0 && !state.pending && !c.starts && !c.spent){
    data.allowance.oskarRoute=doc.exists&&doc.data().binding!==binding?'version':await readOskarRoute({db,tx,uid,c,journal});
   }
   return {data};
  }""")
    return once(src, '    amount=teamPlan?teamPlan.amount:reservationCost(req);', """
    if(d.op==='generateTen'&&(state.rev===0||d.oskarScope!==undefined)){
     requireOk(state.rev===0 && !c.starts && !c.spent &&
       (d.oskarScope===undefined||d.oskarScope===firstOskarScope) && matchesOskar(teamPlan),
       'Astra ist für diesen ersten Auftrag nicht verfügbar.');
    }
    amount=teamPlan?teamPlan.amount:reservationCost(req);""")


def pack(content):
    result = io.BytesIO()
    with zipfile.ZipFile(result, 'w') as archive:
        for name, body in sorted(content.items()):
            info = zipfile.ZipInfo(name, date_time=(2026,12,14,0,0,0))
            archive.writestr(info, body, compress_type=zipfile.ZIP_DEFLATED)
    return result.getvalue()


def binding(files):
    with tempfile.TemporaryDirectory() as td:
        for name, body in files.items():
            dest=Path(td)/name
            dest.parent.mkdir(parents=True,exist_ok=True)
            dest.write_bytes(body)
        script = "process.stdout.write(require('./"+SVC+"').binding)"
        return sp.check_output(['node','-e',script],cwd=td).decode()


def build(parent, out):
    plan=json.loads(verified(parent/'composition.json',PARENT))
    if plan['scope']!=SCOPE or plan['model']!='gpt-6.3-astra' or plan['execute'] or plan['budgetChange']:
        raise ValueError('Reconcile parent')
    writes={}
    old=plan['binding']
    for name,key in [(LAB,SVC),(WORKER,'index.js')]:
        service=plan['services'][name]
        previous=unpack(verified(parent/(name+'.private.zip'),service['archive']))
        files=previous.copy()
        if name==LAB:
            if binding(previous)!=old:
                raise ValueError('Unexpected binding')
            files[key]=guard(previous[key].decode()).encode()
            new=binding(files)
            if new==old:
                raise ValueError('Expected new binding')
        else:
            if not previous[key].count(old.encode()):
                raise ValueError('Missing worker link')
            files[key]=previous[key].replace(old.encode(),new.encode())
        sp.run(['node','--check'],input=files[key],check=True)
        data=pack(files)
        if delta(previous,unpack(data))!={key}:
            raise ValueError('Unrelated change')
        service['archive']=digest(data)
        service['changes'][key]=digest(files[key])
        writes[name+'.private.zip']=data
    for name,change in plan['changes'].items():
        body=verified(parent/('hosting'+name),change['raw'])
        if name=='/lab-entry.mjs':
            original=verified(Path(os.environ['APP'])/'lab-entry.mjs','064d9f75d1cfb1945a6a1503ff395af13a2b9efbf2ac813fb74937db66688abb')
            script="const b=require('./workspace-build.cjs');process.stdout.write(b.joinEntry(require('fs').readFileSync(0,'utf8'),process.argv[1],process.argv[2]))"
            body=sp.check_output(['node','-e',script,new,SCOPE],cwd=HERE,input=original)
            sp.run(['node','--input-type=module','--check'],input=body,check=True)
            gz=sp.check_output(['node','-e',"process.stdout.write(require('zlib').gzipSync(require('fs').readFileSync(0),{level:9}))"],input=body)
            change.update(raw=digest(body),after=digest(gz))
        writes['hosting'+name]=body
    plan.update(parentComposition=PARENT,binding=new)
    # The original manifests remain provenance, not an instruction to deploy the parent.
    for field in ('serviceManifest','workspaceManifest'):
        plan['original'+field[0].upper()+field[1:]]=plan.pop(field)
    writes['composition.json']=(json.dumps(plan,sort_keys=True,indent=2)+'\n').encode()
    out.mkdir(mode=0o700)
    for name, body in writes.items():
        dest=out/name
        dest.parent.mkdir(parents=True,exist_ok=True)
        with dest.open('xb') as f:
            f.write(body)
    print(new,digest(writes['composition.json']),plan['changes']['/lab-entry.mjs']['raw'])


if __name__=='__main__':
    build(*(Path(x) for x in sys.argv[1:]))
