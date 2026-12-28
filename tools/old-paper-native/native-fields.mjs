import {nativeTypes,compileNativeCard,asNativeType,updateNativeGaps} from './native-tasks.mjs';
import {nativeIllustration,nativeArtList,nativeColours} from './native-art.mjs';
import {mountAnswerFields,learnerPrompt,showNativeTableTitle} from './answer-fields.mjs';

export function remyControls(doc){
  const node=(tag,text='',cls='')=>{
    const n=doc.createElement(tag);if(cls)n.className=cls;
    if(text)n.textContent=text;return n;
  };
  const button=(name,action,style='')=>{
    const b=node('button',name,'button '+(style||'secondary'));
    b.type='button';b.onclick=action;return b;
  };
  const field=(title,control,hint)=>{
    const l=node('label','','rnLabel');
    l.append(node('span',title),control);if(hint)l.append(node('small',hint));
    return l;
  };
  const input=(name,value,apply,options={})=>{
    const el=node(options.rows?'textarea':'input');
    if(options.rows)el.rows=options.rows;else el.type=options.type||'text';
    el.setAttribute('aria-label',name);el.autocomplete='off';
    el.value=value??'';
    el.maxLength=options.max||2000;
    if(options.decimal)el.inputMode='decimal';
    if(options.placeholder)el.placeholder=options.placeholder;
    el.oninput=()=>apply(el.value);
    return el;
  };
  const select=(name,items,value,apply)=>{
    const el=node('select');el.setAttribute('aria-label',name);
    for(const [id,title] of items){
      const o=node('option',title);o.value=id;el.append(o);
    }
    el.value=value??'';el.onchange=()=>apply(el.value);
    return el;
  };
  const check=(name,value,apply,radio=false)=>{
    const box=node('input');box.type=radio?'radio':'checkbox';
    box.setAttribute('aria-label',name);box.checked=!!value;
    if(radio)box.name='rnChoice';
    box.onchange=()=>apply(box.checked);
    const label=node('label','','rnCheck');label.append(box,node('span',name));return label;
  };
  return {node,button,field,input,select,check};
}

function editNativeTable(host,card,change){
  const {node,button,input,select,field,check}=remyControls(host.ownerDocument);
  const table=card.table,{spec,solution}=table,wrap=node('div','','rnStack'),rows=node('div','','rnStack');
  const mode=select('Werte in der Tabelle',[['numeric','Zahlen'],['text','Text']],spec.answerMode,m=>{
    spec.answerMode=m;
    if(m==='numeric')spec.numericForm='decimal';else delete spec.numericForm;
    change();
  });
  const control=node('div','','rnGrid');
  control.append(field('Werte in der Tabelle',mode),field('Tabellentitel',
    input('Tabellentitel',table.title,s=>{table.title=s;change();},{max:80})));
  wrap.append(control,check('Freiwillige Nebenrechnung auf diesem Gerät',card.note,v=>{card.note=v;change();}),
    node('small','Jede Eingabezelle zählt gleich viel. Die Lösung bleibt privat.'),rows);
  const id=()=>{let i=1;while(spec.rows.some(row=>row.some(c=>c.id==='c'+i)))i++;return 'c'+i;};
  const fixed=()=>({id:id(),input:false,text:''});
  const drop=c=>{solution.cells=solution.cells.filter(s=>s.id!==c.id);};
  function draw(){
    rows.replaceChildren();
    const headers=node('div','','rnStack');
    spec.columns.forEach((v,i)=>{
      const name='Spalte '+(i+1),line=node('div','','rnLine');
      const remove=button('×',()=>{
        spec.columns.splice(i,1);spec.rows.forEach(row=>drop(row.splice(i,1)[0]));draw();change();
      });
      remove.setAttribute('aria-label',name+' entfernen');remove.disabled=spec.columns.length<=2;
      line.append(input(name,v,x=>{spec.columns[i]=x;change();},{max:100,placeholder:name}),remove);
      headers.append(line);
    });
    const plus=button('Spalte ergänzen',()=>{
      spec.columns.push('Spalte '+(spec.columns.length+1));spec.rows.forEach(row=>row.push(fixed()));draw();change();
    });
    plus.disabled=spec.columns.length>=6;
    rows.append(node('strong','Spalten'),headers,plus);
    spec.rows.forEach((row,i)=>{
      const line=node('details','','rnFold'),name='Zeile '+(i+1);
      const inner=node('div','','rnStack');
      line.append(node('summary',name),inner);line.open=i===0;
      row.forEach((c,j)=>{
        const title=name+' · Spalte '+(j+1);
        const box=node('div','','rnCell');
        const side=select(title+' Typ',[['label','Vorgabe'],['input','Eingabe']],c.input?'input':'label',v=>{
          if(c.input===(v==='input'))return;
          drop(c);c.text='';c.input=v==='input';
          if(c.input)solution.cells.push({id:c.id,accepted:['']});
          draw();rows.querySelectorAll('details')[i].open=true;change();
        });
        const s=solution.cells.find(a=>a.id===c.id);
        const edit=input(title+(c.input?' Lösung':' Vorgabe'),c.input?s?.accepted.join('|'):c.text,v=>{
          if(c.input)s.accepted=v.split('|').map(x=>x.trim());else c.text=v;change();
        },{max:256,placeholder:c.input?'Lösung':'Fester Text'});
        box.append(field(spec.columns[j],side),field(c.input?'Privat':'Angezeigt',edit));
        inner.append(box);
      });
      const remove=button('Zeile entfernen',()=>{spec.rows.splice(i,1)[0].forEach(drop);draw();change();});
      remove.disabled=spec.rows.length<=1;inner.append(remove);rows.append(line);
    });
    const add=button('Zeile ergänzen',()=>{
      const row=[];spec.rows.push(row);spec.columns.forEach(()=>row.push(fixed()));draw();change();
      const last=Array.from(rows.querySelectorAll('details')).at(-1);last.open=true;last.querySelector('input').focus();
    });
    add.disabled=spec.rows.length>=12;rows.append(add);
  }
  draw();host.append(wrap);
}

