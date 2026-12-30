"""Build a one-file, staging-only Firebase Hosting overlay for the Safari loop fix."""
from pathlib import Path
import base64,gzip,hashlib,re,subprocess,sys

source=Path('hosting.py').read_text()

def swap(old,new):
    global source
    if source.count(old)!=1:raise RuntimeError('operator drift: '+old[:32])
    source=source.replace(old,new)

sha=lambda b:hashlib.sha256(b).hexdigest()
commit=sys.argv[1]
if not re.fullmatch('[a-f0-9]{40}',commit):raise ValueError('missing commit')
if subprocess.check_output(['git','rev-parse','HEAD'],text=True).strip()!=commit:raise ValueError('wrong checkout')

version='6aa2301591daa504'
release='1797289529595000'
old_public={'/scan/essay-camera.mjs':'db22742b2c92553feb23f7eca6041fc7131f5f0387c4f923887f5decabed2dc7'}
files={'/scan/essay-camera.mjs':Path('live-camera.mjs').read_bytes()}
if sha(files['/scan/essay-camera.mjs'])!='dfec91b7262931e45266f89eb2c06b731206a10f2bdc8381b905bfc6df0afd62':
    raise ValueError('unreviewed camera source')
pinned={k:sha(v) for k,v in files.items()}
payload={k:base64.b64encode(gzip.compress(v,mtime=0)).decode() for k,v in files.items()}

swap('da8235d1109ae73f',version)
swap('1797267655146000',release)
swap("row['createTime']>'2026-12-14T17:00:55.146Z'","row['createTime']>cutoff")
swap('    seen=False',"    cutoff=request(base)['createTime']\n    seen=False")
swap('read(100000)','read(1000000)')
swap("pinned={'/secure-student.js': '5c20df97a426ec9de09fdaac78cd8e4b151354f2106164a86b0e2ff335809e08', '/wilma/secure-student.js': '39dec1f04a1e8ca60b5e0aac2ef7f549c5a4511ba2f5ad2cb0f416c6af6f18a9', '/scan/essay-camera.mjs': '296c3dbe6230bb821e11b5a00f4cae1e710017bdf86717a6f60f98792435c573', '/scan/phone-entry.mjs': 'e88bb7eacb944ab1d7a626959282aeb5a631a3be1a947f5ebda9dd55ef25c7f2'}\npayload={} # packed by build script","pinned="+repr(pinned)+"\npayload="+repr(payload))
swap("'.gc-iphone-61a6'","'.gc-safari-"+commit[:10]+"'")
swap('len(old)==832', 'len(old)==860')
swap('80be6733285e114d0e8ff48962c91e9908263916012a82dfe5657fac49de0f90','af95f91057cb13e673063fbedf56473b63751a9b6ed5425b5344c5f17c467eea')
swap('len(target)==833','len(target)==860')
swap('target.items())==4','target.items())==1')
swap('base,832','base,860')
swap("{'/secure-student.js': '18cf9d2210559b3701337cf75005c2ab4a68d1205c25860cfce7015a4cdaada9', '/wilma/secure-student.js': '4513d9c0d00fde3693dbecb19bf63a6c6594b14c6f5a490d19e19c094c9286ed', '/scan/essay-camera.mjs': 'd3e693dfa9c686c8ead928cc7e65003ae924699eb31b6849d9cd05077fc892c8', '/scan/scan-ui.mjs': '9c0e08170543b434b471a800b4a5e8b1667bf11033cab1d4ba66fe87771a1e33'}",repr(old_public))
swap("'iPhone scan 61a6e88b · four files'","'Safari live-frame repair "+commit+" · one file'")
swap("'833 files, 829 preserved, four public hashes match'","'860 files, 859 preserved, one public hash matches'")
swap("'Four pinned files verified'","'One pinned file verified'")

out=Path.home()/('gc-safari-'+commit[:10]+'.py')
out.write_text(source)
print(out,sha(out.read_bytes()),pinned['/scan/essay-camera.mjs'])
