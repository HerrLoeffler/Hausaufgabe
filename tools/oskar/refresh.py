"""Recompose the two reviewed Oskar deltas on top of the verified digitization release.
Local files only. No credentials, external requests or approval state transitions.
"""
import hashlib
import io
import json
from pathlib import Path
import sys
import zipfile

STAGE = 'gradecrew-staging-2026'
WORKER = 'processAiTestJob'
LAB = 'remyMehrfeld30Review'
PARENT = 'aa9722a2fef1b4019938a057300ec5d03ead2914fcb12e41a0d1d511a6d5a330'
SITE = '820c31f6f759e2c1740b1eba5a0e1ea1a206d13e8b9fb0a239585959f608fab2'
APP = 'b0238bb2b98ab1189ca0dae91c696a5ec0e53c5802048fd7776ddcec30cdbe35'
ACTIVE = '8b0450af91e61275244f24c0f42655004c042a704a48e66ecb4d6455acb0e049'
REVISION = '00017-buj'


def digest(data):
    return hashlib.sha256(data).hexdigest()


def verified(path, expected):
    value = path.read_bytes()
    if digest(value) != expected:
        raise ValueError(f'Unexpected source: {path.name}')
    return value


def unpack(data):
    with zipfile.ZipFile(io.BytesIO(data)) as archive:
        return {p.filename: archive.read(p) for p in archive.infolist() if not p.is_dir()}


def delta(a, b):
    return {name for name in a.keys() | b.keys() if a.get(name) != b.get(name)}


def verify_worker(r, size):
    s, e = r['summary'], r['effective']
    revision = WORKER.lower() + '-' + REVISION
    if not (r['project'] == s['project'] == STAGE and r['n'] == s['n'] == WORKER
            and s['ok'] is True and s['ready'] is True and s['state'] == 'ACTIVE'
            and s['revision'] == revision and s['traffic'] == [[revision, 100]]
            and s['sameSource'] is True and e['sameEntireZip'] is True
            and s['generation'] and s['generation'] == e['generation']
            and s['sha256'] == e['sha256'] == ACTIVE and s['size'] == e['bytes'] == size):
        raise ValueError('Reconcile active worker and traffic')


def build(parent, previous, current, out):
    plan = json.loads(verified(parent/'composition.json', PARENT))
    prior = json.loads(verified(previous/'hosting/after.json', plan['hostingInput']))
    site = json.loads(verified(current/'hosting/after.json', SITE))
    app = verified(current/'candidate/app.js', APP)
    observed = json.loads((current/'hosting/verified.json').read_bytes())
    if not (site['name'] == observed['version'] == f'projects/{STAGE}/sites/{STAGE}/versions/c3ded0deb9bb010f'
            and observed['project'] == STAGE and observed['public']['/app.js'] == APP
            and b"import {installLabEntry} from './lab-entry.mjs'" in app
            and b'labEntry=installLabEntry(' in app and b'labEntry?.refresh()' in app
            and prior['files'].keys() == site['files'].keys()
            and all(site['files'][k] == prior['files'][k] for k in ('/workspace.html', *plan['changes']))):
        raise ValueError('Reconcile hosting inputs')
    worker = plan['services'][WORKER]
    old = unpack(verified(previous/(WORKER+'.zip'), worker['source']))
    raw = verified(current/(WORKER+'.zip'), ACTIVE)
    verify_worker(json.loads((current/f'receipts/{WORKER}-verified.json').read_bytes()), len(raw))
    active = unpack(raw)
    overlay = unpack(verified(parent/(WORKER+'.private.zip'), worker['archive']))
    changes = worker['changes']
    modified = delta(active, old)
    if (modified != {'lib/old-test-digitization.js'} or modified.intersection(changes)
            or delta(old, overlay) != set(changes)
            or any(digest(overlay[k]) != sha for k, sha in changes.items())):
        raise ValueError('Worker overlap or changed source')
    merged = {**active, **{k:overlay[k] for k in changes}}
    data = io.BytesIO()
    with zipfile.ZipFile(data, 'w') as archive:
        for name, body in sorted(merged.items()):
            info = zipfile.ZipInfo(name, date_time=(2026,12,14,0,0,0))
            archive.writestr(info, body, compress_type=zipfile.ZIP_DEFLATED)
    if unpack(data.getvalue()) != merged or delta(merged, active) != set(changes):
        raise ValueError('Worker output mismatch')
    writes = {WORKER+'.private.zip': data.getvalue(),
              LAB+'.private.zip': verified(parent/(LAB+'.private.zip'), plan['services'][LAB]['archive'])}
    for path, hashes in plan['changes'].items():
        writes['hosting'+path] = verified(parent/('hosting'+path), hashes['raw'])
    worker.update(source=ACTIVE, revision=REVISION, archive=digest(data.getvalue()))
    plan.update(parentComposition=PARENT, base=site['name'], hostingInput=SITE,
                appSha256=APP, unchanged=len(site['files'])-len(plan['changes']))
    writes['composition.json'] = (json.dumps(plan, sort_keys=True, indent=2)+'\n').encode()
    out.mkdir(mode=0o700)
    for name, body in writes.items():
        dest = out/name
        dest.parent.mkdir(parents=True, exist_ok=True)
        with dest.open('xb') as f:
            f.write(body)
    return digest(writes['composition.json']), worker['archive']


if __name__ == '__main__':
    print(*build(*(Path(x) for x in sys.argv[1:])))
