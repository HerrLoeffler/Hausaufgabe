"""Offline comparison of synthetic lab evidence. No script, renderer, or external assets."""
from html import escape
import json
import re
import unicodedata


def _text(x, fallback="Nicht dokumentiert"):
    if not isinstance(x, (str, int, float)) or isinstance(x, bool):
        return fallback
    raw = str(x).strip()
    return escape(raw, quote=True) if raw else fallback


def _items(x):
    return x if isinstance(x, list) else []


def _public(data):
    """Filter labelled internal fields even if a fixture includes them by mistake."""
    if isinstance(data, list):
        return [_public(v) for v in data]
    if isinstance(data, dict):
        def allowed(key):
            k = re.sub('[^a-z]', '', unicodedata.normalize("NFKD", str(key).lower()))
            return k not in {
                "code", "private", "teacher", "rubric", "checks", "answer", "score", "points",
                "expected", "solution", "correct", "alternative", "wrong", "partial", "reference",
                "solutionpath", "solutions", "hidden", "correctanswer", "answerkey", "losung",
                "musterlosung", "bewertung", "teacheronly", "secret", "email", "userid", "token"
            }
        return {k: _public(v) for k, v in data.items() if allowed(k)}
    return data


def _material(value):
    clean = _public(value)
    if clean in (None, '', [], {}):
        return ''
    if isinstance(clean, str):
        return '<p class="material">' + _text(clean) + '</p>'
    if isinstance(clean, dict):
        return '<dl>' + ''.join(
            '<dt>' + _text(k) + '</dt><dd>' + _datum(v) + '</dd>'
            for k, v in clean.items()) + '</dl>'
    return '<p class="material">' + _datum(clean) + '</p>'


def _datum(value):
    if isinstance(value, list) and all(isinstance(v, (str, int, float)) for v in value):
        return ' · '.join(_datum(v) for v in value)
    if isinstance(value, str):
        return _text(value)
    return escape(json.dumps(value, ensure_ascii=False))


def _chapter(group, index, label, content, checked):
    key = f'{group}-{index}'
    active = ' checked' if checked else ''
    return (f'<input type="radio" name="{group}" id="{key}" aria-controls="p-{key}"{active}>'
            f'<label for="{key}" id="l-{key}">{label}</label>'
            f'<section class="pane" id="p-{key}" aria-labelledby="l-{key}">{content}</section>')


def _trace(steps, seq):
    if not steps:
        return '<p>Für diese Fassung ist kein Weg des Testschülers gespeichert.</p>'
    chunks = ['<p>Was sah der KI-Testschüler? Die Markierung zeigt seine protokollierte Wahl. '
              'Die Auswahl ist eine Aufzeichnung.</p><fieldset><legend>Schritt ansehen</legend><div class="switch">']
    for i, raw in enumerate(steps):
        frame = raw if isinstance(raw, dict) else {}
        options = _items(frame.get('choices'))
        chosen = frame.get('choice')
        known = type(chosen) is int and 0 <= chosen < len(options)
        content = ['<div class="screen"><h3>', _text(frame.get('prompt'), 'Anweisung fehlt'),
                   '</h3>', _material(frame.get('material'))]
        if options:
            content.append('<ol>')
            for n, item in enumerate(options):
                if known and n == chosen:
                    content.extend(['<li class="chosen"><strong>Gewählt</strong> ', _text(item), '</li>'])
                else:
                    content.extend(['<li>', _text(item), '</li>'])
            content.append('</ol>')
        if not known:
            content.append('<p class="note">' + ('Keine Wahl protokolliert.' if chosen is None else
                                                'Die protokollierte Wahl passt zu keiner sichtbaren Option.') + '</p>')
        content.append('</div>')
        chunks.append(_chapter(f'weg-{seq}', i, str(i + 1), ''.join(content), i == 0))
    return ''.join(chunks) + '</div></fieldset>'


