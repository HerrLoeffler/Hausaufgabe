"""Materialize the verified two-file, staging-only overlay for the released scan host."""
from pathlib import Path
import base64,gzip,json,sys,hashlib,re
source=Path('hosting.py').read_text()
def swap(old,new):
    global source
    if source.count(old)!=1:raise RuntimeError('operator drift')
    source=source.replace(old,new)
sha=lambda b:hashlib.sha256(b).hexdigest()
digest=lambda d:sha(json.dumps(d,sort_keys=True,separators=(',',':')).encode())
snapshot=json.loads(Path(sys.argv[1]).read_text())
version='382a1bb002237539'
release='1797287928201000'
base='projects/gradecrew-staging-2026/sites/gradecrew-staging-2026/versions/'
if snapshot['name']!=base+version:raise ValueError('version')
raw={'/scan/essay-camera.mjs':'1af59d052d03df851418cf544cc9b222bb05d30b8b0db113d63826e8b22a535a',
     '/scan/sheet-plane.mjs':'331f4f9dacbc902da13620bc013045d100a3eae04380f71b8e06a5189ec82b95'}
old=snapshot['files']
if old['/scan/essay-camera.mjs']!='1e0aaea0e3032e1aef254aeec8942fa6640046099f99f98469a35154f5f00df9' or old['/scan/sheet-plane.mjs']!='8f26820734ca205d8d235e7b408531bae92ff0f53e6c7cd4656f4e26c4ccc7ac':raise ValueError('scan baseline')
if len(old)!=860 or digest(old)!='6c3ad44ba8daf847b12e7796bba8020a58a8900f920271a082a27c8d4e3d625f':raise ValueError('map')
commit=sys.argv[2]
if not re.fullmatch('[a-f0-9]{40}',commit):raise ValueError('missing commit')
swap('da8235d1109ae73f',version)
swap('1797267655146000',release)
swap("row['createTime']>'2026-12-14T17:00:55.146Z'","row['createTime']>cutoff")
swap('    seen=False',"    cutoff=request(base)['createTime']\n    seen=False")
swap('read(100000)','read(1000000)')
swap('.gc-iphone-61a6','.gc-mosaic-'+commit[:10])
swap('len(old)==832','len(old)==860')
swap('80be6733285e114d0e8ff48962c91e9908263916012a82dfe5657fac49de0f90',digest(old))
swap('len(target)==833','len(target)==860')
swap('target.items())==4','target.items())==2')
swap('base,832','base,860')
swap('iPhone scan 61a6e88b · four files','Live partial essay capture '+commit+' · two files')
swap('833 files, 829 preserved, four','860 files, 858 preserved, two')
swap('Four pinned files verified','Two pinned files verified')
i=source.index('pinned=')
j=source.index('sha=lambda',i)
files={k:Path('build-green'+k).read_bytes() for k in raw}
pinned={k:sha(b) for k,b in files.items()}
packed={k:gzip.compress(b,mtime=0) for k,b in files.items()}
payload={k:base64.b64encode(b).decode() for k,b in packed.items()}
source=source[:i]+'pinned='+repr(pinned)+'\npayload='+repr(payload)+'\n'+source[j:]
i=source.index('        for path,h in ')
j=source.index('        print(',i)
source=source[:i]+'        for path,h in '+repr(raw)+'.items():public(path,h)\n'+source[j:]
out=Path('private/gc-mosaic-'+commit[:10]+'.py')
out.write_text(source)
print(out,sha(out.read_bytes()),'target',digest({**old,**{k:sha(b) for k,b in packed.items()}}))

