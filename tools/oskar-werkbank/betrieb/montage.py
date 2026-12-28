"""Assemble a private Team-only candidate. This module has no network or publication path."""
import argparse
import gzip
import hashlib
import io
import json
import os
from pathlib import Path
import re
import runpy
import subprocess
import zipfile

HERE = Path(__file__).resolve().parent
LAB = HERE.parent
TEAM = LAB / "teamdienst"
SERVICE = "remyMehrfeld30Review"
MISSION = "OSKAR-0b9f576c-v2"
ARCHIVE = Path("vidis-betrieb-20261225/remy-betrieb/auto-v3/service-c14a797e") / (SERVICE + ".private.zip")
TAG = Path("vidis-betrieb-20261225/migration-supabase-ki/ai/receipts/staging/tag-finish.json")
HOST = Path("GC-EXTENDED-QUESTION-TYPES-01-20261228/hosting8/after.json")
PACKETS = Path("staging-parity-20261209/lab-operation-20261214")
COMPRESSED = {
    "studio.mjs": "atelier-20261217-7082f489-e2c18031-scan",
    "remy-reader.mjs": "oskar-qualitaet-d344b0a9-b12a6d9111c2e637",
    "remy-cards.mjs": "pendel-59058578-web-e10d97a219e586ec",
    "index.html": "remy-series-60f3d339-20261215",
    "oskar-werkstatt.mjs": "pendel-59058578-web-e10d97a219e586ec",
    "modellteam.mjs": "static-ee68fab0-modelle-20261215"
}
BASE = "f6bd02c2ee39699be0c634d5281baf2c236a8e657f4aec2d659387facfcb87c9"
ENTRY = "legacy/tools/remy-mehrfeld30/hybrid/cloud.cjs"
ROUTE = "ca96f9be89354e25b1262fe0a90642b6fc1dd3fdf42187eb014eb51766371140"
DIR = "legacy/tools/remy-mehrfeld30/hybrid/oskar-team/"
BUDGET = DIR + "auftrag-budget.cjs"
OUTER = {"index.cjs", "package.json", "pilot/pilot-core.cjs", "pilot/pilot-key.cjs",
         "pilot/pilot-v3.cjs", "pilot/studio.cjs"}
PAGE = "modellteam.mjs"
READER = "remy-reader.mjs"
WEB = "/remy-labor/studio/"
CHAIN = ("index.html", "studio.mjs", "remy-reader.mjs", "remy-cards.mjs", "oskar-werkstatt.mjs", PAGE)


def require(ok, message):
    if not ok:
        raise ValueError(message)


def sha(body):
    return hashlib.sha256(body).hexdigest()


def read(path):
    require(path.is_file() and not path.is_symlink(), "Fehlende oder unsichere Quelle " + path.name)
    return path.read_bytes()


def compressed(body):
    buf = io.BytesIO()
    with gzip.GzipFile(fileobj=buf, mode="wb", mtime=0, compresslevel=9, filename="") as enc:
        enc.write(body)
    return buf.getvalue()


def syntax(data, module=False):
    mode = "module" if module else "commonjs"
    result = subprocess.run(["node", "--input-type=" + mode, "--check"], input=data,
                            capture_output=True, timeout=15)
    require(result.returncode == 0, "Syntaxfehler in geänderter Datei")


def validate_ui(pages):
    require(set(pages) == set(CHAIN), "Unvollständige Bedienkette")

    require(b'src="./studio.mjs"' in pages["index.html"] and
            b"import('./remy-reader.mjs')" in pages["studio.mjs"] and
            b"teamApi:info.team" in pages["studio.mjs"] and
            b'data-action="nav:team"' in pages["oskar-werkstatt.mjs"] and
            b"if(id==='team')" in pages["remy-cards.mjs"] and
            b"await import('./modellteam.mjs')" in pages["remy-cards.mjs"] and
            b"mountTeam(slot,{api:teamApi" in pages["remy-cards.mjs"] and
            b"request({...params,action:'generateRecipe',hybrid:1,op})" in pages["remy-reader.mjs"] and
            all(("oskarDiscover" + x).encode() in pages["remy-reader.mjs"] for x in
                ("Status", "Start", "Step", "Receipt")), "Teamroute fehlt")


