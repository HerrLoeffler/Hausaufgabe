"""GC-PEDAGOGY-KB-01. Build a three-path Scan 17 operator offline.

python3 focus-host-build.py COMMIT [VERSION RELEASE COUNT MAP_SHA256]
Run the emitted operator separately: offline, inventory, check, prepare, release, verify.
Inventory only reads current pins. New pins require independent review and a rebuild.
"""
import base64
import gzip
import hashlib
import os
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
TEMPLATE = ROOT / 'hosting.py'
TEMPLATE_SHA = '7421d3e3d2eab133dfb80d43a296e81fb88e77b036c355304d25567b07ffbf5e'
MODULES = {'/scan/essay-camera.mjs': 'live-camera.mjs',
           '/scan/sheet-plane.mjs': 'sheet-plane.mjs'}
ENTRY = '/scan/scan-ui.mjs'
OLD = {
    ENTRY: '88dac70beaef0a9ec94db6970b7a90292a3ddd35bfabbf23f9fc40e8f6f0e6b5',
    '/scan/essay-camera.mjs': '97e8fd0135286120a2109f7ab53166e3b282ae74741c9e6ae754cb7f030f72f4',
    '/scan/sheet-plane.mjs': '3bac455884e145c3e3dcf29fc8b30e2a30c3ff87932e9c575d03b55079ccefb4',
}
# Verified inventory from 28 December 2026, 18:23 UTC. The operator checks
# the live release, complete sorted path map and configuration before writing.
BASELINE = ('54dc2a1aa483869c', '1798482220902000', '929',
            'fc6b06a4daa5e082a85beb3841450c6d5548c6fcde0f0408aad11c03d1c3c363')
INACTIVE = [
    ('f5bef956054e7024', '2026-12-16T06:34:17.761032Z'),
    ('206af217028e5d7e', '2026-12-15T17:14:50.460103Z'),
    ('2174ec7a772de81b', '2026-12-09T08:30:50.536953Z'),
    ('a0bba909b6612d8d', '2026-12-09T01:16:42.270942Z'),
]


def sha(data):
    return hashlib.sha256(data).hexdigest()


def template():
    data = TEMPLATE.read_bytes()
    if sha(data) != TEMPLATE_SHA:
        raise ValueError('review hosting.py before changing the template pin')
    return data.decode('utf-8')


def versioned_entry():
    # Keep the existing student workflow byte-for-byte, except for one
    # versioned camera import. Never put this deployment asset into Git.
    data = (ROOT / 'build-green' / ENTRY.lstrip('/')).read_bytes()
    before = b"import('./essay-camera.mjs?v=20261217-16')"
    after = b"import('./essay-camera.mjs?v=20261228-17')"
    if data.count(after) != 1 or sha(data.replace(after, before)) != OLD[ENTRY]:
        raise ValueError('student entry must match Scan 16 with only the camera import bumped')
    if sha(data) != '117f7138217854326ce066fae5804ea1d93806dfe0b00a4cddc187998145e703':
        raise ValueError('unexpected student entry diff')
    return data


