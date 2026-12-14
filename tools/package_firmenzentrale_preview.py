"""Package only the allowlisted local preview sources; never runtime state."""
import argparse,hashlib,json,shutil,subprocess,zipfile
from pathlib import Path
FOLDERS=['docs/prototypes/firmenzentrale','assets/gradecrew','shared/gradecrew-design','tools/central_runtime']
FILES=['docs/prototypes/firmenzentrale/STATUSDATEI.md','tools/serve_firmenzentrale.py','tools/central_desktop.py','tools/start_firmenzentrale_preview.command']
EXTENSIONS={'.py','.mjs','.js','.css','.html','.json','.svg','.png','.icns','.txt','.woff2','.woff'}

def build(root,out):
 root=Path(root).resolve();out=Path(out).absolute()
 if out.exists() or out.with_suffix('.zip').exists():raise ValueError('Ausgabe existiert bereits; vorhandenes Paket bleibt erhalten.')
 if out.is_relative_to(root):raise ValueError('Paket außerhalb des Quellordners erstellen.')
 out.mkdir(parents=True)
 for folder in FOLDERS:
  for p in (root/folder).rglob('*'):
   if not p.is_file() or p.is_symlink() or p.suffix not in EXTENSIONS or '__pycache__' in p.parts:continue
   target=out/p.relative_to(root);target.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(p,target)
 for name in FILES:
  target=out/name;target.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(root/name,target)
 (out/'tools/start_firmenzentrale_preview.command').chmod(0o755)
 shutil.copy2(root/'docs/prototypes/firmenzentrale/LOKALE-VORSCHAU.md',out/'README.md')
 manifest={str(p.relative_to(out)):hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(out.rglob('*')) if p.is_file()}
 try:
  head=subprocess.check_output(['git','-C',str(root),'rev-parse','HEAD'],text=True,stderr=subprocess.DEVNULL).strip()
  dirty=bool(subprocess.check_output(['git','-C',str(root),'status','--porcelain','--untracked-files=no'],text=True))
 except subprocess.CalledProcessError:head=None;dirty=None
 (out/'MANIFEST.json').write_text(json.dumps({'profile':'offline-preview; no provider connection','gitHead':head,'uncommittedChanges':dirty,'files':manifest},ensure_ascii=False,indent=2)+'\n')
 with zipfile.ZipFile(out.with_suffix('.zip'),'w',compression=zipfile.ZIP_DEFLATED) as z:
  for p in sorted(out.rglob('*')):
   if p.is_file():z.write(p,str(Path(out.name)/p.relative_to(out)))
 return {'folder':str(out),'zip':str(out.with_suffix('.zip')),'files':len(manifest)}

if __name__=='__main__':
 parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--output',type=Path,required=True);args=parser.parse_args();print(json.dumps(build(Path(__file__).resolve().parents[1],args.output),ensure_ascii=False))
