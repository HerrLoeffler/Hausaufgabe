"""GC-PEDAGOGY-KB-01. Read Staging pins, then build a three-path operator.

python3 focus-host-build.py inventory
python3 focus-host-build.py COMMIT VERSION RELEASE COUNT MAP_SHA256
Run the emitted operator separately: offline, check, prepare, release, verify.
"""
import base64
import gzip
import hashlib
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
    ENTRY: '5ddf9c953c9e6680693f1bced2e30d4787b24ba5bd2b81d6d3d80c031ec1d641',
    '/scan/essay-camera.mjs': '14f835f3b92b5532226eebec87abb26c193162f97d2e17151c1483fb02cb2139',
    '/scan/sheet-plane.mjs': 'c8afaf7b308c6085b4b34a54b71819923cd7c852ba200aa35cec002a3c07b137',
}


def sha(data):
    return hashlib.sha256(data).hexdigest()


def template():
    data = TEMPLATE.read_bytes()
    if sha(data) != TEMPLATE_SHA:
        raise ValueError('review hosting.py before changing the template pin')
    return data.decode('utf-8')


def inventory():
    template()
    import hosting
    if Path(hosting.__file__).resolve() != TEMPLATE:
        raise ValueError('wrong hosting module')
    hosting.token = subprocess.check_output(['gcloud', 'auth', 'print-access-token'], text=True).strip()
    live = hosting.request(hosting.channel)['release']
    version = hosting.qualified(live['version']['name'])
    release = live['name']
    if not re.fullmatch(hosting.channel + r'/releases/[0-9]+', release):
        raise ValueError('unexpected channel')
    files = hosting.inventory(version, 'FINALIZED')
    for path, want in OLD.items():
        hosting.public(path, want)
        print('Confirmed', path, want, 'blob', files[path])
    hosting.current(version, release)
    print('Reviewed baseline required:', version.split('/')[-1], release.split('/')[-1],
          len(files), hosting.digest(files))


def versioned_entry():
    # Keep the existing student workflow byte-for-byte, except for one
    # versioned camera import. Never put this deployment asset into Git.
    import urllib.request
    url = 'https://gradecrew-staging-2026.web.app' + ENTRY
    req = urllib.request.Request(url, headers={'Cache-Control': 'no-cache', 'Accept-Encoding': 'identity'})
    with urllib.request.urlopen(req, timeout=25) as res:
        data = res.read(100000)
        if res.headers.get('Content-Encoding') == 'gzip':
            data = gzip.decompress(data)
        if res.url != url or sha(data) != OLD[ENTRY]:
            raise ValueError('student entry changed')
    data = data.replace(b"import('./essay-camera.mjs?v=20261215-11')", b"import('./essay-camera.mjs?v=20261216-12')")
    if sha(data) != '7e727574ad4d849c31be9440b50a79b2c208e1d7e661125ef9d1ed6773b603ef':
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
    swap("row['createTime']>'2026-12-14T17:00:55.146Z'", "row['createTime']>cutoff")
    swap('    seen=False', "    cutoff=request(base)['createTime']\n    seen=False")
    swap('read(100000)', 'read(1000000)')
    swap('.gc-iphone-61a6', '.gc-focus-' + commit[:10])
    swap('len(old)==832', 'len(old)==' + count)
    swap('80be6733285e114d0e8ff48962c91e9908263916012a82dfe5657fac49de0f90', mapping)
    swap('len(target)==833', 'len(target)==' + count)
    swap('target.items())==4', 'target.items())==3')
    swap('base,832', 'base,' + count)
    swap("        if mode=='check':return", "        if mode=='check':return\n        current(base,release)")
    swap("    if mode=='release':", """    check(json.loads((folder/'intent').read_text())==
          dict(project=project,base=base,release=release,target=digest(target)), 'journal mismatch')
    if mode=='release':""")
    swap('iPhone scan 61a6e88b · four files', 'Scan 12 ' + commit + ' · three files')
    swap('833 files, 829 preserved, four', f'{count} files, {int(count)-3} preserved, three')
    swap('Four pinned files verified', 'Three pinned files verified')
    swap('    current(v,r);print(\'Verified\'', """    for k in ('/scan/essay-camera.mjs','/scan/sheet-plane.mjs'):
        public(k+'?v=20261216-12',pinned[k])
    current(v,r);print('Verified'""")
    start = source.index('        for path,h in ')
    end = source.index('        print(', start)
    source = source[:start] + '        for path,h in ' + repr(OLD) + '.items():public(path,h)\n' + source[end:]
    start = source.index('pinned=')
    end = source.index('sha=lambda', start)
    source = source[:start] + 'pinned=' + repr(pinned) + '\npayload=' + repr(payload) + '\n' + source[end:]
    compile(source, 'focus-overlay', 'exec')
    return source, pinned


def main(args):
    if args == ['inventory']:
        return inventory()
    if len(args) != 5:
        raise SystemExit(__doc__)
    source, pinned = build(*args)
    dest = Path.home() / ('gc-focus-' + args[0][:10] + '.py')
    with dest.open('x', encoding='utf-8') as out:
        out.write(source)
    print(dest, sha(dest.read_bytes()), pinned)


if __name__ == '__main__':
    main(sys.argv[1:])
