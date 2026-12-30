"""Prüft Daten, Verweise und erfundene Rechenbeispiele, keine Produktlaufzeit."""
import itertools
import math
import sqlite3
import unittest
from fundus import build, retrieve, CRITERIA, ROLES, ROOT


class FundusTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.db = sqlite3.connect(':memory:')
        build(cls.db)

    def test_inventory(self):
        for table, count in [('quelle',111), ('regel',58), ('prueffall',30), ('kapitel',6),
                             ('suche',264), ('sichtung',2682), ('beleg',182)]:
            self.assertEqual(self.db.execute('SELECT count(*) FROM '+table).fetchone()[0], count)
        self.assertEqual(self.db.execute(
            "SELECT count(*) FROM sichtung WHERE textlaenge>=800 AND wortfelder<>''"
        ).fetchone(), (1117,))

    def test_source_links(self):
        self.assertFalse(self.db.execute(
            'SELECT * FROM sichtung s JOIN quelle q ON s.quelle=q.id WHERE s.url<>q.url'
        ).fetchall())
        self.assertFalse(self.db.execute('SELECT id FROM suche EXCEPT SELECT such_id FROM suchweg').fetchall())
        self.assertFalse(self.db.execute('SELECT url FROM sichtung EXCEPT SELECT url FROM suchweg').fetchall())
        self.assertFalse(self.db.execute('SELECT id FROM regel INTERSECT SELECT id FROM quelle').fetchall())
        self.assertFalse(self.db.execute('SELECT id FROM regel EXCEPT SELECT regel_id FROM herkunft').fetchall())

    def test_historical_review(self):
        old = self.db.execute('SELECT fall_id, erwartet, erst, zweit FROM blindprobe').fetchall()
        self.assertEqual(len(old),30)
        self.assertEqual([k for k,e,a,b in old if a != b],[])
        self.assertEqual([k for k,e,a,b in old if a != e],['T14'])
        self.assertEqual(self.db.execute("SELECT status FROM prueffall WHERE id='T14'").fetchone(),('Ändern',))

    def test_roles(self):
        for role, criterion in itertools.product(ROLES, CRITERIA):
            found = retrieve(self.db, role, criterion=criterion)
            self.assertTrue(found, (role,criterion))
            for x in found:
                self.assertIn(role, x['rollen'])
                self.assertEqual(criterion,x['kriterium'])

    def test_lookup(self):
        self.assertEqual(retrieve(self.db, 'Wilma', 'folgefehler')[0]['prueffaelle'], ['T18','T25'])
        self.assertIn('R04',[x['id'] for x in retrieve(self.db,'Remy','punkteplan')])
        self.assertIn('E08',[x['id'] for x in retrieve(self.db,'Emmi','ohne Ziehen')])
        self.assertFalse(retrieve(self.db,term="x' OR 1=1 --"))

    def test_reject_broken_link(self):
        with self.assertRaises(sqlite3.IntegrityError):
            self.db.execute("INSERT INTO beleg VALUES ('R01','X99')")
        self.db.rollback()

    def test_rubric_examples(self):
        self.assertEqual(45/.75,60)
        self.assertEqual(45*1.25,56.25)
        self.assertEqual(8/20,24/60)
        self.assertEqual(9/30,18/60)
        self.assertEqual(12/24,9/18)
        self.assertEqual(sum([2,2,4,4])-3,9)
        self.assertEqual(sum([2,2,5,4,2]),15)
        self.assertEqual(33/(22*2),0.75)

    def test_permutations(self):
        scores={''.join(x):sum(x.index('A')<x.index(c) for c in 'BC')
                for x in itertools.permutations('ABC')}
        self.assertEqual(scores,{'ABC':2,'ACB':2,'BAC':1,'CAB':1,'BCA':0,'CBA':0})

    def test_sample_numbers(self):
        sem = 5 * math.sqrt(1-.84)
        self.assertAlmostEqual(sem,2)
        self.assertEqual([round(25+s*1.96*sem,2) for s in (-1,1)], [21.08,28.92])
        self.assertEqual((12+4)/(12+3+1+4),.8)
        text = (ROOT/'korrektur.md').read_text(encoding='utf-8')
        counts = [[int(v) for v in l.split('|')[2:5]] for l in text.splitlines()
                  if l.startswith(('| 0 Punkte |','| 1 Punkt |','| 2 Punkte |'))]
        pairs = [(r,p) for r,row in enumerate(counts) for p,k in enumerate(row) for _ in range(k)]
        self.assertEqual(len(pairs),12)
        self.assertEqual(sum(r==p for r,p in pairs),8)
        self.assertEqual(sum(r==p==1 for r,p in pairs),1)
        self.assertEqual(sum(abs(p-r) for r,p in pairs),4)
        self.assertEqual(sum(p-r for r,p in pairs),2)
        self.assertEqual(sum(p==2 and r<2 for r,p in pairs),2)
        self.assertEqual(sum(r==2 and p<2 for r,p in pairs),0)


if __name__ == '__main__':
    unittest.main()
