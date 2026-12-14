"""Offline test of the two-path entry and both reviewed worker archive variants."""
import json
import os
from pathlib import Path
import tempfile
import unittest
from stage_oskar_test import readzip
from compose_oskar import compose

class ParallelChanges(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root=Path(self.tmp.name)
        self.file=Path(os.environ['REPAIR'])/'hosting/after.json'
        self.repaired=Path(os.environ['REPAIR'])/'processAiTestJob.zip'
        self.args=[Path(os.environ['CAND'])/'c5ee999d',Path(os.environ['CREW_WORKSPACE']),
                   Path(os.environ['A']),Path(os.environ['U'])]
    def test_scanner_worksheet_criteria_and_both_entries(self):
        for i,base in enumerate([self.args[-1],self.repaired]):
            d=self.root/str(i)
            record=compose(*self.args,base,self.file,d)
            self.assertEqual(record,json.loads((d/'composition.json').read_text()))
            self.assertEqual(record['unchanged'],856)
            self.assertEqual(set(record['changes']),{'/lab-entry.mjs','/remy-labor/pilot.mjs'})
            self.assertFalse(record['execute'])
            self.assertEqual(record['budgetChange'],0)
            for path in record['changes']:
                self.assertEqual((self.args[1]/('hosting'+path)).read_bytes(),(d/('hosting'+path)).read_bytes())
            old=readzip(base)
            new=readzip(d/'processAiTestJob.private.zip')
            self.assertEqual(new['lib/old-test-digitization.js'],old['lib/old-test-digitization.js'])
            self.assertEqual(set(k for k in new if old.get(k)!=new[k]),{'index.js','lib/oskar/evidence.cjs','lib/oskar/planner.cjs','lib/oskar/remy.cjs'})
            self.assertTrue(set(old)<=set(new))
            self.assertIn(record['binding'].encode(),new['index.js'])
    def test_rejects_overlapping_change_unknown_worker_or_wrong_site(self):
        for kind in ['different','site','worker','app']:
            site=json.loads(self.file.read_text())
            if kind=='different':
                site['files']['/lab-entry.mjs']='0'*64
            if kind=='app':
                site['files']['/app.js']='0'*64
            if kind=='site':
                site['name']=site['name'].replace('gradecrew-staging-2026','other')
            src=self.root/'before.json'
            src.write_text(json.dumps(site))
            out=self.root/kind
            with self.assertRaises(ValueError):
                compose(*self.args,self.args[2] if kind=='worker' else self.repaired,src,out)
            self.assertFalse(out.exists())

if __name__=='__main__':
    unittest.main()
