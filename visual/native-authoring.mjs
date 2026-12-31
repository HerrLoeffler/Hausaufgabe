// Teacher-side compilation only. Never send these objects to students; use the assessment contract.
const terms = new Map([[15,'¾'],[7,'35 %'],[8,'2/5'],[16,'⅘']]);
export const islands = ['K','B','R','F','Z','P','L','H'];
function exact(draft, ...keys) {
  if (!draft || Array.isArray(draft) || typeof draft !== 'object' ||
      Object.keys(draft).length !== keys.length+1 ||
      !['recipe',...keys].every(k=>Object.hasOwn(draft,k))) throw Error('Unbekannte Rezeptdaten.');
}
function asQuestion(task, C) {
  const errors = C.validate(task);
  if (errors.length) throw Error(errors.join(' '));
  return {type:'visual',text:task.prompt,points:task.maxPoints,visualTask:JSON.stringify(task)};
}
export function configureSignal(base, circuit, C=globalThis.GC2) {
  const spec = C.signalSpec(circuit);
  const cells = spec.rows.map((row,i)=>{
    const closed = circuit === 'parallel' ? i !== 0 : i === 3;
    return {id:row[1].id,accepted:[closed?'an':'aus']};
  });
  return {...base, revision:base.revision+1, spec, solution:{cells}, maxPoints:1,
    rationale:circuit==='parallel'?'Ein geschlossener Weg genügt.':'Der einzige Stromweg muss durch beide Schalter führen.'};
}
export function configureCompass(base, north, direction, C=globalThis.GC2) {
  if (![2,4,6].includes(north)||![0,2,4,6].includes(direction)) throw Error('Ungültige Himmelsrichtung.');
  const target = (north+direction)%8;
  return {...base, revision:base.revision+1,
    prompt:C.compassPrompt(direction),
    spec:{scene:'compass',north,direction,regions:islands.map((_,i)=>'r'+(i+1)),maxSelections:1},
    solution:{regions:['r'+(target+1)],text:'Insel '+islands[target]}};
}
export function nativeQuestion(draft, C=globalThis.GC2) {
  switch(draft?.recipe) {
    case 'signal': {
      exact(draft,'circuit');
      const task = {schemaVersion:2,id:'nt-signal',revision:-1,format:'table',title:'Das gemeinsame Signal',
        subject:'Natur und Technik',grade:'6',prompt:'Ein geschlossener Schalter verbindet seine Kontakte. Wann leuchtet die Lampe?',
        hint:'Wähle für jede Zeile an oder aus. Alle vier Zeilen zusammen zählen einen Punkt.',
        objective:'Für jede Schalterstellung den Stromweg prüfen.'};
      return asQuestion(configureSignal(task,draft.circuit,C), C);
    }
    case 'compass': {
      exact(draft,'north','direction');
      const task = {schemaVersion:2,id:'hsu-kompass',revision:-1,format:'hotspot',title:'Notruf am Leuchtturm',
        subject:'HSU',grade:'4',maxPoints:1,hint:'Achte auf den Nordpfeil.',
        objective:'Eine gedrehte Karte anhand des Nordpfeils ausrichten.',
        rationale:'Gesucht ist die Lage der Insel relativ zum Leuchtturm.'};
      return asQuestion(configureCompass(task,draft.north,draft.direction,C), C);
    }
    case 'sequence': {
      exact(draft,'family');
      if(!['plant-growth','butterfly'].includes(draft.family)) throw Error('Unbekannte Bilderfolge.');
      const task = C.example('sequence',{family:draft.family});
      return asQuestion({...task,id:'hsu-'+draft.family,subject:'HSU',grade:'4',title:'Was passiert zuerst?'}, C);
    }
    case 'article': {
      exact(draft,'variant');
      if(![0,1,2].includes(draft.variant))throw Error('Unbekannte Fundstücke.');
      const nouns=[['Muschel','Stein','Blatt'],['Muschel','Kiesel','Blume'],['Muschel','Stein','Zweig']][draft.variant];
      const keys=['die','der',['das','die','der'][draft.variant]];
      const rows=nouns.map((text,i)=>[{id:'noun'+i,text,input:false},{id:'r'+i,text:'',input:true}]);
      return asQuestion({schemaVersion:2,id:'de-artikel',revision:0,format:'table',title:'Drei Fundstücke',
        grade:'4',subject:'Deutsch',prompt:'Wähle zu jedem Fundstück den bestimmten Artikel. Verwende die Einzahl.',
        maxPoints:3,hint:'Wähle für jede Zeile der, die oder das.',objective:'Den bestimmten Artikel im Nominativ Singular wählen.',
        rationale:'Jede Zuordnung wird unabhängig bewertet. Eine fehlende Antwort zählt null Punkte.',
        spec:{layout:'article',answerMode:'text',columns:['Fundstück','Artikel'],rows},
        solution:{cells:keys.map((v,i)=>({id:'r'+i,accepted:[v]}))}}, C);
    }
    case 'scale': {
      exact(draft,'value');
      const term=terms.get(draft.value);
      if(!term) throw Error('Unbekannter Anteil.');
      const task=C.example('scale');
      return asQuestion({...task,id:'mathe-anteil',prompt:'Markiere '+term+' auf dem Zahlenstrahl.',
        solution:{value:draft.value/20,tolerance:0.00001}}, C);
    }
    default: throw Error('Unbekanntes Aufgabenrezept.');
  }
}

