import json,tempfile,sys,unittest,uuid
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'tools'))
from central_runtime.store import Store
from central_runtime.operations import Operations
from central_runtime.local_cases import LocalCases
ROOT=Path(__file__).resolve().parents[2]
class LocalCaseTests(unittest.TestCase):
 def setUp(self):
  self.tmp=tempfile.TemporaryDirectory();self.store=Store(Path(self.tmp.name));self.ops=Operations(self.store,ROOT,start=False,clock=lambda:"2026-12-14T12:00:00Z");self.local=LocalCases(self.ops);self.original=len(self.ops.items())
 def tearDown(self):self.store.close();self.tmp.cleanup()
 def create(self):
  self.payload={'id':str(uuid.uuid4()),'title':'Fiktive lokale Prüfung','responsible':'Team Entwicklung','next':'Lokalen Ablauf prüfen','version':'preview-test-v1','scope':'Nur fiktiver Testumfang'}
  return self.local.create(self.payload)
 def update(self,t,**kw):return self.local.update(dict(id=t['id'],revision=t['revision'],**kw))
 def test_creation_retry_and_restart_keep_one_case_in_existing_store(self):
  t=self.create();self.assertEqual(self.local.create(self.payload)['id'],t['id']);self.assertEqual(len(self.ops.items()),self.original+1)
  self.store.close();self.store=Store(Path(self.tmp.name));self.ops=Operations(self.store,ROOT,start=False)
  self.assertEqual(self.ops.get(t['id'])['daily']['responsible'],'Team Entwicklung');self.assertEqual(self.ops.get(t['id'])['daily']['cost']['status'],'unknown');self.assertFalse(self.store.list());self.assertIn(t['domainId'],self.ops.domains)
 def test_decision_requires_reason_and_never_awards_release(self):
  t=self.create();t=self.update(t,decisionQuestion='Welcher Test?',decisionState='open')
  with self.assertRaises(ValueError):self.update(t,decisionState='decided',decisionAnswer='Lokaler Test',decisionReason='')
  t=self.update(t,decisionState='decided',decisionAnswer='Lokaler Test',decisionReason='Reproduzierbar ohne Verbindung')
  self.assertEqual(t['daily']['decision']['reason'],'Reproduzierbar ohne Verbindung');self.assertNotIn('release',t)
 def proof(self,t,**kw):
  p=dict(id=t['id'],revision=t['revision'],version=t['daily']['version'],name='Fiktiver Reloadtest',steps='Speichern, neu laden, vergleichen.',outcome='passed',testedAt='2026-12-14T10:00:00Z',report='Fiktive lokale Prüfausgabe: erfolgreich.')
  p.update(kw);return self.local.record_test(p)
 def test_result_requires_current_passed_evidence_and_version_change_invalidates(self):
  t=self.create()
  with self.assertRaises(ValueError):self.update(t,state='done',result='Fiktiv erledigt')
  t=self.proof(t);t=self.update(t,state='done',result='Fiktiv nachgewiesenes Ergebnis')
  self.assertEqual(t['daily']['state'],'done');self.assertFalse(t['daily']['result']['accepted'])
  t=self.update(t,version='preview-test-v2');self.assertEqual(t['daily']['state'],'open');self.assertTrue(t['daily']['tests']);self.assertIsNone(t['daily'].get('result'))
 def test_failed_followup_reopens_done_case_and_retains_previous_proof(self):
  t=self.proof(self.create());t=self.update(t,state='done',result='Fiktiv erledigt');t=self.proof(t,outcome='failed',report='Fiktiver Regressionstest fehlgeschlagen.')
  self.assertEqual(t['daily']['state'],'blocked');self.assertEqual(len(t['daily']['tests']),2);self.assertIsNone(t['daily'].get('result'))
 def test_working_needs_a_dated_local_activity_note(self):
  t=self.create()
  with self.assertRaises(ValueError):self.update(t,state='working')
  t=self.update(t,state='working',activity='Fiktiven Prüflauf vorbereitet')
  self.assertEqual(t['daily']['activity']['kind'],'local_update');self.assertIn('at',t['daily']['activity'])
 def test_stale_writes_bad_costs_bad_version_future_tests_cannot_mutate(self):
  t=self.create();old=t;t=self.update(t,next='Zweiter fiktiver Schritt')
  for p in [dict(id=old['id'],revision=old['revision'],next='Überschreiben'),dict(id=t['id'],revision=t['revision'],costStatus='recorded',costAmount=-1),dict(id=t['id'],revision=t['revision'],version='')]:
   with self.assertRaises(ValueError):self.local.update(p)
  with self.assertRaises(ValueError):self.proof(t,testedAt='2099-01-01T00:00:00Z')
  self.assertEqual(self.ops.get(t['id'])['revision'],t['revision'])
 def test_test_proof_is_append_only_and_bound_to_case_and_version(self):
  t=self.create();t=self.proof(t);proof=t['daily']['tests'][0]
  self.assertEqual(proof['caseId'],t['id']);self.assertEqual(len(proof['reportSha256']),64);self.assertEqual(proof['environment'],'local');self.assertEqual(proof['kind'],'manual_local_test')
  t=self.proof(t,version='older-version');self.assertEqual(len(t['daily']['tests']),2)
  kinds=[e['kind'] for e in self.ops.detail(t['id'])['events']];self.assertEqual(kinds.count('local_test_recorded'),2)
 def test_existing_task_can_be_managed_without_copy_or_owner_reassignment(self):
  t=self.ops.items()[0];owner=t['ownerId'];n=len(self.ops.items());t=self.update(t,responsible='Team Prüfung',version='fiktiv-v1',next='Fiktiver nächster Schritt')
  self.assertEqual(t['ownerId'],owner);self.assertEqual(len(self.ops.items()),n);self.assertEqual(t['daily']['cost']['status'],'unknown')
 def test_version_change_does_not_inherit_done_or_working_selection(self):
  t=self.proof(self.create());t=self.update(t,state='done',result='Fiktiv erledigt');t=self.update(t,version='v2',state='done')
  self.assertEqual(t['daily']['state'],'open');self.assertIsNone(t['daily'].get('result'))
 def test_local_case_has_no_external_handoff_and_cost_zero_is_explicit(self):
  t=self.create()
  with self.assertRaises(ValueError):self.ops.prepare_handoff(dict(id=t['id'],revision=t['revision'],message='Fiktiv'))
  t=self.update(t,costStatus='recorded',costAmount=0,costNote='Fiktiver Nachweis')
  self.assertEqual(t['daily']['cost']['amount'],0);self.assertEqual(t['daily']['cost']['status'],'recorded')
 def test_new_pass_does_not_silently_reapprove_the_previous_result(self):
  t=self.proof(self.create());t=self.update(t,state='done',result='Fiktiv erledigt');t=self.proof(t,name='Fiktiver neuerer Prüfstand')
  self.assertEqual(t['daily']['state'],'open');self.assertIsNone(t['daily'].get('result'))
