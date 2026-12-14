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
version='16349aed25088f30'
release='1797282810754000'
base='projects/gradecrew-staging-2026/sites/gradecrew-staging-2026/versions/'
if snapshot['name']!=base+version:raise ValueError('version')
raw={'/scan/essay-camera.mjs':'4b69c5150efa198831b17825e37b434c452a0a89850d3493ad75faccc616ad95',
     '/scan/scan-ui.mjs':'593ff24aa8c7673c0eada653c4755232b818fce99bdc419ff3e487b8f2d34e5c'}
old=snapshot['files']
if old['/scan/essay-camera.mjs']!='375335cac4bbc84329174ac6d8fff8fc35d21c210f6d35276b16cc191117576f' or old['/scan/scan-ui.mjs']!='4977800d0561856022a1519cc994d09fa52a71ab149e55726180e20b3584cb5e':raise ValueError('scan baseline')
if len(old)!=857 or digest(old)!='f6af4764dc8ab0278a5c212b391e19a7d7bc887e6334b8f129f9af2358416c9d':raise ValueError('map')
commit=sys.argv[2]
if not re.fullmatch('[a-f0-9]{40}',commit):raise ValueError('missing commit')
swap('da8235d1109ae73f',version)
swap('1797267655146000',release)
swap("row['createTime']>'2026-12-14T17:00:55.146Z'","row['createTime']>cutoff")
swap('    seen=False',"    cutoff=request(base)['createTime']\n    seen=False")
swap('read(100000)','read(1000000)')
swap('.gc-iphone-61a6','.gc-mosaic-'+commit[:10])
swap('len(old)==832','len(old)==857')
swap('80be6733285e114d0e8ff48962c91e9908263916012a82dfe5657fac49de0f90',digest(old))
swap('len(target)==833','len(target)==858')
swap('target.items())==4','target.items())==3')
swap('base,832','base,857')
swap('iPhone scan 61a6e88b · four files','Essay live coverage '+commit+' · three files')
swap('833 files, 829 preserved, four','858 files, 855 preserved, three')
swap('Four pinned files verified','Three pinned files verified')
i=source.index('pinned=')
j=source.index('sha=lambda',i)
files={k:Path('build-green'+k).read_bytes() for k in [*raw,'/scan/page-mosaic.mjs']}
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

