from pathlib import Path
import tempfile,unittest,sys,uuid,json
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'tools'))
from central_runtime.desk_seed import build_project_cases
from central_runtime.store import Store
from central_runtime.desk import change
from central_runtime.operations import Operations
from central_runtime.local_cases import LocalCases
from build_firmenzentrale_file import seed
from package_firmenzentrale_preview import build
from zipfile import ZipFile

class LibraryCases(unittest.TestCase):
 def test_distinct_approved_build_no_replacement_or_transport(self):
  with tempfile.TemporaryDirectory() as tmp:
   folder=Path(tmp)/'new'
   cases=build_project_cases(ROOT,folder)
   self.assertEqual(len(cases),24)
   self.assertEqual(len(set(t['id'] for t in cases)),24)
   self.assertEqual(sum(bool(t.get('statusImports')) for t in cases),7)
   with self.assertRaises(FileExistsError):build_project_cases(ROOT,folder)
   exported=seed()
   self.assertEqual({i['id'] for i in exported['items']},{i['id'] for i in cases})
   for private in ['conversationId','ownerConversationId','handoffHistory','turnId','preparedEnvelope']:
    self.assertNotIn(private,json.dumps(exported))
   store=Store(folder)
   try:
    self.assertEqual(len(Operations(store,ROOT,start=False).items()),24)
    self.assertEqual(store.list(),[])
   finally:store.close()
 def test_explicit_project_package_has_only_the_checked_database(self):
  with tempfile.TemporaryDirectory() as tmp:
   result=build(ROOT,Path(tmp)/'Package',project=True)
   with ZipFile(result['zip']) as archive:
    self.assertEqual([x for x in archive.namelist() if '/.preview/' in x],['Package/.preview/runtime/central.sqlite'])
 def test_validated_inquiry_persists_with_reason_and_no_messages(self):
  with tempfile.TemporaryDirectory() as tmp:
   store=Store(Path(tmp))
   ops=Operations(store,ROOT,start=False)
   new=LocalCases(ops).create
   p=dict(id=str(uuid.uuid4()),domainId='customers',title='Probe',scope='Test',next='A',responsible='B',version='1',priority=1,inquiry='mail')
   try:
    for patch in [{'priority':True},{'priority':-1},{'inquiry':'bad'}]:
     with self.assertRaises(ValueError):new({**p,**patch})
    self.assertEqual(new(p),new(p))
    with self.assertRaises(ValueError):new(dict(p,inquiry='phone'))
    args=dict(id=p['id'],revision=1,action='inquiry',state='waiting',message='Nur Test')
    with self.assertRaises(ValueError):change(ops,dict(args,message=''))
    change(ops,args)
    with self.assertRaises(ValueError):change(ops,args)
    change(ops,dict(args,state='closed',revision=2,message='Erledigt'))
   finally:store.close()
   store=Store(Path(tmp))
   try:
    ops=Operations(store,ROOT,start=False)
    item=ops.get(p['id'])
    self.assertEqual(item['desk']['inquiry']['reason'],'Erledigt')
    self.assertEqual(len(item['desk']['history']),2)
    self.assertEqual(item['priority'],1)
    self.assertEqual(store.list(),[])
   finally:store.close()
