"""Erzeugt den eigenen lokalen Wissensexport. Keine Netzwerk- oder Produktaufrufe."""
import argparse
import csv
import hashlib
import json
import shutil
import sqlite3
import zipfile
from datetime import datetime, timezone
from pathlib import Path

import vertiefung


def catalogue(db):
    db.row_factory = sqlite3.Row
    items = []
    for row in db.execute('SELECT * FROM regel ORDER BY id'):
        value = dict(row)
        roles = [r[0] for r in db.execute('SELECT name FROM rolle WHERE regel=? ORDER BY name', (row['id'],))]
        refs = [r[0] for r in db.execute('SELECT quelle FROM beleg WHERE regel=? ORDER BY quelle', (row['id'],))]
        items.append(dict(id=row['id'], kind='Regel', title=row['thema'],
                          body=row['frage'] + '\n\n' + row['handlung'] + '\n\nGegenprobe\n' + row['gegenprobe'],
                          roles=roles, criterion=row['kriterium'], status=row['stufe'], refs=refs))
    labels = dict(lernziel='Lernziel', ziel='Lernziel', vorbereitung='Unterricht und Vorbereitung',
                  beobachtung='Beobachtbarer Beleg', digital='Digitale Bedingungen',
                  ungeeignet='Grenzen des Formats', fremde_anforderungen='Weitere Anforderungen',
                  ratewege='Unbeabsichtigte Abkürzungen', punktevertrag='Bewertungsvertrag',
                  barrierefreiheit='Zugänglichkeit', geraete='Geräteprüfung',
                  passendes_beispiel='Eigener geeigneter Entwurf', beispiel='Eigenes Beispiel',
                  gegenbeispiel='Gegenbeispiel', pruefschritte='Prüfschritte',
                  nachweisgrenze='Nachweisgrenze', grenze='Grenze')
    for row in db.execute('SELECT * FROM profil ORDER BY art,id'):
        data = json.loads(row['daten'])
        parts = []
        for key, label in labels.items():
            if key in data:
                value = data[key]
                if isinstance(value, list):
                    value = '\n'.join('• ' + str(v) for v in value)
                parts.append(label + '\n' + str(value))
        items.append(dict(id=row['id'], kind=row['art'], title=row['name'], body='\n\n'.join(parts),
                          roles=list(vertiefung.fundus.ROLES), criterion='', status='Entwurf', refs=data['quellen']))
    for row in db.execute('SELECT * FROM referenzfall ORDER BY art,id'):
        data = json.loads(row['daten'])
        parts = [row['kontext'], row['auftrag']]
        if row['antwort']:
            parts.append('Antwort oder Entwurf\n' + row['antwort'])
        rubric = data.get('eingabe', {}).get('rubrik', data.get('gruppe', {}).get('rubrik', []))
        if rubric:
            parts.append('Rubrik\n' + '\n'.join(
                r['id'] + ' · höchstens ' + str(r.get('max', r.get('max_punkte'))) + ' Punkte — '
                + r.get('regel', r.get('kriterium', '')) for r in rubric))
        contract = data.get('gruppe', {}).get('punktevertrag')
        if contract:
            parts.append('Bewertungsvertrag\n' + vertiefung.context_text(contract))
        variant = data.get('variante', {})
        for key, label in (('vorschlag_kriterienvektor', 'Zu prüfender Vorschlag'),
                           ('formatbeschreibung', 'Antwortdarstellung'),
                           ('erfassung', 'Erfassung der Antwort'),
                           ('eingangsstatus', 'Eingangsstatus der Antwort'),
                           ('zugeordnetes_originalmaterial', 'Zugeordnetes Originalmaterial'),
                           ('heutige_editoransicht', 'Spätere Editoransicht')):
            if key in variant:
                value = variant[key]
                value = vertiefung.context_text(value)
                parts.append(label + '\n' + value)
        detail = data.get('variante', {}).get('kurzbeleg', '')
        detail = detail or data.get('variante', {}).get('begruendung', '')
        detail = detail or data.get('variante', {}).get('erwartung', '')
        detail = detail or data.get('referenz', {}).get('grund', '')
        vector = json.loads(row['teilpunkte'])
        if vector:
            detail = 'Kriterienpunkte ' + json.dumps(vector, ensure_ascii=False) + '\n\n' + detail
        clarification = variant.get('referenzklaerung')
        if clarification:
            detail += ('\n\nDokumentierte Referenzberichtigung\nUrsprünglicher eingefrorener Vektor '
                       + json.dumps(clarification['vorher']['punkte'])
                       + '\nDie ursprünglichen Prüfergebnisse bleiben gegen diesen historischen Schlüssel erhalten. '
                       + clarification['id'])
        refs = [r[0] for r in db.execute('SELECT regel FROM regelabdeckung WHERE fall=? ORDER BY regel', (row['id'],))]
        subject = data.get('eingabe', {}).get('fach', data.get('gruppe', {}).get('fach', ''))
        title = ' · '.join(v for v in (row['art'], subject, row['familie']) if v)
        items.append(dict(id=row['id'], kind='Fall', title=title,
                          body='\n\n'.join(parts), roles=[row['rolle']], criterion='',
                          status=row['entscheidung'], refs=refs, detail=detail))
    for row in db.execute('SELECT * FROM prueffall ORDER BY id'):
        refs = [r[0] for r in db.execute('SELECT regel FROM fallregel WHERE fall_id=?', (row['id'],))]
        items.append(dict(id=row['id'], kind='Fall', title='Historischer Prüffall',
                          body=row['falltext'], roles=[row['rolle']], criterion='', status=row['status'],
                          refs=refs, detail=row['erwartung']))
    for row in db.execute('SELECT * FROM quelle_aktuell ORDER BY id'):
        roles = [r[0] for r in db.execute('''SELECT DISTINCT rolle.name FROM rolle JOIN beleg
            ON beleg.regel=rolle.regel WHERE beleg.quelle=? ORDER BY rolle.name''', (row['id'],))]
        items.append(dict(id=row['id'], kind='Quelle', title=row['titel'],
                          body='Fundstelle\n' + row['fundstelle'] + '\n\n' + row['befund'] +
                          '\n\nGrenze\n' + row['grenze'] + '\n\nZugang\n' + row['zugang'],
                          roles=roles, criterion='', status=row['art'], refs=[], url=row['url']))
    for row in db.execute('SELECT * FROM schwierig ORDER BY id'):
        data = json.loads(row['daten'])
        items.append(dict(id=row['id'], kind='Schwierige Frage', title=data['frage'],
                          body=data['kontext'] + '\n\n' + data['auswirkung'], roles=[], criterion='',
                          status=row['status'], refs=data['belege']))
    return items


