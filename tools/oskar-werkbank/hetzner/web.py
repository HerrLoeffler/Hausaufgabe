"""Private Hetzner web delta for OSKAR-0b9f576c. No deployment or solution data."""
import argparse
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PORTRAIT = 'f1eefb5553ce158f98c9fa0daa524bfb8a969215b2653af60a72651af3e513bc'
REMOTE = """import {device} from '/gc-device.mjs';
let owner, invalid=false;
async function post(path, body) {
  const r=await fetch(path,{method:'POST',mode:'same-origin',credentials:'same-origin',
    redirect:'error',cache:'no-store',signal:AbortSignal.timeout(25000),
    headers:{'Content-Type':'application/json','X-GradeCrew':'1','X-GC-Device':device()},
    body:JSON.stringify(body)});
  if(!r.ok)throw Error('Kein Zugriff auf die Werkbank.');
  const result=await r.json();
  if(result.error||result.data==null)throw Error('Werkbank nicht verfügbar.');
  return result.data;
}
async function checkSession(){
  if(invalid)throw Error('Sitzung beendet.');
  try {
    const {uid}=await post('/gc/session',{});
    if(typeof uid!=='string'||!uid||invalid||(owner&&uid!==owner))throw Error();
    owner=uid;
  } catch {
    invalid=true;
    if(owner)location.replace('/workspace.html?intent=login');
    throw Error('Bitte neu anmelden.');
  }
}
export async function execute(request){
  if(!['list','check','open','score'].includes(request?.op))throw Error('Unbekannter Auftrag.');
  await checkSession();
  const data=await post('/gc/oskar',request);
  await checkSession();
  return data;
}
"""

def build(target, image=None):
    target = Path(target)
    files = {name:(ROOT/name).read_bytes() for name in
             ('index.html','styles.css','app.mjs','raum-ui.mjs','probe-ui.mjs')}
    tag = b'<img src="/remy-labor/studio/oskar-oktopus.webp" alt="">'
    if files['index.html'].count(tag) != 1:
        raise ValueError('Bildpfad prüfen')
    replacement = b''
    if image:
        raw = Path(image).read_bytes()
        if hashlib.sha256(raw).hexdigest() != PORTRAIT:
            raise ValueError('Unbekanntes Bild')
        files['oskar-oktopus.webp'] = raw
        replacement = b'<img src="./oskar-oktopus.webp" alt="">'
    files['index.html'] = files['index.html'].replace(tag, replacement)
    files['remote.mjs'] = REMOTE.encode()
    for name, body in files.items():
        if name.endswith('.webp'):
            continue
        if any(s in body.lower() for s in (b'firebase', b'gstatic.com', b'https://',
                b'kern.mjs', b'gradeanswer', b'const offline = true', b'openai_api_key')):
            raise ValueError('Webumfang prüfen: '+name)
    if target.is_symlink() or (target.exists() and any(target.iterdir())):
        raise ValueError('Nur leeres Zielverzeichnis')
    target.mkdir(mode=0o700,parents=True,exist_ok=True)
    for name, body in files.items():
        with (target/name).open('xb') as f:
            f.write(body)
    return {name:hashlib.sha256(body).hexdigest() for name,body in files.items()}

if __name__ == '__main__':
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('target',type=Path)
    args.add_argument('--image',type=Path)
    options = args.parse_args()
    print(json.dumps(build(options.target, options.image), sort_keys=True))
