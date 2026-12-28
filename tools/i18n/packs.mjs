import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { deDEMessages } from '../../shared/i18n/messages-de-DE.mjs';
import { enGBMessages, enGBSourcePatterns } from '../../shared/i18n/messages-en-GB.mjs';
import { enGBCrewMessages, enGBCrewSourcePatterns } from '../../shared/i18n/extensions-en-GB-crew.mjs';
import { workspaceMessages, workspacePatterns } from '../../shared/i18n/workspace-messages.mjs';
import { de, en } from '../../gradecrew-hero-copy.mjs';
import { copy } from '../../homepage/copy.mjs';
import { candidates, manifest, patternKey, isCount } from '../../shared/i18n/ui-locales.mjs';

const file = path => new URL('../../'+path,import.meta.url);
const read = path => readFileSync(file(path),'utf8');
const sha = value => createHash('sha256').update(value).digest('hex');
const patterns = [...enGBSourcePatterns,...enGBCrewSourcePatterns,...workspacePatterns];
const rows = new Map();
function add(key, german, english) {
  if (rows.has(key) || !german || !english) throw Error('Duplicate or incomplete source: '+key);
  const context = key.startsWith('home.') ? 'Startseite' : key.startsWith('hero.') ? 'Einführung' :
    key==='nav.next' ? 'Nächster Schritt' : key==='session.resume' ? 'Entwurf fortsetzen' :
    key.startsWith('pattern:') ? 'Dynamische Meldung' : 'Oberfläche';
  rows.set(key,{key,context,de:german,en:english,text:''});
}
for (const catalog of [enGBMessages,enGBCrewMessages,workspaceMessages,en]) {
  for (const [key,value] of Object.entries(catalog)) {
    add(key,key.startsWith('source:') ? key.slice(7) : deDEMessages[key] || de[key],value);
  }
}
for (const [key,value] of Object.entries(copy.en)) add('home.'+key,copy.de[key],value);
for (const [,german,english] of read('homepage/app.js').matchAll(/(?:tr|htmlTr)\('([^']*)',\s*'([^']*)'\)/g)) {
  const key='home.text:'+german;
  if (rows.get(key)?.en !== english) add(key,german,english);
}
for (const {pattern,replacement} of patterns) add(patternKey(pattern),patternKey(pattern).slice(8),replacement);

export function auditSources() {
  // Check literal keys before object construction can silently hide a duplicate.
  for (const path of ['shared/i18n/messages-de-DE.mjs','shared/i18n/messages-en-GB.mjs',
    'shared/i18n/extensions-en-GB-crew.mjs','shared/i18n/workspace-messages.mjs',
    'gradecrew-hero-copy.mjs','homepage/copy.mjs']) {
    const groups = read(path).split(/export const (?:de|en) = \{|\n  (?:de|en):\{/);
    for (const group of groups) {
      const keys=new Set();
      for (const [,quoted,bare] of group.matchAll(/(?:^|,)\s*(?:["']([^"'\n]+)["']|(\w+)):\s*["']/gm)) {
        if (bare==='replacement') continue;
        const key=quoted||bare;
        if (keys.has(key)) throw Error('Duplicate key in '+path+': '+key);
        keys.add(key);
      }
    }
  }
}
const entries = [...rows.values()];
const source = sha(JSON.stringify(entries));
export function template(locale,previous) {
  if (!candidates.some(c=>c.locale===locale)) throw Error('Unknown language');
  const categories=new Intl.PluralRules(locale).resolvedOptions().pluralCategories;
  const next=entries.flatMap(row=>isCount(row.key)
    ? categories.map(plural=>({...row,plural,key:row.key+'#'+plural}))
    : [{...row}]);
  if (previous) {
    if (previous.locale!==locale) throw Error('Wrong source language');
    const old=new Map(previous.entries.map(row=>[row.key,row]));
    for (const row of next) {
      const match=old.get(row.key);
      if (match && match.de===row.de && match.en===row.en && match.context===row.context) row.text=match.text;
    }
  }
  return {locale,source,entries:next};
}
const tokens = s => JSON.stringify((s.match(/\$[1-9]\d*|\{[\w.-]+\}/g)||[]).sort());
function validate(row,text) {
  if (typeof text!=='string' || !text.trim() || text.length>4096 || /[<>\u0000-\u0008\u202a-\u202e]/.test(text)
    || /[{}$]/.test(text.replace(/\$[1-9]\d*|\{[\w.-]+\}/g,'')) || tokens(row.en)!==tokens(text)) {
    throw Error('Invalid text or placeholders: '+row.key);
  }
}
export function compile(draft) {
  const {locale,entries}=template(draft.locale);
  const expected=new Map(entries.map(row=>[row.key,row]));
  if (draft.source!==source || draft.entries.length!==entries.length) throw Error('Outdated or incomplete UI pack');
  const result=new Map();
  for (const {key,text} of draft.entries) {
    if (!expected.has(key) || result.has(key)) throw Error('Unknown or duplicate key: '+key);
    validate(expected.get(key),text);
    result.set(key,text);
  }
  const messages=Object.fromEntries(entries.map(({key})=>[key,result.get(key)]));
  const data=JSON.stringify({schema:1,locale,source,messages});
  return {data,meta:{locale,version:sha(data)}};
}
export function verifiedPaths() {
  auditSources();
  const used=new Set();
  return manifest.packs.map(({locale,version})=>{
    if (!/^[a-f0-9]{64}$/.test(version) || used.has(version)) throw Error('Invalid UI version');
    used.add(version);
    const path='shared/i18n/packs/'+version+'.json';
    const bytes=read(path);
    const pack=JSON.parse(bytes);
    const draft={locale,source:pack.source,entries:Object.entries(pack.messages).map(([key,text])=>({key,text}))};
    if (compile(draft).data!==bytes || sha(bytes)!==version) throw Error('Unverified pack: '+locale);
    return path;
  });
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, ,command,arg]=process.argv;
  auditSources();
  if (command==='export') {
    const previous=process.argv[4] && JSON.parse(readFileSync(process.argv[4],'utf8'));
    console.log(JSON.stringify(template(arg,previous),null,2));
  }
  else if (command==='prepare') {
    const {meta,data}=compile(JSON.parse(readFileSync(arg,'utf8')));
    mkdirSync(file('shared/i18n/packs/'),{recursive:true});
    writeFileSync(file('shared/i18n/packs/'+meta.version+'.json'),data);
    const packs=[meta,...manifest.packs.filter(p=>p.version!==meta.version && p.locale!==meta.locale),
      ...manifest.packs.filter(p=>p.version!==meta.version && p.locale===meta.locale &&
        /^[a-f0-9]{64}$/.test(p.version) && JSON.parse(read('shared/i18n/packs/'+p.version+'.json')).source===source)];
    // Other stale locales still block the build until updated; never silently withdraw them.
    writeFileSync(file('functions/lib/ui-manifest.mjs'),'export const manifest = '+JSON.stringify({schema:1,packs},null,2)+';\n');
  } else if (command==='check') console.log(entries.length+' UI keys, '+verifiedPaths().length+' optional packs');
  else throw Error('Use check, export <locale> or prepare <file>');
}
