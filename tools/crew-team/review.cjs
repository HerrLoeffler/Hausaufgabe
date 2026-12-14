'use strict';
// Offline administrator utility. No network, provider client, credentials or automatic release.
const fs=require('node:fs');
const {randomBytes}=require('node:crypto');
const {cases,prepare,blind,report}=require('./experiment.cjs');
function scopes(){
 return cases.flatMap(c=>['single','team'].map(mode=>{
  const {spec}=prepare(c.id,mode);
  return {id:c.id,mode,profileId:spec.profileId+'-'+spec.scope.slice(0,20),scopeDigest:spec.scope,
   promptDigest:spec.prompt,bytes:spec.bytes,model:spec.body.model,maxOutputTokens:spec.body.max_output_tokens};
 }));
}
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const prompts={correct:'Stimmen Aufgabe und Lösung fachlich?',independent:'Muss die Klasse die Leistung selbst erbringen?',
 fair:'Sind die Teilpunkte fair und nachvollziehbar?',novel:'Entsteht eine neue Methode oder Kombination?',
 transfer:'Ist die Methode auch im Transferfall brauchbar?',critical:'Liegt ein schwerer Fehler oder ein Lösungshinweis vor?'};
function reviewForm(rows,key){
 const packet=blind(rows,key);
 const entries=packet.map((p,i)=>{
  const fields={'Ausgangsmaterial':p.material,'Auftrag für die Klasse':p.data.student,'Erwartete Lösung':p.data.solution,
   'Bewertung':p.data.points,'Denkhandlung':p.data.method,'Grenzfall':p.data.counter,'Transferfall':p.holdout};
  return '<fieldset data-id="'+p.id+'" data-revision="'+p.revision+'"><legend>'+ (i+1)+' / '+packet.length+' · '+escape(p.subject)+'</legend>'+
   Object.entries(fields).map(([label,value])=>'<p><b>'+label+'</b><br>'+escape(value)+'</p>').join('')+
   Object.entries(prompts).map(([k,q])=>'<label>'+q+'<select name="'+k+'" required><option value="">Offen</option><option value="yes">Ja</option><option value="no">Nein</option></select></label>').join('')+
   '<label>Nacharbeit in Minuten<input type="number" step="any" name="minutes" min="0" max="600" required></label></fieldset>';
 }).join('');
 return '<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'+
  '<title>GradeCrew · Fachprüfung</title><style>body{margin:40px auto;padding:0 20px;max-width:740px;font:17px/1.5 system-ui;color:#172e31;background:#f6f7f3}fieldset{min-width:0;background:white;overflow-wrap:anywhere;border:1px solid #bccdcc;border-radius:12px;padding:20px;margin:32px 0}legend{background:#193f43;color:white;padding:6px 12px;border-radius:7px}label{display:flex;justify-content:space-between;align-items:center;gap:14px;padding:9px 0;border-top:1px solid #dfe6e2}input,select,button,textarea{font:inherit;padding:8px;box-sizing:border-box}input,select{width:7em;flex-shrink:0}button{background:#15645a;border:0;color:white;border-radius:6px}textarea{width:100%;margin-bottom:40px}p{white-space:pre-line}</style>'+
  '<h1>GradeCrew · Fachprüfung</h1><p>Beurteile jeden Entwurf für die siebte Klasse einzeln. Prüfe für den Transfer gedanklich eine zweite Aufgabe mit der gleichen Methode. Ein bloßer Austausch von Namen zählt nicht als neue Methode. Die letzte Frage erfasst Ausschlussgründe.</p>'+
  '<p>Die Eingaben bleiben bis zum Schließen in diesem Fenster. Speichere den Ergebnistext anschließend getrennt.</p><form>'+entries+
  '<button>Bewertungen zusammenstellen</button></form><p id="status" role="status">Bitte alle Felder prüfen.</p><textarea aria-label="Ergebnistext" rows="5" readonly></textarea>'+
  '<script>const f=document.querySelector("form"),t=document.querySelector("textarea"),s=document.getElementById("status");'+
  'f.addEventListener("input",()=>{t.value="";s.textContent="Änderungen noch offen."});'+
  'f.addEventListener("submit",e=>{e.preventDefault();if(!f.checkValidity())return;const marks=Array.from(f.querySelectorAll("fieldset"),box=>{'+
  'const row={id:box.dataset.id,revision:box.dataset.revision};for(const el of box.elements)row[el.name]=el.name==="minutes"?Number(el.value):el.value==="yes";return row});'+
  't.value=JSON.stringify(marks);s.textContent="Den Ergebnistext vollständig kopieren und als JSON speichern.";t.focus();t.select()})</script></html>';
}
function execute([action,...args]){
 const json=f=>JSON.parse(fs.readFileSync(f,'utf8'));
 const write=(f,data)=>fs.writeFileSync(f,data,{mode:0o600,flag:'wx'});
 if(action==='scopes'&&args.length===0)return console.log(JSON.stringify(scopes(),null,2));
 if(action==='new-key'&&args.length===1)return write(args[0],randomBytes(32));
 if(action==='form'&&args.length===3)return write(args[2],reviewForm(json(args[0]),fs.readFileSync(args[1])));
 if(action==='report'&&args.length===3)return console.log(JSON.stringify(report(json(args[0]),json(args[2]),fs.readFileSync(args[1])),null,2));
 throw Error('Use scopes | new-key KEY | form ROWS KEY HTML | report ROWS KEY MARKS');
}
if(require.main===module)execute(process.argv.slice(2));
module.exports={scopes,reviewForm};