HTML = '''<!doctype html>
<html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>GradeCrew · Testgüte digitaler Prüfungen</title>
<style>
:root{font-family:Arial,system-ui,sans-serif;color:#142d3c;background:#f5f7f8;line-height:1.55}*{box-sizing:border-box}
body{margin:0}header{background:#123a4a;color:white;padding:2.4rem max(1.2rem,calc((100vw - 1180px)/2)) 2rem}
header p{max-width:780px}h1{font-size:clamp(1.7rem,3vw,2.7rem);line-height:1.15;margin:.5rem 0 1rem}a{color:#086576}
header a{color:#ccf7f1}.kicker{font-size:.8rem;letter-spacing:.13em;text-transform:uppercase}.facts{display:flex;flex-wrap:wrap;gap:.7rem}
.facts span{background:#ffffff16;border:1px solid #ffffff3b;padding:.5rem .85rem;border-radius:.5rem}
main{max-width:1220px;margin:auto;padding:1.5rem 1.2rem 4rem}.intro{background:#e8f4f1;border-left:4px solid #08786d;padding:1rem 1.2rem;margin-bottom:1.5rem}
nav{display:flex;gap:.65rem;flex-wrap:wrap;margin:1.4rem 0}nav a{background:white;border:1px solid #c4d2d7;border-radius:.4rem;padding:.5rem .8rem;text-decoration:none}
.filters{display:grid;grid-template-columns:2fr 1fr 1fr auto;gap:.7rem;align-items:end;background:#fff;padding:1rem;border:1px solid #ccd8dc;border-radius:.65rem}
label{font-weight:bold;font-size:.86rem}input,select,button{font:inherit}input,select{display:block;width:100%;margin-top:.35rem;padding:.65rem;border:1px solid #78909c;border-radius:.3rem;min-height:44px}
button{cursor:pointer;min-height:44px;border:1px solid #476975;border-radius:.3rem;padding:.6rem .9rem;background:#fff;color:#123a4a}
input:focus-visible,select:focus-visible,a:focus-visible,button:focus-visible,summary:focus-visible{outline:3px solid #ad6400;outline-offset:3px}
#result{display:block;margin:1rem 0;font-weight:bold}.cards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1rem;align-items:start}
article{background:white;border:1px solid #c6d5da;border-radius:.65rem;padding:1.2rem;overflow-wrap:anywhere;scroll-margin-top:1rem}article h2{font-size:1.18rem;line-height:1.35;margin:.5rem 0 .8rem}
.tag{font-size:.8rem;color:#3e6370}.body{white-space:pre-wrap;font-size:.96rem}.refs{display:flex;flex-wrap:wrap;gap:.4rem;margin-top:1rem}
.refs a{border:1px solid #bad2d9;border-radius:.3rem;padding:.2rem .45rem;text-decoration:none;font-size:.85rem}
details{margin-top:1rem;background:#eef5f5;padding:.75rem;border-radius:.3rem}summary{cursor:pointer;font-weight:bold}
.more{display:block;margin:1.5rem auto}.more[hidden]{display:none}footer{margin-top:2rem;color:#48616b;font-size:.9rem}.empty{padding:1.5rem;border:1px dashed #7b949e;background:white}
@media(max-width:750px){.filters{grid-template-columns:1fr 1fr}.filters label:first-child{grid-column:1/-1}.cards{grid-template-columns:1fr}header{padding-top:1.8rem}}
@media print{.filters,nav,.more{display:none}.cards{display:block}article{break-inside:avoid;margin-bottom:1rem}header{color:#123a4a;background:white}}
</style>
<header><div class="kicker">GradeCrew · Wissenschaft und Unterrichtspraxis</div><h1>Was dürfen wir aus den Punkten schließen?</h1>
<p>Ein durchsuchbarer Fundus für den Entwurf durch Remy, die Überarbeitung durch Emmi und die Bewertung durch Wilma. Quellen, Anwendungsgrenzen und synthetische Gegenfälle bleiben miteinander verbunden.</p>
<div class="facts"><span>@@SOURCES@@ Quellenkarten</span><span>@@RULES@@ fallgestützte Regeln</span><span>@@FORMATS@@ Formate · @@SUBJECTS@@ Fächer</span><span>@@NEWCASES@@ neue Fälle · @@OLDCASES@@ historische</span>@@BANK@@</div></header>
<main><div class="intro"><strong>Fassung @@VERSION@@ · Wissensbranch</strong><br>Die Beispiele sind eigene Entwürfe. Regelabdeckung und KI-Gegenprüfungen belegen für sich keine Schul- oder Produktgenauigkeit. Eine unabhängige Lehrkraftreferenz und die automatische Produktanbindung stehen noch aus.</div>
<nav aria-label="Fachkapitel"><a href="@@DOC@@/vertiefung/README.md" target="_blank" rel="noopener">Einstieg und Grenzen</a><a href="@@DOC@@/vertiefung/messung/vertiefung.md" target="_blank" rel="noopener">Messgenauigkeit</a><a href="@@DOC@@/vertiefung/formate/vertiefung.md" target="_blank" rel="noopener">Digitale Formate</a><a href="@@DOC@@/vertiefung/korrektur/vertiefung.md" target="_blank" rel="noopener">KI-Korrektur</a><a href="@@DOC@@/vertiefung/ASTRA_VERFAHREN.md" target="_blank" rel="noopener">Schwierige Fälle</a><a href="@@DOC@@/vertiefung/PILOTPLAN.md" target="_blank" rel="noopener">Praxiserprobung</a></nav>
<div class="filters"><label>Suchbegriff<input id="query" type="search" placeholder="Zum Beispiel Teilpunkte, Audio, GPG oder W17" autocomplete="off"></label>
<label>Bestand<select id="type"><option value="Regel">Regeln</option><option value="Format">Formate</option><option value="Fach">Fächer</option><option value="Fall">Fälle</option><option value="Quelle">Quellen</option><option value="Schwierige Frage">Schwierige Fragen</option><option value="">Gesamter Bestand</option></select></label>
<label>Rolle<select id="role"><option value="">Alle Rollen</option><option>Remy</option><option>Emmi</option><option>Wilma</option><option>Lehrkraft</option></select></label><button id="clear" type="button">Zurücksetzen</button></div>
<output id="result" aria-live="polite"></output><div class="cards" id="cards"></div><button type="button" class="more" id="more">Weitere Einträge anzeigen</button>
<footer>Dieser lokale Abruf benötigt keine Netzwerkverbindung. Originalquellen und Fachkapitel öffnen sich online. Die ZIP-Datei enthält zusätzlich sämtliche Wissensdateien, den Datenbankexport und einen leeren Referenzbogen für Lehrkräfte. Aktuelle Quellenbefunde berücksichtigen gezielte Nachprüfungen. @@QUEUE@@</footer></main>
<script id="catalogue" type="application/json">@@DATA@@</script>
<script>
const items=JSON.parse(document.getElementById('catalogue').textContent);
const q=document.getElementById('query'),type=document.getElementById('type'),role=document.getElementById('role'),cards=document.getElementById('cards'),result=document.getElementById('result'),more=document.getElementById('more');
let limit=60;
function node(tag,text,cls){const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n}
function show(){
 const words=q.value.toLocaleLowerCase('de').trim().split(/\\s+/).filter(Boolean);
 const found=items.filter(x=>(!type.value||x.kind===type.value)&&(!role.value||x.roles.includes(role.value))&&words.every(w=>(x.id+' '+x.title+' '+x.body+' '+x.status+' '+x.criterion+' '+x.refs.join(' ')).toLocaleLowerCase('de').includes(w)));
 cards.replaceChildren();result.textContent=found.length+' passende Einträge'+(found.length>limit?' · '+limit+' angezeigt':'');
 if(!found.length){cards.append(node('p',type.value==='Schwierige Frage'?'Aktuell gibt es nach den dokumentierten Sol-Klärungen keinen offenen Astra-Vorschlag. Zugangslücken und fehlende schulische Nachweise sind gesondert dokumentiert.':'Für diese Auswahl gibt es keinen Eintrag. Suchbegriff, Bestand oder Rolle anpassen.','empty'))}
 for(const x of found.slice(0,limit)){
  const a=node('article');a.id=x.id;a.append(node('div',x.id+' · '+x.kind+' · '+x.roles.join(' / '),'tag'));a.append(node('h2',x.title));
  if(x.criterion)a.append(node('div',x.criterion+' · '+x.status,'tag'));
  a.append(node('div',x.body,'body'));
  if(x.kind==='Fall'){const d=node('details');d.append(node('summary','Erwartung im Referenzentwurf'));d.append(node('p',x.status));d.append(node('div',x.detail||'Die Einordnung betrifft die beschriebene Eigenschaft.','body'));a.append(d)}
  if(x.url){const l=node('a','Originalquelle öffnen');l.href=x.url;l.target='_blank';l.rel='noopener noreferrer';a.append(l)}
  if(x.refs.length){const refs=node('div','','refs');for(const id of x.refs){const l=node('a',id);l.href='#'+id;l.addEventListener('click',e=>{e.preventDefault();go(id)});refs.append(l)}a.append(refs)}
  cards.append(a);
 }
 more.hidden=found.length<=limit;
}
function go(id){const x=items.find(v=>v.id===id);if(!x)return;type.value=x.kind;role.value='';q.value=id;limit=60;show();history.replaceState(null,'','#'+encodeURIComponent(id));cards.scrollIntoView({block:'start'})}
for(const c of[q,type,role])c.addEventListener(c===q?'input':'change',()=>{limit=60;show()});
document.getElementById('clear').addEventListener('click',()=>{q.value='';type.value='Regel';role.value='';limit=60;show();q.focus()});more.addEventListener('click',()=>{limit+=60;show()});
show();if(location.hash)go(decodeURIComponent(location.hash.slice(1)));
</script></html>'''


