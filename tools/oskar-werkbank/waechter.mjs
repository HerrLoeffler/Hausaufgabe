// OSKAR-0b9f576c. Local, read-only model check. No online calls, background installation or publication.
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {createHash, randomUUID} from 'node:crypto';
import {parseArgs, isDeepStrictEqual} from 'node:util';

const base = import.meta.dirname;
const tracked = ['ziel.mjs','blind-probe.mjs','blind-raum.mjs','app.mjs','kern.mjs','aufsicht.mjs','probe.mjs','raum.mjs','probe-ui.mjs','raum-ui.mjs'];
const digest = value => createHash('sha256').update(value).digest('hex');
const hash = data => digest(JSON.stringify(data));
const mode = {mode:0o600, flag:'wx', flush:true};
const scope = 'Lokale Modellprüfung, regelbasierte Zweitlösungen und Zuordnung der Bedienmodule. Keine Browser-, KI- oder Fachfreigabe.';

function revision() {
  const sources = {};
  for (const file of tracked) {
    try {
      const source = path.join(base,file);
      sources[file] = fs.lstatSync(source).isFile() ? digest(fs.readFileSync(source)) : null;
    } catch { sources[file] = null; }
  }
  return {sources, version:hash(sources)};
}

// A change to an unrelated model must not increment the failed-repair count.
// Each model contributes its two most recent *distinct* previous versions.
export function distinctHistory(reports, past) {
  const history = [{reports:[]},{reports:[]}];
  for (const {id,signature} of reports) {
    const seen = new Set([signature]);
    let slot = 1;
    for (let i=past.length-1;i>=0 && slot>=0;i--) {
      const old = past[i].reports?.find(r => r.id === id);
      if (!old || seen.has(old.signature)) continue;
      seen.add(old.signature);
      history[slot--].reports.push(old);
    }
  }
  return history;
}

async function worker() {
  const reply = result => fs.writeFileSync(3,JSON.stringify(result));
  let phase = 'aufsicht.mjs';
  try {
    const {review} = await import('./ziel.mjs');
    const models = [];
    for (const group of ['probe','raum']) {
      phase = group + '.mjs';
      const pack = await import('./' + phase);
      phase = group + '-ui.mjs';
      const {mounts} = await import('./' + phase);
      if (pack.models.length !== 5 || pack.models.some(m => typeof mounts[m.id] !== 'function')) {
        return reply({error:phase + ' mit allen fünf Bewertungsmodellen verbinden.'});
      }
      models.push(...pack.models);
    }
    phase = 'Variantenprüfung';
    const past = JSON.parse(fs.readFileSync(0,'utf8'));
    const snapshot = review(models).reports;
    const result = review(models,distinctHistory(snapshot,past));
    if (!isDeepStrictEqual(snapshot,result.reports)) {
      return reply({error:'Prüfdaten sind bei wiederholter Auswertung nicht stabil.'});
    }
    reply(result);
  } catch { reply({error:'Fehler bei ' + phase + '. Syntax, Exporte und Prüfdaten kontrollieren.'}); }
}

// Capture only the bounded result on the private pipe, never child logs or stack traces.
export function isolated(past) {
  const result = spawnSync(process.execPath,[import.meta.filename,'--child'],{
    cwd:base, env:{}, stdio:['pipe','ignore','ignore','pipe'], timeout:10000,
    killSignal:'SIGKILL', maxBuffer:2**21, input:JSON.stringify(past.map(p=>({reports:p.reports})))
  });
  if (result.error?.code==='ETIMEDOUT') return {error:'Prüfung nach zehn Sekunden gestoppt. Laufzeit prüfen.'};
  if (result.status===0) {
    try { return JSON.parse(result.output[3]); } catch { /* fail closed */ }
  }
  return {error:'Kein vollständiger Prüfbericht. Kindprozess und Module kontrollieren.'};
}

export function progress(past, result) {
  const {reports=[],actions=[],error} = result;
  const tickets = error ? [{kind:'repair',id:'lauf',reason:error,seeds:[]}]
    : actions.filter(a=>a.kind !== 'verify');
  const current = reports.map(r => {
    const last = past.findLast(row=>row.reports?.some(p=>p.id===r.id))?.reports.find(p=>p.id===r.id);
    const failures = new Set(r.issues.map(i=>i.seed));
    const previous = new Set(last?.issues.map(i=>i.seed));
    return {
      id:r.id, changed:last?.signature !== r.signature,
      repaired:[...previous].filter(seed=>!failures.has(seed)),
      regressed:last ? [...failures].filter(seed=>!previous.has(seed)) : []
    };
  });
  const state = error ? 'failed' : tickets.some(t=>t.kind==='stop') ? 'stop' : tickets.length ? 'repair' : 'verify';
  return {state,passed:reports.reduce((n,r)=>n+r.passed,0),total:reports.reduce((n,r)=>n+r.total,0),
    current,tickets,reports,actions};
}

