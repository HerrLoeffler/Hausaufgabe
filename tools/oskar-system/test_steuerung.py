import unittest,os,json,tempfile
from pathlib import Path
from unittest.mock import patch
import steuerung as c

class Controller(unittest.TestCase):
    def setUp(self):
        old=json.loads(Path(os.environ.get('OSKAR_KONTO','results/laborbericht/konto.json')).read_text())
        self.state=c.historical(old)

    def test_ceiling(self):
        s=self.state
        self.assertEqual(c.remaining(s),8736649)
        self.assertEqual(s['frozen'],c.DEAD)
        with self.assertRaises(c.Budget),patch.object(c,'CEILING',11263351):
            c.book(s,'system/K',b'{}',c.STRONG,200)
        with self.assertRaises(Exception):
            c.book(s,c.DEAD['key'],b'{}',c.STRONG,200)
        c.book(s,'system/K',b'{}',c.STRONG,200)
        self.assertLess(c.remaining(s),8736649)
        with self.assertRaises(Exception):
            c.book(s,'system/L',b'{"x":0}',c.STRONG,200)
        c.settle(s,dict(model=c.STRONG,id='synthetic',status='completed',usage=dict(input_tokens=42,output_tokens=8,total_tokens=50)))
        self.assertEqual(c.remaining(s),8736649-10000-225)
        with self.assertRaises(Exception):
            c.book(s,'system/L',b'{}',c.STRONG,200)
        s['frozen']=None
        with self.assertRaises(Exception):c.remaining(s)

    def test_limit_repair(self):
        s=self.state
        for n in range(3):
            self.assertTrue(c.next_step(s,'a'))
            s['rounds'].append(dict(id='a',technical=False))
        self.assertFalse(c.next_step(s,'a'))
        self.assertTrue(c.next_step(s,'b'))
        s['rounds'].append(dict(id='b',technical=True))
        self.assertFalse(c.next_step(s,'b'))

    def test_sandbox_boundary(self):
        for code in ('','function inspect(input){return fetch(input)}','function inspect(input){return eval(input)}'):
            self.assertFalse(c.run_checks(None,code,[({},1)])['ok'])

    def test_inputs(self):
        view=c.simulation()
        self.assertEqual(sum(r['failures'] for r in view['checks']),0)
        self.assertEqual(view['manual'],60)
        for role in c.ROLLEN:
            data,model,cap=c.package(role,'Feste Anweisung')
            self.assertFalse(json.loads(data)['store'])
            self.assertLess(c.price(model,len(data)+3000,cap),100000)

    def test_objection_and_repair(self):
        view=c.simulation()
        calls=[]
        s=self.state
        def ask(state,folder,role,task):
            calls.append(role)
            ans=dict.fromkeys(c.FIELDS,'Offen')
            if role=='Kritiker' and folder.name.endswith('-1'):ans['gegenfall']='EINWAND Beispiel'
            if role=='Entwickler':
                ans='function inspect(input){return "invalid"}'
                c.dump(folder/'Entwickler.json',dict(answer=ans))
                if folder.name.endswith('-2'):self.assertIn('EINWAND Beispiel',task)
            return ans
        with tempfile.TemporaryDirectory() as loc, patch.object(c,'DIR',Path(loc)),patch.object(c,'save'),patch.object(c,'collect',side_effect=ask),patch.object(c,'cases',return_value=[({},1)]*202),patch.object(c,'run_checks',return_value=dict(ok=True,passed=202,total=202,repeat=202)):
            self.assertFalse(c.iteration(s,'uebernahme',[],view,''))
            self.assertTrue(c.iteration(s,'uebernahme',[],view,''))
            self.assertEqual(calls,c.ROLLEN*2)
            self.assertEqual(s['rounds'][0]['nonce'],s['rounds'][1]['nonce'])
            self.assertTrue(s['rounds'][0]['objections'])
            self.assertFalse(c.next_step(s,'uebernahme'))

    def test_normal_object_checks(self):
        sample='function inspect(input){return Object.getPrototypeOf(input)===Object.prototype && Object.prototype.hasOwnProperty.call(input,"a")}'
        with patch.object(c.sandbox,'verify',side_effect=lambda *a:dict(ok=True,total=1,passed=1)) as verify:
            self.assertTrue(c.run_checks('contained',sample,[({'a':True},True)])['ok'])
            self.assertEqual(verify.call_count,2)
            self.assertFalse(c.run_checks('contained','function inspect(input){Object.prototype.test=5}',[({},1)])['ok'])
            self.assertEqual(verify.call_count,2)

    def test_empty_counterexamples(self):
        for examples in ([],None):
            s=self.state.copy()
            s['rounds']=[]
            with tempfile.TemporaryDirectory() as loc, patch.object(c,'DIR',Path(loc)),patch.object(c,'save'):
                answers={k:dict.fromkeys(c.FIELDS,'offen') for k in c.ROLLEN}
                answers['Entwickler']='function inspect(input){return "invalid"}'
                checks=dict(ok=True,passed=1424,total=1424,repeat=1424,examples=examples)
                self.assertTrue(c.finish(s,'fundus','fundus-1','abc',answers,checks))
                self.assertIsNone(s['rounds'][0]['example'])
                with self.assertRaises(Exception):
                    c.finish(s,'fundus','fundus-1','abc',answers,checks)

    def test_priority_and_bounds(self):
        s=self.state
        s['rounds']=[dict(id=k,technical=False) for k in list(c.MODULE)[:5] for _ in range(3 if k!='fundus' else 2)]
        order=[]
        for m in c.schedule(s,'labor'):
            order.append(m)
            s['rounds'].append(dict(id=m,technical=m=='niveau'))
        self.assertEqual(order[:7],list(c.MODULE)[5:])
        self.assertEqual(order.count('fundus'),1)
        self.assertEqual(order.count('niveau'),1)
        self.assertEqual(max(order.count(m) for m in order),3)

    def test_unknown_head_no_recovery(self):
        with patch.object(c,'collect') as provider:
            with self.assertRaises(Exception):
                c.recover(self.state,'unknown',[],None)
            provider.assert_not_called()