def baseline(root):
    host_data = read(root / HOST)
    check = subprocess.run(["node", "-e",
        "require('./preflight.cjs').checkBase(JSON.parse(require('node:fs').readFileSync(0,'utf8')))"],
        input=host_data, cwd=HERE, capture_output=True, timeout=15)
    require(check.returncode == 0, "Hosting8 nicht bestätigt")
    host = json.loads(host_data)
    pages = {}
    for name, folder in COMPRESSED.items():
        data = read(root / PACKETS / folder / ("encoded" + WEB + name))
        require(sha(data) == host["files"][WEB + name], "Browserquelle weicht ab " + name)
        pages[name] = gzip.decompress(data)
    validate_ui(pages)
    tag = json.loads(read(root / TAG))
    r = tag["receipt"]
    require(tag["step"] == "tag-finish" and r["generation"] == "59" and r["samples"] == 2 and
            r["default"] == "remymehrfeld30review-00056-pof" and
            r["id"] == "remymehrfeld30review-gcprior281" and
            r["checks"]["remymehrfeld30review-gcai281"] == "active" and
            r["trial"] == "sha256:affe447db4299bdbc298572b5139deec6ca3d5697a3c6867c1a605040f7070d9" and
            r["gen2"] and r["iamEqual"], "Getrennte Testrevision nicht belegt")
    archive = read(root / ARCHIVE)
    require(sha(archive) == BASE, "Die Quelle entspricht nicht 00056-pof")
    return host, pages, archive


def service(source, changes, additions):
    require(sha(source) == BASE, "Falsche Dienstbasis")
    require(set(changes) == {ENTRY}, "Genau ein vorhandener Dispatcher darf sich ändern")
    allowed = {"auftrag-budget.cjs", "auftrag.json", "mission.cjs", "dublette.cjs",
               "versuch.cjs", "auftrag-dienst.cjs", "probe-service.cjs", "nachlauf.cjs"}
    require(set(additions) == {DIR + x for x in allowed}, "Unerwartete Diensterweiterung")
    for name, body in {**changes, **additions}.items():
        require(isinstance(body, bytes) and body and len(body) < 400000, "Fehlende oder zu große Datei")
        if name.endswith(".cjs"):
            syntax(body)
        else:
            json.loads(body)
    stream = io.BytesIO()
    with zipfile.ZipFile(io.BytesIO(source)) as z:
        names = z.namelist()
        require(len(names) == len(set(names)) == 723 and not set(names).intersection(additions), "Dateikollision")
        require({n for n in names if not n.startswith('legacy/')} == OUTER and
                sha(z.read(ENTRY)) == ROUTE and changes[ENTRY] != z.read(ENTRY), "Dienstgrenze nicht bestätigt")
        with zipfile.ZipFile(stream, "w") as out:
            for n in sorted(names + list(additions)):
                if n in additions:
                    info = zipfile.ZipInfo(n, (2026, 12, 28, 0, 0, 0))
                    info.external_attr = 0o100644 << 16
                    value = additions[n]
                else:
                    # Reuse the original UNIX mode and timestamp. Never extract the private archive.
                    orig = z.getinfo(n)
                    info = zipfile.ZipInfo(n, orig.date_time)
                    info.external_attr = orig.external_attr
                    info.create_system = orig.create_system
                    value = changes[n] if n in changes else z.read(n)
                out.writestr(info, value, compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)
        with zipfile.ZipFile(stream) as result:
            require(set(result.namelist()) == set(names).union(additions), "Dienst unvollständig")
            for n in names:
                expected = changes[n] if n in changes else z.read(n)
                require(result.read(n) == expected and result.getinfo(n).external_attr == z.getinfo(n).external_attr,
                        "Unzulässige Änderung im Bestand")
            require(all(result.read(n) == b for n, b in additions.items()), "Erweiterung nicht vollständig")
    return stream.getvalue()


def extend_reader(source):
    allowed = b"['oskarDiscoverStatus','oskarDiscoverStart','oskarDiscoverStep','oskarDiscoverReceipt'].includes(op)"
    require(source.count(allowed) == 1, "Unbekannte Berechtigungsprüfung")
    extension = b"(op==='oskarDiscoverExperiment'&&params?.mission==='OSKAR-0b9f576c-v2')"
    revised = source.replace(allowed, b"(" + allowed + b"||" + extension + b")")
    syntax(revised, True)
    return revised


