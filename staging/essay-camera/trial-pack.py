"""Reproducible private bundles. No credentials, uploads or activation."""
from pathlib import Path
import hashlib,sys,zipfile,json,subprocess
from io import BytesIO
def sha(data):return hashlib.sha256(data).hexdigest()
def require(value):
    if not value:raise ValueError('Unexpected trial input')
base,ocr,trial,review,out=map(Path,sys.argv[1:6])
out.mkdir(mode=0o700,parents=True,exist_ok=False)
targets={
 'scanEvidenceAction':('9a556f8bfac16c431203a7f77233a23d677b3338e09903700873479922749732',trial,{'lib/scan-service.js','lib/essay-trial.cjs'}),
 'recognizeScanPage':('ff3cfabb76aa6d325e419044c50bbbf6eef67c93d269f085bb4ed00728aba0bd',trial,{'scan-recognition.js','lib/essay-trial.cjs','lib/scan-access.js','lib/assessment-run-id.js','lib/classroom-round.js','lib/scan-window-legacy.js','lib/teacher-review-snapshot.js'}),
 'reviewWilmaAnswers':('2eb0ed2a77ec33c022f0e47f98b7316185a8024863c0196c836255c9afec5eab',review,{'lib/wilma/runtime.mjs'})}
manifest={'project':'gradecrew-staging-2026','release':False,'activation':False,'services':{},'hosting':{},'dependencies':{}}
for name,digest in [('submitAssessmentAttempt','34e7726378fcfb953d40b61dc6f746b0bbe435531dfc1a094dfa6ab997e7d0b1'),('deleteScanEvidenceForQuiz','bb21afb57c47fcd8a80078d65ed0f50bbe1fb54f0bd8a012ae9f2f1cbbe80223')]:
    require(sha((base/(name+'.private.zip')).read_bytes())==digest)
    manifest['dependencies'][name]=digest
for name,(pin,where,allowed) in targets.items():
    source=(ocr if name=='recognizeScanPage' else base/(name+'.private.zip')).read_bytes()
    require(sha(source)==pin)
    root=where/name
    delta={str(f.relative_to(root)):f.read_bytes() for f in root.rglob('*') if f.is_file()}
    require(set(delta)==allowed)
    for k in delta:subprocess.run(['node','--check',str(root/k)],check=True)
    with zipfile.ZipFile(BytesIO(source)) as z:
        require(not z.testzip())
        files={i.filename:z.read(i) for i in z.infolist() if not i.is_dir()}
        require(len(files)==len([i for i in z.infolist() if not i.is_dir()]))
    require(all(not Path(k).is_absolute() and '..' not in Path(k).parts and '.env' not in Path(k).name for k in files))
    new={**files,**delta}
    require({k for k in new if files.get(k)!=new[k]}==allowed)
    dest=out/(name+'.zip')
    with zipfile.ZipFile(dest,'x') as z:
        for k,b in sorted(new.items()):
            i=zipfile.ZipInfo(k,(2026,12,14,0,0,0));i.external_attr=0o100644<<16
            z.writestr(i,b,zipfile.ZIP_DEFLATED,9)
    with zipfile.ZipFile(dest) as z:require(not z.testzip() and {k:z.read(k) for k in z.namelist()}==new)
    manifest['services'][name]={'base':pin,'candidate':sha(dest.read_bytes()),'changed':sorted(allowed)}
for k in ['wilma/app.js','wilma/trial-wilma.mjs']:
    p=review/'hosting'/k
    subprocess.run(['node','--check',str(p)],check=True)
    (out/'hosting/wilma').mkdir(parents=True,exist_ok=True)
    (out/'hosting'/k).write_bytes(p.read_bytes())
    manifest['hosting']['/'+k]=sha(p.read_bytes())
(out/'manifest.json').write_text(json.dumps(manifest,indent=2,sort_keys=True)+'\n')
print(sha((out/'manifest.json').read_bytes()))
