import unittest,tempfile,sys,json,hashlib,zipfile
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'tools'))
import package_firmenzentrale_preview as packaging

class PreviewPackageTests(unittest.TestCase):
 def test_runnable_sources_are_complete_but_private_runtime_and_caches_are_excluded(self):
  with tempfile.TemporaryDirectory() as d:
   out=Path(d)/'Preview';packaging.build(Path(__file__).resolve().parents[2],out)
   manifest=json.loads((out/'MANIFEST.json').read_text())
   self.assertIn('tools/serve_firmenzentrale.py',manifest['files']);self.assertIn('docs/prototypes/firmenzentrale/evidence-view.mjs',manifest['files']);self.assertIn('docs/prototypes/firmenzentrale/evidence/lab.txt',manifest['files'])
   for path,sha in manifest['files'].items():
    self.assertFalse(any(x in path for x in ['.preview/','__pycache__','central.sqlite','.git/']));self.assertEqual(hashlib.sha256((out/path).read_bytes()).hexdigest(),sha)
   with zipfile.ZipFile(out.with_suffix('.zip')) as z:self.assertTrue(any(x.endswith('/README.md') for x in z.namelist()));self.assertFalse(any(x.endswith('.sqlite') for x in z.namelist()))
 def test_existing_package_destination_is_never_overwritten(self):
  with tempfile.TemporaryDirectory() as d:
   out=Path(d);(out/'keep.txt').write_text('erhalten')
   with self.assertRaises(ValueError):packaging.build(Path(__file__).resolve().parents[2],out)
   self.assertEqual((out/'keep.txt').read_text(),'erhalten')
