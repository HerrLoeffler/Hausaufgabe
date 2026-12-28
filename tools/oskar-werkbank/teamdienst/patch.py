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
    return {cloud:code.encode()}

def derive(archive):
    # Use the *same* identity, session, receipts, anti-replay and hold/settle mechanics.
    # Retain original discover.cjs and its SHA binding. Never reuse an earlier teacher grant.
    code=source(archive,TEAM+'discover.cjs')
    code=between(code,'const binding=createHash','const {TEAM_ROUND_MICROS','')
    code=replace(code,"const {roles,labels,build,task,parse,conclusions,signature,hash}=require('./round.cjs');",
                 """const {build}=require('./round.cjs');
const {roles,labels,task,parse,conclusions,signature,hash,binding,mission,next}=require('./mission.cjs');
const budget=require('./auftrag-budget.cjs');""")
    code=replace(code,"const board=owner.collection('oskarDiscovery').doc('v1'),rounds=board.collection('rounds');",
                 """check(d.mission===mission);
 const board=owner.collection('oskarDiscovery').doc('auftrag-0b9f576c-v2'),rounds=board.collection('rounds');
 const previous=owner.collection('oskarDiscovery').doc('v1');""")
    code=between(code,' const license=db.doc',' const state=async tx',""" const access=async tx=>{
  await budget.access({db,tx,uid,mission,binding});
 };
""")
    code=replace(code,"hash([uid,'discovery-v1'])","hash([uid,mission,binding])")
    code=between(code,'  const permit=await access(tx),','  const r=id?',"""  await access(tx);
  const b=await state(tx),id=op==='Receipt'?d.id:b.id;
""")
    code=replace(code,"  if(permit&&r)check(r.once===permit.stamp);","  if(r)check(r.mission===mission);")
    code=between(code,'  const why=permit&&',"stale?'Antwort","""  const why=r&&r.missionBinding!==binding?'Auftragsfassung geändert. Bestehende Sitzung abgleichen.':
   r?.status==='failed'?'Sitzungsfehler prüfen. Keine automatische Wiederholung.':
   r?.ideas?.[0]?.review?.stop?'Zwei Reparaturen ohne Fortschritt. Ursache gesondert untersuchen.':
   r?.ideas?.[0]?.review?.state==='verify'?'Technische Probe abgeschlossen. Weitere Abnahme offen.':
   """)
    code=replace(code,'history:permit?b.history.filter(x=>x.id===id):b.history,',
                 'history:b.history,mission,missionBinding:binding,previous:r?.predecessor??null,orderBudget:r?.orderBudget??null,')
    code=between(code,'  const permit=await access(tx);','  let r=(await tx.get(ref)).data();',"""  await access(tx);
  const b=await state(tx);if(b.stepToken!==d.stepToken)return;
  check(enabled()&&d.binding===binding);
""")
    code=replace(code,'   const book=await ledger.open(tx,db),why=await reason(tx,book);',"""   check(d.predecessor===b.id);
   const predecessor=b.id?(await tx.get(rounds.doc(b.id))).data():null;
   check(!b.id||(predecessor?.status==='done'&&predecessor.id===b.id&&!predecessor.inFlight&&
    predecessor.reserved===0&&predecessor.mission===mission&&predecessor.missionBinding===binding&&
    predecessor.ideas?.[0]?.review?.state==='repair'&&b.prior[0]?.predecessor===b.id));
   const previousBoard=(await tx.get(previous)).data();
   const legacy=previousBoard?.id?(await tx.get(previous.collection('rounds').doc(previousBoard.id))).data():null;
   check(!previousBoard?.id||legacy&&legacy.id===previousBoard.id&&!legacy.inFlight&&legacy.reserved===0);
   const book=await ledger.open(tx,db),why=await reason(tx,book);""")
    code=replace(code,'   b.id=d.id;b.history=',"""   r.mission=mission;r.missionBinding=binding;r.predecessor=b.id;r.openedAt=Date.now();
   r.probe=b.prior[0]?.probe??randomInt(20);
   r.base=[b.prior[0]?.base??{id:'experiment',source:'Auswahl eines Kontrollpaares',subject:'fachübergreifend',
    goal:'Eigene Messung als Beleg zum Ausschluss einer Erklärung verwenden und den verbleibenden Ansatz auf eine neue Lage übertragen.'}];
   r.seen=(legacy?.ideas??[]).slice(-10).map(({action,change,evidence})=>({action,change,evidence}));
   r.signatures=(previousBoard?.signatures??[]).slice(-1000);
   if(b.prior[0]?.problem?.code==='duplicate')r.seen.push(...(b.seen??[]).slice(-10));
   r.orderBudget=await budget.reserve({db,tx,uid,id:r.id,lock:r.lock,amount:limit,mission:r.mission,binding:r.missionBinding});
   b.id=d.id;b.history=""")
    code=between(code,'   if(permit){','   book.reserveTeam','')
    code=replace(code,'   if(permit)check(r.once===permit.stamp);','   check(r.mission===mission&&r.missionBinding===binding);')
    code=replace(code,'   if(permit&&!permit.valid())return','')
    code=replace(code,'    book.apply({index:',"""    v.orderBudget=await budget.settle({db,tx,uid,id:v.id,lock:v.lock,amount:limit,spent:v.spent,mission:v.mission,binding:v.missionBinding});
    book.apply({index:""")
    code=replace(code,"     b.prior=v.ideas.map(x=>({action:x.action,change:x.change,verdict:x.verdict}));",
                 """     b.prior=next(v,v.base);
     b.seen=[...(b.seen??[]),...v.ideas.map(({action,change,evidence})=>({action,change,evidence}))].slice(-20);""")
    require("permit" not in code and 'license' not in code and "book.reserveTeam" in code and "book.apply" in code)
    return code.encode()

