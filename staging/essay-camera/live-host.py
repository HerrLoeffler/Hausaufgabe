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
version='bdd76419576adc3b'
release='1797283906997000'
base='projects/gradecrew-staging-2026/sites/gradecrew-staging-2026/versions/'
if snapshot['name']!=base+version:raise ValueError('version')
raw={'/scan/essay-camera.mjs':'5c1bf528fba88be2c5fd176578e2cc44dd3502cb9b22350dafc2d41862867abe',
     '/scan/page-mosaic.mjs':'8a6804c65530889911f6ccc79abe687859e4e718452bd60fbfd10d15b2c4b441'}
old=snapshot['files']
if old['/scan/essay-camera.mjs']!='22f9bad8069e840c16367b0b15eeae671155d0ef2d1fafc1c6c4b3aeeea90847' or old['/scan/page-mosaic.mjs']!='15e7aa0d8d177d545d0fca2adc6b9ed3d8c9432ffb9ab46cacb1320f18b907eb':raise ValueError('scan baseline')
if len(old)!=858 or digest(old)!='cf229d798747b364c08e689e65e876f99a6c372538622f4a23f7c8fcd11a81ef':raise ValueError('map')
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
swap('iPhone scan 61a6e88b · four files','Continuous essay focus '+commit+' · two files')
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

