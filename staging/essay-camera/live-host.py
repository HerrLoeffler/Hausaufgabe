"""Materialize the verified three-file, staging-only overlay for the released scan host."""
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
version='1fbc8e6b3aaf049e'
release='1797286571180000'
base='projects/gradecrew-staging-2026/sites/gradecrew-staging-2026/versions/'
if snapshot['name']!=base+version:raise ValueError('version')
raw={'/scan/essay-camera.mjs':'be8c5ef25964b8def0bb0ebd1f9b31ea5b45e66a0253b3bd3d1611914a070062',
     '/scan/page-mosaic.mjs':'695f5db36a57d9e581278b2059c5289af34f200e7bade82932a4ab82d4252e7e'}
old=snapshot['files']
if old['/scan/essay-camera.mjs']!='bc7ffd61f746fbe4c7c6440841d45daf84b26dcfc65f9c34b15c5794690eea03' or old['/scan/page-mosaic.mjs']!='8aa72815b3c41aefc58dce7ba17f36c3ec628dce3703b32435307f5d85d0e110':raise ValueError('scan baseline')
if len(old)!=859 or digest(old)!='b4298c793e1cb686a8fa411dabb2e2ad70ba9c73075a6e1c0cec890f144618b7':raise ValueError('map')
commit=sys.argv[2]
if not re.fullmatch('[a-f0-9]{40}',commit):raise ValueError('missing commit')
swap('da8235d1109ae73f',version)
swap('1797267655146000',release)
swap("row['createTime']>'2026-12-14T17:00:55.146Z'","row['createTime']>cutoff")
swap('    seen=False',"    cutoff=request(base)['createTime']\n    seen=False")
swap('read(100000)','read(1000000)')
swap('.gc-iphone-61a6','.gc-mosaic-'+commit[:10])
swap('len(old)==832','len(old)==859')
swap('80be6733285e114d0e8ff48962c91e9908263916012a82dfe5657fac49de0f90',digest(old))
swap('len(target)==833','len(target)==860')
swap('target.items())==4','target.items())==3')
swap('base,832','base,859')
swap('iPhone scan 61a6e88b · four files','Live partial essay capture '+commit+' · three files')
swap('833 files, 829 preserved, four','860 files, 857 preserved, three')
swap('Four pinned files verified','Three pinned files verified')
i=source.index('pinned=')
j=source.index('sha=lambda',i)
files={k:Path('build-green'+k).read_bytes() for k in [*raw,'/scan/sheet-plane.mjs']}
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

