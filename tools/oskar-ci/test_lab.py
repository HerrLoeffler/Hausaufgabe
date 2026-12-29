import json, tempfile, unittest, os
from pathlib import Path
from unittest.mock import patch
import contracts, money, report, sandbox, run

def init():
    return dict(task='OSKAR-0b9f576c',prior=money.PRIOR,limit=money.LIMIT,run=1234,
                pending=None,receipts=[],rounds=[],lessons=[],status='Test',phase='Test')

class Test(unittest.TestCase):
    def test_budget(self):
        s=init()
        self.assertEqual(money.PRIOR,83788)
        self.assertEqual(money.cost(10000,1000),12000)
        self.assertEqual(money.HOLD,55000)
        self.assertEqual(money.free(s),20000000-83788)
        money.reserve(s,'id',b'{}')
        self.assertEqual(money.free(s),0)
        with self.assertRaises(ValueError): money.reserve(s,'id2',b'2')
        res=dict(model=money.MODEL,id='abc',status='completed',usage=dict(input_tokens=56,output_tokens=4,total_tokens=60))
        with self.assertRaises(ValueError): money.settle(s,dict(res,model='other'))
        self.assertTrue(s['pending'])
        money.settle(s,res)
        self.assertEqual(money.total(s),83848)
        with self.assertRaises(ValueError): money.reserve(s,'id2',b'{}')
        with self.assertRaises(ValueError): money.reserve(s,'id',b'new')
        for bad in [None,-1,True,30001]:
            with self.assertRaises(ValueError): money.cost(bad,5)
        with self.assertRaises(ValueError): money.reserve(s,'long',b'X'*30000)
        s['receipts'][0]['usd']=0
        with self.assertRaises(ValueError): money.free(s)
    def test_limit(self):
        s=init()
        i=0
        while money.free(s)>=money.HOLD:
            money.reserve(s,str(i),str(i).encode())
            money.settle(s,dict(model=money.MODEL,id=str(i+1),status='completed',usage=dict(input_tokens=30000,output_tokens=5000,total_tokens=35000)))
            i+=1
        self.assertGreater(i,0)
        with self.assertRaises(ValueError): money.reserve(s,'above',b'over')
        self.assertLessEqual((money.total(s)+10000*i)*1.5,money.LIMIT)
    def test_comparison(self):
        self.assertFalse(sandbox.compare([({},1)],[{'value':True}])['ok'])
        with self.assertRaises(ValueError): sandbox.compare([({},1)],[])
    def test_redaction(self):
        with self.assertRaises(ValueError): run.safe('sk-'+'Z'*40)
        text=run.prompt('Testschüler','bewertung',{'data':{'day':5}}).decode()
        self.assertNotIn('Lösungsschlüssel',text)
        self.assertNotIn('submitted',text)
        self.assertNotIn('evidence',text)
    def test_failure_after_hold(self):
        s=init()
        with patch.object(run,'save') as commit, patch.object(money,'request',side_effect=TimeoutError) as send:
            with self.assertRaises(TimeoutError): run.call(s,Path('x'),'role',b'{}')
            self.assertTrue(s['pending'])
            with self.assertRaises(ValueError): run.call(s,Path('x'),'role',b'{}')
            self.assertEqual(send.call_count,1)
            self.assertEqual(commit.call_count,1)
    def test_no_send_without_git(self):
        with patch.object(run,'save',side_effect=RuntimeError), patch.object(money,'request') as send:
            with self.assertRaises(RuntimeError):run.call(init(),Path('x'),'role',b'{}')
            send.assert_not_called()
    def test_reference(self):
        lab=Path(os.environ.get('LAB_FIXTURES',run.LAB))
        rows=run.fixtures(lab)
        self.assertEqual(len(run.ROLES),8)
        self.assertEqual(len(contracts.TASKS),8)
        self.assertEqual(sum(len(contracts.cases(n,rows)) for n in contracts.TASKS),7232)
        for name in contracts.TASKS:
            cases=contracts.cases(name,rows)
            self.assertFalse(sandbox.compare(cases,[dict(value=None)]*len(cases))['ok'])
        with tempfile.TemporaryDirectory() as td:
            state=init()
            def mocked(path,body,ident):
                text=json.loads(body)
                item=dict(befund='</summary><script>alert(1)</script>',naechsterTest='Test',urteil='ok')
                if 'code' in text['text']['format']['schema']['properties']:
                    item['code']='export function run(x){return null}'
                return dict(id=ident,model=money.MODEL,usage=dict(input_tokens=64,output_tokens=18,total_tokens=82),
                  status='completed',output=[dict(type='message',content=[dict(type='output_text',text=json.dumps(item))])])
            root=Path(td)
            with patch.object(run,'ROOT',root),patch.object(run,'LAB',lab),patch.object(run,'save',lambda s:report.report(s,root)),patch.object(money,'request',mocked),patch.object(sandbox,'verify',return_value=dict(ok=False,passed=1,total=604)):
                self.assertFalse(run.run_round(state,'schueler',1,None,rows,'mock','test')[0])
                self.assertNotIn('<script>',(root/'Labor.html').read_text())
                self.assertEqual(len(state['receipts']),8)
                self.assertFalse((root/'kandidaten').exists())
if __name__=='__main__': unittest.main()
