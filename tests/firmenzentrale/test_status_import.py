import copy,json,tempfile,sys,unittest,uuid
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'tools'))
from central_runtime.store import Store
from central_runtime.operations import Operations
from central_runtime.local_cases import LocalCases
from central_runtime.status_import import StatusImport
ROOT=Path(__file__).resolve().parents[2]
def document(at='2026-12-14T10:00:00Z'):
 return {'schemaVersion':1,'sourceId':'fixture-status','sourceLabel':'Fiktive Statusquelle','capturedAt':at,'fictional':True,'records':[{'key':'labor-a','title':'Fiktiver Laborvorgang','next':'Fiktiven Folgetest ausführen','work':{'state':'working','at':at,'summary':'Fiktiver Prüfschritt dokumentiert'},'environments':[{'kind':'local','target':'qa-mac','version':'fixture-v1','observedAt':at,'stages':[{'stage':'local_checked','status':'passed','at':at,'evidence':{'reference':'FIKTIV-001','summary':'Fiktiver Reload erfolgreich','steps':'Fiktiven Vorgang speichern und neu laden'}}]}]}]}
class StatusImportTests(unittest.TestCase):
 def setUp(self):
  self.tmp=tempfile.TemporaryDirectory();self.store=Store(Path(self.tmp.name));self.ops=Operations(self.store,ROOT,start=False,clock=lambda:'2026-12-14T12:00:00Z');self.imp=StatusImport(self.ops);self.n=len(self.ops.items())
 def tearDown(self):self.store.close();self.tmp.cleanup()
 def preview(self,d,bindings=None):return self.imp.preview({'text':json.dumps(d),'bindings':bindings or {}})
 def apply(self,d,p=None,bindings=None):
  p=p or self.preview(d,bindings);return self.imp.apply({'text':json.dumps(d),'bindings':bindings or {},'planHash':p['planHash'],'confirm':True})
 def test_preview_has_no_writes_and_apply_retry_keeps_one_case(self):
  d=document();p=self.preview(d);self.assertEqual(len(self.ops.items()),self.n);r=self.apply(d,p);ident=r['entries'][0]['caseId'];self.apply(d)
  self.assertEqual(len(self.ops.items()),self.n+1);self.assertEqual(len(self.ops.detail(ident)['events']),2);self.assertFalse(self.store.list())
 def test_updated_source_reuses_same_case_and_preserves_own_decisions(self):
  d=document();r=self.apply(d);ident=r['entries'][0]['caseId'];item=self.ops.get(ident)
  item=LocalCases(self.ops).update(dict(id=ident,revision=item['revision'],responsible='Team Test',version='own-v1',next='Eigener Schritt bleibt',decisionState='decided',decisionQuestion='Fiktive Wahl?',decisionAnswer='Eigene Antwort',decisionReason='Eigener Grund'))
  daily=copy.deepcopy(item['daily']);d['capturedAt']='2026-12-14T11:00:00Z';d['records'][0]['next']='Neuer Quellschritt';self.apply(d)
  new=self.ops.get(ident);self.assertEqual(new['daily'],daily);self.assertEqual(new['next'],'Eigener Schritt bleibt');self.assertEqual(len(self.ops.items()),self.n+1)
 def test_existing_case_binding_does_not_duplicate_and_cannot_be_silently_changed(self):
  d=document();old=self.ops.items()[0];d['records'][0]['caseId']=old['id'];self.apply(d);self.assertEqual(len(self.ops.items()),self.n)
  d['capturedAt']='2026-12-14T11:00:00Z';d['records'][0]['caseId']=self.ops.items()[1]['id'];p=self.preview(d);self.assertFalse(p['canApply'])
 def test_older_or_same_time_changed_record_is_held_without_overwriting(self):
  d=document();r=self.apply(d);ident=r['entries'][0]['caseId'];original=copy.deepcopy(self.ops.get(ident)['statusImports'])
  d['records'][0]['environments'][0]['stages'][0]['status']='failed';r=self.apply(d);item=self.ops.get(ident)
  self.assertEqual(item['statusImports'],original);self.assertEqual(len(item['statusHolds']),1);self.assertEqual(r['entries'][0]['action'],'hold')
  self.apply(d);self.assertEqual(len(self.ops.get(ident)['statusHolds']),1)
 def test_hold_resolution_requires_reason_and_keeps_journal(self):
  d=document();r=self.apply(d);ident=r['entries'][0]['caseId'];d['records'][0]['next']='Geänderter Inhalt bei gleichem Datum';self.apply(d);item=self.ops.get(ident);hold=item['statusHolds'][0]
  with self.assertRaises(ValueError):self.imp.resolve(dict(id=ident,revision=item['revision'],holdId=hold['id'],action='keep_current',reason=''))
  item=self.imp.resolve(dict(id=ident,revision=item['revision'],holdId=hold['id'],action='keep_current',reason='Fiktiver Widerspruch geklärt'))
  self.assertEqual(item['statusHolds'][0]['state'],'resolved');self.assertEqual(item['statusHolds'][0]['resolution']['reason'],'Fiktiver Widerspruch geklärt')
 def test_preview_revision_protects_own_changes_before_confirmation(self):
  d=document();d['records'][0]['caseId']=self.ops.items()[0]['id'];p=self.preview(d);t=self.ops.get(d['records'][0]['caseId']);self.ops.change(dict(id=t['id'],revision=t['revision'],next='Zwischenzeitlicher eigener Schritt'))
  with self.assertRaises(ValueError):self.apply(d,p)
  self.assertEqual(self.ops.get(t['id'])['next'],'Zwischenzeitlicher eigener Schritt')
 def test_unknown_fields_duplicate_keys_invalid_environment_and_future_dates_are_rejected(self):
  for change in ['unknown','future','environment','duplicate-record']:
   d=document()
   if change=='unknown':d['filePath']='/private/forbidden'
   if change=='future':d['capturedAt']='2099-01-01T00:00:00Z'
   if change=='environment':d['records'][0]['environments'][0]['kind']='production'
   if change=='duplicate-record':d['records']*=2
   with self.assertRaises(ValueError):self.preview(d)
  with self.assertRaises(ValueError):self.imp.preview({'text':'{"schemaVersion":1,"schemaVersion":1}'})
  self.assertEqual(len(self.ops.items()),self.n)
 def test_cross_source_conflict_is_held_and_explicit_choice_is_version_bound(self):
  d=document();r=self.apply(d);ident=r['entries'][0]['caseId'];other=copy.deepcopy(d);other['sourceId']='fixture-other';other['records'][0]['caseId']=ident;other['records'][0]['environments'][0]['stages'][0]['status']='failed'
  r=self.apply(other);self.assertEqual(r['entries'][0]['action'],'hold');item=self.ops.get(ident)
  item=self.imp.resolve(dict(id=ident,revision=item['revision'],holdId=item['statusHolds'][0]['id'],action='accept_incoming',reason='Fiktive neuere Fehlerquelle gewählt'))
  self.assertEqual(len(item['statusImports']),2);self.assertTrue(item['statusChoices'])
 def test_same_title_requires_explicit_binding_not_heuristic_copy(self):
  d=document();d['records'][0]['title']=self.ops.items()[0]['title'];p=self.preview(d);self.assertFalse(p['canApply']);p=self.preview(d,{'labor-a':self.ops.items()[0]['id']});self.assertTrue(p['canApply']);self.apply(d,p,{'labor-a':self.ops.items()[0]['id']});self.assertEqual(len(self.ops.items()),self.n)
 def test_no_confirmation_no_apply_and_restart_keeps_source_binding(self):
  d=document();p=self.preview(d)
  with self.assertRaises(ValueError):self.imp.apply({'text':json.dumps(d),'planHash':p['planHash']})
  r=self.apply(d);ident=r['entries'][0]['caseId'];self.store.close();self.store=Store(Path(self.tmp.name));ops=Operations(self.store,ROOT,start=False,clock=lambda:'2026-12-14T12:00:00Z');imp=StatusImport(ops)
  self.assertEqual(imp.preview({'text':json.dumps(d)})['entries'][0]['caseId'],ident)
 def test_export_time_updates_watermark_without_renewing_evidence_time(self):
  d=document();r=self.apply(d);ident=r['entries'][0]['caseId'];d['capturedAt']='2026-12-14T11:00:00Z';self.apply(d);feed=next(iter(self.ops.get(ident)['statusImports'].values()));self.assertEqual(feed['capturedAt'],d['capturedAt']);self.assertEqual(feed['record']['environments'][0]['stages'][0]['at'],'2026-12-14T10:00:00Z')
  d['capturedAt']='2026-12-14T10:30:00Z';d['records'][0]['next']='Fiktive Zwischenmeldung';self.assertEqual(self.preview(d)['entries'][0]['action'],'hold')
 def test_one_invalid_record_prevents_entire_batch(self):
  d=document();d['records'].append(dict(key='bad',title='Fiktiver Fehler',next='Prüfen',environments=[{'kind':'test','target':'a','version':'v1','observedAt':d['capturedAt'],'stages':[{'stage':'public','status':'unknown'}]}]))
  with self.assertRaises(ValueError):self.preview(d)
  self.assertEqual(len(self.ops.items()),self.n)
