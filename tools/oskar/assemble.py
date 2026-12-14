"""Assemble minimal, pinned overlays without editing either parallel checkout."""
from pathlib import Path
import hashlib, json, os, subprocess as sp, zipfile, io, sys
if not __debug__: raise RuntimeError("Run without -O")
P=Path(__file__).resolve().parent
R=Path(os.environ['ROOT']).resolve()
OUT=R/'artifacts/oskar-20261214'
BASE=R/'work/modellstudio-admin-20261214'
SOURCE='b3adf74c0a2c31837e95eb644322c0ff49dff6f5'
W=R/'artifacts/remy-free-dreisatz-threshold-20261214/release/processAiTestJob.zip'
A=OUT/'atlas/studio/admin'
lab=R/'artifacts/staging-parity-20261209/lab-operation-20261214'
H=lambda data:hashlib.sha256(data).hexdigest()
def save(f,data):
 f.parent.mkdir(parents=True,exist_ok=True)
 f.write_bytes(data if isinstance(data,bytes) else data.encode())
def edit(f,old,new,n=1):
 t=f.read_text()
 if t.count(old)!=n:raise RuntimeError(f'{f.name} anchor {old[:80]} found {t.count(old)} times')
 save(f,t.replace(old,new))
def git(*args):return sp.check_output(['git','-C',str(BASE),*args])
assert H(W.read_bytes())=='d8c0d0b1442d3c614592436ba3e64ef17991b666f52712d1a8e118bd6a2c4196'
src=git('archive','--format=zip',SOURCE,'atlas/studio')
with zipfile.ZipFile(io.BytesIO(src)) as z:z.extractall(OUT)
edit(A/'assemble.py',"P.parents[4]/'artifacts/staging-parity-20261209/lab-operation-20261214'",'Path('+repr(str(lab))+')')
if (A/'build').exists():
 import tempfile
 (A/'build').rename(Path(tempfile.mkdtemp(dir=OUT,prefix='previous-'))/'build')
def run(*a):sp.run(a,cwd=A,check=True,stdout=sp.DEVNULL)
run(sys.executable,'assemble.py')
B=A/'build'
pristine=json.loads((R/'artifacts/kreativlabor-entdecken-20261214/manifest.json').read_text())
assert json.loads((B/'manifest.json').read_text())==pristine
svc=A/'studio-service.cjs'
support=['evidence.cjs','research.cjs','service.cjs','night.cjs','prototype.cjs','literature.cjs']
edit(svc,"const now=","const Oskar=require('./service.cjs');\nconst now=")
edit(svc,"['./studio-core.cjs'",str(['./'+s for s in support])[:-1]+",'./studio-core.cjs'")
edit(svc,"const discovery=['generateTen','learnTen']","const discovery=['generateTen','learnTen','investigate']")
for f in (svc,A/'mount.js'):
 edit(f,"'generateTen','learnTen','pupilSave'","'morning','confirmFit','release','revise','withdraw','investigate','generateTen','learnTen','pupilSave'")
edit(svc,'amount,previous:state.sources','amount,previous:state.sources,lookup:journal.lookup')
edit(svc,'else sources=await refresh(previous,get);',"else sources=await require('./literature.cjs').update(refresh,result.lookup,previous,get);")
edit(svc,"  if(d.op==='state')","  const journal=await Oskar.open({tx,db,base,binding,owner,G:GC,state,admin,at:now()});\n  if(d.op==='state')")
edit(svc,'data:view(state,role,c,owner,uid)','data:journal.enrich(view(state,role,c,owner,uid))',3)
edit(svc,"  if(discovery||d.op==='remy'", """  if(Oskar.manual.includes(d.op)){
   try{journal.local(d)}catch(e){throw new HttpsError('failed-precondition',e.message)}
   tx.create(history,{...event,status:'done',key:d.key||null,confirmed:true});
   save(tx,ref,state,owner);return {data:journal.enrich(view(state,role,c,owner,uid))}
  }
  if(discovery||d.op==='remy'""")
edit(svc,"if(discovery)req=D.ask(state,d);","if(discovery){try{req=journal.before(d)}catch(e){throw new HttpsError('failed-precondition',e.message)}}")
edit(svc,"  const row=M.entry(state,","  journal.after(d);\n  const row=M.entry(state,")
edit(svc,"  let status='done'", """  const journal=await Oskar.open({tx,db,base:ref.path,binding,owner,G:GC,state,admin:validAdmin,at:now()});
  let status='done'""")
