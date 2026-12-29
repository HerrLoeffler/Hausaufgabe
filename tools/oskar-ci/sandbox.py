import json, secrets, subprocess, tempfile, resource
from pathlib import Path
from contracts import cases
HERE=Path(__file__).parent
IMAGE='node:24-alpine'
CHECK=(HERE/'check.mjs').read_text()

def restrict():
    resource.setrlimit(resource.RLIMIT_FSIZE,(16_000_000,16_000_000))

def canonical(x):
    return json.dumps(x,ensure_ascii=False,sort_keys=True,allow_nan=False,separators=(',',':'))

def verify(image, code, tests):
    name='oskar-'+secrets.token_hex(8)
    cmd=['docker','run','--name',name,'--rm','--pull=never','-i','--network=none',
         '--read-only','--cap-drop=ALL','--security-opt=no-new-privileges','--user=65534:65534',
         '--pids-limit=24','--memory=192m','--cpus=1','--log-driver=none',image,
         'node','--max-old-space-size=96','--input-type=module','-e',CHECK]
    # The reference outputs stay outside. Only a fixed harness and JSON go in.
    data=canonical(dict(code=code,inputs=[x for x,y in tests])).encode()
    with tempfile.TemporaryFile() as out:
        try:
            subprocess.run(cmd,input=data,stdout=out,stderr=subprocess.DEVNULL,
                           check=True,timeout=12,preexec_fn=restrict)
            out.seek(0)
            return compare(tests,json.load(out))
        except (ValueError,TypeError,OverflowError,RecursionError,subprocess.SubprocessError):
            return dict(ok=False,total=len(tests),passed=0,reason='Syntax, Laufzeit, Ausgabe oder Zeitgrenze')
        finally:
            subprocess.run(['docker','rm','-f',name],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,timeout=12)

def compare(tests, results):
    if type(results)!=list or len(results)!=len(tests):
        raise ValueError('incomplete')
    errors=[]
    for (x,y),actual in zip(tests,results):
        if canonical(actual)!=canonical({'value':y}):
            errors.append(dict(input=x,expected=y,observed=canonical(actual)[:280]))
    return dict(ok=not errors,total=len(tests),passed=len(tests)-len(errors),examples=errors[:2])

def prepare():
    subprocess.run(['docker','pull',IMAGE],check=True,timeout=120)
    image=subprocess.check_output(['docker','image','inspect','--format={{.Id}}',IMAGE],text=True).strip()
    if not image.startswith('sha256:') or not verify(image,'export function run(x){return x}',[([1],[1])])['ok']:
        raise RuntimeError('Sandbox unavailable')
    if verify(image,'export function run(x){x.a=5;return x}',[({'a':0},{'a':5})])['ok']:
        raise RuntimeError('Mutation')
    return image
