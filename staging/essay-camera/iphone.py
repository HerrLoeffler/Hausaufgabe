"""Apply only to verified student sources and the common camera module."""
from pathlib import Path
import hashlib,sys
src,out=map(Path,sys.argv[1:3])
def sha(s):return hashlib.sha256(s.encode()).hexdigest()
def emit(name,data):
    f=out/name
    f.parent.mkdir(parents=True,exist_ok=True)
    with f.open('x') as stream:stream.write(data)
    print(name,sha(data))
def replace(s,a,b):
    if s.count(a)!=1:raise ValueError(a)
    return s.replace(a,b)
camera=(src/'scan/essay-camera.mjs').read_text()
assert sha(camera)=='0fc7770a83c22307bbfcb9a268f323af92e92efab42dd22a3bf258483195243d'
camera=replace(camera,'scanPage({number,previous,signal})','scanPage({number,previous,signal,practice=false})')
camera=replace(camera,"element('small','Nur Testblätter", "element('small',practice?'Nur Vorschau auf diesem Gerät · kein Upload':'Nur Testblätter")
camera=camera.replace("control('Seite speichern',","control(practice?'In die Vorschau':'Seite speichern',").replace("control('Speichern & nächste Seite',","control(practice?'Vorschau & nächste Seite':'Speichern & nächste Seite',")
emit('scan/essay-camera.mjs',camera)
emit('scan/phone-entry.mjs',Path('phone-entry.mjs').read_text())
for path in ('secure-student.js','wilma/secure-student.js'):
    if not (src/path).exists():continue
    s=(src/path).read_text()
    assert sha(s) in ('18cf9d2210559b3701337cf75005c2ab4a68d1205c25860cfce7015a4cdaada9','4513d9c0d00fde3693dbecb19bf63a6c6594b14c6f5a490d19e19c094c9286ed','09a313093ea8ad5635442e1e4f60bec299fa9db5de619d0f5446abc63e31bff4')
    wave='studentScanHost.mount(section,question,input' in s
    initial="void studentScanHost.mount(section,question,input,data=>api.scanEvidence(quizId,question.id,data));" if wave else "void import('/scan/scan-ui.mjs').then(({mountScan}) => mountScan(section, {answer:input, call:data=>api.scanEvidence(quizId,question.id,data)}));"
    render="""const scanArea = document.createElement('div');
      scanArea.className='essayScanArea';
      scanArea.style.cssText='min-width:0;width:100%;scroll-margin-top:160px';
      section.insertBefore(scanArea,input);
      input.setAttribute('autocorrect','off');
      input.setAttribute('autocapitalize','off');
      input.spellcheck=false;
      const failure=()=>{scanArea.textContent='Der Scanner konnte nicht geladen werden. Du kannst im Textfeld schreiben.';};
      if(quizId.toUpperCase()==='2E5GZ6V3'){
        // Camera-only test. No server photo calls, even if a different device opens it.
        void Promise.all([import('/scan/phone-entry.mjs'),import('/scan/essay-camera.mjs')])
          .then(([{mountPractice},{scanPage}])=>{if(scanArea.isConnected)mountPractice(scanArea,input,scanPage);}).catch(failure);
      }else{
        const send=data=>api.scanEvidence(quizId,question.id,data);
        const request=async data=>(await import('/scan/phone-entry.mjs')).scanRequest(send,data);
        MOUNT_WIDGET
      }"""
    mount="void studentScanHost.mount(scanArea,question,input,request);" if wave else """void import('/scan/scan-ui.mjs').then(({mountScan})=>{
          if(scanArea.isConnected)mountScan(scanArea,{answer:input,call:request});
        }).catch(failure);"""
    s=replace(s,initial,render.replace('MOUNT_WIDGET',mount))
    # File pickers and transcript textareas now precede the actual answer.
    assert s.count('section.querySelector("textarea,input,select")')==2
    s=s.replace('section.querySelector("textarea,input,select")','(section.querySelector("textarea.secureEssayInput") || section.querySelector("textarea,input,select"))')
    if 'mountMathAnswerTools(section)' in s:
        s=replace(s,'if (["text", "number", "gapfill"].includes(question.type)) mountMathAnswerTools(section);','if (["text", "number", "gapfill"].includes(question.type) && !(question.answerFormat === "essay" && !/mathe|mathematics/i.test(currentQuiz?.subject || ""))) mountMathAnswerTools(section);')
    emit(path,s)