edit(svc,'if(discovery)D.accept(state,d,parseStructuredResponse(response),receipt);','if(discovery)journal.accept(d,parseStructuredResponse(response),receipt,req);')
edit(svc,"  delete state.pending;", "  if(discovery)journal.finish(d,status,receipt);\n  delete state.pending;")
edit(svc,"return validAdmin?view(state,'admin',c,owner,uid)","return validAdmin?journal.enrich(view(state,'admin',c,owner,uid))")
edit(svc,"record:JSON.stringify(discovery?state.discovery", "record:JSON.stringify(d.op==='investigate'?journal.enrich({state:{}}).state.oskar.studies[0]||null:discovery?state.discovery")
edit(A/'sources.cjs',"const feeds=[","""const feeds=[
 ['WWC Algebra','https://ies.ed.gov/ncee/wwc/practiceguide/20',{'intentionally choose from alternative algebraic strategies':'Algebra · verschiedene Lösungswege bewusst auswählen'}],""")
edit(A/'tests.cjs','a.equal(urls.length,9)','a.equal(urls.length,11)')
edit(A/'tests.cjs',"b.state.sources[1].state","b.state.sources[2].state")
edit(A/'tests.cjs','again[0]','again[1]',2)
edit(A/'panel.js','neun freigegebene','zehn freigegebene')
edit(A/'panel.js','neu abrufen. Er erkennt','neu abrufen und über Crossref nach Fachartikeln suchen. Literaturtitel sind Suchhinweise und keine Wirksamkeitsbelege. Der Dienst erkennt')
edit(A/'panel.js'," if(!admin()&&data.pupil)", " if(!admin()&&data.pupil)")
edit(A/'mount.js',"Kreativlabor öffnen","Oskars Kreativlabor öffnen")
edit(A/'mount.js',"frame.title='GradeCrew Modellatelier'","frame.title=view.role==='admin'?'Oskars Kreativlabor':'Aufgabe testen'")
edit(A/'mount.js','height:40px','height:44px')
edit(A/'mount.js','100% - 40px','100% - 44px')
edit(A/'mount.js',"location.hash==='#kreativ'","['#kreativ','#oskar'].includes(location.hash)",2)
# Draw unseen cases before reservation and grade exactly the same cases after the reply.
edit(A/'discovery.js',"""function blind(d){
 return [d.batch[0],d.batch.at(-1)].map(({plan,i})=>C.sample(plan,i))
}""",(P/'holdout.js').read_text())
edit(A/'discovery.js','tactic:choice(tactics),use:str',"tactic:choice(tactics),followUp:choice(['Keine',...tactics]),use:str")
edit(A/'discovery.js','Leite eine allgemeine Methode aus dem Lehrerurteil und den Testbefunden ab.',"Leite die Methode nur aus den sichtbaren Anforderungen und Befunden ab. followUp ist Keine, außer eine zweite, andere Denkhandlung folgt nachweisbar auf die erste. Begründe den Übergang in use und prüfe genau diese Folge in transfer.")
edit(A/'discovery.js',' const lesson={structure:ruleKey(p),kind:p.kind,tactic:x.tactic,',""" const second=x.followUp??'Keine';
 check(second==='Keine'||tactics.includes(second)&&second!==x.tactic,'Unbekannte oder doppelte Denkhandlung.');
 const tactic=second==='Keine'?x.tactic:x.tactic+' → '+second;
 const lesson={structure:ruleKey(p),kind:p.kind,tactic,""")
