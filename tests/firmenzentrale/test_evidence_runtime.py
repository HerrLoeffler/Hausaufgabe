import unittest,tempfile,sys,json,threading,urllib.request,urllib.error
from pathlib import Path
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'tools'))
from central_runtime.service import Service
from central_runtime.evidence import load_evidence
import serve_firmenzentrale as server_module

class EvidenceRuntimeTests(unittest.TestCase):
 def test_modified_extract_is_not_reported_as_intact(self):
  with tempfile.TemporaryDirectory() as d:
   p=Path(d)/'docs/prototypes/firmenzentrale';p.mkdir(parents=True);(p/'company-evidence.json').write_text(json.dumps({'sources':[{'id':'x','url':'./evidence/absent.txt','sha256':'a'*64}],'items':[]}))
   self.assertTrue(load_evidence(Path(d))['sources'][0]['invalid'])
 def test_offline_preview_cannot_select_original_data_or_follow_a_symlink(self):
  with tempfile.TemporaryDirectory() as d,tempfile.TemporaryDirectory() as original:
   root=Path(d)
   with self.assertRaises(ValueError):server_module.preview_data_dir(root,Path(original))
   (root/'.preview').symlink_to(original,target_is_directory=True)
   with self.assertRaises(ValueError):server_module.preview_data_dir(root)
 def test_preview_serves_local_actions_and_rejects_provider_start(self):
  with tempfile.TemporaryDirectory() as d:
   root=Path(__file__).resolve().parents[2]
   with patch('central_runtime.service.RPC',side_effect=AssertionError('No provider host in preview')):
    service=Service(root,Path(d),start=False);service.preview=True
   server=server_module.ThreadingHTTPServer(('127.0.0.1',0),server_module.Handler);server.service=service;server.token='test-only-token';server.offline_preview=True
   thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start();origin='http://127.0.0.1:'+str(server.server_port)
   try:
    state=json.load(urllib.request.urlopen(origin+'/api/state'));self.assertTrue(state['preview']['enabled']);self.assertTrue(state['evidence']['items']);self.assertFalse(state['connected'])
    extract=urllib.request.urlopen(origin+'/evidence/lab.txt');self.assertIn('charset=utf-8',extract.headers.get('Content-Type',''));self.assertIn('Prüfrunden',extract.read().decode('utf-8'))
    req=urllib.request.Request(origin+'/api/tasks',data=b'{}',headers={'Content-Type':'application/json','Origin':origin,'X-Central-Token':'test-only-token'})
    with self.assertRaises(urllib.error.HTTPError) as e:urllib.request.urlopen(req)
    self.assertEqual(e.exception.code,409);self.assertFalse(service.store.list());self.assertIsNone(service.rpc)
   finally:server.shutdown();server.server_close();service.close();thread.join()
 def test_local_case_http_is_preview_only_persistent_and_never_starts_an_external_worker(self):
  import uuid
  with tempfile.TemporaryDirectory() as d:
   root=Path(__file__).resolve().parents[2]
   with patch('central_runtime.service.RPC',side_effect=AssertionError('No provider host in preview')):
    service=Service(root,Path(d),start=False)
   server=server_module.ThreadingHTTPServer(('127.0.0.1',0),server_module.Handler);server.service=service;server.token='test-only-token';server.offline_preview=False
   thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start();origin='http://127.0.0.1:'+str(server.server_port)
   def post(path,value):
    req=urllib.request.Request(origin+path,data=json.dumps(value).encode(),headers={'Content-Type':'application/json','Origin':origin,'X-Central-Token':'test-only-token'})
    return json.load(urllib.request.urlopen(req))
   try:
    p=dict(id=str(uuid.uuid4()),title='Fiktiver HTTP-Test',responsible='Team Test',scope='Nur fiktiv',next='Reload prüfen',version='fiktiv-http-v1')
    with self.assertRaises(urllib.error.HTTPError) as e:post('/api/local-cases',p)
    self.assertEqual(e.exception.code,409)
    server.offline_preview=True;before=len(service.operations.items());a=post('/api/local-cases',p);b=post('/api/local-cases',p)
    self.assertEqual(a['id'],b['id']);self.assertEqual(len(service.operations.items()),before+1)
    b=post('/api/local-cases/update',dict(id=a['id'],revision=a['revision'],next='Fiktiver neuer nächster Schritt',decisionState='open',decisionQuestion='Fiktive Frage?'))
    with self.assertRaises(urllib.error.HTTPError) as e:post('/api/local-cases/update',dict(id=a['id'],revision=a['revision'],next='Alte Änderung'))
    self.assertEqual(e.exception.code,400)
    detail=json.load(urllib.request.urlopen(origin+'/api/work-items/'+a['id']));self.assertEqual(detail['item']['next'],b['next']);self.assertEqual(len(detail['events']),2)
    for path in ['/api/tasks','/api/work-items/dispatch','/api/work-items/prepare','/api/refresh','/api/desktop-host/reconnect']:
     with self.assertRaises(urllib.error.HTTPError) as e:post(path,{})
     self.assertEqual(e.exception.code,409)
    self.assertFalse(service.store.list());self.assertIsNone(service.rpc);self.assertIsNone(service.desktop_host)
   finally:server.shutdown();server.server_close();service.close();thread.join()
 def test_selected_status_text_http_lifecycle_is_local_explicit_and_preserves_own_decisions(self):
  import copy
  with tempfile.TemporaryDirectory() as d:
   root=Path(__file__).resolve().parents[2]
   with patch('central_runtime.service.RPC',side_effect=AssertionError('No provider host in preview')):
    service=Service(root,Path(d),start=False)
   service.preview=True;service.operations.clock=lambda:'2026-12-14T12:00:00Z'
   server=server_module.ThreadingHTTPServer(('127.0.0.1',0),server_module.Handler);server.service=service;server.token='test-only-token';server.offline_preview=True
   thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start();origin='http://127.0.0.1:'+str(server.server_port)
   def post(path,value):
    req=urllib.request.Request(origin+path,data=json.dumps(value).encode(),headers={'Content-Type':'application/json','Origin':origin,'X-Central-Token':'test-only-token'})
    return json.load(urllib.request.urlopen(req))
   def fixture(name):return (root/'docs/prototypes/firmenzentrale/examples'/name).read_text()
   def take(text):
    p=post('/api/status-import/preview',{'text':text});return post('/api/status-import/apply',{'text':text,'planHash':p['planHash'],'confirm':True})
   try:
    first=fixture('01-fiktiv-ausgang.json');initial=len(service.operations.items());p=post('/api/status-import/preview',{'text':first});self.assertNotIn('_plans',p);self.assertEqual(len(service.operations.items()),initial)
    with self.assertRaises(urllib.error.HTTPError) as e:post('/api/status-import/apply',{'text':first,'planHash':p['planHash'],'confirm':False})
    self.assertEqual(e.exception.code,400)
    r=take(first);ident=r['entries'][0]['caseId'];item=service.operations.get(ident)
    post('/api/local-cases/update',dict(id=ident,revision=item['revision'],responsible='Fiktives Team',version='demo-v2',next='Eigener Schritt bleibt erhalten',decisionState='decided',decisionQuestion='Fiktive Frage?',decisionAnswer='Fiktive eigene Antwort',decisionReason='Fiktiver eigener Grund'))
    own=copy.deepcopy(service.operations.get(ident)['daily']);take(fixture('02-fiktiv-aktualisierung.json'));take(fixture('02-fiktiv-aktualisierung.json'));self.assertEqual(len(service.operations.items()),initial+1)
    item=service.operations.get(ident);self.assertEqual(item['daily'],own);self.assertEqual(item['next'],'Eigener Schritt bleibt erhalten');self.assertNotIn('release',item)
    self.assertEqual(take(fixture('03-fiktiv-widerspruch.json'))['entries'][0]['action'],'hold');item=service.operations.get(ident);self.assertEqual(len(item['statusHolds']),1)
    post('/api/status-import/resolve',dict(id=ident,revision=item['revision'],holdId=item['statusHolds'][0]['id'],action='keep_current',reason='Fiktive Einordnung: bisherigen Stand bewahren'))
    self.assertEqual(take(fixture('04-fiktiv-aelter.json'))['entries'][0]['action'],'hold')
    item=service.operations.get(ident);self.assertEqual(item['daily'],own);self.assertEqual(len(service.operations.items()),initial+1)
    server.offline_preview=False
    with self.assertRaises(urllib.error.HTTPError) as e:post('/api/status-import/preview',{'text':first})
    self.assertEqual(e.exception.code,409);self.assertFalse(service.store.list());self.assertIsNone(service.rpc);self.assertIsNone(service.desktop_host)
   finally:server.shutdown();server.server_close();service.close();thread.join()
 def test_cost_notes_http_are_preview_only_and_never_grant_external_authority(self):
  import uuid
  with tempfile.TemporaryDirectory() as d:
   root=Path(__file__).resolve().parents[2];service=Service(root,Path(d),start=False);service.operations.clock=lambda:'2026-12-14T12:00:00Z';server=server_module.ThreadingHTTPServer(('127.0.0.1',0),server_module.Handler);server.service=service;server.token='test-only-token';server.offline_preview=True
   thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start();origin='http://127.0.0.1:'+str(server.server_port)
   def post(value):return json.load(urllib.request.urlopen(urllib.request.Request(origin+'/api/cost-accounts',data=json.dumps(value).encode(),headers={'Content-Type':'application/json','Origin':origin,'X-Central-Token':'test-only-token'})))
   try:
    task=service.operations.items()[0];fact={'amount':'0','reference':'FIKTIV-NULLBELEG','date':'2026-12-14'};entry=dict(provider='openai-api',currency='USD',scope='Nur fiktiver HTTP-Test',asOf='2026-12-14',historical=False,reason='Fiktiver Nullbeleg, keine externe Freigabe',requested=fact,approval=fact,incurred=fact,reservation=fact,awaitingEvidence=False,pending={'amount':None,'note':''});payload=dict(id=task['id'],revision=task['revision'],entryId=str(uuid.uuid4()),mutationId=str(uuid.uuid4()),action='create',entry=entry)
    t=post(payload);t=post(payload);self.assertEqual(len(t['costAccounts']),1);self.assertEqual(t['costAccounts'][0]['incurred']['minor'],0);self.assertFalse(t['costAccounts'][0]['externallyEffective']);self.assertEqual(t.get('release'),task.get('release'));self.assertEqual(t.get('daily'),task.get('daily'));self.assertFalse(service.store.list());self.assertIsNone(service.rpc);self.assertIsNone(service.desktop_host)
    server.offline_preview=False
    with self.assertRaises(urllib.error.HTTPError) as e:post(payload)
    self.assertEqual(e.exception.code,409)
   finally:server.shutdown();server.server_close();service.close();thread.join()