// Called exclusively by the authoring view. A student does not import this module.
export function renderNativeFields(host, source, commit, options) {
  const d=host.ownerDocument;
  const box=d.createElement('fieldset');
  box.className='visualAuthoringFields';
  const legend=d.createElement('legend');
  legend.textContent='Aufgabe anpassen';
  box.append(legend);
  function chooser(title, choices, value) {
    const label=d.createElement('label');
    label.textContent=title;
    const select=d.createElement('select');
    for (const [id,text] of choices) {
      const o=d.createElement('option');
      o.value=String(id);o.textContent=text;select.append(o);
    }
    select.value=String(value);label.append(select);box.append(label);
    return select;
  }
  const spec=source.spec;
  let build;
  if (spec.layout==='signal') {
    const select=chooser('Schaltung',[['parallel','Parallelschaltung'],['series','Reihenschaltung']],spec.circuit);
    build=()=>configureSignal({...source,prompt:options.getPrompt()},select.value);
  } else if (spec.scene==='compass') {
    const north=chooser('Nordpfeil zeigt nach',[[2,'rechts'],[4,'unten'],[6,'links']],spec.north);
    const direction=chooser('Gesuchte Richtung',[[0,'Norden'],[2,'Osten'],[4,'Süden'],[6,'Westen']],spec.direction);
    build=()=>{
      if(options.getPrompt()!==source.prompt) throw Error('Bitte verwende für diese Karte den Richtungswähler. Ein eigener Auftrag würde ersetzt.');
      return configureCompass(source,Number(north.value),Number(direction.value));
    };
  } else return;
  const note=d.createElement('p');note.className='hint';
  note.textContent='Die Vorschau und die Lösung werden gemeinsam aktualisiert. Diese Aufgabe zählt einen Punkt.';
  const apply=d.createElement('button');apply.type='button';apply.className='button secondary';apply.textContent='Änderungen übernehmen';
  const error=d.createElement('p');error.setAttribute('role','alert');
  apply.addEventListener('click',()=>{
    try {
      const next=build();options.validateDraft(next);commit(next);
    } catch (problem) { error.textContent=problem.message; }
  });
  box.append(note,apply,error);host.replaceChildren(box);
}

export function nativeSelection(entries, existing=[], C=globalThis.GC2){
  if(!Array.isArray(entries)||!entries.length||entries.length>12)throw Error('Wähle eine bis zwölf Aufgaben.');
  if(existing.length+entries.length>100)throw Error('Ein Test kann höchstens 100 Aufgaben enthalten.');
  const signature=t=>JSON.stringify([t.format,t.prompt,t.spec]);
  const seen=new Set(existing.filter(q=>q.type==='visual').map(q=>signature(JSON.parse(q.visualTask))));
  return entries.map((entry,i)=>{
    const q=nativeQuestion(entry,C), task=JSON.parse(q.visualTask);
    const key=signature(task);
    if(seen.has(key))throw Error('Diese Aufgabe ist schon enthalten.');
    seen.add(key);
    task.id+='-p'+(existing.length+i+1);
    return asQuestion(task,C);
  });
}

export function openNativeChooser({document:d=globalThis.document, insert}){
  const dialog=d.createElement('dialog');
  dialog.className='shareDialog visualFormatDialog';
  dialog.setAttribute('aria-labelledby','nativeHeading');
  dialog.innerHTML='<form><h2 id="nativeHeading">Interaktive Aufgabe hinzufügen</h2>'+
    '<label>Aufgabe<select name="choice"></select></label>'+
    '<label hidden>Aufgabenauswahl aus dem Labor<textarea rows="4" maxlength="5000" placeholder="Kopierte JSON-Auswahl einfügen"></textarea></label>'+
    '<p class="hint" role="status"></p><p role="alert"></p>'+
    '<div class="actions"><button type="button" class="button secondary">Abbrechen</button><button type="submit" class="button primary">Hinzufügen</button></div></form>';
  const items=[
    ['Das gemeinsame Signal · Parallelschaltung',{recipe:'signal',circuit:'parallel'}],
    ['Das gemeinsame Signal · Reihenschaltung',{recipe:'signal',circuit:'series'}],
    ['Notruf am Leuchtturm · Kompass',{recipe:'compass',north:2,direction:2}],
    ['Drei Fundstücke · Artikel',{recipe:'article',variant:0}],
    ['Bildfolge · Entwicklung einer Pflanze',{recipe:'sequence',family:'plant-growth'}],
    ['Bildfolge · Schmetterling',{recipe:'sequence',family:'butterfly'}],
    ['Zahlenstrahl · ¾',{recipe:'scale',value:15}],
    ['Aus dem Aufgabenlabor einfügen',null],
  ];
  const select=dialog.querySelector('select'),input=dialog.querySelector('textarea');
  const error=dialog.querySelector('[role=alert]'),hint=dialog.querySelector('[role=status]');
  for(const [text] of items){
    const option=d.createElement('option');option.textContent=text;select.append(option);
  }
  function update(){
    error.textContent='';
    const draft=items[select.selectedIndex][1];
    input.parentElement.hidden=!!draft;
    input.disabled=!!draft;
    hint.textContent=draft?nativeQuestion(draft).text:'Füge die ausgewählten Aufgaben als Liste ein. Der Test bleibt ein Entwurf.';
  }
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  dialog.querySelector('button').addEventListener('click',()=>dialog.close());
  select.addEventListener('change',update);
  dialog.querySelector('form').addEventListener('submit',event=>{
    event.preventDefault();
    try{
      const draft=items[select.selectedIndex][1];
      if(!draft&&input.value.length>5000)throw Error('Die Auswahl ist zu lang.');
      const entries=draft?[draft]:JSON.parse(input.value);
      insert(entries);
      dialog.close();
    }catch(e){error.textContent=e instanceof SyntaxError?'Die Auswahl ist unvollständig. Kopiere sie noch einmal.':e.message;}
  });
  update();d.body.append(dialog);dialog.showModal();select.focus();
  return dialog;
}
