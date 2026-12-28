import { candidates, loadUiPack, manifest, nameOf, readState } from './ui-locales.mjs';

export function installUiAdmin(root, {
  projectId, environment, set, registry=manifest, read=readState, load=loadUiPack,
}) {
  if (!root) return;
  const make = (tag,text='')=>{
    const node=root.ownerDocument.createElement(tag);
    node.textContent=text;
    if (tag==='button') { node.type='button'; node.className='button secondary'; }
    return node;
  };
  const panel=make('details');
  panel.className='card';
  const heading=make('summary','Sprachen der Oberfläche');
  const status=make('p');
  status.setAttribute('role','status');
  const body=make('div');
  panel.append(heading,make('p',environment+' · '+projectId),status,body);
  root.append(panel);
  const planned=candidates.filter(c=>!registry.packs.some(p=>p.locale===c.locale));
  const pending=make('details');
  pending.append(make('summary','Ohne Sprachpaket'),make('p',planned.map(c=>nameOf(c.locale)).join(' · ')));
  if (planned.length) panel.append(pending);
  const verified=new Set();
  let busy=false;
  async function refresh(change) {
    if (busy) return;
    busy=true;
    body.querySelectorAll('button').forEach(button=>{button.disabled=true;});
    status.textContent='Verbindung wird geprüft …';
    try {
      if (change?.enabled && !verified.has(change.version)) {
        await load(change);
        verified.add(change.version);
      }
      if (change) await set(change);
      const state=registry.packs.length ? await read() : {projectId,activeVersions:{}};
      if (state.projectId!==projectId) throw Error('Wrong environment');
      body.replaceChildren();
      for (const pack of registry.packs) {
        const {locale,version}=pack;
        const active=state.activeVersions[locale]===version;
        const row=make('article');
        const name=make('strong',nameOf(locale)+' · '+locale+' · '+version.slice(0,12));
        name.title=version;
        name.dataset.i18nIgnore='1';
        const preview=make('button','Vorschau');
        preview.dataset.preview=locale;
        const sample=make('p');
        sample.lang=locale;
        sample.dir='auto';
        sample.dataset.i18nIgnore='1';
        const action=make('button',active?'Ausblenden':'Freischalten');
        action.dataset.release=locale;
        preview.onclick=async()=>{
          preview.disabled=true;
          try {
            const messages=await load(pack);
            sample.textContent=[messages['common.save'],messages['nav.next'],messages['home.login']].join(' · ');
            verified.add(version);
            action.disabled=busy;
          } catch { status.textContent='Sprachpaket nicht verfügbar.'; }
          finally { preview.disabled=false; }
        };
        action.onclick=()=>refresh({projectId,locale,version,enabled:!active,expectedRevision:state.revision});
        row.append(name,make('p','Keine offenen Texte'),preview,action,sample);
        body.append(row);
      }
      if (change && (state.activeVersions[change.locale]===change.version)!==change.enabled) throw Error('Unconfirmed');
      status.textContent=change ? 'Änderung bestätigt. Gilt beim nächsten Öffnen.' : 'Deutsch und Englisch sind immer verfügbar.';
    } catch {
      body.replaceChildren();
      status.textContent='Stand unbestätigt. Bitte schließen und erneut öffnen.';
    } finally { busy=false; }
  }
  panel.addEventListener('toggle',()=>{ if (panel.open) void refresh(); });
}
