import json, tempfile, unittest, os
from pathlib import Path
from unittest.mock import patch
import konto, serie, rollen, probe, spiel, test_probe, ansicht

def minimal():
    return dict(task='OSKAR-0b9f576c',prior=83788,limit=30000000,pending=None,receipts=[],active=None,focusCount=0,
      focusRun=1234,focus='Versuch',experience=[],dismissed=[],revisions=[],phase='Probe',status='Test')

class Test(unittest.TestCase):
    def test_limit(self):
        s=minimal()
        self.assertEqual(konto.price(konto.STRONG,10000,5000),100000)
        self.assertEqual(konto.price(konto.money.MODEL,10000,1000),12000)
        body=rollen.build('Entwickler',{'ziel':'Test'})[-1]
        k=konto.reserve(s,'a',body,konto.STRONG,12000)
        self.assertEqual(konto.free(s),0)
        with self.assertRaises(konto.Integrity):konto.reserve(s,'a',body,konto.STRONG,12000)
        r=dict(id='b',model=konto.STRONG,usage=dict(input_tokens=1024,output_tokens=12000,total_tokens=13024),status='incomplete')
        konto.settle(s,r)
        self.assertIsNone(s['pending'])
        self.assertEqual(konto.used(s),83788+182560)
        with self.assertRaises(konto.Integrity):konto.reserve(s,'new',body,konto.STRONG,12000)
        with patch.object(konto,'CEILING',konto.used(s)+10000):
            with self.assertRaises(konto.Budget):konto.reserve(s,'new',body+b'x',konto.STRONG,12000)
        s['receipts'][0]['usd']=0
        with self.assertRaises(konto.Integrity):konto.used(s)
    def test_missing_receipt(self):
        s=minimal()
        with patch.object(konto,'save') as save,patch.object(konto.money,'request',side_effect=TimeoutError) as send:
            with self.assertRaises(TimeoutError):konto.answer(s,konto.DIR/'x',konto.STRONG,3200,b'{}')
            self.assertTrue(s['pending'])
            self.assertEqual(send.call_count,1)
        with patch.object(konto,'save',side_effect=RuntimeError),patch.object(konto.money,'request') as send:
            with self.assertRaises(RuntimeError):konto.answer(minimal(),konto.DIR/'x',konto.STRONG,3200,b'{}')
            send.assert_not_called()
    def test_contract(self):
        for role in rollen.ROLES:
            model,limit,body=rollen.build(role,{'test':1})
            self.assertLess(len(body),87000)
            self.assertNotIn('tools',json.loads(body))
            if role in ('Testschüler','Fachprognose'):
                self.assertNotIn('op===',body.decode())
                self.assertNotIn('AUFTRAG',body.decode())
            else:
                self.assertIn('Lernziel',body.decode())
    def test_accounting_recovery(self):
        with tempfile.TemporaryDirectory() as td:
            p=Path(td)
            state=minimal()
            def resp(a,b,c):
                if len(state['receipts'])==0:
                    return dict(id='failed',model=konto.STRONG,usage=dict(input_tokens=123,output_tokens=12000,total_tokens=12123),status='incomplete')
                return dict(id='shorter',model=konto.STRONG,usage=dict(input_tokens=3000,output_tokens=500,total_tokens=3500),
                  status='completed',output=[dict(type='message',content=[dict(type='output_text',text=json.dumps(dict(aenderung='test',regel='x',fehlerfall='y',transfer='z',code='example')))])])
            with patch.object(konto,'DIR',p),patch.object(konto,'save'),patch.object(konto.money,'request',side_effect=resp):
                self.assertEqual(rollen.ask(state,p,'Entwickler',{'ziel':'Test'})['code'],'example')
                self.assertEqual(len(state['receipts']),2)
                self.assertFalse(state['pending'])
    def test_loop(self):
        with tempfile.TemporaryDirectory() as td:
            p=Path(td); s=minimal()
            roles=[]
            def mock(s,folder,role,material,suffix=''):
                roles.append(role)
                if role=='Testschüler':
                    self.assertNotIn('seed',str(material))
                    self.assertEqual(set(material),{'perspektive','sicht','bisher'})
                if role=='Didaktik':
                    self.assertNotIn('Kritiker',material)
                if role=='Kritiker':self.assertNotIn('Didaktik',material)
                if role=='Entwickler' and s['active']['turn']>1:
                    self.assertTrue(material['bisherigerCode'])
                    self.assertTrue(material['letzteGegenfaelle'])
                result={k:'Test' for k in rollen.ROLES[role][1]['properties']}
                result.update(aktion=0,geraten=False,punkte='1',code=test_probe.SMOKE,behalten=True,
                  urteil='widerspruch',ursache='fachlogik')
                return result
            with patch.object(serie,'DIR',p),patch.object(serie,'source',return_value={}),patch.object(serie,'save'),patch.object(serie,'ask',mock),patch.object(rollen,'ask',mock),patch.object(probe,'_batch',test_probe.fake):
                serie.new_model(s)
                for _ in range(3):serie.revision(s,'fake')
                self.assertEqual(s['focusCount'],1)
                self.assertTrue(s['active'] is None or s['active']['turn']==3)
                self.assertEqual(len(s['revisions']),3)
                self.assertTrue(all(not v['approved'] for v in s['revisions']))
                self.assertFalse(any(v['decision']=='Prüfkandidat' for v in s['revisions']))
                self.assertIn('Fachprognose',roles)
                self.assertLess(roles.index('Fachprognose'),roles.index('Didaktik'))
                self.assertTrue((p/'M01-V01/Ausprobieren.html').is_file())
                self.assertIn('M01-V03',ansicht.render(s))
    def test_old_ledger(self):
        file=Path(os.environ.get('OSKAR_LEDGER','previous/laborbericht/konto.json'))
        if not file.exists():self.skipTest('No prior ledger')
        s=json.loads(file.read_text())
        self.assertEqual(konto.used(s),269659)
        self.assertEqual(len(s['receipts']),36)
        self.assertIsNone(s['pending'])
        self.assertEqual(s['receipts'][-1]['status'],'incomplete')
if __name__=='__main__':unittest.main()
