"""Run old worker fixtures in disposable copies with the imports missing from their vm scope.
No deployed files or assertions are modified. Test account billing runs in the unmetered fixture only.
"""
import os, tempfile, shutil, subprocess as sp, zipfile
from pathlib import Path
R=Path(os.environ['ROOT'])
B=R/'artifacts/oskar-20261214'
T=Path(tempfile.mkdtemp(dir=B,prefix='regression-'))
fixture='docs/evidence/interactive-staging-repair-20261026/generation-20-tasks.json'
(T/fixture).parent.mkdir(parents=True)
(T/fixture).write_bytes(sp.check_output(['git','show','2f8355c0:'+fixture]))
more=fixture.replace('generation-20','generation-40')
(T/more).write_bytes(sp.check_output(['git','show','2f8355c0:'+more]))
ctx="""freeDreisatzRequested:require('../lib/free-dreisatz-candidate.cjs').requested,
 freeDreisatzCandidate:require('../lib/free-dreisatz-candidate.cjs').candidate,
 teachingIntent:require('../lib/teaching-intent'), DigitizationError:require('../lib/old-test-digitization').DigitizationError,
 billingRuntime:{prepareJobReservation:async()=>null, enabledFor:async()=>false,reserveGeneration:async()=>false,releaseGeneration:async()=>{}},
 """
for name in ['baseline','worker']:
 w=T/name
 with zipfile.ZipFile(R/'artifacts/remy-free-dreisatz-threshold-20261214/release/processAiTestJob.zip') as z:z.extractall(w)
 if name=='worker':shutil.copytree(B/'atlas/studio/admin/build/overlay/worker',w,dirs_exist_ok=True)
 for file in ['automatic-recipe-flow','feedback-learning-flow','generation-flow','generation-pool-flow','variant-job-flow']:
  f=w/'test'/(file+'.test.js')
  src=f.read_text()
  assert 'vm.createContext({' in src
  f.write_text(src.replace('vm.createContext({','vm.createContext({'+ctx))
 with (B/(name+'.adjusted.log')).open('wb') as out:
  proc=sp.run(['node','--test',*sorted(str(f.relative_to(w)) for f in (w/'test').glob('*.test.js'))],cwd=w,stdout=out,stderr=sp.STDOUT)
 print(name,proc.returncode,T)
 if proc.returncode:raise SystemExit(proc.returncode)
