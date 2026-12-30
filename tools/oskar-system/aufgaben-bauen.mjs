// OSKAR-0b9f576c. Reproduce the private authoring demo from the audited originals.
// Never import this build script into a browser. No API credentials, grading or publication.
// Each earlier API preview is a data-only snapshot, extracted exclusively from the
// hidden data div of laborbericht/fokus/<id>/Ausprobieren.html on commit
// a91498074d6292e0541f891fb7aae8d4c12913f7. No candidate JS goes into this bundle.
// words provides the text dictionary. Row = [prompt, material, first child or score, ...choices].
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'

const archive=[{"id":"M01-V05","title":"Stromkreis prüfen durch gezieltes Trennen","total":22,"passed":14,"decision":"Offen zurückgestellt","words":["Trenne zuerst genau eine Stelle.","Zu Beginn leuchten alle drei Lampen. 1 liegt im gemeinsamen Stück; danach teilen sich zwei Wege mit 2 und 3. Trenne genau eine Stelle und prüfe danach genau eine Lampe.","Stelle K2 trennen","Stelle K3 trennen","Stelle K1 trennen","Prüfe jetzt genau eine Lampe.","An der getrennten Stelle fällt 2 sofort aus. Mehr siehst du noch nicht sicher.","2 prüfen","3 prüfen","1 prüfen","An der getrennten Stelle fällt 3 sofort aus. Mehr siehst du noch nicht sicher.","An der getrennten Stelle fällt 1 sofort aus. Mehr siehst du noch nicht sicher.","Deute nun deine Trennung mit dieser Prüfung.","Prüfung: 2 ist aus.","Der getrennte Teil lag im gemeinsamen Weg.","Nur ein eigener Weg wurde abgetrennt.","Dafür reicht meine Prüfung noch nicht.","Prüfung: 3 ist an.","Prüfung: 1 ist an.","Prüfung: 2 ist an.","Prüfung: 3 ist aus.","Prüfung: 1 ist aus.","Fertig."],"rows":[[0,1,1,2,3,4],[5,6,4,7,8,9],[5,10,7,7,8,9],[5,11,10,7,8,9],[12,13,13,14,15,16],[12,17,16,14,15,16],[12,18,19,14,15,16],[12,19,22,14,15,16],[12,20,25,14,15,16],[12,18,28,14,15,16],[12,13,31,14,15,16],[12,20,34,14,15,16],[12,21,37,14,15,16],[22,13,0],[22,13,1],[22,13,0],[22,17,0],[22,17,2],[22,17,0],[22,18,0],[22,18,2],[22,18,0],[22,19,0],[22,19,2],[22,19,0],[22,20,0],[22,20,1],[22,20,0],[22,18,0],[22,18,2],[22,18,0],[22,13,1],[22,13,0],[22,13,0],[22,20,1],[22,20,0],[22,20,0],[22,21,1],[22,21,0],[22,21,0]]},{"id":"M02-V03","title":"Sichtfeld mit Sperre: Quelle durch Gegenprobe identifizieren","total":22,"passed":3,"decision":"Offen zurückgestellt","words":["Prüfe die Behauptung mit einer Sperre.","Muster: A→links+mitte, B→mitte+rechts, C→links+rechts. Start: Mitte zeigt Signal. Schließe erst genau ein Fenster.","Fenster links schließen","Fenster mitte schließen","Fenster rechts schließen","Wähle eine Prüfluke.","Geschlossen: links. Jetzt siehst du nur Teilbefund: rechts zeigt eine schwache Spur, mitte ist noch ungeprüft.","Prüfluke mitte öffnen","Prüfluke rechts öffnen","Geschlossen: mitte. Jetzt siehst du nur Teilbefund: links zeigt eine schwache Spur, rechts ist noch ungeprüft.","Prüfluke links öffnen","Geschlossen: rechts. Jetzt siehst du nur Teilbefund: mitte zeigt eine schwache Spur, links ist noch ungeprüft.","Wähle die Quelle.","Geschlossen: links. Neue Beobachtung an mitte: Signal. Die andere offene Luke bleibt schwach sichtbar. Welche Quelle erklärt den Start-Hinweis?","Quelle A","Quelle B","Quelle C","Geschlossen: links. Neue Beobachtung an rechts: kein Signal. Die andere offene Luke bleibt ungeprüft. Welche Quelle erklärt den Start-Hinweis?","Geschlossen: mitte. Neue Beobachtung an links: Signal. Die andere offene Luke bleibt ungeprüft. Welche Quelle erklärt den Start-Hinweis?","Geschlossen: mitte. Neue Beobachtung an rechts: kein Signal. Die andere offene Luke bleibt schwach sichtbar. Welche Quelle erklärt den Start-Hinweis?","Geschlossen: rechts. Neue Beobachtung an links: Signal. Die andere offene Luke bleibt schwach sichtbar. Welche Quelle erklärt den Start-Hinweis?","Geschlossen: rechts. Neue Beobachtung an mitte: Signal. Die andere offene Luke bleibt ungeprüft. Welche Quelle erklärt den Start-Hinweis?","Auftrag beendet.","Deine Entscheidung wurde geprüft."],"rows":[[0,1,1,2,3,4],[5,6,4,7,8],[5,9,6,10,8],[5,11,8,10,7],[12,13,10,14,15,16],[12,17,13,14,15,16],[12,18,16,14,15,16],[12,19,19,14,15,16],[12,20,22,14,15,16],[12,21,25,14,15,16],[22,23,2],[22,23,0],[22,23,0],[22,23,1],[22,23,0],[22,23,0],[22,23,1],[22,23,0],[22,23,0],[22,23,2],[22,23,0],[22,23,0],[22,23,1],[22,23,0],[22,23,0],[22,23,1],[22,23,0],[22,23,0]]},{"id":"M03-V03","title":"Zahlmaschine mit Schaltertest","total":22,"passed":0,"decision":"Offen zurückgestellt","words":["Schalte genau ein Modul ab, teste dann eine Zahl und entscheide.","Kandidaten: A: +4 dann ·2 oder B: ·5 dann +1.","erstes Modul ausschalten","zweites Modul ausschalten","Wähle jetzt eine Testzahl.","Kandidaten: A: +4 dann ·2 oder B: ·5 dann +1. Das erste Modul ist aus. Sichtbar bleibt nur: A wirkt wie ·2, B wirkt wie +1.","1","0","3","Kandidaten: A: +4 dann ·2 oder B: ·5 dann +1. Das zweite Modul ist aus. Sichtbar bleibt nur: A wirkt wie +4, B wirkt wie ·5.","Welche volle Regel passt zu diesem Befund?","Kandidaten: A: +4 dann ·2 oder B: ·5 dann +1. Erstes Modul aus. Testzahl 1 ergibt 2.","A: +4 dann ·2","B: ·5 dann +1","Kandidaten: A: +4 dann ·2 oder B: ·5 dann +1. Erstes Modul aus. Testzahl 0 ergibt 0.","Kandidaten: A: +4 dann ·2 oder B: ·5 dann +1. Erstes Modul aus. Testzahl 3 ergibt 6.","Kandidaten: A: +4 dann ·2 oder B: ·5 dann +1. Zweites Modul aus. Testzahl 1 ergibt 5.","Kandidaten: A: +4 dann ·2 oder B: ·5 dann +1. Zweites Modul aus. Testzahl 0 ergibt 4.","Kandidaten: A: +4 dann ·2 oder B: ·5 dann +1. Zweites Modul aus. Testzahl 3 ergibt 7.","Fertig.","Kandidaten: A: +4 dann ·2 oder B: ·5 dann +1. Testzahl 1 ergab 2.","Kandidaten: A: +4 dann ·2 oder B: ·5 dann +1. Testzahl 0 ergab 0.","Kandidaten: A: +4 dann ·2 oder B: ·5 dann +1. Testzahl 3 ergab 6.","Kandidaten: A: +4 dann ·2 oder B: ·5 dann +1. Testzahl 1 ergab 5.","Kandidaten: A: +4 dann ·2 oder B: ·5 dann +1. Testzahl 0 ergab 4.","Kandidaten: A: +4 dann ·2 oder B: ·5 dann +1. Testzahl 3 ergab 7."],"rows":[[0,1,1,2,3],[4,5,3,6,7,8],[4,9,6,6,7,8],[10,11,9,12,13],[10,14,11,12,13],[10,15,13,12,13],[10,16,15,12,13],[10,17,17,12,13],[10,18,19,12,13],[19,20,1],[19,20,0],[19,21,2],[19,21,0],[19,22,2],[19,22,0],[19,23,1],[19,23,0],[19,24,2],[19,24,0],[19,25,2],[19,25,0]]},{"id":"M04-V03","title":"Quellenkette mit Widerruf trennen","total":22,"passed":0,"decision":"Offen zurückgestellt","words":["Widerrufe genau einen Weitergabeschritt. Entscheide danach, ob die zwei Meldungen noch unabhängig belegt sind oder nur dieselbe Quelle doppelt zählen.","Zwei Meldungen melden: Probe startet heute. Das Schwarze Brett gibt beide weiter. Zusätzlich gibt es direkte Hinweise von Bibliothek.","Schwarzes Brett → Rechte Meldung zu „Probe startet heute“","Bibliothek → Linke Meldung zu „Probe startet heute“","Büro → Schwarzes Brett","Schwarzes Brett → Linke Meldung zu „Probe startet heute“","Bibliothek → Rechte Meldung zu „Probe startet heute“","Folgere aus der veränderten Kette.","Widerrufen: Schwarzes Brett → Rechte Meldung zu „Probe startet heute“. Übrig links: Büro / Bibliothek. Übrig rechts: Bibliothek.","Unabhängig belegt","Nur dieselbe Herkunft oder zu schwach","Widerrufen: Bibliothek → Linke Meldung zu „Probe startet heute“. Übrig links: Büro. Übrig rechts: Büro / Bibliothek.","Widerrufen: Büro → Schwarzes Brett. Übrig links: Bibliothek. Übrig rechts: Bibliothek.","Widerrufen: Schwarzes Brett → Linke Meldung zu „Probe startet heute“. Übrig links: Bibliothek. Übrig rechts: Büro / Bibliothek.","Widerrufen: Bibliothek → Rechte Meldung zu „Probe startet heute“. Übrig links: Büro / Bibliothek. Übrig rechts: Büro.","Abgeschlossen.","Übrig links: Büro / Bibliothek. Übrig rechts: Bibliothek.","Übrig links: Büro. Übrig rechts: Büro / Bibliothek.","Übrig links: Bibliothek. Übrig rechts: Bibliothek.","Übrig links: Bibliothek. Übrig rechts: Büro / Bibliothek.","Übrig links: Büro / Bibliothek. Übrig rechts: Büro."],"rows":[[0,1,1,2,3,4,5,6],[7,8,6,9,10],[7,11,8,9,10],[7,12,10,9,10],[7,13,12,9,10],[7,14,14,9,10],[15,16,0],[15,16,1],[15,17,2],[15,17,0],[15,18,0],[15,18,1],[15,19,0],[15,19,1],[15,20,0],[15,20,1]]},{"id":"M05-V03","title":"Salzprobe durch Verdünnen statt Ablesen","total":22,"passed":21,"decision":"Offen zurückgestellt","words":["Waehle ein Glas fuer die Wasserzugabe.","Glas A: 120 ml. Glas B: 140 ml. Zwei Deutungen sind offen: I gleiche Anfangskonzentration, II nur gleich viel Salz. Du gibst genau 20 ml Wasser in ein Glas und vergleichst dann erneut per Vergleichsprobe.","Glas A verduennen","Glas B verduennen","Ziehe die beste Folgerung aus dieser Gegenprobe.","Du hast Glas A verduennt. Jetzt: A 140 ml, B 140 ml. Wenn I gilt: A wirkt schwaecher als B. Wenn II gilt: Beide wirken gleich stark. Die Vergleichsprobe zeigt: A wirkt schwaecher als B.","Das spricht fuer gleiche Anfangskonzentration.","Das spricht fuer nur gleich viel Salz.","Die Probe spricht gegen nur gleich viel Salz.","Mit dieser Probe kann man die Deutungen nicht trennen.","Beide Deutungen bleiben gleich gut moeglich.","Du hast Glas B verduennt. Jetzt: A 120 ml, B 160 ml. Wenn I gilt: A wirkt staerker als B. Wenn II gilt: A wirkt staerker als B. Die Vergleichsprobe zeigt: A wirkt staerker als B.","Die Abgabe ist abgeschlossen.","A 140 ml, B 140 ml. Wenn I: A wirkt schwaecher als B. Wenn II: Beide wirken gleich stark. Beobachtung: A wirkt schwaecher als B.","A 120 ml, B 160 ml. Wenn I: A wirkt staerker als B. Wenn II: A wirkt staerker als B. Beobachtung: A wirkt staerker als B."],"rows":[[0,1,1,2,3],[4,5,3,6,7,8,9,10],[4,11,8,6,7,8,9,10],[12,13,2],[12,13,0],[12,13,2],[12,13,0],[12,13,0],[12,14,0],[12,14,0],[12,14,0],[12,14,1],[12,14,0]]},{"id":"M06-V03","title":"Mikroskopbild durch Filtertest prüfen","total":22,"passed":8,"decision":"Offen zurückgestellt","words":["Lege genau einen Farbfilter auf und entscheide danach, welche Markierung den Fleck wirklich trägt.","Mischbild: Ein langer Fleck mittig wirkt graugrün; eine Nebenfärbung stört den Blick.","Rotfilter auflegen","Grünfilter auflegen","Blaufilter auflegen","Mit Rotfilter bleibt die Fleckstelle klar sichtbar, der grüne Schleier wird schwach.","Rot trägt den Fleck","Grün trägt den Fleck","mit diesem Filter nicht entscheidbar","die andere Farbe ist nur Störung","Mit Grünfilter wird die Fleckstelle unauffällig; sichtbar bleibt vor allem die überlagernde Schicht.","Mit Blaufilter werden Fleck und Umgebung fast gleich dunkel. Die Stelle bleibt nicht trennbar."],"rows":[[0,1,1,2,3,4],[0,5,4,6,7,8,9],[0,10,8,6,7,8,9],[0,11,12,6,7,8,9],[0,5,2],[0,5,0],[0,5,0],[0,5,2],[0,10,0],[0,10,0],[0,10,1],[0,10,0],[0,11,0],[0,11,0],[0,11,1],[0,11,0]]},{"id":"M07-V02","title":"Nahrungsnetz: Störfaktor durch gezieltes Entfernen trennen","total":22,"passed":22,"decision":"Gezielt überarbeiten","words":["Entferne zuerst genau eine Art.","Arten: Barsch 7, Grille 4, Kaefer 4, Schnecke 7. Pruefe, ob Barsch die Art Grille direkt frisst oder nur ueber Kaefer wirkt.","Barsch entfernen","Kaefer entfernen","Schnecke entfernen","Waehle jetzt die beste Deutung.","Nach Entfernen von Barsch: Barsch fehlt, Grille gleich, Kaefer gleich, Schnecke gleich.","Barsch frisst Grille direkt","Barsch wirkt auf Grille nur ueber Kaefer","mit dieser Probe nicht entscheidbar","Barsch hat keinen Einfluss auf Grille","Nach Entfernen von Kaefer: Barsch weniger, Grille mehr, Kaefer fehlt, Schnecke gleich.","Nach Entfernen von Schnecke: Barsch mehr, Grille mehr, Kaefer weniger, Schnecke fehlt.","Abgeschlossen."],"rows":[[0,1,1,2,3,4],[5,6,4,7,8,9,10],[5,11,8,7,8,9,10],[5,12,12,7,8,9,10],[13,6,0],[13,6,1],[13,6,1],[13,6,0],[13,11,0],[13,11,2],[13,11,0],[13,11,0],[13,12,0],[13,12,2],[13,12,0],[13,12,0]]}]
const original={
 'kern':'d3add286b620f418e36c331bf3e182e5a849be068d64310ca4185b60898af29d',
 'ziel':'c8275ea47af5db5f455a67d76ab963b8fc4aff4990aa1e8f2244667e7ee985b9',
 'aufsicht':'e3cac0f93f734969d85c159881af95ceabcba21a235ad924b910eebcd70e5a72',
 'raum':'75d4659873ea86309c9500331bce0d98df7418ea5803e251cc534f96a42ff6a6',
 'probe':'d644e10c569386c7d26904c16359070c5dc5e0c5c7b687ab3be0c44bf160eeca',
 'blind-probe':'f7f77d7ddb4defb7c75d3c9c222b3f1f71ea951f40a06cb8ae172eb22cec5f2c',
 'blind-raum':'1e0da847e0b2969254b7f5f1a2db472069cfd34b1e8df3833fb66a7eff158159',
 'raum-ui':'5f103a3e923bb3b18d60ba6a3613c70947f54a564a4c30d99b76b140719f313d',
 'probe-ui':'a6d9b710a4d0a4b054d174f97b6b914a59fac224b37a4c54a2dee7252fb5d478'
}