def mission_binding(additions):
    command = json.loads(additions[DIR + "auftrag.json"])
    versions = {k[len(DIR):]:sha(v) for k,v in additions.items() if k.endswith(".cjs")}
    require(versions == command["version"], "Auftrag und Dienstmodule haben unterschiedliche Fassungen")
    require(command["auftrag"].encode() == read(LAB / "auftrag-martin.md") and
            command["brief"] == json.loads(read(LAB / "fundus/brief.json")), "Auftrag oder Fundus weicht ab")
    payload = [MISSION, command["auftrag"], command["brief"], command["version"]]
    return sha(json.dumps(payload, ensure_ascii=False, separators=(",",":")).encode())


def build(root):
    host, pages, archive = baseline(root)
    patch = runpy.run_path(str(TEAM / "patch.py"))
    changes = patch["changes"](archive)
    additions = patch["additions"](archive)
    require(BUDGET not in additions, "Doppelte Budgetquelle")
    additions[BUDGET] = read(LAB / "auftrag-budget.cjs")
    candidate = service(archive, changes, additions)
    binding = mission_binding(additions)
    primary = patch["web"](pages[PAGE])
    addon = runpy.run_path(str(LAB / "probe-web.py"))
    page = addon["complete"](primary)
    require(page != primary, "Versuchsansicht fehlt")
    reader = extend_reader(pages[READER])
    require(page != pages[PAGE] and b"export function mountTeam(" in page and
            b"oskarDiscover" in page and not any(token in page for token in
                (b"OPENAI_API_KEY", b"sk-proj-", b"BEGIN PRIVATE", b"fetch(", b"import(", b"require(",
                 b"auftrag.json", b"reviewWilmaAnswers", b"eval(", b"new Function(")),
            "Unerwartete Browseränderung")
    syntax(page, True)
    changed = {WEB+PAGE:page, WEB+READER:reader}
    encoded = {k:compressed(v) for k,v in changed.items()}
    modified = {**host["files"], **{k:sha(b) for k,b in encoded.items()}}
    require({k for k in modified if modified[k] != host["files"][k]} == set(changed), "Fremder Hostingpfad")
    report = {
        "status":"private_candidate", "release":False, "providerCalls":0, "liveCheck":False,
        "project":"gradecrew-staging-2026", "function":SERVICE, "revision":"00056-pof",
        "serviceBase":BASE, "serviceSha256":sha(candidate), "originalFilesPreserved":722, "outerPreserved":6,
        "mission":MISSION, "missionBinding":binding,
        "candidateFiles":723 + len(additions), "changes":{n:sha(b) for n,b in {**changes,**additions}.items()},
        "hostingBase":host["name"], "untouchedHostingPaths":927,
        "hostingDelta":{k:{"source":sha(v), "gzip":sha(encoded[k])} for k,v in changed.items()},
        "trafficChange":False, "parallelRevision":"gcai281", "requiresFreshTrafficAndOwnerCheck":True
    }
    return report, candidate, changed, encoded


def save(root, out):
    # A new one-use directory below the private artifacts tree only. No overwrite or repository export.
    require(out.parent.resolve() == root.resolve() and root.name == "artifacts" and
            re.fullmatch(r"oskar-team-privat-[a-zA-Z0-9-]{4,60}", out.name), "Ausgabe außerhalb des privaten Ziels")
    require(not out.exists() and not out.is_symlink(), "Ziel bereits vorhanden")
    report, service_bytes, changed, encoded = build(root)
    out.mkdir(mode=0o700)
    for name, data in [(SERVICE + ".private.zip", service_bytes), *[("hosting-delta"+k,v) for k,v in changed.items()],
                       *[("encoded"+k,v) for k,v in encoded.items()], ("report.json", json.dumps(report,indent=2,sort_keys=True).encode()+b"\n")]:
        target = out / name
        target.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
        with target.open("xb") as f:
            f.write(data)
    return report


if __name__ == "__main__":
    os.umask(0o077)
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--artifacts", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    args = parser.parse_args()
    print(json.dumps(save(args.artifacts,args.out),indent=2))