export function paintNativeFields(host,card,{change,switchType,redraw}){
  const {node,button,field,input,select,check}=remyControls(host.ownerDocument);
  const set=name=>x=>{card[name]=x;change();};
  const pair=node('div','','rnPair');
  const format=select('Antwortformat',nativeTypes,card.type,type=>switchType(asNativeType(card,type)));
  const points=input('Punkte',String(card.points??'').replace('.',','),set('points'),{max:7,decimal:true});
  pair.append(field('Antwortformat',format),field('Punkte',points));
  const body=node('div','','rnStack');
  const prompt=input('Arbeitsauftrag',card.text,s=>{
    updateNativeGaps(card,s);
    card.text=s;if(card.type==='gapfill')syncGaps();change();
  },{rows:Math.min(7,Math.max(3,Math.ceil(card.text.length/44)+1)),placeholder:'Was soll die Klasse tun?'});
  host.replaceChildren(pair,field('Arbeitsauftrag',prompt),body);
  const onList=(a,i)=>s=>{a[i]=s;change();};
  function positionButtons(parent,items,index,name,refresh){
    const shift=by=>{
      const dest=index+by;if(dest<0||dest>=items.length)return;
      items.splice(dest,0,items.splice(index,1)[0]);refresh();change();
      parent.children[dest]?.querySelector('input[type="text"]')?.focus();
    };
    const up=button('↑',()=>shift(-1)),down=button('↓',()=>shift(1));
    up.setAttribute('aria-label',name+' nach oben');down.setAttribute('aria-label',name+' nach unten');
    up.title='Nach oben';down.title='Nach unten';
    up.disabled=index===0;down.disabled=index===items.length-1;
    return [up,down];
  }
  // Serialize the optional flag at the answer-contract boundary. Teachers can
  // rename a label without having to preserve or retype a control suffix.
  const optionalEnd=/\s*\(freiwillig\)\s*$/iu;
  function fieldRow(parent,fields,i,refresh){
    const row=node('div','','rnLine rnNamed'),name='Feld '+(i+1);
    const tools=node('div','','rnLine rnTools');
    let voluntary=optionalEnd.test(fields[i]);
    const update=()=>{
      const clean=box.value.replace(optionalEnd,'').trimEnd();
      fields[i]=clean&&voluntary?clean+' (freiwillig)':clean;change();
    };
    const box=input(name,fields[i].replace(optionalEnd,''),update,{max:80,placeholder:name});
    const flag=check(name+' freiwillig',voluntary,v=>{voluntary=v;update();});
    flag.querySelector('span').textContent='Freiwillig';
    const del=button('×',()=>{fields.splice(i,1);refresh();change();});
    del.setAttribute('aria-label',name+' entfernen');del.disabled=fields.length<=2;
    tools.append(flag,...positionButtons(parent,fields,i,name,refresh),del);
    row.append(box,tools);parent.append(row);
  }
  const gapFields=node('div','','rnStack');
  function syncGaps(){
    const n=(card.text.match(/_{3,}/gu)||[]).length;
    if(n===gapFields.children.length&&n===card.gaps.length)return;
    card.gaps=Array.from({length:Math.min(n,100)},(_,i)=>card.gaps[i]||'');
    gapFields.replaceChildren();
    card.gaps.forEach((s,i)=>{
      const name='Lösung für Lücke '+(i+1);
      gapFields.append(field(name,input(name,s,onList(card.gaps,i),{max:1000,placeholder:'Lösung oder Alternativen mit |'})));
    });
  }
  const type=card.type;
  if(['multi','single','dropdown'].includes(type)){
    const many=type==='multi';
    const options=node('div','','rnStack');
    const plus=button('Antwort hinzufügen',()=>{
      card.options.push({text:'',correct:false});draw();change();options.lastElementChild.querySelector('input[type="text"]').focus();
    });
    const draw=()=>{
      options.replaceChildren();plus.disabled=card.options.length>=20;
      card.options.forEach((o,i)=>{
        const name='Antwort '+(i+1),row=node('div','','rnLine rnChoice');
        const mark=check(name+' richtig',o.correct,v=>{
          if(!many)card.options.forEach(x=>{x.correct=false;});
          o.correct=v;change();
        },!many);
        const text=input(name,o.text,v=>{o.text=v;change();},{max:1000,placeholder:name});
        const del=button('×',()=>{card.options.splice(i,1);draw();change();});
        del.disabled=card.options.length<=2;del.setAttribute('aria-label',name+' entfernen');
        const tools=node('div','','rnLine rnTools');
        tools.append(...positionButtons(options,card.options,i,name,draw),del);
        row.append(mark,text,tools);options.append(row);
      });
    };
    draw();
    body.append(node('strong',many?'Alle richtigen Antworten markieren':'Eine richtige Antwort markieren'),options,plus);
    if(many)body.append(node('small','Eine falsche Wahl hebt eine richtige auf. Mindestens 0 Punkte.'));
  }else if(type==='gapfill'){
    const insert=button('Lücke einsetzen',()=>{
      const a=prompt.selectionStart,b=prompt.selectionEnd,value=card.text.slice(a,b);
      const before=card.text.slice(0,a);
      if(/_|\n/u.test(value)||before.endsWith('_')||card.text[b]==='_'||card.text.length+3-(b-a)>2000)return;
      const i=(before.match(/_{3,}/gu)||[]).length;
      prompt.setRangeText('___',a,b,'end');card.gaps.splice(i,0,value.trim());
      if(card.gapColors)card.gapColors.splice(i,0,'');
      card.text=prompt.value;syncGaps();change();
      gapFields.querySelectorAll('input')[i]?.focus();
    });
    body.append(insert,node('small','Markiere im Auftrag ein Wort oder eine Zahl und setze eine Lücke ein. Jede Lücke erscheint als ___. Die Lösungen stehen nur hier.'),gapFields);
    syncGaps();
  }else if(type==='truefalse'){
    const pick=select('Richtige Aussage',[['','Wählen …'],['true','Richtig'],['false','Falsch']],
      typeof card.correctBoolean==='boolean'?String(card.correctBoolean):'',v=>set('correctBoolean')(v?v==='true':undefined));
    body.append(field('Lösung',pick));
  }else if(type==='number'){
    const line=node('div','','rnGrid');
    for(const [prop,label] of [['numericAnswer','Ergebnis'],['unit','Einheit'],['tolerance','Toleranz']])
      line.append(field(label,input(label,card[prop]??(prop==='tolerance'?'0':''),set(prop),{max:60,decimal:prop!=='unit'})));
    body.append(line);
  }else if(type==='visual'){
    editNativeTable(body,card,change);
  }else{
    const picker=node('div','','rnStack'),custom=node('div','','rnStack');
    const fields=card.fields??(card.fields=[]);
    const preset=select('Antwortfelder',[['one','Ein freies Feld'],['steps','Gegeben, Gesucht, Rechenweg, Antwort'],
      ['proof','Rechnung und Begründung'],['custom','Eigene Felder']],fields.length?'custom':'one',v=>{
        card.fields=v==='one'?[]:v==='steps'?['Gegeben','Gesucht','Rechenweg','Antwortsatz']:
          v==='proof'?['Rechnung','Begründung']:fields.length?fields:['Erstes Feld','Zweites Feld'];
        if(card.fields.length)card.automatic=false;
        redraw();change();
      });
    picker.append(field('Antwortfelder',preset));
    if(fields.length){
      const fold=node('details','','rnFold');
      fold.append(node('summary',fields.length+' Felder bearbeiten'),custom);fold.open=fields.length<=4;
      const rows=node('div','','rnStack');
      const add=button('Feld ergänzen',()=>{fields.push('');draw();change();rows.lastElementChild.querySelector('input[type="text"]').focus();});
      function draw(){
        rows.replaceChildren();add.disabled=fields.length>=28;
        fold.querySelector('summary').textContent=fields.length+' Felder bearbeiten';
        fields.forEach((v,i)=>fieldRow(rows,fields,i,draw));
      }
      custom.append(rows,add,node('small','Freiwillige Felder dürfen leer bleiben. Alle Eingaben gehören zur selben Antwort.'));
      draw();picker.append(fold);
    }else{
      picker.append(check('Kurze Antwort automatisch vergleichen',card.automatic,v=>{card.automatic=v;redraw();change();}));
    }
    const keys=card.keys??(card.keys=[]);
    if(!keys.length)keys.push('');
    const off=card.automatic&&!fields.length;
    const label=off?'Richtige Antwort':'Musterlösung und Bewertung für Wilma';
    const group=node('div','','rnStack rnPrivate');
    const list=node('div','','rnStack');
    const add=button(off?'Alternative ergänzen':'Weitere Musterlösung',()=>{keys.push('');drawKeys();change();list.lastElementChild.querySelector('textarea').focus();});
    function drawKeys(){
      list.replaceChildren();add.disabled=keys.length>=20;
      keys.forEach((s,i)=>{
        const title=label+(i?' '+(i+1):'');
        const box=input(title,s,onList(keys,i),{rows:off?2:5,max:1000,placeholder:off?'Zulässige Antwort':'Lösung, Teilpunkte und gleichwertige Rechenwege'});
        const line=node('div','','rnStack');
        line.append(field(title,box));list.append(line);
        if(keys.length>1)line.append(button('Eintrag entfernen',()=>{keys.splice(i,1);drawKeys();change();}));
      });
    }
    drawKeys();
    group.append(node('small',off?'Nur für die Lehrkraft':'Nur für die Lehrkraft · Über die Punkte entscheidest du.'),list,add);
    body.append(picker,group);
  }
  const art=node('div','','rnGrid');
  const motifs=card.keep?[['keep','Bisherige Zeichnung'],...nativeArtList]:nativeArtList;
  art.append(field('Eigenes Motiv',select('Eigenes Motiv',motifs,card.keep?'keep':card.motif,v=>{
    if(v!=='keep'){delete card.keep;card.motif=v;}
    redraw();change();
  })));
  if(card.motif)art.append(field('Farbe',select('Farbe',nativeColours,card.colour||'teal',set('colour'))));
  host.append(art);
  if(card.motif)host.append(check('Motiv im Alternativtext nicht benennen',card.neutral,set('neutral')));
  if(card.visualGuess)host.append(node('small','Zwei Räder im Bild erkannt. Prüfe, ob die neue Zeichnung fachlich passt.'));
  else if(card.motif)host.append(node('small','Neu gezeichnet. Preise und wichtige Angaben gehören in den Arbeitsauftrag.'));
  else host.append(node('small','Im neuen Entwurf werden keine Bildausschnitte aus dem PDF gespeichert.'));
}

