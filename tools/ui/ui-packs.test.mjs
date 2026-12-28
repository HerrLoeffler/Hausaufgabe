import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { template, compile, auditSources } from '../i18n/packs.mjs';
import { candidates, availableUiLocales, loadUiPack, discover } from '../../shared/i18n/ui-locales.mjs';
const manifest = {schema:1,packs:[]};
import { installBrowserI18n, configurePacks, translateSource } from '../../shared/i18n/browser-runtime.mjs?v=4';
import '../../shared/i18n/bootstrap.mjs';

const draft = template('ar-SA');
const fill = item => ({...item, text:'△ '+item.en+' ———'});
const fixture = { ...draft, entries:draft.entries.map(fill) };
const { data, meta } = compile(fixture);
const ready = { ...manifest, packs:[meta] };
const state = {revision:1, activeVersions:{[meta.locale]:meta.version}};
const response = body => async () => new Response(body);

test('export and import cover static and dynamic entries and reject invalid changes', () => {
  auditSources();
  for (const key of ['nav.next','session.resume','home.login','hero.cocoRole','source:Tutorial starten']) {
    assert.ok(draft.entries.some(entry => entry.key === key),key);
  }
  assert.ok(draft.entries.length > 859);
  for (const broken of [draft, {...fixture, source:'old'}, {...fixture, entries:fixture.entries.slice(1)},
    {...fixture,entries:[...fixture.entries,fixture.entries[0]]}]) assert.throws(()=>compile(broken));
  for (const text of ['<img>', ' ', '$1', '$&', '{stray}']) {
    const bad=structuredClone(fixture);
    bad.entries[0].text=text;
    assert.throws(()=>compile(bad));
  }
  const bad=structuredClone(fixture);
  bad.entries.find(entry=>entry.text.includes('$1')).text='lost';
  assert.throws(()=>compile(bad));
});

test('40 slots, two built-ins only, no network by default. Only exact releases are visible',async()=>{
  assert.equal(candidates.length,38);
  assert.deepEqual(manifest.packs,[]);
  let fetched=0;
  assert.deepEqual(await discover(manifest,async()=>{fetched++;}),[]);
  assert.equal(fetched,0);
  const packs=candidates.map(({locale})=>compile({...fixture,locale}).meta);
  const active=Object.fromEntries(packs.map(p=>[p.locale,p.version]));
  assert.equal(availableUiLocales({...manifest,packs},active).length,40);
  assert.equal(availableUiLocales({...manifest,packs},{}).length,2);
  assert.equal(availableUiLocales(ready,{'ar-SA':'wrong'}).length,2);
  assert.equal(availableUiLocales(ready,state.activeVersions,'old').length,2);
  assert.deepEqual(await discover(ready,async()=>{throw Error('offline')}),[]);
  assert.deepEqual(await loadUiPack(meta,response(data)),JSON.parse(data).messages);
  await assert.rejects(loadUiPack(meta,response(data+' ')));
});

test('atomic UI switch, direction, rapid reselection and both student surfaces',async()=>{
  const dom=new JSDOM('<div class="topbar"></div><button data-i18n-key="nav.next">Weiter</button><button data-i18n-key="session.resume">Bearbeitung fortsetzen</button><section id="secureQuestions"><select><option value="1">Weiter</option></select></section><div id="studentQuestions"><div class="studentQuestion" data-type="text"><h3>Weiter</h3></div></div><i data-i18n-content>True</i><textarea>Weiter</textarea>',{url:'https://example.test/?lang=ar-SA'});
  for(const key of ['document','localStorage','NodeFilter','location']) globalThis[key]=dom.window[key];
  const api=installBrowserI18n({deviceLocale:'de-DE'});
  assert.equal(api.locale,'de-DE');
  api.setLocale('en-GB');
  const buttons=()=>[...document.querySelectorAll('button')].map(e=>e.textContent);
  assert.deepEqual(buttons(),['Next','Continue editing']);
  let unblock;
  configurePacks([meta],()=>new Promise(resolve=>{unblock=resolve}));
  const first=api.setLocale('ar-SA');
  assert.equal(api.locale,'en-GB');
  api.setLocale('de-DE');
  unblock(JSON.parse(data).messages);
  await first;
  assert.equal(api.locale,'de-DE');
  configurePacks([meta],async()=>{throw Error('offline')});
  await assert.rejects(api.setLocale('ar-SA'));
  assert.equal(localStorage.getItem('gradecrew.uiLocale'),'de-DE');
  configurePacks([meta],()=>loadUiPack(meta,response(data)));
  await api.setLocale('ar-SA');
  assert.equal(document.documentElement.dir,'rtl');
  assert.equal(document.querySelector('.topbar select').options.length,3);
  assert.match(buttons()[0],/△ Next/);
  assert.match(translateSource('5 Aufgaben'),/△ 5 questions/);
  for(const sel of ['#secureQuestions option','h3','textarea'])assert.equal(document.querySelector(sel).textContent,'Weiter');
  assert.equal(document.querySelector('i').textContent,'True');
  api.setLocale('de-DE');
  assert.equal(document.documentElement.dir,'ltr');
  assert.deepEqual(buttons(),['Weiter','Bearbeitung fortsetzen']);
  dom.window.close();
});

test('admin can preview, release and hide only ready versions with readback', async()=>{
  const {installUiAdmin}=await import('../../shared/i18n/ui-admin.mjs');
  const dom=new JSDOM('<div id="panel"></div>');
  const root=dom.window.document.querySelector('#panel');
  let revision=0,activeVersions={},reads=0,writes=0;
  const read=async()=>{reads++;return {projectId:'test',revision,activeVersions}};
  const set=async data=>{
    writes++;
    assert.equal(data.expectedRevision,revision++);
    assert.equal(data.projectId,'test');
    activeVersions=data.enabled ? {[data.locale]:data.version} : {};
  };
  installUiAdmin(root,{projectId:'test',environment:'test',registry:ready,read,set,load:async()=>JSON.parse(data).messages});
  root.querySelector('summary').click();
  const settle=()=>new Promise(resolve=>setTimeout(resolve,15));
  await settle();
  const action=()=>root.querySelector('[data-release]');
  assert.equal(root.querySelectorAll('[data-release]').length,1);
  assert.ok(action().disabled);
  root.querySelector('[data-preview]').click();
  await settle();
  assert.match(root.textContent,/△ Save/);
  action().click();
  action().click();
  await settle();
  assert.equal(writes,1);
  assert.equal(reads,2);
  assert.equal(activeVersions[meta.locale],meta.version);
  action().click();
  await settle();
  assert.deepEqual(activeVersions,{});
  assert.equal(reads,3);
  dom.window.close();
});