def export(output, revision):
    output.mkdir(parents=True, exist_ok=True)
    db_path = output / 'Testguete-Vertiefung.sqlite'
    if db_path.exists():
        db_path.unlink()
    with sqlite3.connect(db_path) as db:
        vertiefung.build(db)
        items = catalogue(db)
        inventory = vertiefung.inventory(db)
        formats = db.execute("SELECT count(*) FROM profil WHERE art='Format'").fetchone()[0]
        subjects = db.execute("SELECT count(*) FROM profil WHERE art='Fach'").fetchone()[0]
        old_cases = db.execute('SELECT count(*) FROM prueffall').fetchone()[0]
        answers = db.execute("SELECT count(*) FROM referenzfall WHERE art='Antwortbank'").fetchone()[0]
        rows = [dict(r) for r in db.execute('SELECT * FROM quelle_aktuell ORDER BY id')]
        index = ['# Quellen im aktuellen Wissensstand', '',
                 'Fassung ' + vertiefung.VERSION + '. ' + str(len(rows)) + ' Karten. Gezielte Nachprüfungen sind berücksichtigt. Der historische Ausgangsbestand bleibt in quellen.json und der Git-Historie erhalten.', '']
        for row in rows:
            index.extend(['## ' + row['id'], '',
                          '[' + row['titel'] + '](' + row['url'] + ') · ' + row['herausgeber'] + ' · ' + row['jahr'], '',
                          row['art'] + ' · ' + row['fundstelle'], '', row['befund'], '',
                          '**Grenze** · ' + row['grenze'], '', '**Zugang** · ' + row['zugang'], ''])
        (vertiefung.ROOT / 'quellen-aktuell.md').write_text('\n'.join(index), encoding='utf-8')
        count = db.execute('SELECT count(*) FROM schwierig WHERE status=?', ('astra_pruefen',)).fetchone()[0]
        queue = 'Offene Astra-Vorschläge ' + str(count) + '.'
        repo = 'https://github.com/HerrLoeffler/Hausaufgabe/blob/' + revision + '/docs/learning/testguete'
        encoded = json.dumps(items, ensure_ascii=False).replace('<', '\\u003c')
        html = HTML.replace('@@DATA@@', encoded).replace('@@DOC@@', repo).replace('@@QUEUE@@', queue)
        replacements = dict(VERSION=vertiefung.VERSION, SOURCES=inventory['quelle'],
                            RULES=inventory['regel'], FORMATS=formats, SUBJECTS=subjects,
                            NEWCASES=inventory['referenzfall'], OLDCASES=old_cases,
                            BANK=('<span>' + str(inventory['antwortfamilie']) + ' Antwortfamilien · '
                                  + str(answers) + ' Antwortvarianten</span>') if answers else '')
        for key, value in replacements.items():
            html = html.replace('@@' + key + '@@', str(value))
        (output / 'Testguete.html').write_text(html, encoding='utf-8')
        (output / 'Katalog.json').write_text(json.dumps(items, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
        bank_rows = [dict(r) for r in db.execute("SELECT * FROM referenzfall WHERE art='Antwortbank' ORDER BY id")]
    with (output / 'Lehrkraft-Referenzbogen.csv').open('w', encoding='utf-8-sig', newline='') as f:
        writer = csv.writer(f)
        writer.writerow(['Fall-ID', 'Rolle', 'Fach', 'Auftrag', 'Kontext', 'Rubrik', 'Antwort oder Entwurf',
                         'Eigenes Urteil', 'K1', 'K2', 'K3', 'K4', 'Belege und offene Fragen'])
        for row in vertiefung.load(vertiefung.DATA / 'pruefung' / 'unbekannt-eingaben.json'):
            rubric = '\n'.join(r['id'] + ' · höchstens ' + str(r['max']) + ' Punkte — ' + r['regel']
                               for r in row.get('rubrik', []))
            writer.writerow([row['id'], row['rolle'], row['fach'], row['auftrag'], row['kontext'], rubric,
                             row.get('antwort', row.get('entwurf', '')), '', '', '', '', '', ''])
    bank_csv = output / 'Antwortbank-Lehrkraftbogen.csv'
    with bank_csv.open('w', encoding='utf-8-sig', newline='') as f:
        writer = csv.writer(f)
        writer.writerow(['Fall-ID', 'Familie', 'Fach', 'Auftrag', 'Material', 'Bewertungsvertrag', 'Rubrik',
                         'Originalantwort', 'Eingangsstatus', 'Eigenes Urteil', 'K1', 'K2', 'K3', 'K4', 'Belege'])
        for row in bank_rows:
            data = json.loads(row['daten'])
            group, answer = data['gruppe'], data['variante']
            rubric = '\n'.join(r['id'] + ' · höchstens ' + str(r['max_punkte']) + ' Punkte — ' + r['kriterium']
                               for r in group['rubrik'])
            writer.writerow([row['id'], row['familie'], group['fach'], row['auftrag'], row['kontext'],
                             vertiefung.context_text(group['punktevertrag']), rubric, row['antwort'],
                             vertiefung.context_text(answer.get('eingangsstatus', 'Vollständige synthetische Antwort laut Material')),
                             '', '', '', '', '', ''])
    readme = ('GradeCrew Testgüte · ' + vertiefung.VERSION + '\n\n'
              'Testguete.html ist der lokale durchsuchbare Einstieg.\n'
              'Testguete-Vertiefung.sqlite enthält den aktuellen Offline-Fundus.\n'
              'Wissen/ enthält die versionierten Quellenkarten, Regeln, Fälle und Prüfprotokolle.\n'
              'Lehrkraft-Referenzbogen.csv ist ein leerer Bogen ohne Erwartungsschlüssel.\n\n'
              'Antwortbank-Lehrkraftbogen.csv enthält zusätzlich die neuen Antwortfamilien ohne Erwartungspunkte.\n\n'
              f"{inventory['quelle']} Quellenkarten, {inventory['regel']} Regeln, {formats} Formate, {subjects} Fächer.\n"
              f"{inventory['referenzfall']} neue Fälle einschließlich {answers} Antwortvarianten, zusätzlich {old_cases} historische Fälle.\n"
              'Synthetische Entwicklungsfälle und Modellgegenprüfungen ergeben keine Schulgenauigkeit.\n'
              'Eine unabhängige Lehrkraftreferenz und Produktanbindung stehen weiterhin aus.\n'
              'Quellstand ' + revision + '. Stufe branch_only.\n')
    (output / 'LIESMICH.txt').write_text(readme, encoding='utf-8')
    source_files = []
    for file in sorted(vertiefung.ROOT.rglob('*')):
        if file.is_file() and file.suffix in ('.md', '.json', '.tsv', '.py') and '__pycache__' not in file.parts:
            relative = file.relative_to(vertiefung.ROOT)
            target = output / 'Wissen' / relative
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(file, target)
            source_files.append(target)
    manifest = dict(version=vertiefung.VERSION, revision=revision, state='branch_only',
                    created_at=datetime.now(timezone.utc).isoformat(), inventory=inventory, files={})
    outputs = [db_path, output / 'Testguete.html', output / 'Katalog.json',
               output / 'Lehrkraft-Referenzbogen.csv', bank_csv, output / 'LIESMICH.txt', *source_files]
    for file in outputs:
        manifest['files'][str(file.relative_to(output))] = hashlib.sha256(file.read_bytes()).hexdigest()
    (output / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    archive_path = output / 'GradeCrew-Testguete-Vertiefung.zip'
    with zipfile.ZipFile(archive_path, 'w', compression=zipfile.ZIP_DEFLATED) as archive:
        for file in [*outputs, output / 'manifest.json']:
            archive.write(file, arcname=str(file.relative_to(output)))
    return dict(inventory=inventory, catalogue=len(items), source_files=len(source_files), output=str(output))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path)
    parser.add_argument('--revision', default='docs/testguete-20261230')
    args = parser.parse_args()
    print(json.dumps(export(args.output, args.revision), ensure_ascii=False, indent=2))
