import copy,json,tempfile,sys,unittest,uuid
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'tools'))
from central_runtime.store import Store
from central_runtime.operations import Operations
from central_runtime.cost_accounts import CostAccounts
ROOT=Path(__file__).resolve().parents[2]
def fact(amount):return {'amount':amount,'reference':'FIKTIV-BELEG','date':'2026-12-14'}
def entry(**kw):
 value={'provider':'openai-api','currency':'USD','scope':'Nur fiktive Prüfrunde, höchstens ein Testlauf.','asOf':'2026-12-14','historical':False,'reason':'Fiktive lokale Dokumentation, keine externe Freigabe.','requested':fact('20.00'),'approval':fact('15.00'),'incurred':fact('5.00'),'reservation':fact('5.00'),'awaitingEvidence':False,'pending':{'amount':None,'note':''}}
 value.update(kw);return value
class CostAccountTests(unittest.TestCase):
 def setUp(self):
  self.tmp=tempfile.TemporaryDirectory();self.store=Store(Path(self.tmp.name));self.ops=Operations(self.store,ROOT,start=False,clock=lambda:'2026-12-14T12:00:00Z');self.costs=CostAccounts(self.ops);self.task=self.ops.items()[0]
 def tearDown(self):self.store.close();self.tmp.cleanup()
 def payload(self,**kw):
  t=self.ops.get(self.task['id']);p={'id':t['id'],'revision':t['revision'],'entryId':str(uuid.uuid4()),'mutationId':str(uuid.uuid4()),'action':'create','entry':entry()};p.update(kw);return p
 def test_budget_and_invoice_are_separate_minor_unit_facts_without_external_authority(self):
  p=self.payload();t=self.costs.save(p);a=t['costAccounts'][0];self.assertEqual(a['approval']['minor'],1500);self.assertEqual(a['incurred']['minor'],500);self.assertFalse(a['externallyEffective']);self.assertFalse(self.store.list());self.assertNotIn('amount',a['approval'])
 def test_unknown_is_not_zero_and_documented_zero_needs_evidence(self):
  p=self.payload(entry=entry(incurred={'amount':None,'reference':'','date':''}));t=self.costs.save(p);self.assertIsNone(t['costAccounts'][0]['incurred']['minor'])
  p=self.payload(entry=entry(incurred=fact('0')));t=self.costs.save(p);self.assertEqual(t['costAccounts'][-1]['incurred']['minor'],0)
  with self.assertRaises(ValueError):self.costs.save(self.payload(entry=entry(incurred={'amount':'0','reference':'','date':''})))
 def test_repeated_confirmation_is_idempotent_and_changed_reuse_rejected(self):
  p=self.payload();self.costs.save(p);self.costs.save(p);t=self.ops.get(self.task['id']);self.assertEqual(len(t['costAccounts']),1);self.assertEqual(sum(e['kind']=='local_cost_saved' for e in self.ops.detail(t['id'])['events']),1)
  p['entry']['scope']='Anderer Umfang'
  with self.assertRaises(ValueError):self.costs.save(p)
 def test_edit_keeps_old_cost_snapshot_and_decision_and_status_import(self):
  with self.store.lock,self.store.db:
   t=self.ops.get(self.task['id']);t['daily']={'decision':{'state':'decided','answer':'Eigene Wahl','reason':'Eigener Grund'},'cost':{'status':'recorded','amount':0,'currency':'EUR'}};t['statusImports']={'fictional':{'record':{'next':'Fiktiv'}}};self.ops.save(t,'fictitious_setup',{})
  before=self.ops.get(t['id']);p=self.payload();created=self.costs.save(p);a=created['costAccounts'][0];new=entry(approval=fact('18.00'),reason='Fiktive Änderung mit neuem lokalen Grund.');updated=self.costs.save(self.payload(action='update',entryId=a['id'],entry=new));self.assertEqual(updated['daily'],before['daily']);self.assertEqual(updated['statusImports'],before['statusImports']);self.assertEqual(updated['decision'],before['decision']);self.assertEqual(updated.get('release'),before.get('release'))
  history=[e for e in self.ops.detail(t['id'])['events'] if e['kind']=='local_cost_saved'];self.assertEqual(history[0]['data']['entry']['approval']['minor'],1500);self.assertEqual(history[1]['data']['entry']['approval']['minor'],1800)
 def test_multiple_providers_and_currencies_remain_separate_entries(self):
  self.costs.save(self.payload());t=self.costs.save(self.payload(entry=entry(provider='google-cloud',currency='EUR')));self.assertEqual(len(t['costAccounts']),2);self.assertEqual({a['currency'] for a in t['costAccounts']},{'EUR','USD'})
 def test_pending_invoice_does_not_turn_unproven_amount_into_incurred(self):
  t=self.costs.save(self.payload(entry=entry(incurred={'amount':None,'reference':'','date':''},awaitingEvidence=True,pending={'amount':'7.50','note':'Fiktive Rechnung steht aus.'})));a=t['costAccounts'][0];self.assertEqual(a['pending']['minor'],750);self.assertIsNone(a['incurred']['minor'])
 def test_overspend_is_recorded_without_granting_rights_or_changing_task(self):
  t=self.costs.save(self.payload(entry=entry(approval=fact('10'),incurred=fact('12'))));self.assertEqual(t['costAccounts'][0]['incurred']['minor'],1200);self.assertEqual(t['delivery'],self.task['delivery']);self.assertFalse(t['costAccounts'][0]['externallyEffective'])
 def test_bad_amount_currency_missing_reason_and_future_or_unbound_dates_cannot_write(self):
  for change in [dict(currency='GBP'),dict(reason=''),dict(approval=fact('-1')),dict(approval=fact('1e3')),dict(approval=fact('0.001')),dict(asOf='2099-01-01'),dict(approval={'amount':'1','reference':'FIKTIV','date':'2099-01-01'}),dict(awaitingEvidence=True,pending={'amount':None,'note':''})]:
   with self.assertRaises(ValueError):self.costs.save(self.payload(entry=entry(**change)))
  self.assertNotIn('costAccounts',self.ops.get(self.task['id']))
 def test_stale_case_revision_cannot_overwrite_and_legacy_data_is_not_migrated(self):
  p=self.payload();t=self.costs.save(p)
  with self.assertRaises(ValueError):self.costs.save(dict(p,mutationId=str(uuid.uuid4()),entryId=str(uuid.uuid4())))
  self.assertEqual(t.get('daily'),self.task.get('daily'))
 def test_cost_notes_and_history_survive_actual_store_reopen(self):
  p=self.payload();self.costs.save(p);self.store.close();self.store=Store(Path(self.tmp.name));self.ops=Operations(self.store,ROOT,start=False);a=self.ops.get(self.task['id'])['costAccounts'][0];self.assertEqual(a['scope'],p['entry']['scope']);self.assertEqual(a['reason'],p['entry']['reason']);self.assertEqual(a['approval']['date'],'2026-12-14');self.assertEqual(len([e for e in self.ops.detail(self.task['id'])['events'] if e['kind']=='local_cost_saved']),1)
 def test_provider_and_currency_cannot_relabel_existing_money(self):
  p=self.payload();t=self.costs.save(p);ident=t['costAccounts'][0]['id']
  with self.assertRaises(ValueError):self.costs.save(self.payload(action='update',entryId=ident,entry=entry(currency='EUR')))
  self.assertEqual(self.ops.get(t['id'])['costAccounts'][0]['currency'],'USD')
 def test_later_status_import_preserves_cost_accounts_and_old_cost_report(self):
  from central_runtime.status_import import StatusImport
  t=self.costs.save(self.payload());before=copy.deepcopy(t['costAccounts']);doc={'schemaVersion':1,'sourceId':'fiktive-kostenprobe','sourceLabel':'Fiktive Quelle','capturedAt':'2026-12-14T10:00:00Z','fictional':True,'records':[{'key':'same-case','caseId':t['id'],'title':'Fiktive Quellmeldung','next':'Fiktiver Quellschritt','environments':[]}]};imp=StatusImport(self.ops);text=json.dumps(doc);p=imp.preview({'text':text});imp.apply({'text':text,'planHash':p['planHash'],'confirm':True});after=self.ops.get(t['id']);self.assertEqual(after['costAccounts'],before);self.assertEqual(after.get('daily'),self.task.get('daily'))
