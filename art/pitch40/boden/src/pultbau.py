#!/usr/bin/env python3
"""Offline-Regiepult aus der generierten Fassung, drei Tonspuren und den Atelierdaten."""
import argparse
import base64
from pathlib import Path
import re
import subprocess
from tempfile import NamedTemporaryFile, TemporaryDirectory

ROOT = Path(__file__).resolve().parents[1]
NAME = "GradeCrew-Regiepult-31.html"
TEMPLATE = "buch/output/GradeCrew-Regiepult.html"
PHOTO = "output/GradeCrew-Atelier-4K.jpg"
MOVIE = "output/GradeCrew-Bewegungsprobe.mp4"

STYLE = """
#modelViewer .modelHead>*{min-width:0;max-width:100%}
#modelViewer h2,#modelViewer p,.modelTools>*{overflow-wrap:anywhere}
.modelTools>*{min-width:0;max-width:100%;text-align:center}
.modelTools svg{flex-shrink:0}
#motion{display:block;width:100%;height:min(54vw,76vh);height:min(54vw,76dvh);min-height:125px;object-fit:contain;background:#081126}
#switchView{background:#d6cdff;color:#20194b;border-color:#d6cdff}
#switchView:hover,#switchView:focus-visible{background:#eee9ff;color:#18123a}
#motionError{color:var(--sun)}
@media(max-width:600px){
 #modelViewer .modelHead{padding:10px;gap:9px}
 .modelTools{display:grid;width:100%;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
 .modelTools>*{padding:7px 4px;line-height:1.28;font-size:13px;gap:5px}
 #closeModel{margin:0}#switchView{grid-column:1/-1}
 #switchView+button:not([hidden]){grid-column:1/-1}
}
@media(max-width:360px){#switchView svg,#downloadModel svg{display:none}}
@media(max-height:500px) and (orientation:landscape){
 #modelViewer .modelHead{padding:7px 12px}
 #modelViewer p{padding:8px 12px;font-size:13px}
 #motion,#detail{height:60vh;height:60dvh}
}
"""
TOGGLE = """   <button id="switchView" type="button" aria-controls="detail motion">
    <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M3 1 15 8 3 15Z"/></svg>
    <span>Bewegungsprobe abspielen</span>
   </button>
"""
VIDEO = """ <video id="motion" src="__PROBE__" aria-label="Bewegungsprobe der 3D-Modelle" aria-describedby="probeInfo" playsinline muted controls preload="metadata" disablepictureinpicture hidden></video>
 <p id="probeInfo" hidden><strong>Bewegungsprobe der 3D-Modelle.</strong> Dieser kurze Ausschnitt zeigt die Figuren in Bewegung. Die 40 Tafeln bleiben eine separate Bildfolge. <span id="motionError" role="status"></span></p>
"""
HANDLERS = """
const probe=by('motion'),swap=by('switchView'),info=by('probeInfo'),save=by('downloadModel');
const label=viewer.querySelector('#modelTitle .mono');
const photoTitle=label.textContent,photoName=save.download,photoLink=save.lastChild.textContent;
let probeSession=0;
function freezeProbe(){
 ++probeSession;
 if(!probe.paused)probe.pause();
}
function chooseMedia(video){
 freezeProbe();modelZoom(false);
 if(video)halt();
 detail.hidden=by('zoom').hidden=by('modelInfo').hidden=video;
 info.hidden=probe.hidden=!video;
 viewer.setAttribute('aria-describedby',video?'probeInfo':'modelInfo');
 label.textContent=video?'Bewegungsprobe':photoTitle;
 swap.querySelector('span').textContent=video?'Zum 4K-Foto':'Bewegungsprobe abspielen';
 swap.querySelector('svg').toggleAttribute('hidden',video);
 save.lastChild.textContent=video?'MP4 sichern':photoLink;
 save.download=video?'GradeCrew-Bewegungsprobe.mp4':photoName;
 save.href=video?probe.src:model.src;
 field('motionError','');
 if(!video)return;
 const token=probeSession;
 const problem=()=>{
  if(token===probeSession&&!probe.hidden)
   field('motionError','Bitte direkt im Videobild starten oder die MP4-Datei sichern.');
 };
 // Called only by the explicit button press. The presentation soundtrack stays paused.
 try{
  probe.muted=true;
  if(probe.readyState)probe.currentTime=0;
  probe.play()?.catch(problem);
 }catch(e){problem()}
}
swap.onclick=()=>chooseMedia(probe.hidden);
probe.onplay=()=>{
 if(!viewer.open||probe.hidden){freezeProbe();return}
 halt();field('motionError','');
};
function returnToPhoto(){if(!probe.hidden)chooseMedia(false)}
viewer.addEventListener('cancel',returnToPhoto);
viewer.addEventListener('close',returnToPhoto);
window.addEventListener('pagehide',freezeProbe);
document.addEventListener('visibilitychange',()=>{if(document.hidden)freezeProbe()});
"""

