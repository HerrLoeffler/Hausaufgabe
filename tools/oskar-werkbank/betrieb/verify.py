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
            "versuch.cjs","dublette.cjs","round.cjs","team-shared.cjs","team-session.cjs","core.js","models.js")
        }
        programs.update("legacy/tools/remy-mehrfeld30/hybrid/engine/" + name for name in
                        ("discovery.cjs", "contract.cjs", "catalog.cjs", "proof.cjs"))
        with zipfile.ZipFile(io.BytesIO(service)) as package, zipfile.ZipFile(io.BytesIO(original)) as initial:
            m.require(len(package.namelist()) == 730, "Falsche Anzahl an Dateien")
            changed = [n for n in initial.namelist() if initial.read(n) != package.read(n)]
            m.require(changed == [m.ENTRY], "Unbeteiligte Datei verändert")
            m.require(all(initial.read(n)==package.read(n) for n in m.OUTER),"Pilot wurde verändert")
            m.require(package.read(m.BUDGET)==m.read(m.LAB/"auftrag-budget.cjs"), "Budgetmodul weicht ab")
            command = json.loads(package.read(m.DIR+"auftrag.json"))
            m.require(command["auftrag"].encode()==m.read(m.LAB/"auftrag-martin.md"),"Falscher Auftragstext")
            for n in programs:
                path = target/n
                path.parent.mkdir(parents=True,exist_ok=True)
                path.write_bytes(package.read(n))
        payload = {"reader":ui[m.WEB + m.READER].decode(), "page":ui[m.WEB + m.PAGE].decode()}
        environment = {"JSDOM_PATH":os.environ["JSDOM_PATH"],"PATH":os.environ["PATH"]}
        subprocess.run(["node","--experimental-vm-modules",m.HERE/"check-ui.cjs",target/m.DIR],
                       input=json.dumps(payload).encode(),env=environment,check=True,timeout=25)
    print(json.dumps(report,indent=2,sort_keys=True))


if __name__=="__main__":
    os.umask(0o077)
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--artifacts",type=Path,required=True)
    verify(parser.parse_args().artifacts)