edit(A/'discovery.js',"remember(db,p,ok,ok?x.tactic:", "remember(db,p,ok,ok?tactic:")
edit(A/'discovery-ui.js','Emmi löst zwei Stichproben unabhängig','Emmi löst zwei neue Fälle außerhalb der Serie')
edit(A/'discovery-ui.js','Eine zweite KI löst zwei Fälle ohne Lösungsschlüssel.', 'Emmi erhält zwei neue Fälle ohne Lösungsschlüssel.')
edit(svc,'cost,requestHash:ev.requestHash};',"""cost,requestHash:ev.requestHash,responseHash:Oskar.responseHash(response)};""")
edit(A/'discovery.js',"G.discovery={fit","G.discovery={retire,fit")
edit(A/'discovery-ui.js',"const stamp=d.origin==='Remy'?", "const stamp=d.origin==='Nacht'?'Oskar · Morgenauswahl':d.origin==='Remy'?")
edit(A/'discovery.js',"const votes=['Zu einfach','Zu ähnlich','Unklar','Fachfehler']","const votes=['Zu einfach','Zu ähnlich','Unklar','Fachfehler','Lösung sichtbar','Bedienung']")
edit(A/'discovery.js',"db.sources.flatMap(x=>x.","db.sources.filter(s=>s.state==='current').flatMap(x=>x.",3)
edit(A/'discovery.js',"check(m.brief?.trim()||unique", "check(unique(plans.map(p=>p.lens)).length>=2,'Zu ähnliche Denkaufträge.');\n  check(m.brief?.trim()||unique")
edit(A/'discovery-ui.js',"const wrap=box(host,'ds');","const wrap=box(host,'ds');\n  oskarBar(wrap,active,d);")
edit(A/'discovery-ui.js',"const r=d.report;","const r=d.report;\n   if(r?.ok)oskarConfirm(side,d);")
edit(A/'discovery-ui.js','Für kommende Aufgaben übernommen','Gegenprobe bestanden')
edit(A/'tests.cjs','Für kommende Aufgaben übernommen','Gegenprobe bestanden')
edit(A/'discovery-ui.js','Nur bei bestandener Prüfung übernimmt Remy die Methode.','Das Ergebnis gilt zuerst nur im Labor.')
edit(A/'discovery-ui.js','Was Remy mitnimmt · ','Im Labor · ')
edit(A/'discovery-ui.js',' bestätigte Methoden',' gegengeprüfte Vorschläge')
edit(A/'discovery-ui.js',"'übernommen'","'gegengeprüft'")
edit(A/'panel.js',"mode==='Entdecken'||mode==='Kreativauftrag'?'Kreativlabor':'Modellatelier'","!admin()?'Aufgabe testen':mode==='Fundus'?'Methoden und Bausteine':mode==='Entdecken'||mode==='Kreativauftrag'?'Oskars Kreativlabor':'Modellatelier'")
edit(A/'panel.js'," if(admin()&&mode==='Entdecken')"," if(admin()&&mode==='Fundus')return oskarBoard(main);\n if(admin()&&mode==='Entdecken')")
edit(A/'panel.js',"if(op==='generateTen'&&", "if(op==='investigate'&&data.oskar?.last?.status!=='done')throw Error('Keine gültige Hypothese. Versuch abgerechnet.');\n  if(op==='generateTen'&&")
edit(A/'panel.js',"statusLine=op==='refresh'?", "statusLine=({release:'Freigabe für passende Remy-Entwürfe gespeichert.',withdraw:'Die Methode ist zurückgezogen.',revise:'Neue Fassung. Frühere Belege bleiben archiviert.',confirmFit:'Einsatz bestätigt. Oskar hat die Stufen aktualisiert.',investigate:'Neue Hypothese gespeichert.'})[op]||(op==='refresh'?")
edit(A/'panel.js',"Export ist bereit.':'';","Export ist bereit.':'');")
edit(A/'panel.js'," if(admin()&&mode==='Fundus')"," if(admin()&&mode==='Morgenauswahl')return oskarMorning(main);\n if(admin()&&mode==='Fundus')")
planner=(P/'planner.cjs').read_text().split('module.exports=oskarPlanner;')[0]
edit(A/'panel.js',"// Nested", planner+'\n'+(P/'ui.js').read_text()+'\n// Nested')
save(A/'discovery.css',(A/'discovery.css').read_text()+'\n'+(P/'ui.css').read_text())
run(sys.executable,'assemble.py')
overlay=B/'overlay'
for folder in [overlay/'service',B/'test-source']:
 server=folder/'tools/remy-mehrfeld30/server.cjs'
 save(server,server.read_text()+'\n'+(P/'scheduler.cjs').read_text())
for name in support:
 for root in [overlay/'service',B/'test-source']:
  save(root/'tools/remy-mehrfeld30/training'/name,(P/name).read_bytes())
