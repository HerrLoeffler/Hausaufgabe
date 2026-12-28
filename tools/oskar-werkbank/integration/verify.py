"""Private offline assembly verification. Invoked with the same three inputs as montage.py."""
import argparse
import json
import os
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
import zipfile
import montage as m


def rejected(function,*args):
    try:
        function(*args)
    except ValueError:
        return
    raise AssertionError("Ungültige Basis akzeptiert")


def verify(archive, workshop, inventory, repair=False):
    host=json.loads(m.read(inventory))
    rejected(m.host_check,{**host,"name":"different"})
    rejected(m.host_check,{**host,"files":{**host["files"],m.PAGE:"different"}})
    rejected(m.host_check,{**host,"files":{**host["files"],m.STUDIO+"werkbank/index.html":"existing"}})
    rejected(m.studio_patch,m.read(workshop)+b' ')
    rejected(m.service_patch,b"wrong",{})
    rejected(m.service_patch,b"wrong",{},{"unexpected":b""})
    with TemporaryDirectory(prefix="gc-werkbank-") as root:
        base=Path(root)
        out=base/"first"
        a=m.build(archive,workshop,inventory,out,repair)
        rejected(m.build,archive,workshop,inventory,out)
        b=m.build(archive,workshop,inventory,base/"second",repair)
        m.require(a==b,"Montage weicht bei Wiederholung ab")
        m.require(a["untouchedServiceFiles"]==(714 if repair else 716),"Bestand nicht erkannt")
        public=out/"hosting-delta"
        files={"/"+p.relative_to(public).as_posix() for p in public.rglob("*") if p.is_file()}
        m.require(files=={m.PAGE,*[m.STUDIO+"werkbank/"+n for n in (*m.WEB,"remote.mjs")]},"Hostingliste abweichend")
        m.require(m.read(public/m.PAGE.lstrip("/")).count(b'href="./werkbank/index.html"')==1,"Verweis fehlt")
        with zipfile.ZipFile(out/"remyMehrfeld30Review.private.zip") as z:
            for name in (m.ENTRY,m.PREFIX+"review.cjs",m.PREFIX+"training/lab-access.cjs",
                         *[m.PREFIX+"werkbank/"+n for n in (*m.SERVER,"author.cjs")]):
                file=base/"runtime"/name
                file.parent.mkdir(parents=True,exist_ok=True)
                file.write_bytes(z.read(name))
        subprocess.run(["node",m.HERE/"check-entry.cjs",base/"runtime"/m.ENTRY],check=True)
        print(json.dumps(a,indent=2,sort_keys=True))


if __name__=="__main__":
    os.umask(0o077)
    parser=argparse.ArgumentParser(description=__doc__)
    for key in ["archive","workshop","inventory"]:
        parser.add_argument("--"+key,required=True,type=Path)
    parser.add_argument("--repair",action="store_true")
    verify(**vars(parser.parse_args()))