def replace_once(text, key, value):
    if text.count(key) != 1:
        raise ValueError(f"Unerwartete Vorlage bei {key!r}")
    return text.replace(key, value, 1)


def pieces(root):
    page = (root / TEMPLATE).read_text(encoding="utf-8")
    page = replace_once(page, "</style>", STYLE + "</style>")
    media = {"MODELL": ("image/jpeg", root / PHOTO)}
    for track in ("mix", "score", "foley"):
        media[track.upper()] = ("audio/mp4", root / "music" / (track + ".m4a"))
    if (root / MOVIE).is_file():
        media["PROBE"] = ("video/mp4", root / MOVIE)
        page = replace_once(page, "3D-Modelle als 4K-Standbild ansehen", "4K-Foto und Bewegungsprobe der 3D-Modelle ansehen")
        for marker, addition in [('   <button id="zoom"', TOGGLE),
                                 (' <p id="modelInfo"', VIDEO),
                                 ("notesUI();render();\n</script>", HANDLERS)]:
            page = replace_once(page, marker, addition + marker)
        page = replace_once(page, "function closeModel(){", "function closeModel(){\n returnToPhoto();")
    for key, (_, file) in media.items():
        if page.count('src="__' + key + '__"') != 1:
            raise ValueError("Fehlender oder mehrfacher Platzhalter " + key)
        if not file.is_file() or file.stat().st_size == 0:
            raise FileNotFoundError(f"Mediendatei fehlt oder ist leer – {file}")
    # Stream larger clips in 3-byte multiples to avoid intermediate padding and huge copies.
    parts = re.split(r"__([A-Z]+)__", page)
    for i, part in enumerate(parts):
        if i % 2 == 0:
            yield part.encode("utf-8")
        else:
            mime, file = media[part]
            yield f"data:{mime};base64,".encode("ascii")
            with file.open("rb") as stream:
                for chunk in iter(lambda: stream.read(3 * 262144), b""):
                    yield base64.b64encode(chunk)


def build(root):
    target = root / "output" / NAME
    target.parent.mkdir(exist_ok=True)
    with NamedTemporaryFile(dir=target.parent, delete=False) as out:
        temp = Path(out.name)
        try:
            for part in pieces(root):
                out.write(part)
            out.close()
            temp.replace(target)
        finally:
            temp.unlink(missing_ok=True)
    print(f"{target} · {target.stat().st_size:,} Bytes", flush=True)


def check(root):
    target = root / "output" / NAME
    with target.open("rb") as saved:
        for part in pieces(root):
            if saved.read(len(part)) != part:
                raise ValueError("Ausgabedatei stimmt nicht mit den aktuellen Quellen überein.")
        if saved.read(1):
            raise ValueError("Unerwartete Daten am Dateiende.")
    subprocess.run(["node", str(ROOT / "buch/src/testmusik.cjs"), str(target)], check=True)
    subprocess.run(["node", "-", str(target), "1" if (root / MOVIE).is_file() else "0"],
                   cwd=ROOT / "buch/src", input=PROBE_TEST, text=True, check=True)