export function previewNativeCard(card,host,index,cache){
  const doc=host.ownerDocument,{node}=remyControls(doc);
  const title=node('div','','rnCaption');
  title.append(node('strong','Aufgabe '+(index+1)),node('span',(card.points?String(card.points).replace('.',','):'–')+' P'));
  const column=node('section','','rnStudent');
  host.replaceChildren(column);column.append(title);
  const text=node('div','','rnQuestion');
  column.append(text);
  // Construct independently from the public prompt, never inject private keys
  // into previews, aria labels or the serialized DOM.
  if(card.type==='gapfill'){
    const parts=card.text.split(/_{3,}/u);
    parts.forEach((v,i)=>{
      if(i){
        const box=node('input','','rnBlank');box.setAttribute('aria-label','Lücke '+i);box.autocomplete='off';text.append(box);
      }
      text.append(doc.createTextNode(v));
    });
  }else text.textContent=card.text;
  if(card.motif||card.keep){
    const key=[card.motif,card.colour,card.neutral].join('/');
    try{
      if(card.motif&&!cache.has(key))cache.set(key,nativeIllustration(doc,card.motif,card.colour,card.neutral));
      const image=card.keep||cache.get(key);
      const img=node('img');img.src=image.imageDataUrl;img.alt=image.imageAlt;column.append(img);
    }catch{column.append(node('small','Motiv nicht verfügbar.'));}
  }
  const answer=node('div','','rnStack');column.append(answer);
  const choice=(v,radio)=>{
    const l=node('label','','rnPreviewOption'),box=node('input');
    box.type=radio?'radio':'checkbox';if(radio)box.name='rnStudentSelection';
    l.append(box,node('span',v));answer.append(l);
  };
  if(card.type==='single'||card.type==='multi')card.options.forEach(o=>choice(o.text,card.type==='single'));
  if(card.type==='dropdown'){
    const select=node('select');select.setAttribute('aria-label','Auswahl');
    select.append(node('option','Bitte wählen …'),...card.options.map(o=>node('option',o.text)));answer.append(select);
  }
  if(card.type==='truefalse'){choice('Richtig',true);choice('Falsch',true);}
  if(card.type==='number'){
    const line=node('label','','rnLine'),box=node('input');box.inputMode='decimal';box.placeholder='Ergebnis';
    line.append(box,node('span',card.unit));answer.append(line);
  }
  if(card.type==='text'){
    let mounted=false;
    try{
      const data=compileNativeCard(card,'preview',index+1);
      text.textContent=learnerPrompt(data);
      mounted=mountAnswerFields(answer,{type:'text',text:data.text,manualReview:data.manualReview});
    }catch{ /* Keep the answer surface usable while a field label is edited. */ }
    if(!mounted){
      const box=node('textarea');box.setAttribute('aria-label','Antwort');box.rows=4;box.placeholder='Deine Antwort';answer.append(box);
    }
  }
  if(card.type==='visual'){
    const scroll=node('div','','rnScroll'),table=node('table'),head=node('tr');
    const spec=card.table.spec;
    table.className=spec.columns.length<=3?'rnNarrow':'rnWide';
    showNativeTableTitle(table,card.table);
    head.append(...spec.columns.map(s=>{const th=node('th',s);th.scope='col';return th;}));table.append(head);
    for(const [i,row] of spec.rows.entries()){
      const line=node('tr');
      row.forEach((c,j)=>{
        const cell=node('td');cell.dataset.title=spec.columns[j];
        if(!c.input)cell.textContent=c.text;
        else{const box=node('input');box.setAttribute('aria-label','Zeile '+(i+1)+' · '+spec.columns[j]);box.autocomplete='off';if(spec.answerMode==='numeric')box.inputMode='decimal';cell.append(box);}
        line.append(cell);
      });
      table.append(line);
    }
    scroll.append(table);answer.append(scroll);
    if(card.note)answer.append(node('small','Nebenrechnung freiwillig · wird nicht abgegeben'));
  }
}
