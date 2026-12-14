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
