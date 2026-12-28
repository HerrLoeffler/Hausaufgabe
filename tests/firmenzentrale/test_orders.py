from pathlib import Path
import tempfile, sys, unittest, uuid, hashlib
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'tools'))
from central_runtime.service import Service

def uid():return str(uuid.uuid4())

class OrderTests(unittest.TestCase):
 def setUp(self):
  self.tmp=tempfile.TemporaryDirectory()
  self.app=Service(ROOT,Path(self.tmp.name),start=False)
  self.o=self.app.office
  self.case=self.o.view()['cases'][0]
  self.data=dict(id=uid(),text='Schreibe einen klaren Testablauf.',caseId=self.case['id'],expected='Drei Schritte')
 def tearDown(self):
  self.app.close();self.app.store.close();self.tmp.cleanup()
 def test_record_once_offline_then_start_with_bound_case_and_decision_no_router(self):
  case=self.case
  self.o.record(dict(id=uid(),kind='decision',title='Leitlinie',text='Vorab nur intern',domain=case['domain'],caseId=case['id'],revision=0))
  self.o.submit(self.data);self.app.intake.tick()
  self.assertEqual(self.o.submit(self.data)['state'],'waiting_connection')
  self.assertFalse(self.app.store.list())
  with self.assertRaises(ValueError):self.o.submit(dict(self.data,text='Anderes Ziel.'))
  self.app.ready=True;self.app.intake.tick()
  job=self.o.submit(self.data);self.assertEqual(len(self.app.store.list()),1)
  self.assertNotIn('routerRequestId',job)
  request=self.app.store.get(job['workerRequestId'])
  self.assertEqual(request['domainId'],case['domain'])
  self.assertIn('Vorab nur intern',str(request['context']['office']))
  self.assertIn('Drei Schritte',request['body'])
  self.assertEqual(self.app.store.list()[0]['attempts'],0)
  self.app.store.update(request['id'],status='completed',result='Hier.',threadId='t',turnId='turn',report={'text':'Prüfergebnis.'})
  self.app.intake.tick()
  job=self.o.detail(job['id'])['order']
  self.assertEqual((job['state'],job['report']),('answered','Prüfergebnis.'))
  child=self.o.submit(dict(id=uid(),parentId=job['id'],text='Bitte kürzer'))
  self.assertEqual(child['caseId'],case['id'])
  self.assertEqual(child['route']['topicId'],job['route']['topicId'])
 def test_local_report_is_real_downloadable_idempotent_and_requires_no_provider(self):
  self.o.record(dict(id=uid(),kind='task',title='Kundenwunsch prüfen',domain='customers',revision=0))
  payload=dict(id=uid(),kind='briefing',text='Tagesbericht')
  a=self.o.submit(payload);b=self.o.submit(payload)
  self.assertEqual(a,b);self.assertEqual(a['state'],'answered')
  self.assertIn('Kundenwunsch prüfen',a['report'])
  raw=(Path(self.tmp.name)/'reports'/(a['id']+'.md')).read_bytes()
  self.assertEqual(hashlib.sha256(raw).hexdigest(),a['sha256'])
  self.assertEqual(len(self.app.intake.items()),1)
  self.assertFalse(self.app.store.list())
 def test_already_running_is_not_replayed_when_receipt_unknown(self):
  self.app.ready=True
  self.o.submit(self.data);self.app.intake.tick()
  job=self.o.submit(self.data);req=job['workerRequestId']
  self.app.store.update(req,status='unknown',attempts=1)
  self.app.intake.tick();self.app.intake.tick()
  self.assertEqual(self.o.submit(self.data)['state'],'unknown')
  self.assertEqual(len(self.app.store.list()),1)
  with self.assertRaises(ValueError):self.o.submit(dict(id=uid(),text='Nochmal',parentId=job['id']))
 def test_cancel_unstarted_and_reject_malicious_fields(self):
  for change in [dict(domain='keiner'),dict(caseId=uid()),dict(kind='deploy'),dict(tool='exec'),dict(parentId=uid()),dict(text='')]:
   with self.assertRaises(ValueError):self.o.submit(dict(self.data,**change))
  self.o.submit(self.data);self.o.cancel({'id':self.data['id']})
  self.app.ready=True;self.app.intake.tick()
  self.assertEqual(self.o.submit(self.data)['state'],'cancelled')
  self.assertFalse(self.app.store.list())
 def test_waiting_user_does_not_starve_new_inbox_job_and_has_exact_binding(self):
  self.o.submit(self.data);self.app.ready=True;self.app.intake.tick()
  req=self.o.submit(self.data)['workerRequestId']
  self.app.store.update(req,status='waiting_user',question={'callId':'q','text':'Welcher Test?'})
  second=self.o.submit(dict(id=uid(),text='Ein anderes Anliegen',domain='strategy'))
  self.app.intake.tick();self.app.intake.tick()
  self.assertEqual(self.o.detail(self.data['id'])['order']['question']['callId'],'q')
  self.assertIn('workerRequestId',self.o.detail(second['id'])['order'])
  with self.assertRaises(ValueError):self.app.intake.router.answer(dict(id=self.data['id'],questionId='unbekannt',answer='Ja'))

 def test_acknowledgement_is_local_and_never_resumes_work(self):
  self.o.submit(self.data)
  self.app.intake.update(self.app.intake.get(self.data['id']),state='unknown',attempts=1)
  self.o.acknowledge({'id':self.data['id']})
  job=self.o.detail(self.data['id'])['order']
  self.assertTrue(job['dismissed'])
  self.assertEqual(job['state'],'unknown')
  self.assertEqual(job['attempts'],1)
  self.assertFalse(self.app.store.list())
 def test_existing_unknown_requires_confirmation_before_same_intent_again(self):
  self.o.submit(self.data)
  self.app.intake.update(self.app.intake.get(self.data['id']),state='unknown',attempts=1)
  with self.assertRaises(ValueError):self.o.submit(dict(self.data,id=uid()))
  self.assertEqual(len(self.app.intake.items()),1)
 def test_recorded_decision_from_work_reaches_bound_context_and_preserves_history(self):
  work=next(x for x in self.app.operations.items() if x.get('decision'))
  self.app.operations.decide(dict(id=work['id'],revision=work['revision'],answer='Auf dem iPad erst nach Freigabe prüfen'))
  self.o.refresh()
  case=next(x for x in self.o.view()['cases'] if work['id'] in x['workIds'])
  job=self.o.submit(dict(self.data,caseId=case['id']))
  self.assertIn('Auf dem iPad erst nach Freigabe prüfen',str(self.o.work_context(job)))
 def test_current_approval_and_unrelated_areas_remain_distinct(self):
  a=dict(id=uid(),kind='decision',domain='strategy',title='Vertrag',text='interne Planung',revision=0)
  self.o.record(a)
  self.o.record(dict(a,id=uid(),domain='web',text='NUR WEB'))
  job=self.o.submit(dict(id=uid(),domain='strategy',text='Erstelle eine Übersicht.'))
  ctx=self.o.work_context(job)
  self.assertIn('interne Planung',str(ctx))
  self.assertNotIn('NUR WEB',str(ctx))

 def test_explicit_daily_question_preserves_dispatch_snapshot_and_excludes_itself(self):
  self.o.record(dict(id=uid(),kind='task',title='Aufbau intern prüfen',domain='web',revision=0))
  job=self.o.submit(dict(id=uid(),text='Was muss ich heute tun?',includeToday=True,due='2026-01-01'))
  self.app.ready=True;self.app.intake.tick()
  order=self.o.detail(job['id'])['order']
  request=self.app.store.get(order['workerRequestId'])
  self.assertIn('Aufbau intern prüfen',str(request['context']['office']['today']))
  self.assertNotIn('Was muss ich heute tun?',str(request['context']['office']['today']))
  self.assertEqual(len(self.app.store.list()),1)
