"""OSKAR-0b9f576c. Reproducible private delta on 00056-pof. No writes or external calls."""
from pathlib import Path
from zipfile import ZipFile
from io import BytesIO
from hashlib import sha256
import json

HERE=Path(__file__).resolve().parent
LAB=HERE.parent
ROOT='legacy/tools/remy-mehrfeld30/hybrid/'
TEAM=ROOT+'oskar-team/'
ARCHIVE='f6bd02c2ee39699be0c634d5281baf2c236a8e657f4aec2d659387facfcb87c9'
WEB='169bdb0add67143189257dc1b08fb2fbd58c4a6840ae1c3d8c08979f8bd75ac4'
MISSION='OSKAR-0b9f576c-v2'
def require(ok):
    if not ok:
        raise ValueError('Unbestätigte Grundlage für den Teamauftrag')
def digest(data):
    return sha256(data).hexdigest()
def replace(s,before,after):
    require(s.count(before)==1)
    return s.replace(before,after)
def between(s,left,right,content):
    require(s.count(left)==1 and s.count(right)==1)
    a,b=s.index(left),s.index(right)
    require(a<b)
    return s[:a]+content+s[b:]
def source(archive,name):
    require(digest(archive)==ARCHIVE)
    with ZipFile(BytesIO(archive)) as z:
        return z.read(name).decode()
def changes(archive_bytes):
    cloud=ROOT+'cloud.cjs'
    code=source(archive_bytes,cloud)
    x="   return require('./oskar-team/discover.cjs').handle(d,{db,owner,uid,ledger:L,secret});"
    code=replace(code,x,"""   if(d.mission!==undefined){
    check(d.mission==='OSKAR-0b9f576c-v2');
    return require('./oskar-team/auftrag-dienst.cjs').handle(d,{db,owner,uid,ledger:L,secret});
   }
"""+x)
    code=replace(code,"  if(['oskarDiscoverStatus',", "  if((op==='oskarDiscoverExperiment'&&d.mission==='OSKAR-0b9f576c-v2')||['oskarDiscoverStatus',")
    return {cloud:code.encode()}