PROBE_TEST = r"""
const fs=require('node:fs'),A=require('node:assert/strict');
let lib;try{lib=require('jsdom')}catch{lib=require('../../../../math-classroom-learning-ux-20261016/tools/games/node_modules/jsdom')}
const source=fs.readFileSync(process.argv[2],'utf8'),movie=process.argv[3]==='1';
A.equal(source.includes('src="data:video/mp4;base64,'),movie);
const html=source.replace(/src="data:([^;]+);base64,[^"]+"/g,'src="data:$1;base64,QUJD"');
const active=new Set(),errors=[],vc=new lib.VirtualConsole();
vc.on('jsdomError',e=>errors.push(String(e)));
const dom=new lib.JSDOM(html,{url:'https://example.invalid/',runScripts:'dangerously',virtualConsole:vc,beforeParse(w){
 w.matchMedia=()=>({matches:false});
 const media=w.HTMLMediaElement.prototype;
 Object.defineProperty(media,'paused',{get(){return !active.has(this.id)}});
 media.play=function(){active.add(this.id);this.dispatchEvent(new w.Event('play'));return Promise.resolve()};
 media.pause=function(){active.delete(this.id);this.dispatchEvent(new w.Event('pause'))};
}});
const w=dom.window,$=id=>w.document.getElementById(id);
A.deepEqual(errors,[]);A.equal(active.size,0);
A.ok(!w.document.querySelector('[autoplay]'));
A.equal(!!$('switchView'),movie);A.equal(!!$('motion'),movie);
$('showModel').click();A.ok(!$('detail').hidden);
if(movie){
 const flip=()=>$('switchView').click(),modal=$('modelViewer');
 for(const mode of ['toggle','cancel','close','button','backdrop']){
  flip();A.deepEqual([...active],['motion']);A.ok($('motion').muted);
  A.ok($('detail').hidden&&$('zoom').hidden&&!$('motion').hidden);
  A.equal($('downloadModel').href,$('motion').src);A.match($('downloadModel').download,/\.mp4$/);
  if(mode==='toggle')flip();
  else if(mode==='button')$('closeModel').click();
  else if(mode==='backdrop')modal.click();
  else modal.dispatchEvent(new w.Event(mode));
  A.equal(active.size,0);A.equal($('downloadModel').href,$('model').src);
  A.ok($('motion').hidden&&!$('detail').hidden&&!$('zoom').hidden);
  if(!modal.open)$('showModel').click();
 }
}
$('closeModel').click();A.deepEqual(errors,[]);w.close();
console.log('PASS offline assembly, '+(movie?'probe toggle, play/pause, cancel, close, backdrop':'photo only')+' · simulated media');
"""


def fixtures():
    with TemporaryDirectory(prefix="gc-pult-") as directory:
        root = Path(directory)
        for sub in ("output", "music", "buch/output"):
            (root / sub).mkdir(parents=True)
        (root / TEMPLATE).write_bytes((ROOT / TEMPLATE).read_bytes())
        for file in (PHOTO, "music/mix.m4a", "music/score.m4a", "music/foley.m4a"):
            (root / file).write_bytes(file.encode() * 2048)
        build(root)
        check(root)
        (root / MOVIE).write_bytes(b"fixture" * 170000)
        build(root)
        check(root)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    modes = parser.add_mutually_exclusive_group()
    modes.add_argument("--selftest", action="store_true", help="Beide Varianten im temporären Verzeichnis testen.")
    modes.add_argument("--check", action="store_true", help="Ausgabe byteweise und per jsdom prüfen.")
    args = parser.parse_args()
    if args.selftest:
        fixtures()
    elif args.check:
        check(ROOT)
    else:
        build(ROOT)