export async function buildTasks(base=process.env.OSKAR_WERKBANK||'results/tools/oskar-werkbank') {
  const sources={}
  for(const [name,digest] of Object.entries(original)){
    const raw=readFileSync(resolve(base,name+'.mjs'),'utf8')
    if(createHash('sha256').update(raw).digest('hex')!==digest) throw Error('Werkbank prüfen · '+name)
    sources[name]=raw.replace(/^import .*$/gm,'').replace(/^export /gm,'')
  }
  const {execute}=await import(pathToFileURL(resolve(base,'kern.mjs')))
  const reports=execute({op:'check'}).reports
  if(reports.length!==10||reports.some(r=>r.passed!==20||r.solved!==20||r.issues.length))throw Error('Werkbank unvollständig')
  for(const {id,words,rows} of archive){
    const paths=new Set()
    function inspect(idx){
      if(paths.has(idx)||!rows[idx])throw Error(id)
      paths.add(idx)
      const [p,m,k,...choices]=rows[idx]
      if(![p,m,...choices].every(n=>typeof words[n]==='string'))throw Error(id)
      if(!choices.length&&!([0,1,2].includes(k)))throw Error(id)
      choices.forEach((v,i)=>inspect(k+i))
    }
    inspect(0)
    if(paths.size!==rows.length)throw Error(id)
  }
  const code=[
    '// Private synthetic admin demo. Rebuild via node tools/oskar-system/aufgaben-bauen.mjs.',
    '// Never use as a student delivery surface. Embedded solutions are for local testing only.',
    'const aufgabenKern=(()=>{',
    ...[['space','raum','models'],['proof','probe','models'],['spaceUI','raum-ui','mounts'],['proofUI','probe-ui','mounts']]
      .map(([symbol,file,field])=>'const '+symbol+'=(()=>{\n'+sources[file]+'\nreturn '+field+';})();'),
    'const monitor=()=>({reports:'+JSON.stringify(reports)+'});', sources.kern,
    'const archive='+JSON.stringify(archive),
    formatHint.toString(),
    'const hint=(family,seed)=>formatHint(execute,family,seed)',
    createView.toString(),
    'return {execute,hint,mount:root=>createView(root,execute,catalog,{...spaceUI,...proofUI},archive,hint)}',
    '})();',
    'export function mountAufgaben(root){return aufgabenKern.mount(root)}',
    'export function werkbankVersuch(request){return aufgabenKern.execute(request)}',
    'export function werkbankHinweis(family,seed){return aufgabenKern.hint(family,seed)}',
    'export const familien = Object.freeze(werkbankVersuch({op:"list"}).map(x=>x.id))',''
  ].join('\n')
  if(/<\/script|\bimport\s*\(|\bfetch\s*\(/i.test(code))throw Error('Unzulässige Inhalte')
  return code
}

if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  writeFileSync(new URL('./aufgaben.mjs',import.meta.url),await buildTasks())
}

function formatHint(execute,family,seed){
  const {revision,prompt,data:d}=execute({op:'open',id:family,seed})
  const {subject,grade,action:goal,title}=execute({op:'list'}).find(x=>x.id===family)
  // These are the visible fields of the existing ten renderers only. Do not copy
  // answers, example IDs, scores, model code or any state entered in the UI.
  const sourceText={
    weg:()=> 'Koordinatenfeld von 0 bis 8. A ('+d.start.join(' | ')+'), B ('+d.target.join(' | ')+').',
    schnitt:()=> 'Zwei Streifen A und B mit je 20 gleich großen Feldern.',
    bezug:()=> 'Erste Gruppe mit '+d.sample+' Kindern, davon '+d.riders+' mit dem Rad. Zweite Gruppe mit '+d.group+' Kindern.',
    uhr:()=> 'Abfahrt '+d.startText+', Ankunft '+d.endText+'.',
    reise:()=> '„'+d.target+'“ · '+d.sentences.join(' / '),
    plural:()=> d.words.join(' ')+'. Markiertes Subjekt „'+d.words.slice(d.start,d.start+2).join(' ')+'“.',
    temperatur:()=> 'Start bei '+d.start+' °C. Änderungen '+d.changes.join(' °C und ')+' °C.',
    gegenbeispiel:()=> 'Regel A ab '+d.limits[0]+' Punkten, Regel B ab '+d.limits[1]+' Punkten. Zulässige Werte von 0 bis '+d.max+'.',
    wertkarten:()=> d.count+' Karten mit je '+d.low+' € oder '+d.high+' €. Zielwert '+d.total+' €.',
    schaltplan:()=> 'Von sechs Lampen leuchten zu Beginn '+d.start.join(', ')+'. Taste A schaltet '+d.buttons[0].join(', ')+', Taste B schaltet '+d.buttons[1].join(', ')+'.'
  }[family]()
  return {kind:'werkbank',family,seed,revision,prompt,sourceText,subject,grade,goal,title}
}

function createView(root,execute,catalog,players,archive,hint){
  const doc=root.ownerDocument
  const node=(parent,tag,text='',cls='')=>{
    const item=doc.createElement(tag)
    if(cls)item.className=cls
    if(text)item.textContent=text
    parent.append(item)
    return item
  }
  const button=(p,label,fn,cls='')=>{
    const b=node(p,'button',label,cls)
    b.type='button'
    b.addEventListener('click',fn)
    return b
  }
  const select=(p,title,options,update)=>{
    const label=node(p,'label',title,'small strong')
    const menu=node(label,'select','','gap')
    for(const [key,value] of options)node(menu,'option',value).value=String(key)
    menu.addEventListener('change',()=>update(menu.value))
    return menu
  }
  const publicEvent=detail=>doc.dispatchEvent(new CustomEvent('oskar:modell',{detail}))
  root.replaceChildren()
  const wrap=node(root,'article','','panel osk-task')
  node(wrap,'style',`
    .osk-task{overflow-wrap:anywhere;min-width:0}
    .osk-task .ot-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(255px,100%),1fr));gap:16px;align-items:end}
    .osk-task label,.osk-task select,.osk-task option{min-width:0;max-width:100%}
    .osk-task .ot-paper{display:grid;gap:15px;min-width:0}
    .osk-task .ot-paper>*,.osk-task .ot-grid>*{min-width:0}
    .osk-task .ot-material{white-space:pre-line;font-size:1.04rem}
    .osk-task .ot-choices{display:grid;gap:10px;justify-items:stretch}
    .osk-task .ot-choices button{justify-content:flex-start;text-align:left;white-space:pre-line;line-height:1.45}
    .osk-task .ot-sum{border-left:4px solid #e5a436;background:#fff3dc;padding:14px;border-radius:8px;color:#563c0d}
    .osk-task .ot-report{background:#e2f5ee;padding:14px;border-radius:10px;color:#064c41}
    .osk-task .ot-report p,.osk-task .ot-sum p{margin:5px 0}
    .osk-task .ot-paper h3:focus{outline:none}
    .osk-task .ot-paper h3:focus-visible{outline:2px solid #2655a9;outline-offset:3px}
    .osk-task .ot-grid select{font-size:1rem}
    .osk-task .ot-criteria{display:flex;flex-wrap:wrap;gap:8px}
    .osk-task .ot-criteria .tag{font-weight:550}
    .osk-task .gp-subject:before{content:'Subjekt · ';font-size:.82rem;font-weight:450}
    @media(max-width:520px){.osk-task .buttons>button{flex:auto}.osk-task .gp-row.gp-even{flex-direction:column;align-items:stretch}}
  `)
  const models=execute({op:'list'})
  const result=node(wrap,'div','','line')
  node(result,'h2','Aufgaben selbst ausprobieren')
  node(result,'span','Keine Noten','tag warm')
  node(wrap,'p','Die Entwürfe stammen aus früheren API-Runden. Die Werkbank zeigt die zehn bekannten Formate, an denen das Labor seine Prüfverfahren testet.','sub')
  const tabs=node(wrap,'div','','buttons tools space')
  let series='archiv',family=models[0].id,seed=0,archiveIndex=0,epoch=0
  const api=button(tabs,'7 API-Entwürfe',()=>switchTo('archiv'))
  const bench=button(tabs,'10 Werkbankformate',()=>switchTo('werkbank'))
  const head=node(wrap,'div','','ot-grid space')
  const paper=node(wrap,'div','','ot-paper space')
  const questions=[
    'Kannst du über zwei unterschiedliche Trennstellen zur gleichen Deutung kommen? Prüfe, ob die Punkte zu beiden Wegen passen.',
    'Unterscheide die Quellen mit einer Sperre. Würdest du gleich viele Punkte bekommen, wenn das Signal die Quellen gar nicht trennt?',
    'Teste eine zweite Zahl mit demselben Schalter. Liefern die beiden Maschinen damit unterscheidbare Ergebnisse?',
    'Widerrufe erst den linken und dann den rechten Hinweis. Sind gleichwertige Belege auch gleich bewertet?',
    'Verdünne im zweiten Durchgang das andere Glas. Kannst du die beiden Erklärungen in beiden Fällen auseinanderhalten?',
    'Wechsle nur den Filter. Reicht eine richtige Endauswahl, obwohl der Fleck nicht mehr erkennbar ist?',
    'Ändere nur den ersten Eingriff. Zeigt die Beobachtung jetzt wirklich, ob die Arten direkt voneinander abhängen?'
  ]
  function switchTo(next){
    if(series===next)return
    series=next
    render()
  }
  function render(){
    const current=++epoch
    api.setAttribute('aria-pressed',String(series==='archiv'))
    bench.setAttribute('aria-pressed',String(series==='werkbank'))
    head.replaceChildren()
    paper.replaceChildren()
    if(series==='archiv')showArchive(current)
    else showBench(current)
  }

  function showArchive(current){
    const task=archive[archiveIndex]
    const picker=select(head,'Früherer Entwurf',archive.map((x,i)=>[i,x.title]),value=>{
      archiveIndex=Number(value)
      render()
      head.querySelector('select').focus()
    })
    picker.value=String(archiveIndex)
    const path=[0]
    function draw(focus=false){
      if(epoch!==current)return
      const index=path.at(-1),[p,m,k,...options]=task.rows[index]
      const done=!options.length
      paper.replaceChildren()
      node(paper,'span',task.id+' · '+(done?'Versuch beendet':'Schritt '+path.length)+' · Vorbereitete Simulation','small muted')
      const prompt=node(paper,'h3',task.words[p])
      prompt.tabIndex=-1
      node(paper,'p',task.words[m],'box ot-material')
      const choices=node(paper,'div','','ot-choices')
      options.forEach((value,i)=>button(choices,task.words[value],()=>{
        if(path.at(-1)!==index)return
        path.push(k+i)
        draw(true)
      }))
      if(done){
        const feedback=node(paper,'div','','ot-sum')
        feedback.setAttribute('role','status')
        node(feedback,'strong','Simulierte Wertung · '+k+' von 2 Punkten')
        node(feedback,'p',questions[archiveIndex])
        node(feedback,'p','Damals bestanden '+task.passed+' von '+task.total+' technischen Fällen. '+task.decision+'. Kein Nachweis einer fairen Bewertung.','small')
      }
      if(path.length>1){
        const steps=node(paper,'details')
        node(steps,'summary','Bisherige Entscheidungen')
        const list=node(steps,'ol')
        path.slice(1).forEach((choice,i)=>{
          const previous=task.rows[path[i]]
          node(list,'li',task.words[previous[3+choice-previous[2]]])
        })
      }
      const controls=node(paper,'div','','buttons')
      button(controls,'Schritt zurück',()=>{if(path.length>1){path.pop();draw(true)}}).disabled=path.length===1
      button(controls,'Neu versuchen',()=>{path.length=1;draw(true)}).disabled=path.length===1
      if(focus)prompt.focus()
    }
    draw()
    node(head,'p','Jeweils die letzte gespeicherte Fassung aus insgesamt 22 Versuchen. Die Vorschau spielt die damaligen Entscheidungen und Ergebnisse nach.','small muted')
    publicEvent({kind:'archiv',family:task.id})
  }

  function showBench(current){
    const task=execute({op:'open',id:family,seed})
    const meta=models.find(x=>x.id===task.id)
    const model=catalog.find(x=>x.id===task.id)
    const selected=select(head,'Werkbankformat',models.map(x=>[x.id,x.title]),value=>{
      family=value
      seed=0
      render()
      head.querySelector('select').focus()
    })
    selected.value=family
    const selectedSeed=select(head,'Variante',Array.from({length:20},(_,i)=>[i,(i+1)+' von 20']),value=>{
      seed=Number(value)
      render()
      head.querySelectorAll('select')[1].focus()
    })
    selectedSeed.value=String(seed)
    node(paper,'p',meta.subject+' · Klasse '+meta.grade+' · Regression an einem bisherigen Format','small muted')
    node(paper,'h3',task.prompt,'ot-material')
    const view=node(paper,'div')
    const controls=node(paper,'div','','buttons')
    const check=button(controls,'Antwort prüfen',submit,'primary')
    button(controls,'Zurücksetzen',()=>{render();paper.querySelector('button,input')?.focus()})
    const status=node(paper,'div')
    status.hidden=true
    status.setAttribute('role','status')
    const comparison=node(paper,'div')
    let answer=null
    function clear(){
      status.hidden=true
      status.replaceChildren()
      comparison.replaceChildren()
    }
    function score(input){
      return execute({op:'score',id:task.id,seed:task.seed,revision:task.revision,answer:structuredClone(input)})
    }
    function submit(){
      if(epoch!==current||answer==null)return
      const invalid=[...view.querySelectorAll('input')].find(x=>!x.validity.valid)
      if(invalid){invalid.reportValidity();return}
      clear()
      const mark=score(answer)
      status.hidden=false
      status.className=mark.points===2?'ot-report':'ot-sum'
      node(status,'strong',mark.points===null?'Wertung offen':mark.points+' von '+mark.max+' Punkten · Technikprobe')
      node(status,'p',mark.manual||['Prüfe beide Entscheidungen noch einmal.','Ein Teil stimmt. Vergleiche deinen Weg mit einer anderen Lösung.','Beide Teile stimmen. Probiere einen zweiten Lösungsweg.'][mark.points])
      node(status,'p',meta.action,'small')
      const sample=model.make(task.seed)
      const details=node(comparison,'details')
      node(details,'summary','Mit den fünf synthetischen Testantworten vergleichen')
      node(details,'p','Das sind die hinterlegten Vergleichsfälle der Werkbank. Eine unabhängige Korrektur durch Wilma steht aus.','small muted')
      const group=node(details,'div','','buttons tools space')
      const target=node(details,'div','','space')
      const cases=[['solution','Muster'],['alternative','Alternative'],['partial','Teilantwort'],['wrong','Fehlversuch'],['blank','Leer']]
      for(const [key,label] of cases){
        const data=sample[key]??null
        const norm=score(data)
        const buttonNode=button(group,label+' · '+(norm.points===null?'offen':norm.points+'/2'),()=>{
          if(current!==epoch)return
          for(const b of group.children)b.setAttribute('aria-pressed',String(b===buttonNode))
          target.replaceChildren()
          node(target,'p',norm.manual|| (data===null?'Keine Eingabe.':'Gespeicherte Testantwort · Nur Ansicht'),'small muted')
          if(data!==null){
            const sampleView=node(target,'div','','space')
            players[task.id](sampleView,task.data,()=>{},structuredClone(data))
            for(const input of sampleView.querySelectorAll('button,input'))input.disabled=true
            sampleView.inert=true
          }
        })
      }
      node(comparison,'p','Nächste Übertragungsprobe · '+meta.transfer,'small muted space')
    }
    check.disabled=true
    players[task.id](view,task.data,value=>{
      if(epoch!==current)return
      answer=structuredClone(value)
      clear()
      check.disabled=value==null
    },null)
    publicEvent(hint(family,seed))
  }
  render()
}