def _finding(r):
    n, m = r.get('passed'), r.get('total')
    if not (type(n) is int and type(m) is int and 0 <= n <= m and m > 0):
        return '<p class="note">Kein vollständiger technischer Befund.</p>'
    if r.get('ok') is True and n == m:
        return f'<p class="result">{n} von {m} technischen Prüfungen bestanden.</p>'
    return f'<p class="note">{n} von {m} technischen Prüfungen bestanden. Nachprüfung erforderlich.</p>'


def _proof(r, title):
    errors = _items(r.get('defects'))
    diagnosis = ('<ul>' + ''.join('<li>' + _text(e) + '</li>' for e in errors) + '</ul>'
                 if errors else '<p>Kein Einwand dokumentiert.</p>')
    return (f'<section class="proof"><h3>{title}</h3>' + _finding(r) +
            '<h4>Handlung</h4><p>' + _text(r.get('mechanism')) +
            '</p><h4>Einwände</h4>' + diagnosis + '</section>')


def _revision(r, prev, seq):
    if prev is not None and str(prev.get('id')).split('-')[0]!=str(r.get('id')).split('-')[0]:
        prev=None
    cmp = '' if prev is None else _proof(prev, 'Davor · ' + _text(prev.get('id'), f'Fassung {seq}'))
    label = ('Erster Entwurf' if prev is None else 'Überarbeitung') + ' · ' + _text(r.get('id'), f'Fassung {seq+1}')
    reviews = r.get('reviews') if isinstance(r.get('reviews'), dict) else {}
    voices = ''.join('<details><summary>' + _text(role) + '</summary><p>' +
                     _text(comment) + '</p></details>' for role, comment in reviews.items())
    return ''.join((
        '<article><h2>', _text(r.get('title'), label), '</h2><p>', _text(r.get('goal'), 'Lernziel fehlt.'), '</p>',
        '<div class="decision"><h3>', 'Ansatz' if prev is None else 'Was wurde geändert?', '</h3><p>',
        _text(r.get('change')), '</p><h3>Nächster Schritt</h3><p>', _text(r.get('next')), '</p></div>',
        '<div class="compare">', cmp, _proof(r, label), '</div>',
        '<h2>Weg des Testschülers</h2>', _trace(_items(r.get('trace')), seq),
        '<h2>Prüfungen aus dem Team</h2>', voices or '<p>Es liegt noch keine Rückmeldung vor.</p>', '</article>'
    ))


