import sys, tempfile, unittest, threading, random, re
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'tools'))
from central_runtime.store import Store

class KnowledgeIndexTests(unittest.TestCase):
 def setUp(self):
  self.tmp=tempfile.TemporaryDirectory()
  self.s=Store(Path(self.tmp.name))
  self.s.index_messages('a','1','Maßnahmen', [('1','Frühe Sommerferien'),('2','HERBST UND WINTER'),('3','HERBST UND WINTER')])
  self.s.index_messages('b','2','Jahreszeiten', [('1','MAßNAHMEN und Winter'),('2','A/B Prüf-01')])
  self.s.warm_knowledge(['a','b'])
 def tearDown(self):
  self.s.close();self.tmp.cleanup()
 def search(self,q,refs=('a','b'),limit=8):
  return [(r['revision'],r['itemId']) for r in self.s.search_knowledge(q,refs,limit)]
 def test_historical_scope_rank_substring_duplicates_and_short_terms(self):
  self.assertEqual(self.search('Maßnahmen Winter'),[('a','2'),('a','1'),('b','1')])
  self.assertEqual(self.search('ßna'),[('a','1'),('a','2'),('b','1')])
  self.assertEqual(self.search('Prüf-01'),[('b','2')])
  self.assertEqual(self.search('üh'),[('a','1')])
  self.assertEqual(self.search('WINTER',['b']),[('b','1')])
  self.assertEqual(self.search('WINTER',[]),[])
  self.assertEqual(self.search('***'),[])
  self.assertEqual(self.search('Winter',limit=1),[('a','2')])
 def test_insert_invalidates_even_if_revision_name_did_not_change(self):
  self.assertEqual(self.search('Januar'),[])
  self.s.index_messages('b','2','Jahreszeiten',[('3','Januar')])
  self.assertEqual(self.search('Januar'),[('b','3')])
  self.assertEqual(self.search('Januar',['a']),[])
 def test_result_mutation_cannot_change_later_hits(self):
  self.s.search_knowledge('Winter',['a','b'])[0]['title']='kaputt'
  self.assertEqual(self.s.search_knowledge('Winter',['a','b'])[0]['title'],'Maßnahmen')
 def test_simultaneous_queries_must_stay_bound(self):
  from concurrent.futures import ThreadPoolExecutor
  with ThreadPoolExecutor(max_workers=5) as pool:
   results=list(pool.map(lambda rev: self.search('Winter',[rev])[0][0],list('ab')*50))
  self.assertEqual(results,list('ab')*50)
 def test_completed_work_not_reconciled_without_evidence(self):
  from central_runtime.service import Service
  svc=Service(Path(__file__).resolve().parents[2],Path(self.tmp.name),start=False)
  self.addCleanup(svc.store.close)
  req=svc.store.create({'requestId':'11111111-1111-4111-8111-111111111111','title':'Gesichert'}, {})
  original=svc.store.update(req['id'],status='completed',result='Vorhanden')
  svc.reconcile()
  self.assertEqual(svc.store.get(req['id']),original)
