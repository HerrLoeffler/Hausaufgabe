"""Build only a private candidate and a hosting delta. No network, grants or deployments."""
import argparse
import hashlib
import io
import json
import os
from pathlib import Path
import re
import subprocess
import zipfile

HERE = Path(__file__).resolve().parent
LAB = HERE.parent
STAGE = "gradecrew-staging-2026"
BASE_ZIP = "e755832e3e2e77c34435b479df855da3038f8fba8796de78b7e2964001c2379f"
BASE_SERVER = "23f240683cc905baacb003ad558c26a407312821baadd95ef683ad515eb4db9b"
BASE_STUDIO = "8298eb56d297bc4dbcb95316014b9dc2fa488ac2b45387a012afe513845fe147"
STUDIO_GZ = "48bbece07b267d42df1df6489786b06c3610f1954c58da52413ed693b559faaf"
STUDIO = "/remy-labor/studio/"
PAGE = STUDIO + "oskar-werkstatt.mjs"
WEB = ("index.html", "app.mjs", "styles.css", "raum-ui.mjs", "probe-ui.mjs")
SERVER = ("kern.mjs", "aufsicht.mjs", "raum.mjs", "probe.mjs")
PREFIX = "tools/remy-mehrfeld30/"
ENTRY = PREFIX + "server.cjs"
ROUTE = """  if(data.action==='oskarWerkbank')return require('./werkbank/author.cjs')(
    {db,owner,uid,data,canReview,HttpsError},async r=>(await import('./werkbank/kern.mjs')).execute(r));
"""
LINK = """    ${!demo&&!pending?'<div class="ow-row"><a class="ow-btn ow-link" href="./werkbank/index.html" rel="noopener noreferrer" target="_blank">10 Modelle ausprobieren ↗</a></div>':''}
"""

def require(value, msg):
    if not value:
        raise ValueError(msg)

def digest(data):
    return hashlib.sha256(data).hexdigest()

def once(data, anchor, addition):
    require(data.count(anchor) == 1, "Änderungsstelle nicht eindeutig")
    return data.replace(anchor, addition + anchor)

def read(path):
    require(path.is_file() and not path.is_symlink(), "Datei fehlt oder unsichere Quelle: " + path.name)
    return path.read_bytes()

def host_check(host):
    prefix = "projects/" + STAGE + "/sites/" + STAGE + "/versions/"
    require(re.fullmatch(prefix + "[0-9a-f]{16}",host["name"]), "Falsches Hostingziel")
    files = host["files"]
    require(files.get(PAGE) == STUDIO_GZ, "Studio wurde geändert")
    require(files.get(STUDIO+"oskar-oktopus.webp") and files.get("/remy-labor/firebase-config.js"),
            "Staging-Ressourcen fehlen")
    require(not any(k.startswith(STUDIO+"werkbank/") for k in files),"Ziel bereits belegt")

def studio_patch(data):
    require(digest(data) == BASE_STUDIO, "Unbekannte Studioquelle")
    anchor = b'    <div class="oa-prompt${z?\' lz-active\':\'\'}">'
    return once(data,anchor,LINK.encode())

def service_patch(data, additions):
    require(digest(data) == BASE_ZIP, "Dienstbasis weicht von 00055-huq ab")
    target = io.BytesIO()
    with zipfile.ZipFile(io.BytesIO(data)) as original:
        names = original.namelist()
        require(len(names) == len(set(names)) and not set(names).intersection(additions), "Dateikollision")
        old = original.read(ENTRY)
        require(digest(old) == BASE_SERVER, "Einstieg unbestätigt")
        new = once(old,b"  const latest=owner.collection('ratings');",ROUTE.encode())
        with zipfile.ZipFile(target,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=9) as output:
            for name in sorted(names + list(additions)):
                value = additions[name] if name in additions else new if name == ENTRY else original.read(name)
                entry = zipfile.ZipInfo(name,(2026,12,28,0,0,0))
                entry.external_attr = (0o100644 << 16) if name in additions else original.getinfo(name).external_attr
                output.writestr(entry,value,compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)
        with zipfile.ZipFile(target) as output:
            require(set(output.namelist()) == set(names).union(additions), "Neuer Dienst unvollständig")
            for name in names:
                require(output.read(name) == (new if name == ENTRY else original.read(name)), "Fremdänderung")
            for name,value in additions.items():
                require(output.read(name) == value, "Unvollständige Ergänzung")
    return target.getvalue(), new, len(names)-1

def syntax(data, module):
    subprocess.run(["node","--input-type="+("module" if module else "commonjs"),"--check"],
                   input=data,check=True)

def build(archive, workshop, inventory, out):
    require(not out.exists() and not out.is_symlink(), "Ziel muss neu sein")
    host = json.loads(read(inventory))
    host_check(host)
    public = {STUDIO+"werkbank/"+n:read(LAB/n) for n in WEB}
    public[STUDIO+"werkbank/remote.mjs"] = read(HERE/"remote.mjs")
    public[PAGE] = studio_patch(read(workshop))
    for name,value in public.items():
        require(not any(x in value for x in (b"OPENAI_API_KEY",b"BEGIN PRIVATE KEY",b"sk-proj-",
            b"import('node:",b"./kern.mjs",b"./probe.mjs",b"./raum.mjs",b"./aufsicht.mjs",
            b"gradeAnswer(",b"solution:{",b"solution: {")), "Nicht für den Browser: "+name)
        if name.endswith('.mjs'):
            syntax(value,True)
    service = {PREFIX+"werkbank/"+n:read(LAB/n) for n in SERVER}
    service[PREFIX+"werkbank/author.cjs"] = read(HERE/"author.cjs")
    for name,value in service.items():
        syntax(value,name.endswith(".mjs"))
        require(not any(x in value for x in (b"OPENAI_API_KEY",b"sk-proj-",b"fetch(",b"child_process",
            b"firebase-admin", b"openai.com")), "Unerwartete externe Abhängigkeit")
    candidate, entry, unchanged = service_patch(read(archive),service)
    syntax(entry,False)
    summary = {"project":STAGE,"status":"private_candidate","entry":"remyMehrfeld30Review",
               "serviceBase":BASE_ZIP,"hostingBase":host["name"],"studioBase":BASE_STUDIO,
               "serviceSha256":digest(candidate),"untouchedServiceFiles":unchanged,
               "service":{k:digest(v) for k,v in {ENTRY:entry,**service}.items()},
               "hostingDelta":{k:digest(v) for k,v in public.items()}}
    # No existing directory is ever modified. Keep the private archive outside the public tree.
    out.mkdir(mode=0o700)
    for name,value in public.items():
        path = out/"hosting-delta"/name.lstrip("/")
        path.parent.mkdir(parents=True,exist_ok=True)
        path.write_bytes(value)
    (out/"remyMehrfeld30Review.private.zip").write_bytes(candidate)
    (out/"report.json").write_text(json.dumps(summary,indent=2,sort_keys=True)+"\n")
    return summary

if __name__=="__main__":
    os.umask(0o077)
    parser=argparse.ArgumentParser(description=__doc__)
    for key in ["archive","workshop","inventory","out"]:
        parser.add_argument("--"+key,required=True,type=Path)
    result=build(**vars(parser.parse_args()))
    print(result["status"],result["serviceSha256"],len(result["hostingDelta"]),"Hosting-Pfade")
