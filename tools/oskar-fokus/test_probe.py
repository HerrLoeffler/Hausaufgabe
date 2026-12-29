"""Synthetic sandbox adapter for controller regressions, never executes candidate code."""
import inspect
import json
from pathlib import Path
import shutil
import sys
import unittest
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).parent.resolve()))
import probe

SEEDS=[*range(20),22731,700009]

def fixture(q):
    p=q['actions']
    s=q['seed']
    a,b=s%5,(s+1)%5
    paths=dict(solution=[a,b],alternative=[b,a],partial=[a,a],wrong=[b,b])
    if q['op']=='cases':
        return paths
    score=0
    if len(p)==2 and all(type(i) is int and 0<=i<5 for i in p):
        score=2 if p in [paths['solution'],paths['alternative']] else int(p==paths['partial'])
    return dict(prompt='Was fällt dir auf?',material='Ausschnitt '+str(s)+' '+str(p),
                choices=[] if len(p)>=2 else ['A','B','C','D','E'], score=score)

def fake(image,mutation,inputs):
    result=[]
    for q in inputs:
        v=fixture(q)
        p,s=q['actions'],q['seed']
        if q['op']=='play':
            if mutation=='leak':
                v['solution']=[3]
            elif mutation=='spoiler':
                v['material']='Lösung: 4'
            elif mutation=='premature' and len(p)==1:
                v['score']=1
            elif mutation=='shortcut' and len(p)==2 and p==[0,0]:
                v['score']=2
            elif mutation=='holdout' and s==SEEDS[-1] and p==fixture(dict(q,op='cases'))['alternative']:
                v['score']=0
            elif mutation=='stale' and len(p)>2:
                v['score']=2
            elif mutation=='flat':
                v['material']='Ausschnitt '+str(s)
            elif mutation=='clone':
                v['material']='Gleich '+str(p)
        result.append(v)
    return result

# Only an interface exercise. These arbitrary labels are not a teaching model.
SMOKE="""export function run(x) {
 const p=x.actions, a=x.seed%5, b=(a+1)%5;
 if (x.op==='cases') return {solution:[a,b],alternative:[b,a],partial:[a,a],wrong:[b,b]};
 let score=0;
 if(p.length===2 && p.every(i=>Number.isInteger(i)&&i>=0&&i<5)){
   if ((p[0]===a&&p[1]===b)||(p[0]===b&&p[1]===a))score=2;
   else if(p[0]===a&&p[1]===a)score=1;
 }
 return {prompt:'Test',material:'Ausschnitt '+x.seed+' '+JSON.stringify(p),
         choices:p.length>=2?[]:['A','B','C','D','E'],score};
}"""


class ProbeTest(unittest.TestCase):
    @unittest.skipUnless(shutil.which('docker'), 'Docker only')
    def test_isolated_protocol(self):
        from sandbox import prepare
        image=prepare()
        report=probe.evaluate(image,SMOKE,SEEDS)
        self.assertTrue(report['ok'],report['defects'])
        v=probe.replay(image,SMOKE,0,[0,1])
        self.assertEqual((v['ok'],v['score'],len(v['trace'])),(True,2,3))

    def test_isolation(self):
        with patch.object(probe.subprocess,'run') as invoke:
            self.assertFalse(probe.evaluate('not-an-image','code',SEEDS)['ok'])
            invoke.assert_not_called()
        self.assertNotIn('shell=True',inspect.getsource(probe._batch))
        self.assertLessEqual(len(probe.CONTRACT),2500)

    @patch.object(probe,'_batch',fake)
    def test_report(self):
        report=probe.evaluate('','clean',SEEDS)
        self.assertTrue(report['ok'],report['defects'])
        self.assertEqual((report['passed'],report['total']),(22,22))
        self.assertEqual(report['guess']['attempts'],528)
        self.assertEqual(set(report['public'][0]),{'prompt','material','choices','seed'})
        self.assertEqual(set(report['private'][0]),{'solution','alternative','wrong','partial','seed'})
        self.assertEqual(json.loads(json.dumps(report)),report)
        self.assertFalse(probe.evaluate('','clean',[1,1])['ok'])

    @patch.object(probe,'_batch',fake)
    def test_independent_probes(self):
        for mutation in ('leak','spoiler','premature','shortcut','holdout','stale','flat','clone'):
            with self.subTest(mutation=mutation):
                report=probe.evaluate('',mutation,SEEDS)
                self.assertFalse(report['ok'])
                self.assertLess(report['passed'],22)
                self.assertTrue(report['defects'])
                if mutation in ('spoiler','leak'):
                    self.assertEqual(report['public'],[])
                if mutation=='holdout':
                    self.assertEqual(report['failedSeeds'],SEEDS[-1:])

    @patch.object(probe,'_batch',fake)
    def test_blind_replay(self):
        self.assertFalse(probe.replay('','clean',0,[])['done'])
        for p,score in [([0,1],2),([1,0],2),([0,0],1),([1,1],0)]:
            v=probe.replay('','clean',0,p)
            self.assertTrue(v['ok'] and v['done'])
            self.assertEqual(v['score'],score)
            self.assertTrue(all(set(t)=={'prompt','material','choices'} for t in v['trace']))
        for p in ([0,1,1],[9],[True],[5],[-1],'A',None):
            self.assertFalse(probe.replay('','clean',0,p)['ok'])
        self.assertEqual(probe.replay('','leak',0,[])['trace'],[])

    def test_sandbox_failure(self):
        with patch.object(probe,'_batch',side_effect=ValueError):
            self.assertFalse(probe.evaluate('','invalid',SEEDS)['ok'])
            self.assertFalse(probe.replay('','invalid',0,[0])['ok'])

if __name__=='__main__':
    unittest.main()
