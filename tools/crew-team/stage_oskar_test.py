"""Checks on private offline sources, never makes an external call."""
import hashlib
import json
import os
from pathlib import Path
import tempfile
import unittest
import zipfile

from stage_oskar import build

def readzip(z):
    with zipfile.ZipFile(z) as archive:
        return {name:archive.read(name) for name in archive.namelist()}

class OskarRelease(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root=Path(self.tmp.name)
        self.base=Path(os.environ['P'])
        self.lab=Path(os.environ['A'])
        self.worker=Path(os.environ['U'])
    def test_selective_operator_pair(self):
        out=self.root/'candidate'
        m=build(self.base,self.lab,self.worker,out)
        self.assertEqual(m,json.loads((out/'manifest.json').read_text()))
        self.assertEqual(set(m['services']),{'remyMehrfeld30Review','processAiTestJob'})
        self.assertEqual(m['hostingPath'],'/remy-labor/pilot.mjs')
        self.assertEqual(m['request'],'OSKAR-0b9f576c')
        self.assertEqual(m['budgetChange'],0)
        self.assertFalse(m['execute'])
        other=build(self.base,self.lab,self.worker,self.root/'repeat')
        self.assertEqual(other,m)
        for name,source in [('processAiTestJob',self.worker),('remyMehrfeld30Review',self.lab)]:
            data=m['services'][name]
            self.assertEqual(hashlib.sha256(source.read_bytes()).hexdigest(),data['source'])
            target=out/(name+'.private.zip')
            self.assertEqual(hashlib.sha256(target.read_bytes()).hexdigest(),data['archive'])
            before,after=readzip(source),readzip(target)
            self.assertFalse(set(before)-set(after))
            self.assertEqual(set(data['changes']),{f for f in after if after[f]!=before.get(f)})
            if name=='processAiTestJob':
                self.assertEqual(set(data['changes']),{'index.js','lib/oskar/evidence.cjs','lib/oskar/planner.cjs','lib/oskar/remy.cjs'})
                self.assertIn(m['binding'].encode(),after['index.js'])
                for added in [b'freePriceConflict',b'unboxZero',b'TEAM',b'GC_REMY_POOL_UID_SHA256',b'tools/crew-team']:
                    self.assertNotIn(added,after['index.js'])
            else:
                server=after['tools/remy-mehrfeld30/server.cjs']
                self.assertNotIn(b'oskarResearchNight',server)
                self.assertNotIn(b'onSchedule',server)
                self.assertIn(b'crew.admitLab',after['tools/remy-mehrfeld30/training/studio-service.cjs'])
                self.assertIn(b'Teilantwort',after['tools/remy-mehrfeld30/training/studio.html'])
                self.assertNotIn('tools/crew-team/test-support.cjs',after)
        self.assertEqual(m['trial']['model'],'gpt-6.3-astra')
        self.assertEqual(m['trial']['scope'],'b482fe90fe1345328d0c77c984cb5d9710e6a250d316cc1d3d67b7f4dd73f35a')
        self.assertEqual(m['binding'],'c1239df1f6810e28c4fa3554f08fc8410557256ec5b8244c13ca656713bbc6e8')
        self.assertNotIn('actorHash',str(m))
        self.assertNotIn('privateKey',str(m))
    def test_wrong_input_never_writes_a_candidate(self):
        out=self.root/'bad'
        with self.assertRaises(ValueError):
            build(self.base,self.lab,self.lab,out)
        self.assertFalse(out.exists())
        out.mkdir()
        (out/'existing').write_text('keep')
        with self.assertRaises(FileExistsError):
            build(self.base,self.lab,self.worker,out)
        self.assertEqual((out/'existing').read_text(),'keep')

if __name__=='__main__':
    unittest.main()
