from pathlib import Path
import tempfile, sys, unittest, threading, uuid, json
from urllib.request import Request, urlopen
from urllib.error import HTTPError
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'tools'))
from serve_firmenzentrale import Handler, ThreadingHTTPServer,Service

class OfficeHTTP(unittest.TestCase):
 def setUp(self):
  self.tmp=tempfile.TemporaryDirectory()
  self.server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
  self.server.offline_preview=False
  self.server.token='local-id'
  self.server.service=Service(ROOT,Path(self.tmp.name),start=False)
  self.origin='http://127.0.0.1:'+str(self.server.server_port)
  self.thread=threading.Thread(target=self.server.serve_forever,daemon=True);self.thread.start()
 def call(self,path,data=None,token='local-id',origin=None):
  rq=Request(self.origin+path,headers={'Content-Type':'application/json','Origin':origin or self.origin,'X-Central-Token':token},
             data=None if data is None else json.dumps(data).encode())
  with urlopen(rq,timeout=4) as r:
   return json.load(r) if r.headers.get_content_type()=='application/json' else r.read().decode()
 def tearDown(self):
  self.server.shutdown();self.server.server_close()
  self.server.service.close();self.server.service.store.close();self.tmp.cleanup()
 def test_record_order_report_download_reload_and_conditional_poll(self):
  first=self.call('/api/office');self.assertIn('version',first)
  self.assertTrue(self.call('/api/office?v='+first['version'])['same'])
  uid=str(uuid.uuid4())
  self.call('/api/office/record',dict(id=uid,title='Bewerbung vorbereiten',text='Kontakt klären',kind='task',domain='strategy',revision=0))
  self.assertEqual(self.call('/api/office/'+uid)['record']['title'],'Bewerbung vorbereiten')
  self.assertEqual(self.call('/api/office/search',{'query':'Bewerbung vorbereiten'})['records'][0]['id'],uid)
  job=self.call('/api/office/order',dict(id=str(uuid.uuid4()),text='Tagesbericht',kind='briefing'))
  self.assertIn('Bewerbung vorbereiten',self.call('/api/office/'+job['id'])['order']['report'])
  self.assertNotEqual(first['version'],self.call('/api/office')['version'])
 def test_token_origin_and_isolation(self):
  for path,data,token,origin in [('/api/office',None,'',''),('/api/office/order',{},'wrong',''),('/api/office/search',{},'local-id','https://unrelated.example')]:
   with self.assertRaises(HTTPError) as err:self.call(path,data,token,origin)
   self.assertEqual(err.exception.code,403)
  self.server.offline_preview=True
  for url,payload in [('/api/office',None),('/api/office/order',{})]:
   with self.assertRaises(HTTPError) as err:self.call(url,payload)
   self.assertEqual(err.exception.code,409)
 def test_main_entry_is_the_same_workspace_on_both_paths(self):
  for url in ('/','/index.html'):
   html=self.call(url)
   self.assertIn('office.mjs',html)
   self.assertNotIn('app.mjs',html)
  self.assertIn('application',self.call('/office.mjs').lower())
  self.assertIn('office',self.call('/office.css'))
