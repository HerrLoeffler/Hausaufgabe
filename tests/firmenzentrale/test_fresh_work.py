import json, sys, tempfile, unittest, threading, time
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'tools'))
from central_runtime.store import Store
from central_runtime.sources import Sources, EXCLUDED

class FreshWorkTests(unittest.TestCase):
 def setUp(self):
  self.tmp=tempfile.TemporaryDirectory()
  self.s=Store(Path(self.tmp.name))
  self.src=Sources(self.s,None,ROOT)
 def tearDown(self):
  self.s.close();self.tmp.cleanup()
 def test_pull_changes_without_change_on_main_are_visible_and_searchable(self):
  from central_runtime.github_feed import collect
  state={'sha':'a'*40, 'body':'Rückmeldung steht aus.'}
  def fetch(path):
   if path=='commits/main':return {'sha':state['sha']}
   if path.startswith('contents/'):return {'content':'e30='}
   if path.startswith('pulls?'):return [dict(number=480,head={'ref':'feat/one','sha':'c'*40},title='GC-ABC-01 · Anfrage',draft=True,base={'ref':'main'},body=state['body'],html_url='https://invalid.example/',updated_at='2026-12-26T14:00:00Z')]
   if path.startswith('issues?'):return [{'number':480,'pull_request':{}},{'number':22,'title':'Toner','updated_at':'2026-12-21T12:00:00Z'}]
   if path.startswith('actions/'):return {'workflow_runs':[]}
   raise AssertionError(path)
  a=collect(self.src,fetch);self.s.set_source('github',{'data':a})
  old=self.src.revisions()
  state['body']='Antwort vom Verein'
  b=collect(self.src,fetch);self.s.set_source('github',{'data':b})
  self.assertEqual(a['commit'],b['commit'])
  self.assertNotEqual(old,self.src.revisions())
  self.assertIn('Verein',b['prs'][0]['body'])
  self.assertTrue(b['prs'][0]['url'].endswith('Hausaufgabe/pull/480'))
  self.assertEqual([x['number'] for x in b['issues']],[22])
  self.assertFalse(self.s.search_knowledge('Verein',old))
  self.assertTrue(self.s.search_knowledge('Verein',self.src.revisions()))
 def test_one_slow_source_does_not_block_others(self):
  block=threading.Event()
  self.src.chats=lambda: (block.wait(3),{})[1]
  self.src.github=lambda:{'count':7}
  self.src.refresh()
  try:
   for _ in range(60):
    if self.s.source('github'):break
    time.sleep(.01)
   self.assertEqual(self.s.source('github')['data']['count'],7)
   self.assertFalse(self.src.refresh())
  finally:
   block.set();self.src.lock.acquire(timeout=4);self.src.lock.release()
 def test_failed_chat_keeps_last_matching_revision_and_excludes_private_or_workers(self):
  class RPC:
   def call(self,op,params,**kwargs):
    if op=='thread/list':
     return {'data':[] if params['archived'] else [dict(id=ident,name=name,cwd='/work/g-p-6ab1877c30108191b2aabf44e8bf23e4',updatedAt=4) for ident,name in [('t','Kundenbetreuung'),('w','GC Auftrag · GradeCrew Test'),(next(iter(EXCLUDED)),'GradeCrew'),('s','Schülerliste CSV')]]}
    raise RuntimeError('Ein Verlauf ist nicht erreichbar')
  self.src.inventory={'chats':[]};self.src.rpc=RPC()
  self.s.set_source('codex',{'data':{'chats':[{'id':'t','title':'Kundenbetreuung','revision':'saved','messages':1,'turns':1,'updatedAt':3,'historyIndexed':True,'complete':True}]}})
  result=self.src.chats()
  self.assertEqual([x['id'] for x in result['chats']],['t'])
  self.assertEqual(result['chats'][0]['revision'],'saved')
  self.assertTrue(result['chats'][0]['error'])
 def test_updating_clock_does_not_duplicate_text(self):
  class RPC:
   clock=1234
   def call(self,op,params,**kwargs):
    if op=='thread/list':return {'data':[] if params['archived'] else [{'id':'t','name':'GradeCrew','updatedAt':self.clock}]}
    if op=='thread/turns/list':return {'data':[{'id':'a','items':[{'type':'agentMessage','id':'b','text':'Belegt'}]}]}
    raise AssertionError(op)
  self.src.inventory={'chats':[]};self.src.rpc=RPC()
  self.src.chats();self.src.rpc.clock=1235;self.src.chats()
  self.assertEqual(self.s.db.execute('select count(*) from knowledge').fetchone()[0],1)