_STYLE = """
*{box-sizing:border-box}
body{margin:0 auto;width:min(94%,990px);background:#f3f7f8;color:#112f38;font:17px/1.53 system-ui,sans-serif;overflow-wrap:anywhere}
header,footer{padding:1.5rem 0} header{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:.45rem 1rem}
header b{font-size:1.2rem;letter-spacing:-.03em} header span,footer,.material,dt{color:#405c64}
main{background:white;border-radius:20px;overflow:hidden}
.intro{color:white;background:#143f49;padding:clamp(20px,4vw,40px)}
h1,h2,h3,h4,p,ol,ul,dl{margin:0}
h1{font-size:clamp(1.65rem,4vw,2.8rem);letter-spacing:-.04em;line-height:1.12;max-width:32ch;margin:.5rem 0}
h2{font-size:clamp(1.35rem,3vw,1.8rem);letter-spacing:-.035em;line-height:1.19;margin:1.8rem 0 .6rem}
h3{font-size:1.12rem;line-height:1.35} h4{margin-top:1rem}
p{white-space:pre-line}p,li{max-width:82ch}
.intro p{color:#d8f6f2}
.body{padding:clamp(16px,4vw,40px)}
fieldset{padding:0;margin:0;border:none;min-width:0}legend{padding:0;font-weight:650;margin-bottom:.6rem}
.switch{display:flex;flex-wrap:wrap;gap:.5rem;align-items:flex-start}
input{position:absolute;height:1px;width:1px;opacity:0}
label{cursor:pointer;min-width:46px;min-height:44px;text-align:center;padding:9px 14px;border:1px solid #b1c8cc;border-radius:10px;font-weight:600;background:white}
label:hover,summary:hover{background:#e8f4f3}
input:checked+label{background:#155a5b;border-color:#155a5b;color:white}
input:focus-visible+label,summary:focus-visible{outline:3px solid #c4510c;outline-offset:3px}
.pane{display:none;order:2;width:100%;min-width:0}
input:checked+label+.pane{display:block}
article>h2:first-child{margin-top:1rem}
.decision{margin:1rem 0;padding:16px 20px;background:#e8f4f3;border-left:5px solid #187576}
.decision h3+p{margin-top:.25rem}.decision p+h3{margin-top:1rem}
.compare{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:1.25rem}
.proof{min-width:0;padding:1rem 0;border-top:2px solid #bed3d7}
.proof ul{padding-left:1.2rem}
.note,.result{font-weight:600;margin-top:.5rem}.note{color:#963d19}.result{color:#106155}
article>fieldset{margin-top:1rem}
.screen{background:#f3f7f8;border-radius:12px;padding:1.2rem}
dl{display:grid;grid-template-columns:minmax(5em,1fr) 3fr;gap:.25rem 1rem;margin-top:1rem}
dd{margin:0;white-space:pre-line}
ol{list-style-position:inside;padding:0;margin-top:1rem}
ol li{padding:.5rem 1rem;border-bottom:1px solid #cedce1}
.chosen{color:#0e4b45;background:#cbece1}.chosen strong{margin-right:.5rem}
details{border-top:1px solid #d5e0e2}
summary{cursor:pointer;font-weight:650;padding:.75rem .4rem}
details p{padding:0 .4rem 1rem}
footer{font-size:.96rem}
@media(max-width:500px){body{font-size:16px}dl{display:block}dt{font-weight:600}dd{margin-bottom:.55rem}label{padding-inline:10px}.compare{gap:0}}
@media print{body{width:100%;font-size:11pt}main{overflow:visible}.intro,.intro p{background:white;color:#112f38}input,label{display:none}.pane{display:block}.screen,.proof{break-inside:avoid}article{break-before:page}}
"""


def render(state):
    """Only controller-selected, public synthetic evidence is accepted as input."""
    state = state if isinstance(state, dict) else {}
    revisions = [v if isinstance(v, dict) else {} for v in _items(state.get('revisions'))]
    if revisions:
        body = '<fieldset><legend>Fassung ansehen</legend><div class="switch">'
        for i, item in enumerate(revisions):
            label = str(i+1) + (' · zuletzt' if i == len(revisions)-1 else '')
            body += _chapter('fassung', i, label, _revision(item, revisions[i-1] if i else None, i),
                             i == len(revisions)-1)
        body += '</div></fieldset>'
    else:
        body = '<p>Es liegt noch keine aufgezeichnete Fassung vor. Ein Vergleich ist ab der zweiten Fassung möglich.</p>'
    return ''.join(('''<!doctype html><html lang="de"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>Oskars Aufgabenlabor · Prüfverlauf</title><style>''', _STYLE, '''</style></head>
<body><header><b>GradeCrew &nbsp; / &nbsp; Oskars Aufgabenlabor</b><span>Offline-Protokoll</span></header>
<main><div class="intro"><p>''', _text(state.get('status'), 'Status offen'), '</p><h1>',
        _text(state.get('focus'), 'Prüfverlauf'), '</h1><p>', _text(state.get('budget'), 'Kostenstand offen'),
        '</p></div><div class="body">', body, '</div></main>',
        '<footer><strong>Keine Freigabe für den Unterricht.</strong> Dieses Protokoll zeigt synthetische Prüfungen. ',
        'Für dieselbe Fassung braucht es zusätzlich Fachprüfung, blinde Bedienprobe, Remy, Änderungen und Rücknahme mit Emmi, ',
        'Wiederöffnung, Touch und Tastatur, Testabgabe, eine unabhängige Prüfung durch Wilma und die Entscheidung der Lehrkraft.</footer></body></html>'))
