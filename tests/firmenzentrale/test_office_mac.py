from pathlib import Path
import tempfile, sys, unittest, ast, json, os, re
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'tools'))
import build_firmenzentrale_mac as build

class MacOfficeTests(unittest.TestCase):
 def test_package_contains_entrypoint_modules_and_branded_resources(self):
  manifest=json.loads((ROOT/'shared/gradecrew-design/assets.json').read_text())
  app=ROOT/'docs/prototypes/firmenzentrale'
  for path in [app/'office.html',app/'office.css',app/'office.mjs',ROOT/manifest['root']/manifest['brand']['icon'],
               ROOT/'tools/central_runtime/office.py',ROOT/'tools/central_runtime/knowledge.py']:
   self.assertTrue(path.is_file())
   self.assertTrue(any((ROOT/folder) in path.parents for folder in build.FOLDERS))
  self.assertNotIn('.preview',build.FOLDERS)
 def test_macos_shortcuts_reuse_the_existing_window_and_local_bridge(self):
  src=(ROOT/'tools/macos/GradeCrewCentral.swift').read_text()
  self.assertIn('NSStatusBar.system.statusItem',src)
  self.assertIn('window.gradeCrewAction',src)
  self.assertEqual(src.count('NSWindow(contentRect:'),1)
  for key in ('n','1','k'):
   self.assertIn('keyEquivalent: "'+key+'"',src)
  self.assertNotIn('Im Browser öffnen',src)
  self.assertNotIn('0.3 ·',src)
 def test_version_bumped_while_identifier_unchanged(self):
  src=(ROOT/'tools/build_firmenzentrale_mac.py').read_text()
  self.assertIn("'CFBundleIdentifier':'de.gradecrew.central'",src)
  self.assertIn("'CFBundleShortVersionString':'1.0.1'",src)
