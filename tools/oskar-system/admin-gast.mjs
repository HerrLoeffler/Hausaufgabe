// Executed in the trusted teacher workspace. Frame receives synthetic HTML only.
// The static module has no authority to read students, spend credits or save grades.
export function selectedSample(catalog, intent) {
  if (intent?.kind !== 'werkbank' || !Number.isSafeInteger(intent.seed) ||
      intent.seed < 0 || intent.seed > 19 || typeof intent.family !== 'string') return null
  return catalog.find(r=>r.family===intent.family && r.seed===intent.seed) ?? null
}

// Native control from the existing lesson-transfer test fixture, never a fallback
// for the currently selected interactive model.
export function numberProbe() {
  return {title:'Labor · Zahlenprobe',grade:'5',subject:'Mathematik',totalPoints:2,
    description:'Synthetische Kontrollaufgabe zur unveränderten Übernahme einer Zahleneingabe.',
    questions:[{type:'number', text:'4 + 5 = ?',numericAnswer:9,unit:'',tolerance:0,points:2}]}
}

export function asPaper(item) {
  return {
    title: 'Labor · '+item.title, grade:String(item.grade), subject:item.subject,
    description:'Private Arbeitskopie in Textform. Die interaktive Variante und ihre automatische Wertung bleiben im Labor.',
    totalPoints:2,
    questions:[{type:'text', manualReview:true, acceptedAnswers:[], points:2,
      text:'Beschreibe den Lösungsweg und begründe dein Ergebnis schriftlich. Bedienelemente der Vorlage sind in dieser Kopie nicht vorhanden.\n\nVorlage · '+item.prompt+'\n'+item.sourceText+
        '\n\nZiel der Aufgabe · '+item.goal}]
  }
}

export function asRequest(item) {
  return {aiSubject:item.subject, aiGrade:String(item.grade), aiCount:'1',
    aiTopic:item.goal, aiCustomNotes:'Arbeitsauftrag aus dem Aufgabenlabor. Übernimm die Denkhandlung und prüfe eine plausible Fehlstrategie. '+
      'Benenne Grenzen des Formats.\n'+item.prompt+'\n'+item.sourceText}
}

export function wilmaProbe(reviewItem, item) {
  const question={...asPaper(item).questions[0],id:'probe'}
  // Never look up or pass a learner, prior submission, test ID or UI text.
  const input={answers:{probe:'Ich vermute einen anderen Weg, die Begründung fehlt.'},
    grading:{probe:{maxPoints:question.points,needsReview:true}},status:'submitted'}
  const result=reviewItem(question,input)
  if (result?.status!=='open'||result?.requiresReview!==true||result?.confirmed===true) {
    throw Error('Die offene Antwort wurde nicht sicher erkannt. Übernahme gesperrt.')
  }
  return 'Wilma lässt die unvollständige Textantwort zur Prüfung offen. Keine Note und keine Speicherung.'
}

export function launch(host, catalog, html) {
  const dialog=document.createElement('dialog')
  dialog.setAttribute('aria-label','Aufgabenlabor')
  dialog.style.cssText='width:98vw;height:97dvh;max-width:1480px;max-height:97dvh;margin:auto;padding:0;border:none;border-radius:16px;background:#fff;color:#172a38;box-shadow:0 12px 48px #132c4480'
  const wrap=document.createElement('div')
  wrap.style.cssText='height:100%;display:flex;flex-direction:column'
  const tools=document.createElement('div')
  tools.style.cssText='padding:8px 12px;display:flex;flex-wrap:wrap;gap:6px;align-items:center;border-bottom:1px solid #dce4e8;max-height:37dvh;overflow:auto'
  const title=document.createElement('strong')
  title.style.cssText='margin-right:auto;font-size:15px'
  const note=document.createElement('span')
  note.style.cssText='font-size:14px;flex-basis:100%'
  note.setAttribute('role','status')
  const frame=document.createElement('iframe')
  frame.title='Oskars Prüfstand mit synthetischen Aufgaben'
  frame.setAttribute('sandbox','allow-scripts allow-popups allow-popups-to-escape-sandbox')
  frame.referrerPolicy='no-referrer'
  frame.style.cssText='width:100%;flex:1;min-height:110px;border:0'
  let selected=null, busy=false,closed=false
  const actions=[]
  function button(label,fn) {
    const b=document.createElement('button')
    b.type='button'; b.className='button secondary'; b.textContent=label
    b.style.cssText='min-height:44px;font-size:14px;padding:8px 12px'
    b.addEventListener('click',fn)
    tools.append(b)
    return b
  }
  function update(){
    for(const a of actions)a.disabled=!selected||busy
  }
  function choose(event){
    if(closed || event.source!==frame.contentWindow || event.origin!=='null' || event.data?.type!=='oskar:modell')return
    selected=selectedSample(catalog,event.data)
    title.textContent=selected?selected.title+' · Variante '+(selected.seed+1):'Archiv · Nur zur Ansicht'
    note.textContent=selected?'Remy erhält den Auftrag. Emmi öffnet eine private Textkopie ohne Interaktion mit manueller Wertung. Wilma prüft eine synthetische Antwort.':'Archivmodelle können noch nicht übertragen werden.'
    update()
  }
  function dispose() {
    if(closed)return
    closed=true
    window.removeEventListener('message',choose)
    if(dialog.open)dialog.close()
    dialog.remove()
    host.closed()
  }
  function act(label,kind){
    actions.push(button(label,async()=>{
      if(!selected || busy || closed)return
      busy=true;update()
      const current=selected
      try{
        await host.verify()
        if(closed || current!==selected)return
        if(kind==='wilma'){
          note.textContent=wilmaProbe(host.reviewItem,current)
        }else{
          // Host has just refreshed its server-side admin proof. The frame cannot invoke this.
          const payload=kind==='remy'?asRequest(current):asPaper(current)
          host.open(kind,payload)
        }
      }catch{note.textContent='Vorgang angehalten. Bitte Anmeldung und Auswahl prüfen.'}
      finally{busy=false;update()}
    }))
  }
  tools.append(title)
  act('Auftrag an Remy','remy')
  act('Textkopie für Emmi','emmi')
  act('Wilma prüfen','wilma')
  button('Eigene Zahlenprobe im Editor',async()=>{
    if(busy||closed)return
    busy=true;update()
    try{await host.verify(); if(!closed)host.open('probe',numberProbe())}
    catch{note.textContent='Die Übernahme der Zahlenprobe wurde gesperrt.'}
    finally{busy=false;update()}
  })
  button('Zurück zur Administration',dispose)
  title.textContent='Aufgabenlabor'
  note.textContent='Wähle im Aufgabenbereich eine Werkbankvariante aus.'
  tools.append(note)
  update()
  wrap.append(tools,frame)
  dialog.append(wrap)
  dialog.addEventListener('close',dispose,{once:true})
  window.addEventListener('message',choose)
  frame.srcdoc=html
  document.body.append(dialog)
  try{dialog.showModal()}catch(e){dispose();throw e}
  return dispose
}
