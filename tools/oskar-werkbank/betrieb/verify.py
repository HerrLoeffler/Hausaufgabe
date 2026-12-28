"""Offline test of the private build using original archives, a synthetic SDK and test accounts."""
import argparse
import io
import json
import os
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
import zipfile
import montage as m


def rejected(function, *args):
    try:
        function(*args)
    except ValueError:
        return
    raise AssertionError("Ungültiges Paket akzeptiert")


def verify(root):
    host, pages, original = m.baseline(root)
    m.require(host["name"].endswith("/716669b6909066a0"), "Unbekannte Hostingversion")
    rejected(m.validate_ui, {**pages,"remy-cards.mjs":b""})
    rejected(m.service, b"old", {}, {})
    rejected(m.service, original, {"index.cjs":b"test"}, {})
    rejected(m.service, original, {m.ENTRY:b"test"}, {m.DIR+"../../other.cjs":b"test"})
    first = m.build(root)
    m.require(first == m.build(root), "Montage nicht reproduzierbar")
    report, service, ui, _ = first
    with TemporaryDirectory(prefix="gc-auftrag-") as tmp:
        target = Path(tmp)
        # Extract only the local test's allowlisted, secret-free program modules.
        programs = {
            m.DIR + name for name in ("mission.cjs","probe-service.cjs","auftrag-dienst.cjs","auftrag-budget.cjs","auftrag.json",
            "versuch.cjs","nachlauf.cjs","dublette.cjs","round.cjs","team-shared.cjs","team-session.cjs","core.js","models.js")
        }
        programs.update("legacy/tools/remy-mehrfeld30/hybrid/engine/" + name for name in
                        ("discovery.cjs", "contract.cjs", "catalog.cjs", "proof.cjs","usability.cjs","risk.cjs"))
        programs.update("legacy/tools/remy-mehrfeld30/hybrid/" + name for name in
                        ("cloud.cjs","queue.cjs","credit.cjs","decisions.cjs"))
        with zipfile.ZipFile(io.BytesIO(service)) as package, zipfile.ZipFile(io.BytesIO(original)) as initial:
            m.require(len(package.namelist()) == 731, "Falsche Anzahl an Dateien")
            changed = [n for n in initial.namelist() if initial.read(n) != package.read(n)]
            m.require(changed == [m.ENTRY], "Unbeteiligte Datei verändert")
            m.require(all(initial.read(n)==package.read(n) for n in m.OUTER),"Pilot wurde verändert")
            m.require(package.read(m.BUDGET)==m.read(m.LAB/"auftrag-budget.cjs"), "Budgetmodul weicht ab")
            added = {n:package.read(n) for n in package.namelist() if n not in initial.namelist()}
            rejected(m.mission_binding, {**added,m.BUDGET:added[m.BUDGET]+b" "})
            for name in ("probe-service.cjs","nachlauf.cjs"):
                m.require(package.read(m.DIR+name) == m.read(m.LAB/name), "Falscher Versuchsbaustein")
            command = json.loads(package.read(m.DIR+"auftrag.json"))
            m.require(command["auftrag"].encode()==m.read(m.LAB/"auftrag-martin.md"),"Falscher Auftragstext")
            for n in programs:
                path = target/n
                path.parent.mkdir(parents=True,exist_ok=True)
                path.write_bytes(package.read(n))
        # This unchanged part of the reader was stored as source. Check it against the original gzip hash.
        access = m.read(root/m.PACKETS/"lab-ui-final-96ff48d5/candidate/remy-labor/lab-access.mjs")
        payload = {"reader":ui[m.WEB + m.READER].decode(), "page":ui[m.WEB + m.PAGE].decode(),
                   "access":access.decode(), "accessHash":host["files"]["/remy-labor/lab-access.mjs"],
                   "mission":report["mission"], "binding":report["missionBinding"]}
        environment = {"JSDOM_PATH":os.environ["JSDOM_PATH"],"PATH":os.environ["PATH"]}
        subprocess.run(["node","--experimental-vm-modules",m.HERE/"check-ui.cjs",target/m.DIR],
                       input=json.dumps(payload).encode(),env=environment,check=True,timeout=25)
    print(json.dumps(report,indent=2,sort_keys=True))


if __name__=="__main__":
    os.umask(0o077)
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--artifacts",type=Path,required=True)
    verify(parser.parse_args().artifacts)