def derive(archive):
    # Use the *same* identity, session, receipts, anti-replay and hold/settle mechanics.
    # Retain original discover.cjs and its SHA binding. Never reuse an earlier teacher grant.
    code=source(archive,TEAM+'discover.cjs')
    code=between(code,'const binding=createHash','const {TEAM_ROUND_MICROS','')
    code=replace(code,"const {roles,labels,build,task,parse,conclusions,signature,hash}=require('./round.cjs');",
                 """const {build}=require('./round.cjs');
const {roles,labels,task,parse,conclusions,signature,hash,binding,mission,prepare,advance,select}=require('./mission.cjs');
const budget=require('./auftrag-budget.cjs');""")
    code=replace(code,"const board=owner.collection('oskarDiscovery').doc('v1'),rounds=board.collection('rounds');",
                 """check(d.mission===mission);
 const board=owner.collection('oskarDiscovery').doc('auftrag-0b9f576c-v2'),rounds=board.collection('rounds');
 const previous=owner.collection('oskarDiscovery').doc('v1');""")
    code=between(code,' const license=db.doc',' const state=async tx',""" const access=async tx=>{
  return budget.access({db,tx,uid,mission,binding});
 };
""")
    code=replace(code,"hash([uid,'discovery-v1'])","hash([uid,mission,binding])")
    code=between(code,'  const permit=await access(tx),','  const r=id?',"""  const orderBudget=await access(tx);
  const b=await state(tx),id=op==='Receipt'?d.id:b.id;
""")
    code=replace(code,"  if(permit&&r)check(r.once===permit.stamp);","  if(r)check(r.mission===mission);")
    code=between(code,'  const why=permit&&',"stale?'Antwort","""  const why=r&&r.missionBinding!==binding?'Auftragsfassung geändert. Bestehende Sitzung abgleichen.':
   r?.status==='failed'?'Sitzungsfehler prüfen. Keine automatische Wiederholung.':
   r?.status!=='running'&&orderBudget.held?'Auftragsvormerkung noch offen. Keine Wiederholung.':
   r?.status!=='running'&&orderBudget.free<limit?'Das Auftragsbudget deckt keine weitere vollständige Runde.':
   !select(b)?'Alle aktuellen Entwicklungsschritte geprüft. Offene Codeaufträge und reale Abnahmen separat belegen.':
   """)
    code=replace(code,'history:permit?b.history.filter(x=>x.id===id):b.history,',
                 'history:b.history,mission,missionBinding:binding,previous:r?.predecessor??null,orderBudget,nextTarget:select(b),finished:b.finished??[],')
    code=between(code,'  const permit=await access(tx);','  let r=(await tx.get(ref)).data();',"""  await access(tx);
  const b=await state(tx);if(b.stepToken!==d.stepToken)return;
  check(enabled()&&d.binding===binding);
""")
    code=replace(code,'   const book=await ledger.open(tx,db),why=await reason(tx,book);',"""   check(d.predecessor===b.id);
   const predecessor=b.id?(await tx.get(rounds.doc(b.id))).data():null;
   check(!b.id||(predecessor?.status==='done'&&predecessor.id===b.id&&!predecessor.inFlight&&
    predecessor.reserved===0&&predecessor.mission===mission&&predecessor.missionBinding===binding&&
    select(b)&&b.prior[0]?.predecessor===b.id));
   const previousBoard=(await tx.get(previous)).data();
   const legacy=previousBoard?.id?(await tx.get(previous.collection('rounds').doc(previousBoard.id))).data():null;
   check(!previousBoard?.id||legacy&&legacy.id===previousBoard.id&&!legacy.inFlight&&legacy.reserved===0);
   const book=await ledger.open(tx,db),why=await reason(tx,book);""")
    code=replace(code,'   b.id=d.id;b.history=',"""   r.mission=mission;r.missionBinding=binding;r.predecessor=b.id;r.openedAt=Date.now();
   prepare(r,b,legacy,previousBoard,randomInt(20));
   r.orderBudget=await budget.reserve({db,tx,uid,id:r.id,lock:r.lock,amount:limit,mission:r.mission,binding:r.missionBinding});
   b.id=d.id;b.history=""")
    code=between(code,'   if(permit){','   book.reserveTeam','')
    code=replace(code,'   if(permit)check(r.once===permit.stamp);','   check(r.mission===mission&&r.missionBinding===binding);')
    code=replace(code,'   if(permit&&!permit.valid())return','')
    code=replace(code,'    book.apply({index:',"""    v.orderBudget=await budget.settle({db,tx,uid,id:v.id,lock:v.lock,amount:limit,spent:v.spent,mission:v.mission,binding:v.missionBinding});
    book.apply({index:""")
    code=replace(code,"     b.prior=v.ideas.map(x=>({action:x.action,change:x.change,verdict:x.verdict}));",
                 "     advance(b,v);")
    code=replace(code," const ref=rounds.doc(d.id);",""" if(op==='Experiment')return db.runTransaction(async tx=>{
  await access(tx);
  return require('./probe-service.cjs').probe({tx,rounds,d,mission,binding});
 });
 const ref=rounds.doc(d.id);""")
    # V2 only. The existing cost check adds a cent before checking the 25-cent role ceiling.
    code=replace(code,'role,limitCents:25,requestId:', 'role,limitCents:24,requestId:')
    code=replace(code,'parsed=parse(role,response.output)','parsed=parse(role,response.output,r)')
    require("permit"   not in code and 'license' not in code and "book.reserveTeam" in code and "book.apply" in code)
    return code.encode()

