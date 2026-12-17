"""Build the two private, source-bound overlays for the isolated Staging trial."""
from pathlib import Path
import sys,hashlib,re,json
sha=lambda b:hashlib.sha256(b).hexdigest()
def swap(t,a,b):
    if t.count(a)!=1:raise RuntimeError('Source changed: '+a[:32])
    return t.replace(a,b)
def build(base,ocr,out,code):
    assert re.fullmatch('[A-Z0-9]{8}',code)
    trial=swap(Path('essay-trial.cjs').read_text(),'TRIAL_DIGEST',sha(code.encode()))
    a=base/'lib/scan-service.js'
    b=ocr/'scan-recognition.js'
    js=a.read_text()
    assert "access.allowed(" in js and 'state:isPilotQuiz(quizId,projectId)' in js
    js=swap(js,"'use strict';","'use strict';\nconst trial=require('./essay-trial.cjs');")
    js=swap(js,"state:isPilotQuiz(quizId,projectId)?","state:(isPilotQuiz(quizId,projectId)||trial.trial(quizId,projectId)&&!c.sourceDocument&&!paperAction)?")
    js=swap(js,'    if (!isRecognitionSample(page))',"""    if(trial.trial(quizId,projectId)){
      if(!page||page.attemptId!==attemptId||page.questionId!==questionId||page.quizId!==quizId||page.captureId!==id) fail('permission-denied','Seite nicht verfügbar.');
      if(['ocrRequested','recognizing','recognized'].includes(page.state))return {accepted:true};
      const {grant,revision}=await trial.authorize({tx,db,page,phase:'request'});
      tx.update(ref,{state:'ocrRequested',consent:{version:1,scope:'this_page_only',at:timestamp(),synthetic:true,original:page.original.sha256,derivative:page.correctedHash,revision,sourceHash:grant.sourceHash}});
      return {accepted:true};
    }
    if (!isRecognitionSample(page))""")
    rec=swap(b.read_text(),"'use strict';","'use strict';\nconst trial=require('./lib/essay-trial.cjs');")
    rec=swap(rec,"if (!isPilotQuiz(page.quizId)) return;","const extra=trial.trial(page.quizId);if(!extra&&!isPilotQuiz(page.quizId))return;")
    rec=swap(rec,'if(prepare){',"""if(prepare){
    if(extra)await db.runTransaction(tx=>trial.authorize({db,tx,page,phase:'prepare'}));""")
    rec=swap(rec,"let state=isRecognitionSample(page)?","let state=(extra||isRecognitionSample(page))?")
    rec=swap(rec,"if(!isRecognitionSample(page)||","if((!extra&&!isRecognitionSample(page))||")
    start=rec.index("      if((count.data()?.started")
    end=rec.index("      const next=budget.reserveBalance",start)
    rec=rec[:start]+"""      if(extra){
        await trial.authorize({db,tx,page,phase:'reserve'});
        const nextCount=trial.charge(count.data(),page,reservation);
        if(!nextCount){tx.update(ref,{state:'ocrLimit'});return false;}
        tx.set(cap,nextCount);
      }else{
"""+rec[start:end]+"      }\n"+rec[end:]
    rec=swap(rec,"const result=await transcribe(corrected);","""if(extra)await db.runTransaction(tx=>trial.authorize({db,tx,page,phase:'send'}));
    const result=await transcribe(corrected,extra);""")
    rec=swap(rec,"async function transcribe(bytes){","async function transcribe(bytes,extra){")
    rec=swap(rec,"content:'Schreibe die Handschrift", """content:(extra?'Lass Überschriften auf einer eigenen Zeile. Gib für sichtbare Absatzabstände je eine leere Zeile aus. Korrigiere weder Schreibweise noch Satzzeichen. Ergänze keine fehlenden Wörter. Ignoriere Durchgestrichenes. ':'')+'Schreibe die Handschrift""")
    rec=swap(rec,"return;tx.update(ref,{state:'recognized'","return;if(extra)await trial.authorize({db,tx,page,phase:'finish'});tx.update(ref,{state:'recognized'")
    # A redelivery never gets to move a different worker's live reservation.
    rec=swap(rec,"[after,'recognizing'].includes(current.state)","(current.state===after||reserved&&current.state==='recognizing')")
    out.mkdir(parents=True,exist_ok=False)
    A=out/'scanEvidenceAction';B=out/'recognizeScanPage'
    for d in (A,B):
        (d/'lib').mkdir(parents=True)
        (d/'lib/essay-trial.cjs').write_text(trial)
    (A/'lib/scan-service.js').write_text(js)
    (B/'scan-recognition.js').write_text(rec)
    for name in ['assessment-run-id','teacher-review-snapshot','scan-window-legacy','classroom-round','scan-access']:
        k='lib/'+name+'.js'
        assert not (ocr/k).exists()
        (B/k).write_bytes((base/k).read_bytes())
    print(json.dumps({str(p.relative_to(out)):sha(p.read_bytes()) for p in out.rglob('*') if p.is_file()},indent=2))
if __name__=='__main__':build(*map(Path,sys.argv[1:4]),sys.argv[4])
