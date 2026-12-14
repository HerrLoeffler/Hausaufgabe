"""Assemble the Oskar-only option for the one existing order. Offline and deterministic.
No cloud writes, additional permits, identities, credentials, timers, or provider calls.
Input archives and output directories are private. Never commit them.
"""
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import zipfile

LAB = 'f406ac97737eb70ea524a8bc23ca7aea09e7b874b697200401041354fefad2ff'
WORKER = '86691f1efba2b376176c24ad901adccae2a5b549de21555228ab84355b69e26e'
OSKAR = '31204927a55709535d83b996b92febaab9cf7eeeeb8355a2cac4b3701094b07a'
SERVER = 'tools/remy-mehrfeld30/server.cjs'
PILOT = 'hosting/remy-labor/pilot.mjs'
ASSEMBLER = Path(__file__).resolve().with_name('assemble.cjs')
BIND = """
const dir='./tools/remy-mehrfeld30/training/',{binding}=require(dir+'studio-service.cjs');
const G=require(dir+'studio-core.cjs'),{research}=require(dir+'research.cjs'),{empty}=require(dir+'evidence.cjs');
const {stage,build}=require('./tools/crew-team/roles.cjs');
const req=research(G,G.memory.defaults(),empty(),{action:'trainingStudio',op:'generateTen',rev:0,brief:'',confirm:true});
const spec=build({project:stage,role:'oskar',op:'generateTen'},req);
console.log(JSON.stringify({binding,trial:{model:spec.body.model,scope:spec.scope,
 profileId:spec.profileId+'-'+spec.scope.slice(0,20),prompt:spec.prompt,bytes:spec.bytes}}));
"""

def sha(data):
    return hashlib.sha256(data).hexdigest()

def verified(path, digest):
    data = path.read_bytes()
    if sha(data) != digest:
        raise ValueError('Reconcile ' + path.name)
    return data

def unpack(source, digest):
    import io
    with zipfile.ZipFile(io.BytesIO(verified(source, digest))) as archive:
        return {p.filename: archive.read(p) for p in archive.infolist() if not p.is_dir()}

def write_tree(root, files):
    for name, body in files.items():
        path = root / name
        if not path.resolve().is_relative_to(root.resolve()):
            raise ValueError(name)
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(body)

def worker_index(active, proposal, old, new):
    # All three source snapshots are pinned. Take only the seven Oskar hunks.
    # Do not import the separate price/threshold proposal or pass its description.
    lines = active.splitlines(keepends=True)
    src = proposal.splitlines(keepends=True)
    src[289] = src[289].replace(b'freeDescription, oskarContext', b'_unused, oskarContext')
    src[654] = src[654].replace(b'profile?.settings?.defaultDescription,oskarContext', b'undefined,oskarContext')
    for start, end, first, last in reversed([
        (289,290,289,290), (318,319,318,319), (323,324,330,340), (342,344,358,366),
        (619,619,650,651), (622,623,654,655), (739,739,771,772),
    ]):
        lines[start:end] = src[first:last]
    data = b''.join(lines)
    if data.count(old.encode()) != 1 or any(k in data for k in (
            b'freePriceConflict', b'freeDescription', b'unboxZero', b'crew-team', b'GC_REMY_POOL_UID_SHA256')):
        raise ValueError('Unexpected worker composition')
    return data.replace(old.encode(), new.encode())

def pack(path, files, original, source, revision):
    with zipfile.ZipFile(path, 'x') as out:
        for name, body in sorted(files.items()):
            info = zipfile.ZipInfo(name, date_time=(2026,12,14,0,0,0))
            out.writestr(info, body, compress_type=zipfile.ZIP_DEFLATED)
    return dict(revision=revision,source=source,archive=sha(path.read_bytes()),
                changes={n:sha(b) for n,b in files.items() if b != original.get(n)})

def build(base, lab, worker, out):
    if out.exists() or out.is_symlink():
        raise FileExistsError(out)
    active_lab, active_worker = unpack(lab, LAB), unpack(worker, WORKER)
    root = base / 'artifacts/oskar-20261214'
    plan = json.loads(verified(root / 'manifest.json', OSKAR))
    overlay = root / 'atlas/studio/admin/build/overlay'
    files = {k:verified(overlay / k,v) for k,v in plan['changed'].items()}
    reference = unpack(base / 'artifacts/remy-free-dreisatz-threshold-20261214/release/processAiTestJob.zip',
                       plan['workerCandidate'])
    def subset(prefix):
        return {k[len(prefix):]:v for k,v in files.items() if k.startswith(prefix)}
    final = {**active_lab, **subset('service/')}
    with tempfile.TemporaryDirectory() as td:
        t = Path(td)
        write_tree(t/'lab', final)
        write_tree(t/'ref', {**reference, **subset('worker/')})
        result = json.loads(subprocess.check_output(
            ['node', ASSEMBLER, t/'lab', t/'ref', t/'pair'], cwd=t))
        if result['priorBinding'] != plan['binding']:
            raise ValueError('Unrecognized Oskar version')
        for k, digest in result['changed'].items():
            if k.startswith('oskar/'):
                final[k[6:]] = verified(t/'pair'/k, digest)
        marker = b'// Separate optional function. Never deployed or enabled by a manual studio release.'
        if final[SERVER].count(marker) != 1:
            raise ValueError('Scheduler boundary')
        final[SERVER] = final[SERVER].split(marker)[0].rstrip() + b'\n'
        write_tree(t/'final',final)
        meta = json.loads(subprocess.check_output(['node','-e',BIND],cwd=t/'final'))
        after = {**active_worker, **subset('worker/')}
        after['index.js'] = worker_index(active_worker['index.js'],after['index.js'],
                                         plan['binding'],meta['binding'])
        write_tree(t/'worker', {'index.js':after['index.js']})
        for path in (t/'worker/index.js', t/'final'/SERVER, t/'final'/'tools/remy-mehrfeld30/training/studio-service.cjs'):
            subprocess.run(['node','--check',path], check=True)
    meta.update(request='OSKAR-0b9f576c',budgetChange=0,execute=False,
                project=plan['project'],region=plan['region'],services={},oskarSource=OSKAR,
                hostingPath=PILOT[7:],hostingVersion=plan['before']['hostingVersion'],
                hostingBefore=plan['before'][PILOT[7:]],hostingAfter=sha(files[PILOT]))
    out.mkdir(mode=0o700)
    for name, new, previous, digest, rev in [
        ('remyMehrfeld30Review',final,active_lab,LAB,'00029-leg'),
        ('processAiTestJob',after,active_worker,WORKER,'00015-wuh')]:
        meta['services'][name] = pack(out/(name+'.private.zip'),new,previous,digest,rev)
    write_tree(out,{PILOT:files[PILOT], 'manifest.json':(json.dumps(meta,sort_keys=True,indent=2)+'\n').encode()})
    return meta

if __name__ == '__main__':
    build(*(Path(p).resolve() for p in sys.argv[1:]))
