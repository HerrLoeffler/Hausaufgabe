#!/usr/bin/env python3
"""Offline scoring guide extraction from a German exam and optional key.

Output is private to the teacher, contains OCR text and must not be sent to learners.
Requires macOS Swift + PDFKit, Python 3, Node, GradeCrew's import-v1 Tesseract vendor.
"""
import argparse, hashlib, json, os, pathlib, shutil, subprocess, sys, tempfile
P = pathlib.Path
HERE=P(__file__).resolve().parent

def run(args, **kw):
    return subprocess.run([str(a) for a in args],check=True,timeout=240,**kw)

def vendor(location):
    candidates = [P(location)] if location else [HERE/"vendor"/"import-v1",HERE/"vendor"]
    if not location:
        for directory in list(HERE.parents)[:3]:
            candidates += [directory/p/"classroom/vendor/import-v1" for p in (".","public","classroom-controls-20261209")]
    folder=next((p.resolve() for p in candidates if (p/"MANIFEST.json").is_file()),None)
    if not folder:
        raise ValueError("Bitte den Pfad zu classroom/vendor/import-v1 mit --vendor angeben.")
    hashes={r["path"]:r["sha256"] for r in json.loads((folder/"MANIFEST.json").read_text())["files"]}
    for name in ("core/tesseract-core-lstm.js","tesseract/dist/tesseract-core-lstm.wasm","lang/deu.traineddata"):
        if hashes.get(name)!=hashlib.sha256((folder/name).read_bytes()).hexdigest():
            raise ValueError(f"OCR-Datei stimmt nicht mit dem Manifest überein: {name}")
    return folder

def main():
    parser=argparse.ArgumentParser(description="Punkte aus einer gescannten Probe lokal abgleichen.")
    parser.add_argument("paper",type=P)
    parser.add_argument("solution",nargs="?",type=P)
    parser.add_argument("--vendor",default=os.getenv("GC_IMPORT_VENDOR"))
    args=parser.parse_args()
    base=vendor(args.vendor)
    for tool in ("node","swiftc"):
        if not shutil.which(tool):
            raise ValueError(f"{tool} nicht verfügbar")
    docs=[("paper",args.paper)]+([("solution",args.solution)] if args.solution else [])
    meta={}
    with tempfile.TemporaryDirectory(prefix=".local-",dir=HERE) as private:
        work=P(private)
        for role,original in docs:
            if original.stat().st_size>8*1024*1024:
                raise ValueError("PDF größer als 8 MiB")
            content=original.read_bytes()
            if b"%PDF-" not in content[:1024]:
                raise ValueError("Keine PDF-Datei")
            digest=hashlib.sha256(content).hexdigest()
            if digest in meta.values():
                raise ValueError("Probe und Lösung sind identisch")
            meta[role]=digest
            (work/f"{role}.pdf").write_bytes(content)
        run(["swiftc","-module-cache-path",HERE/"cache",HERE/"render.swift","-o",work/"render"])
        dirs=[]
        for role,_ in docs:
            d=work/role
            d.mkdir()
            dirs.append(d)
            run([work/"render",work/f"{role}.pdf",d])
            run(["node",HERE/"tess.cjs",base,*sorted(d.glob("*.png"))])
        encoded=run(["node",HERE/"extract.mjs",*dirs],stdout=subprocess.PIPE).stdout
        result=json.loads(encoded)
        for role,digest in meta.items():
            result[role]["sourceSha256"]=digest
        print(json.dumps(result,ensure_ascii=False,separators=(",",":")))

if __name__=="__main__":
    try:main()
    except (ValueError,OSError,subprocess.SubprocessError) as err:
        print(f"OCR abgebrochen: {err}",file=sys.stderr)
        sys.exit(1)
