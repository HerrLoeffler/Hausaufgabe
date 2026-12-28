import { SUPPORTED_UI_LOCALES } from './i18n-core.mjs?v=2';
import { manifest } from '../../functions/lib/ui-manifest.mjs';
export { manifest };

// Planning slots only. Neither a browser setting nor a URL grants access.
const slots = 'fr-FR es-ES it-IT pt-PT nl-NL da-DK sv-SE nb-NO fi-FI is-IS pl-PL cs-CZ sk-SK hu-HU ro-RO bg-BG el-GR hr-HR sl-SI sr-RS uk-UA ru-RU lt-LT lv-LV et-EE tr-TR ar-SA he-IL fa-IR ur-PK hi-IN bn-BD zh-CN zh-TW ja-JP ko-KR vi-VN id-ID';
export const candidates = slots.split(' ').map(locale => ({
  locale, dir: /^(ar|he|fa|ur)-/.test(locale) ? 'rtl' : 'ltr',
}));
export function nameOf(locale) {
  try { return new Intl.DisplayNames([locale], {type:'language'}).of(locale); }
  catch { return locale; }
}
export function availableUiLocales(registry, activeVersions, schema = 1) {
  const builtins = SUPPORTED_UI_LOCALES.map((locale,i)=>({
    locale, dir:'ltr', label:['DE · Deutsch','EN · English'][i],
  }));
  if (registry.schema !== schema) return builtins;
  for (const candidate of candidates) {
    const pack = registry.packs.find(p => p.locale === candidate.locale &&
      /^[a-f0-9]{64}$/.test(p.version) && p.version === activeVersions?.[candidate.locale]);
    if (pack) builtins.push({...pack,...candidate,label:nameOf(pack.locale)});
  }
  return builtins;
}
export async function readState() {
  const {firebaseConfig:{projectId}} = await import('../../firebase-config.js');
  const response = await fetch('https://europe-west1-' + projectId + '.cloudfunctions.net/getUiPackState',{
    method:'POST', headers:{'Content-Type':'application/json'}, body:'{"data":{}}',
    cache:'no-store', signal:AbortSignal.timeout(4500),
  });
  if (!response.ok) throw Error('UI release state unavailable');
  const {result} = await response.json();
  if (result?.projectId !== projectId || !Number.isSafeInteger(result.revision)) throw Error('Unexpected environment');
  return result;
}
export async function discover(registry = manifest, read = readState) {
  if (!registry.packs.length) return [];
  try {
    const state = await read();
    return availableUiLocales(registry,state.activeVersions).filter(item=>item.version);
  } catch { return []; }
}
export async function loadUiPack({locale,version}, request = fetch) {
  if (!/^[a-f0-9]{64}$/.test(version) || !candidates.some(c=>c.locale===locale)) throw Error('Invalid pack');
  const url = new URL('./packs/'+version+'.json',import.meta.url);
  const response = await request(url,{redirect:'error',signal:AbortSignal.timeout(7000)});
  if (!response.ok) throw Error('Missing pack');
  const bytes = await response.arrayBuffer();
  const sha = await crypto.subtle.digest('SHA-256',bytes);
  const actual = Array.from(new Uint8Array(sha),n=>n.toString(16).padStart(2,'0')).join('');
  if (actual !== version) throw Error('UI pack version mismatch');
  const pack = JSON.parse(new TextDecoder().decode(bytes));
  if (pack.locale !== locale || pack.schema !== 1 || !pack.messages) throw Error('Wrong UI pack');
  return pack.messages;
}

export function patternKey(pattern) {
  return 'pattern:' + pattern.source;
}
export function localeNotice(locale) {
  const text = locale.startsWith('en') ? 'Language unavailable. Your current language is still in use.' :
    'Sprache nicht verfügbar. Die bisherige Sprache bleibt eingestellt.';
  const status = document.getElementById('uiLanguageNotice') || document.createElement('div');
  status.id = 'uiLanguageNotice';
  status.dataset.i18nIgnore = '1';
  status.setAttribute('role','status');
  status.textContent = text;
  document.body.append(status);
}
