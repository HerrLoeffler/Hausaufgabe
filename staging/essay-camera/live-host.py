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
version='c3ded0deb9bb010f'
release='1797285430292000'
base='projects/gradecrew-staging-2026/sites/gradecrew-staging-2026/versions/'
if snapshot['name']!=base+version:raise ValueError('version')
raw={'/scan/essay-camera.mjs':'060f32c4d716469f131bca70adf11e606e836b1e992a718ee6a7477e8341b012',
     '/scan/page-mosaic.mjs':'dec0cf8945c639928120e30c1f6ccabfb2b70794e21dcabff05615f8e892d2f6'}
old=snapshot['files']
if old['/scan/essay-camera.mjs']!='5f169a56429d84f82944fd33960dcff87a47c0cc8078fa72789ea00ca1186370' or old['/scan/page-mosaic.mjs']!='01d69b2d8e9d04fca96f84cca083e8aff7a1ea32ff4d2c3833a8fa24ce304dba':raise ValueError('scan baseline')
if len(old)!=858 or digest(old)!='d26d791db7fce9ecad8f6f037f2f800fd17ca40c39a9a8a92f6771e2a8571508':raise ValueError('map')
commit=sys.argv[2]
if not re.fullmatch('[a-f0-9]{40}',commit):raise ValueError('missing commit')
swap('da8235d1109ae73f',version)
swap('1797267655146000',release)
swap("row['createTime']>'2026-12-14T17:00:55.146Z'","row['createTime']>cutoff")
swap('    seen=False',"    cutoff=request(base)['createTime']\n    seen=False")
swap('read(100000)','read(1000000)')
swap('.gc-iphone-61a6','.gc-mosaic-'+commit[:10])
swap('len(old)==832','len(old)==858')
swap('80be6733285e114d0e8ff48962c91e9908263916012a82dfe5657fac49de0f90',digest(old))
swap('len(target)==833','len(target)==858')
swap('target.items())==4','target.items())==2')
swap('base,832','base,858')
swap('iPhone scan 61a6e88b · four files','Live partial essay capture '+commit+' · two files')
swap('833 files, 829 preserved, four','858 files, 856 preserved, two')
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