def additions(archive_bytes):
    dienst=derive(archive_bytes)
    files={'mission.cjs':(HERE/'mission.cjs').read_bytes(),'versuch.cjs':(HERE/'versuch.cjs').read_bytes(),
           'dublette.cjs':(LAB/'fundus'/'dublette.cjs').read_bytes(),'auftrag-dienst.cjs':dienst,
           'probe-service.cjs':(LAB/'probe-service.cjs').read_bytes(),
           'nachlauf.cjs':(LAB/'nachlauf.cjs').read_bytes()}
    auftrag=(LAB/'auftrag-martin.md').read_text(encoding='utf8')
    brief=json.loads((LAB/'fundus'/'brief.json').read_text(encoding='utf8'))
    require(3000<=len(auftrag)<=12000 and set(brief)=={'bekannt','werkzeuge','pruefauftrag'})
    require(len(json.dumps(brief,ensure_ascii=False))<3000)
    payload={'auftrag':auftrag,'brief':brief,'version':{k:digest(v) for k,v in files.items()}}
    payload['version']['auftrag-budget.cjs']=digest((LAB/'auftrag-budget.cjs').read_bytes())
    files['auftrag.json']=json.dumps(payload,ensure_ascii=False,separators=(',',':'),sort_keys=True).encode()
    return {TEAM+k:v for k,v in files.items()}