binding=sp.check_output(['node','-p',"require('./build/test-source/tools/remy-mehrfeld30/training/studio-service.cjs').binding"],cwd=A,text=True).strip()
assert len(binding)==64
worker=overlay/'worker'
with zipfile.ZipFile(W) as z:
 index=worker/'index.js'
 save(index,z.read('index.js'))
 for name in ['remy.cjs','evidence.cjs','planner.cjs']:
  assert 'lib/oskar/'+name not in z.namelist()
  save(worker/'lib/oskar'/name,(P/name).read_bytes())
 beforeIndex=H(index.read_bytes())
edit(index,'onProgress = async () => {}, freeDescription) {','onProgress = async () => {}, freeDescription, oskarContext) {')
edit(index,'    const plan = recipePlan.prepare(input);','    let plan = recipePlan.prepare(input);')
edit(index,'    const planGuide = recipePlan.planPrompt(plan);',"""    const laboratory={plan,guide:''};
    const oskar = oskarContext && !materials.length && !input.freeDreisatzRelation
      ? await require('./lib/oskar/remy.cjs').load(getFirestore(),uid,input,'"""+binding+"""', memory,laboratory) : null;
    plan=laboratory.plan;
    if(laboratory.probe)oskarContext.probe=laboratory.probe;
    const planGuide = recipePlan.planPrompt(plan)+laboratory.guide;
    if(oskar) {
      oskarContext.selected=oskar;
      await onProgress('feedback',12,'Methode aus dem Kreativlabor: '+oskar.name);
    }""")
edit(index,'${priorContext}${poolGuide}${originalGenerationContext}',"${priorContext}${poolGuide}${originalGenerationContext}${laboratory.guide}${batch.batchOffset===0&&oskar?oskar.guide:''}")
edit(index,'      return structuredResponse({ schema: testSchemaForRequest({ count: batch.count,',"""      const trace=batch.batchOffset===0&&oskar;
      const tracing=require('./lib/oskar/remy.cjs');
      const outputSchema=testSchemaForRequest({ count: batch.count,""")
edit(index,'allowAudio: batch.audioMode !== "none" }),','''allowAudio: batch.audioMode !== "none" });
      const generated=await structuredResponse({schema:trace?tracing.traceSchema(outputSchema,batch.count):outputSchema,''')
edit(index,'    }, {concurrency:plan.profiles.length',"""      if(trace)tracing.attachProvider(oskar,generated.usage);
      if(trace)tracing.capture(oskar,generated.data);
      return generated;
    }, {concurrency:plan.profiles.length""")
edit(index,'    const response = await generateTestForUser(uid, { ...job.input,',"""    const oskarContext=job.generationMode==='generated'&&!job.sourceQuizId?{}:null;
    const response = await generateTestForUser(uid, { ...job.input,""")
edit(index,'}, progress, profile?.settings?.defaultDescription);','}, progress, profile?.settings?.defaultDescription,oskarContext);')
edit(index,'    console.info("KI-Hintergrundauftrag fertig:"',"""    if(oskarContext?.selected||oskarContext?.probe)await require('./lib/oskar/remy.cjs').record(db,oskarContext.selected,jobId,questions,uid,quiz.code,readyPatch.qualityIssues,oskarContext.probe);
    console.info("KI-Hintergrundauftrag fertig:" """ .rstrip())
manifest={**pristine,'studio':SOURCE,'binding':binding,'workerCandidate':H(W.read_bytes()),'workerIndexBefore':beforeIndex,'changed':{str(f.relative_to(overlay)):H(f.read_bytes()) for f in sorted(overlay.rglob('*')) if f.is_file()}}
assert len(manifest['changed'])==16
for f in overlay.rglob('*'):
 if f.suffix in ['.js','.mjs','.cjs']: run('node','--check',str(f))
with zipfile.ZipFile(W) as z:
 for name in z.namelist():
  if name.startswith(('lib/','data/')) and '..' not in Path(name).parts and not name.endswith('/'):
   save(B/'original'/name,z.read(name))
save(OUT/'manifest.json',json.dumps(manifest,indent=2)+'\n')
save(OUT/'Oskar.html',(B/'studio.html').read_bytes())
print(binding)
