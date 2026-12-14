"""Reconcile Oskar with a more recent, independently observed hosting map and worker.
Never calls Firebase. Outputs only the two reviewed hosting paths and the two services.
"""
import json
from pathlib import Path
import re
import sys
from stage_oskar import LAB, WORKER, sha, verified, unpack, pack, write_tree

CANDIDATE = 'c5ee999d8701a0b8d1c6fcbf792dcedd4e7ae0b54ef8793a17f0c2944515c8c3'
ADMIN = 'bbd625e4466100a9026e277c304785f9aa54bc20bb8713c131d9ca429d695d6f'
CRITERIA = 'f70881e465803f667216490f719959898e908ceeaea3cbd0a00bebd8d3ca7d6d'
PREFIX = 'projects/gradecrew-staging-2026/sites/gradecrew-staging-2026/versions/'
L = 'remyMehrfeld30Review'
W = 'processAiTestJob'

def compose(release, workspace, lab, original, current, hosting, out):
    if out.exists() or out.is_symlink():
        raise FileExistsError(out)
    service = json.loads(verified(release/'manifest.json', CANDIDATE))
    admin = json.loads(verified(workspace/'workspace-release.json', ADMIN))
    site = json.loads(hosting.read_bytes())
    if not re.fullmatch(PREFIX + '[a-f0-9]{16}', site.get('name','')):
        raise ValueError('Wrong hosting target')
    if (admin['serviceManifest'] != CANDIDATE or service['binding'] != admin['binding']
            or service['trial']['scope'] != admin['scope'] or service['trial']['model'] != admin['model']
            or set(admin['changes']) != {'/lab-entry.mjs','/remy-labor/pilot.mjs'}):
        raise ValueError('Unmatched service pair')
    # Neither entry works if a newer shell has changed the import or admin slots.
    if (site['files'].get('/app.js') != '753f9c5fe5e78502fa3674b8d5c4b5721082e66595d1600a82bd02568a3167f4'
            or site['files'].get('/workspace.html') != 'bd2a9bf949ba1a75ca1e4eb0ffa3d5cb200f76e4c01b9dd9bd3f859086d03dac'):
        raise ValueError('Reconcile active admin application')
    writes = {}
    for path, hashes in admin['changes'].items():
        if site['files'].get(path) != hashes['before']:
            raise ValueError('Reconcile active path ' + path)
        name = 'hosting' + path
        writes[name] = verified(workspace/name, hashes['raw'])
        if path == service['hostingPath'] and sha(writes[name]) != service['hostingAfter']:
            raise ValueError('Unmatched pilot')
    verified(lab, LAB)
    writes[L+'.private.zip'] = verified(release/(L+'.private.zip'), service['services'][L]['archive'])
    source = sha(current.read_bytes())
    if source not in {WORKER, CRITERIA}:
        raise ValueError('New worker source, reconcile first')
    old, active = unpack(original,WORKER), unpack(current,source)
    delta = {k for k in old.keys() | active.keys() if old.get(k)!=active.get(k)}
    if delta != ({'lib/old-test-digitization.js'} if source==CRITERIA else set()):
        raise ValueError('Unreviewed worker change')
    overlay = unpack(release/(W+'.private.zip'),service['services'][W]['archive'])
    changes = service['services'][W]['changes']
    if delta.intersection(changes) or any(sha(overlay[k])!=v for k,v in changes.items()):
        raise ValueError('Worker overlap')
    merged = {**active, **{k:overlay[k] for k in changes}}
    out.mkdir(mode=0o700)
    write_tree(out,writes)
    # Historical reference only. Recheck active traffic before any deployment.
    worker = pack(out/(W+'.private.zip'), merged, active, source, '00016-tiz' if source==CRITERIA else '00015-wuh')
    if worker['changes'] != changes:
        raise ValueError('Unexpected worker composition')
    result = {**admin, 'base':site['name'], 'unchanged':len(site['files'])-2, 'workspaceManifest':ADMIN,
              'hostingInput':sha(hosting.read_bytes()),'services':{W:worker,L:service['services'][L]},
              'verifyActiveRevisions':True}
    write_tree(out,{'composition.json':(json.dumps(result,sort_keys=True,indent=2)+'\n').encode()})
    return result

if __name__ == '__main__':
    compose(*(Path(x) for x in sys.argv[1:]))