def additions(archive_bytes):
    dienst=derive(archive_bytes)
    files={'mission.cjs':(HERE/'mission.cjs').read_bytes(),'versuch.cjs':(HERE/'versuch.cjs').read_bytes(),
           'dublette.cjs':(LAB/'fundus'/'dublette.cjs').read_bytes(),'auftrag-dienst.cjs':dienst}
    auftrag=(LAB/'auftrag-martin.md').read_text(encoding='utf8')
    brief=json.loads((LAB/'fundus'/'brief.json').read_text(encoding='utf8'))
    require(3000<=len(auftrag)<=12000 and set(brief)=={'bekannt','werkzeuge','pruefauftrag'})
    require(len(json.dumps(brief,ensure_ascii=False))<3000)
    payload={'auftrag':auftrag,'brief':brief,'version':{k:digest(v) for k,v in files.items()}}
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
  if(building&&(r.mission!==mission||!/^[a-f0-9]{64}$/.test(r.missionBinding)))throw Error();""")
    code=replace(code,"  if(op==='back')return onBack();","""  if(op==='mode'&&!reading){building=!building;return void load()}
  if(op==='back')return onBack();""")
    code=replace(code,'  const tip=paused?',"""  const modeButton=running||archive||active?'':action('mode',building?'Zur Ideenrunde':'Entwicklungsauftrag öffnen');
  if(building&&canStart)main=action('start',s.status==='idle'?'Mit acht Rollen entwickeln':'Befund überarbeiten','primary');
  const tip=paused?""")
    code=replace(code,'''  root.innerHTML=\x60<div class="mg-team-action">''',"""  root.innerHTML=\x60<div class="actions">\x24{modeButton}</div>
  \x24{building?'<p>Entwicklungsauftrag · Acht Rollen bauen und prüfen einen Versuch. Im geöffneten Tab folgen bis zu zwei gezielte Reparaturen. Nur für die private Erprobung.</p>':''}
  <div class="mg-team-action">""")
    code=replace(code,"<h3>\x24{e(x.title)}</h3>", """<h3>\x24{e(x.title)}</h3>
  \x24{building&&x.review?'<p>'+e(x.goal)+'</p><p>'+e(String(x.review.technical.passed))+' von 20 technischen Varianten · Gegenprobe '+(x.review.solved?'bestanden':'offen')+'</p><p>'+e(x.review.problem?.message||x.gap)+'</p>':''}""")
    code=replace(code,"  if(start&&!confirm('Oskars Team einmal beauftragen?", """  if(building&&start&&!confirm('Entwicklungsauftrag mit acht KI-Rollen beginnen? Bis zu drei Durchgänge einschließlich zweier Reparaturen, je höchstens 2 USD. Nur innerhalb des verbleibenden gemeinsamen Einmalbudgets von 30 EUR.'))return;
  if(start&&!building&&!confirm('Oskars Team einmal beauftragen?""")
    code=replace(code,'  const id=start?crypto.randomUUID():row.id,seen=new Set();','  let id=start?crypto.randomUUID():row.id,seen=new Set(),rounds=1;')
    code=replace(code,"    const r=await request(start?'Start':'Step',{id,stepToken:token,...start?{confirm:true}:{}});",
                 """    const r=await request(start?'Start':'Step',{id,stepToken:token,...start?{confirm:true}:{},
     ...building?{binding:row.missionBinding,...start?{predecessor:row.id}:{}}:{}});""")
    code=replace(code,'    row=r;start=false;draw();',"""    row=r;start=false;draw();
    if(building&&row.status==='done'&&row.ideas[0]?.review?.state==='repair'&&row.enabled&&
       !row.inFlight&&row.reservedMicros===0&&row.limitMicros===2000000&&!paused&&rounds<3){
      id=crypto.randomUUID();rounds++;start=true;
      await new Promise(resolve=>setTimeout(resolve,950));
      continue;
    }""")
    code=replace(code,'   }while(!away&&!paused&&seen.size<80)','   }while(!away&&!paused&&seen.size<(building?240:80))')
    code=replace(code,"+action('back','Modelle ansehen')+","+action('mode',building?'Zur Ideenrunde':'Entwicklungsauftrag öffnen')+action('back','Modelle ansehen')+")
    return code.encode()
