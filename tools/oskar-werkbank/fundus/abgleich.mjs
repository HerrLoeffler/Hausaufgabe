// Private offline analysis. Never import or execute the game or include its assets or answers in a proposal.
import {readFileSync,statSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {isDeepStrictEqual as equal} from 'node:util';
import inventory from './inventar.json' with {type:'json'};
import prompt from './brief.json' with {type:'json'};
import filter from './dublette.cjs';
export const brief=JSON.stringify(prompt);
export const check=filter.check;

function demand(ok){if(!ok)throw Error('Bestand weicht ab. Nur die bestätigte Fassung verwenden oder neu sichten.');}
function read(path){
  demand(statSync(path).size<3_000_000);
  return readFileSync(path,'utf8');
}
export function lookup(number){
  const item=inventory.techniques.find(x=>x.numbers.includes(number));
  if(!item)throw RangeError('Unbekannter Spieleintrag.');
  return {key:item.key,action:item.action,transfer:item.transfer};
}
export function scan(base){
  function get(source,file){
    const value=read(resolve(base,file));
    demand(createHash('sha256').update(value).digest('hex')===inventory.source[source]);
    return value;
  }
  const doc=get('gamesDoc','spiel/Spiele.md');
  const games=get('games','spiel/games.js');
  const show=get('show','spiel/show.js');
  const touch=get('touch','spiel/public/flitz.js');
  const draft=get('teaching','Aufgabenlabor/Testideen.html');
  const author=JSON.parse(get('author','Aufgabenlabor/Oskar-Autorenvorlagen.json'));
  const listed=[...doc.matchAll(/^\*\*(\d+)\. /gm)].map(x=>Number(x[1]));
  const represented=inventory.techniques.flatMap(t=>t.numbers).sort((a,b)=>a-b);
  demand(equal(listed,represented)&&new Set(listed).size===124);
  // Only top-level identifiers of literal declarations in the pinned snapshot.
  // No translation of private titles, source lines or personal data into the returned object.
  const modules='games atelier band bolide brauhaus bude extras familienrunde flitz kugel nachschlag regeln reise salon spielclub sportplatz stube tandem tanzclip trick welten wohnzimmer zugabe'.split(' ');
  const keys=modules.flatMap(m=>{
    const code=m==='games'?games:read(resolve(base,'spiel',m+'.js'));
    const body=code.match(/const formats\s*=\s*\{([^}]*)\}/)?.[1];
    demand(Boolean(body));
    return [...body.matchAll(/^\s*([a-z0-9_]+):/gm)].map(x=>x[1]);
  });
  demand(keys.includes('final')&&/catalog\.dub=synchron\.catalog/.test(show));
  keys.push('dub');
  demand(new Set(keys).size===keys.length&&keys.length===listed.length+1);
  demand(touch.includes('pointerdown')&&touch.includes('setPointerCapture'));
  const families=[...draft.matchAll(/^\s*id:'([a-z]+)',title:/gm)].map(x=>x[1]);
  demand(equal(families,inventory.schoolDrafts)&&draft.includes('const SEED=10;'));
  const projected=author.familien.filter(f=>f.ok===true&&f.count===10).map(f=>f.id);
  demand(equal(projected,['passiv','ende','angebote'])&&author.vorlagen.length===30);
  for(const id of projected){
    const rows=author.vorlagen.filter(t=>t.id===id);
    demand(rows.length===10&&new Set(rows.map(r=>r.variante)).size===10);
  }
  return {numberedGames:listed.length,formatIdentifiersExcludingFinal:keys.length-1,
    technicalGroups:inventory.techniques.length,schoolDraftFamilies:families.length,
    schoolDraftVariants:families.length*10,localAuthorProjections:author.vorlagen.length,release:false};
}

// Local preflight for structural combinations. These tuples describe data flow, not subject names.
export function comparePath(path,previous=[]){
  demand(Array.isArray(path)&&path.length===3&&path.every(x=>typeof x==='string'&&/^[a-z][a-z0-9-]{0,40}$/.test(x)));
  demand(Array.isArray(previous));
  if([...inventory.links,...previous].some(t=>equal(t,path)))return {status:'reject',reason:'Datenfluss im Bestand.'};
  return {status:'review',reason:'Abhängigkeit im konkreten Modell an Gegenfällen prüfen.'};
}

// Replay a controlled pair. A scoring contrast is necessary for this design, never evidence of learning by itself.
// Only a reviewed local runner is called. No generated code is accepted by the CLI.
export function contrast(run,first,second,continuation){
  demand(typeof run==='function'&&Array.isArray(continuation)&&continuation.length>0);
  const review=reason=>({status:'review',reason});
  if(equal(first,second))return review('Zwei unterschiedliche Handlungen erforderlich.');
  try{
    function trial(action){
      const partial=run([structuredClone(action)]);
      const result=run(structuredClone([action,...continuation]));
      demand(partial?.complete===false&&partial.points===null&&Number.isFinite(partial.reading));
      demand(result?.complete===true&&Number.isFinite(result.points)&&result.points>=0);
      return [partial.reading,result.points];
    }
    const a=trial(first), b=trial(second);
    if(!equal(a,trial(first))||!equal(b,trial(second)))return review('Ergebnisse nicht stabil.');
    if(a[0]===b[0])return review('Die Beobachtung bleibt unverändert.');
    if(a[1]===b[1])return review('Kein Bewertungsunterschied für diesen Gegenfall.');
    return {status:'contrast',points:[a[1],b[1]],release:false};
  }catch{return review('Versuch und Bewertung getrennt prüfen.');}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const [mode,param]=process.argv.slice(2);
  try{
    if(mode==='--scan')console.log(JSON.stringify(scan(param)));
    else if(mode==='--entry')console.log(JSON.stringify(lookup(Number(param))));
    else if(mode==='--check'){
      const {candidate,previous=[]}=JSON.parse(read(param));
      console.log(JSON.stringify(check(candidate,previous)));
    }else if(!mode)console.log(brief);
    else throw Error();
  }catch{
    process.exitCode=1;
    console.error('Eingaben oder geprüfte Basis kontrollieren. Kein Auftrag ausgelöst.');
  }
}
