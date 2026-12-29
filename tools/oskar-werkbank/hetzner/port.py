"""OSKAR-0b9f576c. Build a private overlay, never modify the operator's packet."""
import hashlib, json, os, subprocess, sys
from pathlib import Path
src=Path(__file__).resolve().parent
base, out=map(lambda x:Path(x).resolve(),sys.argv[1:])
def digest(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()
pin='2d48181094f20198fb9a6aa4513d04928802f0b4e9be51d2a5bd7847138105bc'
manifest=base.parents[1]/'pg28/joined30/APP-2d48181094f2.json'
if digest(manifest)!=pin: raise ValueError('Unconfirmed private preview')
before=json.loads(manifest.read_text())['after']
if len(before)!=536 or any(digest(base/k)!=v for k,v in before.items()): raise ValueError('Preview changed')
if out==base or base in out.parents: raise ValueError('Separate destination required')
os.umask(0o077)
out.mkdir()
overlay=out/'overlay'
service=overlay/'suite/oskar'
service.mkdir(parents=True)
for mod in 'kern raum probe ziel aufsicht blind-probe blind-raum'.split():
    f=mod+'.mjs'
    (service/f).write_bytes((src.parent/f).read_bytes())
(service/'dispatch.mjs').write_bytes((src/'dispatch.mjs').read_bytes())
server=(base/'suite/server.cjs').read_text()
mark="  if(action==='session')return u"
if server.count(mark)!=1 or server.count('|paper-review)')!=1: raise ValueError('Server binding changed')
server=server.replace('|paper-review)','|paper-review|oskar)').replace(mark,mark+"""
  if(action==='oskar'){
   if(!u||req.originalUrl!=='/gc/oskar'||req.get('Authorization')||!req.is('application/json'))fail('permission-denied')
   const {dispatch}=await import('./oskar/dispatch.mjs')
   return dispatch(db,u,b,process.env.GRADECREW_SYNTHETIC)
  }""")
(overlay/'suite/server.cjs').write_text(server)
web=overlay/'web/0/aufgabenlabor'
web.parent.mkdir(parents=True)
subprocess.run([sys.executable,'-B',str(src/'web.py'),str(web)],check=True)
if not (base/'web/0/gc-device.mjs').is_file(): raise ValueError('Device support missing')
changes={}
for f in sorted(overlay.rglob('*')):
    if not f.is_file(): continue
    k=f.relative_to(overlay).as_posix()
    if k in before and k!='suite/server.cjs': raise ValueError('Existing path '+k)
    changes[k]={'before':before.get(k),'after':digest(f)}
(out/'MANIFEST.json').write_text(json.dumps(dict(parent=pin,files=changes,providers=0),indent=2)+'\n')
print('verified',len(before),'overlay',len(changes))
