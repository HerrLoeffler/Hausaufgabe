import unittest,tempfile,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'tools'))
from central_runtime.store import Store
from central_runtime.operations import Operations

class CaseReviewTests(unittest.TestCase):
 def setUp(self):
  self.tmp=tempfile.TemporaryDirectory();self.store=Store(Path(self.tmp.name));self.ops=Operations(self.store,Path(__file__).resolve().parents[2],start=False);self.item=self.ops.items()[0]
 def tearDown(self):self.store.close();self.tmp.cleanup()
 def action(self,action,**kw):
  item=self.ops.get(self.item['id']);return self.ops.record_review(dict(id=item['id'],revision=item['revision'],action=action,**kw))
 def test_question_answer_pause_resume_and_result_survive_reopening_without_dispatch(self):
  self.action('question',text='Fiktiver Prüfschritt?');self.action('answer',text='Nur lokal.');self.action('pause',text='Nach Quellenabgleich fortsetzen.');self.action('resume');self.action('result',text='Fiktive Notiz, keine Fachfreigabe.')
  reopened=Operations(self.store,self.ops.root,start=False);r=reopened.get(self.item['id'])
  self.assertEqual(r['review']['question']['answer'],'Nur lokal.');self.assertEqual(r['review']['state'],'open');self.assertEqual(r['review']['result']['text'],'Fiktive Notiz, keine Fachfreigabe.');self.assertEqual(r['delivery'],'assigned');self.assertEqual(r.get('release'),self.item.get('release'));self.assertFalse(self.store.list())
 def test_stale_revision_cannot_overwrite_a_question(self):
  self.action('question',text='Aktuelle Frage')
  with self.assertRaises(ValueError):self.ops.record_review(dict(id=self.item['id'],revision=self.item['revision'],action='question',text='Alte Frage'))
  self.assertEqual(self.ops.get(self.item['id'])['review']['question']['text'],'Aktuelle Frage')
 def test_answer_without_question_and_unknown_or_empty_actions_do_not_write(self):
  for payload in [dict(action='answer',text='Nein'),dict(action='publish',text='Ja'),dict(action='pause',text='')]:
   with self.assertRaises(ValueError):self.action(**payload)
  self.assertEqual(self.ops.get(self.item['id'])['revision'],self.item['revision'])
 def test_historical_assignment_cannot_be_confirmed_without_a_checkpoint(self):
  item=next(i for i in self.ops.items() if i.get('assignmentReviewRequired'))
  with self.assertRaises(ValueError):self.ops.change(dict(id=item['id'],revision=item['revision'],ownerId=item['ownerId'],scope='Fiktiver Umfang'))
  with self.assertRaises(ValueError):self.ops.prepare_handoff(dict(id=item['id'],revision=item['revision'],message='Bitte prüfen'))
  self.assertTrue(self.ops.get(item['id'])['assignmentReviewRequired'])
 def test_same_owner_can_be_confirmed_with_complete_checkpoint_without_starting_work(self):
  item=next(i for i in self.ops.items() if i.get('assignmentReviewRequired'));cp=dict(commit='a'*40,branch='fiktiver-test',handoff='Fiktiver Testbeleg',files='Nur Testumfang',attempts='0 Providerstarts',unfinished='Keine')
  result=self.ops.change(dict(id=item['id'],revision=item['revision'],ownerId=item['ownerId'],scope='Fiktiver Umfang',checkpoint=cp))
  self.assertFalse(result['assignmentReviewRequired']);self.assertEqual(result['delivery'],'assigned');self.assertFalse(self.store.list())