def web(source_bytes):
    require(digest(source_bytes)==WEB)
    code=source_bytes.decode()
    code=replace(code,' const ctrl=new AbortController();',""" const ctrl=new AbortController();
 const mission='OSKAR-0b9f576c-v2';
 let building=false;""")
    code=replace(code,"  const r=await api('oskarDiscover'+op,args);",
                 """  const r=await api('oskarDiscover'+op,building?{...args,mission}:args);
  if(building&&op==='Experiment')return r;
  if(building&&(r.mission!==mission||!/^[a-f0-9]{64}$/.test(r.missionBinding)))throw Error();""")
    code=replace(code,"  issue=err?.code===","  if(building){issue='Entwicklungsauftrag oder Verbindung nicht bestätigt. Bitte die persönliche Projektfreigabe der Lehrkraft und den Stand prüfen. Keine automatische Wiederholung.';return}\n  issue=err?.code===")
    code=replace(code,"  if(op==='back')return onBack();","""  if(op==='mode'&&!reading){building=!building;return void load()}
  if(op==='back')return onBack();""")
    code=replace(code,'  const tip=paused?',"""  const modeButton=running||archive||active?'':action('mode',building?'Zur Ideenrunde':'Entwicklungsauftrag öffnen');
  if(building&&canStart)main=action('start',s.status==='idle'?'Mit acht Rollen entwickeln':'Entwicklung fortsetzen','primary');
  const tip=paused?""")
    code=replace(code,'''  root.innerHTML=\x60<div class="mg-team-action">''',"""  root.innerHTML=\x60<div class="actions">\x24{modeButton}</div>
  \x24{building?'<p>Entwicklungsauftrag · Acht Rollen arbeiten im geöffneten Tab an den verbleibenden Prüfungen. Nach zwei erfolglosen Reparaturen wechselt das Team zum nächsten Schritt. Ein dabei neu belegter Fehler geht in eine zweite Serie.</p>':''}
  \x24{building&&s.nextTarget?'<p><b>Nächste Prüfung</b> '+e(s.nextTarget.goal)+'</p>':''}
  \x24{building&&s.orderBudget?'<p>Für neue Runden verfügbar · '+e(usd(s.orderBudget.free))+'</p>':''}
  <div class="mg-team-action">""")
    code=replace(code,"  const tip=paused?","""  const example=building&&!running&&!archive?s.finished?.find(x=>x.status==='verify'&&x.round!==s.id):null;
  const tip=paused?""")
    code=replace(code,"<div class=\"actions\">\x24{modeButton}</div>","""<div class="actions">\x24{modeButton}\x24{example?action('example','Geprüften Versuch öffnen'):''}</div>""")
    code=replace(code,"  if(op==='receipt'","""  if(op==='example'&&building){const sample=row.finished?.find(x=>x.status==='verify'&&x.round!==row.id);if(sample&&validId(sample.round))return void load(sample.round)}
  if(op==='receipt'""")
    code=replace(code,"  if(start?(!['idle','done','failed']", "  if(building&&start&&(!row.nextTarget||row.orderBudget?.held!==0||!(row.orderBudget.free>=2000000)))return;\n  if(start?(!['idle','done','failed']")
    code=replace(code,"<h3>\x24{e(x.title)}</h3>", """<h3>\x24{e(x.title)}</h3>
  \x24{building&&x.review?'<p>'+e(x.goal)+'</p><p>'+e(String(x.review.technical.passed))+' von 20 technischen Varianten · Gegenprobe '+(x.review.solved?'bestanden':'offen')+'</p><p>'+e(x.review.problem?.message||x.gap)+'</p>':''}""")
    code=replace(code,'<p>\x24{e(x.action)}</p>', '''\x24{building&&x.review?.ticket?'<details><summary>Offener Entwicklungsauftrag</summary>'+[
   ['Benötigt',x.review.ticket.required],['Ausgangslage',x.review.ticket.initial],['Eingabe',x.review.ticket.input],
   ['Wirkung',x.review.ticket.transition],['Erwartet',x.review.ticket.expected],['Gegenprobe',x.review.ticket.negative],
   ['Änderung',x.review.ticket.edit],['Abnahme',x.review.ticket.check]
  ].map(([label,value])=>'<p><b>'+e(label)+'</b> '+e(value)+'</p>').join('')+'</details>':''}
  \x24{building&&x.review?.state==='followup'?'<p>Neuer Fehler für die zweite Serie vorgemerkt.</p>':''}
  \x24{building&&x.review?.series===2?'<p>Zweite Serie · Nachprüfung</p>':''}
  <p>\x24{e(x.action)}</p>''')
    code=replace(code,"  if(start&&!confirm('Oskars Team einmal beauftragen?", """  if(building&&!confirm('Entwicklungsauftrag mit acht KI-Rollen starten oder fortsetzen? Alle offenen Schritte und je bis zu zwei Reparaturen im geöffneten Tab. Neu aufgetretene Fehler werden in einer zweiten Serie geprüft. Bis zu 2 USD pro Runde innerhalb des gemeinsamen Einmalbudgets von 30 EUR einschließlich Vorverbrauch. Bei unklaren Kosten wird angehalten.'))return;
  if(start&&!building&&!confirm('Oskars Team einmal beauftragen?""")
    code=replace(code,'  const id=start?crypto.randomUUID():row.id,seen=new Set();','  let id=start?crypto.randomUUID():row.id,seen=new Set(),rounds=1;')
    code=replace(code,"    const r=await request(start?'Start':'Step',{id,stepToken:token,...start?{confirm:true}:{}});",
                 """    const r=await request(start?'Start':'Step',{id,stepToken:token,...start?{confirm:true}:{},
     ...building?{binding:row.missionBinding,...start?{predecessor:row.id}:{}}:{}});""")
    code=replace(code,'    row=r;start=false;draw();',"""    row=r;start=false;draw();
    if(building&&row.status==='done'&&row.nextTarget&&row.enabled&&row.orderBudget?.held===0&&row.orderBudget.free>=2000000&&
       !row.inFlight&&row.reservedMicros===0&&row.limitMicros===2000000&&!paused&&rounds<40){
      id=crypto.randomUUID();rounds++;start=true;
      await new Promise(resolve=>setTimeout(resolve,950));
      continue;
    }""")
    code=replace(code,'   }while(!away&&!paused&&seen.size<80)','   }while(!away&&!paused&&seen.size<(building?3200:80))')
    code=replace(code,"+action('back','Modelle ansehen')+","+action('mode',building?'Zur Ideenrunde':'Entwicklungsauftrag öffnen')+action('back','Modelle ansehen')+")
    code=replace(code,' }\n async function request(op,args={}){',"""  if(building&&!running&&row?.ideas?.[0]?.review?.state==='verify'&&row.ideas[0].review.recipe&&
    row.ideas[0].review.solved&&row.ideas[0].review.technical?.passed===20&&typeof showExperiment==='function')showExperiment(root,row,request);
 }
 async function request(op,args={}){""")
    return code.encode()