function privateDir(dir) {
  // Resolve a pre-existing parent before creating anything. Never write into a source tree.
  const absolute = path.resolve(dir);
  const target = fs.existsSync(absolute) ? fs.realpathSync(absolute)
    : path.join(fs.realpathSync(path.dirname(absolute)),path.basename(absolute));
  for (let p = target;;p = path.dirname(p)) {
    if (fs.existsSync(path.join(p,'.git')) || p===base) throw Error('Ausgabe außerhalb der Versionsverwaltung wählen.');
    if (p===path.dirname(p)) break;
  }
  if (!fs.existsSync(target)) fs.mkdirSync(target,{mode:0o700});
  const stat = fs.lstatSync(absolute);
  if (!stat.isDirectory() || stat.uid !== process.getuid() || (stat.mode & 0o077)!==0) {
    throw Error('Privaten eigenen Ordner mit Modus 0700 wählen.');
  }
  return target;
}

// Append-only receipts. The hash chain detects accidental edits and gaps, not a forged local history.
const filename = n => 'lauf-' + String(n).padStart(8,'0') + '.json';
export function verifyHistory(records) {
  let prev = null;
  for (const [i,row] of records.entries()) {
    const {checksum,...data} = row;
    if (data.number!==i+1 || data.prev!==prev || hash(data)!==checksum) throw Error('Prüfhistorie inkonsistent.');
    prev = checksum;
  }
  return records;
}

function readHistory(dir) {
  const names = fs.readdirSync(dir).filter(n=>/^lauf-\d{8}\.json$/.test(n)).sort();
  return verifyHistory(names.map((name,i)=>{
    const file = path.join(dir,name);
    if (name!==filename(i+1) || !fs.lstatSync(file).isFile()) throw Error('Prüfbeleg fehlt oder ist ungültig.');
    return JSON.parse(fs.readFileSync(file,'utf8'));
  }));
}

function append(dir, data) {
  const record = {...data,checksum:hash(data)};
  const tmp = path.join(dir,'.' + randomUUID());
  fs.writeFileSync(tmp,JSON.stringify(record,null,2)+'\n',mode);
  try {
    // Atomic publish without replacing an earlier receipt, including concurrent invocations.
    fs.linkSync(tmp,path.join(dir,filename(data.number)));
  } finally { fs.unlinkSync(tmp); }
  return record;
}

function run(dir, rev) {
  const past = readHistory(dir);
  const last = past.at(-1);
  if (last?.version === rev.version) return {...last,unchanged:true};
  const missing = tracked.filter(name=>!rev.sources[name]);
  const result = missing.length ? {error:'Fehlende oder unlesbare Module prüfen: '+missing.join(', ')} : isolated(past);
  const metrics = progress(past,revision().version===rev.version ? result
    : {error:'Quelldateien während der Prüfung geändert. Neueste Fassung getrennt prüfen.'});
  return append(dir,{number:past.length+1,prev:last?.checksum??null,at:new Date().toISOString(),
    scope,...rev,...metrics});
}

function cli() {
  const {values} = parseArgs({options:{watch:{type:'boolean'},once:{type:'boolean'},out:{type:'string'}}});
  if (!values.out || Boolean(values.once)===Boolean(values.watch)) {
    throw Error('waechter.mjs --once oder --watch mit --out <privater Ordner>');
  }
  const dir = privateDir(values.out);
  let checked;
  function tick() {
    const rev = revision();
    if (rev.version===checked) return;
    const {number,state,passed,total,tickets,unchanged=false}=run(dir,rev);
    checked = rev.version;
    console.log(JSON.stringify({number,state,passed,total,tickets:tickets.length,unchanged,receipt:filename(number)}));
    if (values.once && state!=='verify') process.exitCode = state==='failed' ? 1 : 2;
  }
  tick();
  // Poll for atomic editor replacements. No retries for identical inputs, even after failure.
  if (values.watch) setInterval(tick,1500);
}

if (import.meta.main) {
  if (process.argv[2]==='--child') await worker();
  else cli();
}
