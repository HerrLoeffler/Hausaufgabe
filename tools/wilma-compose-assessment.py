import pathlib,subprocess,zipfile,hashlib,json,sys
root=pathlib.Path(sys.argv[1]).resolve();source=pathlib.Path(sys.argv[2]).resolve();d=root/'gradecrew-staging-2026'
files=['index.js','lib/secure-lifecycle.js','lib/secure-submit.js','lib/teacher-answer-decoder.js']
patch=subprocess.check_output(['git','diff','6c094856','HEAD','--',*[f'assessment-functions/{n}'for n in files]],cwd=source).replace(b'a/assessment-functions/',b'a/').replace(b'b/assessment-functions/',b'b/')
p=d/'assessment-owned.patch';p.write_bytes(patch)
wrapper=(source/'assessment-functions/lib/assessment-core.js').read_text();wrapper=wrapper[wrapper.index('function gradeQuestion(key,given)'):wrapper.index('\nfunction gradeSubmission')]
for which in ['startAssessmentAttempt','submitAssessmentAttempt','visual255StartAssessmentAttempt','remy26StartAssessmentAttempt','sequence28StartAssessmentAttempt','visual255SubmitAssessmentAttempt','remy26SubmitAssessmentAttempt','sequence28SubmitAssessmentAttempt']:
 z=zipfile.ZipFile(d/(which+'-source.zip'));data={n:z.read(n)for n in z.namelist()};out=d/(which+'-candidate');out.mkdir(exist_ok=True)
 for n,b in data.items():f=out/n;f.parent.mkdir(parents=True,exist_ok=True);f.write_bytes(b)
 subprocess.run(['git','apply','--check',str(p)],cwd=out,check=True);subprocess.run(['git','apply',str(p)],cwd=out,check=True)
 core=data['lib/assessment-core.js'].decode();assert core.count('function gradeQuestion(key, given)')==1;core=core.replace('function gradeQuestion(key, given)','function gradeQuestionRule(key, given)',1);assert core.startswith('"use strict";');core=core.replace('"use strict";','"use strict";\nconst {hasFreeText}=require(\'./teacher-review-snapshot\');',1)
 pos=core.index('\nfunction gradeSubmission');core=core[:pos]+'\n'+wrapper+'\n'+core[pos:]
 (out/'lib/assessment-core.js').write_text(core);(out/'lib/teacher-review-snapshot.js').write_bytes((source/'assessment-functions/lib/teacher-review-snapshot.js').read_bytes())
 allowed=set(files+['lib/assessment-core.js','lib/teacher-review-snapshot.js']);changed=[n for n in allowed if n not in data or (out/n).read_bytes()!=data[n]]
 assert all((out/n).read_bytes()==b for n,b in data.items() if n not in allowed)
 proof={'function':which,'sourceCommit':subprocess.check_output(['git','rev-parse','HEAD'],cwd=source,text=True).strip(),'changed':changed,'preservedEntries':len(data)-len([n for n in changed if n in data]),'sourceHash':hashlib.sha256((d/(which+'-source.zip')).read_bytes()).hexdigest()};(out/'composition-proof.json').write_text(json.dumps(proof,indent=2));print(json.dumps(proof))
