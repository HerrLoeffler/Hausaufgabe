import sys, tempfile, unittest, uuid
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'tools'))
from central_runtime.desk import change
from central_runtime.local_cases import LocalCases
from central_runtime.operations import Operations
from central_runtime.store import Store

class DeskActions(unittest.TestCase):
 def setUp(self):
  self.temp=tempfile.TemporaryDirectory()
  self.start()
  self.id=next(i['id'] for i in self.ops.items() if i['key']=='homepage-gate')
 def start(self):
  self.store=Store(Path(self.temp.name))
  self.ops=Operations(self.store,ROOT,start=False)
 def tearDown(self):
  self.store.close()
  self.temp.cleanup()
 def act(self,action,**kw):
  return change(self.ops,dict(id=self.id,revision=self.ops.get(self.id)['revision'],action=action,**kw))
 def test_reason_scope_and_restart(self):
  self.act('plan',responsible='Betrieb',due='2026-12-24',next='Prüfen',priority=1,delivery='sent',ownerId='root',release='production')
  self.act('step',index=1,done=True,reason='Prüfprotokoll')
  self.act('question',message='Ist der Stand verwendbar?')
  self.act('answer',message='Noch offen',reason='Prüfung fehlt',source='review')
  self.store.close();self.start()
  t=self.ops.get(self.id)
  self.assertEqual(len(t['desk']['history']),4)
  self.assertEqual(t['delivery'],'local')
  self.assertEqual(t['ownerId'],'local-preview')
  self.assertNotIn('release',t)
  self.assertEqual(t['review']['question']['reason'],'Prüfung fehlt')
  self.assertFalse(self.store.list())
 def test_bad_step_or_stale_revision(self):
  self.act('note',message='Test')
  with self.assertRaises(ValueError):change(self.ops,dict(id=self.id,revision=1,action='note',message='alt'))
  for idx in [-1,0,False,22]:
   with self.assertRaises(ValueError):self.act('step',index=idx,done=False,reason='X')
  with self.assertRaises(ValueError):self.act('step',index=1,done=True,reason='')
  self.assertEqual(len(self.ops.get(self.id)['desk']['history']),1)
 def test_seen_not_resolution(self):
  self.act('raise',message='Fiktiver Ausfall')
  t=self.act('seen',key='manual:123')
  self.assertIn('incident',t['desk'])
  self.assertNotIn('incident',self.act('resolve',message='Fiktive Klärung')['desk'])
  self.assertEqual(len(self.ops.detail(self.id)['events']),4)
 def test_domain_and_idempotent_creation(self):
  p=dict(id=str(uuid.uuid4()),domainId='games',title='Beispiel',scope='Test',responsible='Team',next='Start',version='v1',steps=['A','B'])
  c=LocalCases(self.ops)
  self.assertEqual(c.create(p),c.create(p))
  self.assertEqual(c.create(p)['domainId'],'games')
  for steps in [['A','a'],['C'],'keine Liste']:
   with self.assertRaises(ValueError):c.create(dict(p,steps=steps))
 def test_only_one_answer(self):
  self.id=next(t['id'] for t in self.ops.items() if t['key']=='teacher-restore')
  self.act('answer',message='123',reason='Test',source='catalog')
  with self.assertRaises(ValueError):self.act('answer',message='456',reason='Test',source='catalog')