def build(commit, version, release, count, mapping):
    for value, pattern in [(commit, '[a-f0-9]{40}'), (version, '[a-f0-9]{16}'),
                           (release, '[0-9]{12,20}'), (count, '[1-9][0-9]{1,3}'),
                           (mapping, '[a-f0-9]{64}')]:
        if not re.fullmatch(pattern, value):
            raise ValueError('invalid pin')
    if not 2 <= int(count) <= 5000:
        raise ValueError('unsupported file count')

    def git(*args):
        return subprocess.check_output(['git', *args], cwd=ROOT)

    if git('rev-parse', 'HEAD').decode().strip() != commit:
        raise ValueError('wrong checkout')
    for name in [TEMPLATE.name, Path(__file__).name, *MODULES.values()]:
        if (ROOT / name).read_bytes() != git('show', commit + ':./' + name):
            raise ValueError('uncommitted source: ' + name)

    files = {path: git('show', commit + ':./' + name) for path, name in MODULES.items()}
    for path, data in files.items():
        if (ROOT / 'build-green' / path.lstrip('/')).read_bytes() != data:
            raise ValueError('stale tested build: ' + path)
    camera = files['/scan/essay-camera.mjs']
    if (camera.count(b"from './sheet-plane.mjs?v=20261228-17'") != 1 or
            camera.count(b"const VERSION='Scan 17';") != 1):
        raise ValueError('wrong camera import or version label')
    files[ENTRY] = versioned_entry()
    pinned = {path: sha(data) for path, data in files.items()}
    if any(not data or pinned[path] == OLD[path] for path, data in files.items()):
        raise ValueError('expected three changed modules')
    payload = {path: base64.b64encode(gzip.compress(data, mtime=0)).decode()
               for path, data in files.items()}
    source = template()

    def swap(old, new):
        nonlocal source
        if source.count(old) != 1:
            raise RuntimeError('operator drift: ' + old[:32])
        source = source.replace(old, new)

    swap('da8235d1109ae73f', version)
    swap('1797267655146000', release)
    swap("[('2174ec7a772de81b','2026-12-09T08:30:50.536953Z'),('a0bba909b6612d8d','2026-12-09T01:16:42.270942Z')]", repr(INACTIVE))
    swap("row['createTime']>'2026-12-14T17:00:55.146Z'", "row['createTime']>cutoff")
    swap('    seen=False', "    cutoff=request(base)['createTime']\n    seen=False")
    swap('read(100000)', 'read(1000000)')
    swap('def run(mode):', """def entry_chain():
    for path, target in [
        ('/secure-student.html', b'secure-student.js?v=scan-pilot-02a8dc1a'),
        ('/secure-student.js?v=scan-pilot-02a8dc1a', b'./scan/student-scan-host.mjs'),
        ('/scan/student-scan-host.mjs', b'./scan-ui.mjs')]:
        req=urllib.request.Request('https://'+project+'.web.app'+path,headers={'Accept-Encoding':'identity','Cache-Control':'no-cache'})
        with urllib.request.urlopen(req,timeout=25) as res:
            data=res.read(1000000)
            if res.headers.get('Content-Encoding')=='gzip':data=gzip.decompress(data)
            check(res.url==req.full_url and res.status==200 and target in data,'entry mismatch '+path)
    print('Student import chain verified')
def run(mode):""")
    swap("    target={**old,", "    if mode=='check':entry_chain()\n    target={**old,")
    swap('.gc-iphone-61a6', '.gc-scan17-' + commit[:10])
    swap("mode in ['check','prepare','release','verify']", "mode in ['inventory','check','prepare','release','verify']")
    swap("    old=inventory(base,'FINALIZED')", """    if mode=='inventory':
        live=request(channel)['release']
        version=qualified(live['version']['name'])
        rid=live['name']
        check(re.fullmatch(channel+r'/releases/[0-9]+',rid),'unexpected channel')
        snapshot=inventory(version,'FINALIZED')
        print('Read-only inventory:',version.split('/')[-1],rid.split('/')[-1],len(snapshot),digest(snapshot))
        for path,h in prior.items():
            public(path,h)
            print('Scan 16 confirmed',path,snapshot[path])
        current(version,rid)
        return
    old=inventory(base,'FINALIZED')""")
    swap('len(old)==832', 'len(old)==' + count)
    swap('80be6733285e114d0e8ff48962c91e9908263916012a82dfe5657fac49de0f90', mapping)
    swap('len(target)==833', 'len(target)==' + count)
    swap('target.items())==4', 'target.items())==3')
    swap('base,832', 'base,' + count)
    swap("        if mode=='check':return", "        if mode=='check':return\n        current(base,release)")
    swap("    if mode=='release':", """    check(v!=base and v==qualified(json.loads((folder/'version').read_text())), 'wrong staged version')
    check(json.loads((folder/'intent').read_text())==
          dict(project=project,base=base,release=release,target=digest(target)), 'journal mismatch')
    if mode=='release':
        current(base,release)
        for path,h in prior.items():public(path,h)""")
    swap("record('release-intent',v)", "record('release-intent',v);current(base,release)")
    swap("print('Prepared only:',v,digest(target))", f"print('Prepared only:',v,digest(target), '{count} total, {int(count)-3} unchanged')")
    swap('iPhone scan 61a6e88b · four files', 'Scan 17 ' + commit + ' · three files')
    swap('833 files, 829 preserved, four', f'{count} files, {int(count)-3} preserved, three')
    swap('Four pinned files verified', 'Three pinned files verified')
    swap('    current(v,r);print(\'Verified\'', """    for k in ('/scan/essay-camera.mjs','/scan/sheet-plane.mjs'):
        public(k+'?v=20261228-17',pinned[k])
    entry_chain()\n    current(v,r);print('Verified'""")
    start = source.index("        for path,h in {'/secure-student.js':")
    end = source.index('        print(', start)
    source = source[:start] + '        for path,h in prior.items():public(path,h)\n' + source[end:]
    start = source.index('pinned=')
    end = source.index('sha=lambda', start)
    source = source[:start] + 'prior=' + repr(OLD) + '\npinned=' + repr(pinned) + '\npayload=' + repr(payload) + '\n' + source[end:]
    compile(source, 'focus-overlay', 'exec')
    return source, pinned


def main(args):
    if len(args) == 1:
        args = [args[0], *BASELINE]
    if len(args) != 5:
        raise SystemExit(__doc__)
    source, pinned = build(*args)
    os.umask(0o077)
    dest = ROOT.parent / ('gc-scan17-' + args[0][:10] + '-' + args[1] + '.py')
    with dest.open('x', encoding='utf-8') as out:
        out.write(source)
    print(dest, sha(dest.read_bytes()), pinned)


if __name__ == '__main__':
    main(sys.argv[1:])
